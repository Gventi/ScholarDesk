import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getPdfsDir } from '../database/connection'
import { insertPaper, checkDuplicate, updatePaper, indexPaperForSearch } from '../database/papers-repo'
import { getAllCollections, addPapersToCollection } from '../database/collections-repo'
import { extractPdfData } from '../pdf/extractor'
import { lookupByDOI, lookupByTitle } from '../doi/crossref-lookup'
import { summarizePaper, isAIConfigured } from '../ai/summarizer'

export interface ImportProgress {
  file: string
  step: 'copying' | 'extracting' | 'doi-lookup' | 'ai-summary' | 'done' | 'error' | 'duplicate'
  paperId?: string
  error?: string
}

export type ProgressCallback = (progress: ImportProgress) => void

export async function importPdf(
  filePath: string,
  onProgress?: ProgressCallback
): Promise<{ paperId: string | null; status: string }> {
  const fileName = path.basename(filePath)

  try {
    // Step 1: Extract PDF data
    onProgress?.({ file: fileName, step: 'extracting' })
    const extracted = await extractPdfData(filePath)

    // Step 2: Check for duplicates
    const duplicate = checkDuplicate(extracted.fileHash, extracted.doi)
    if (duplicate) {
      onProgress?.({ file: fileName, step: 'duplicate', paperId: duplicate.id })
      return { paperId: null, status: 'duplicate' }
    }

    // Step 3: Copy file to managed storage
    onProgress?.({ file: fileName, step: 'copying' })
    const storedName = `${uuidv4()}.pdf`
    const destPath = path.join(getPdfsDir(), storedName)
    fs.copyFileSync(filePath, destPath)

    // Step 4: DOI lookup for enriched metadata
    onProgress?.({ file: fileName, step: 'doi-lookup' })
    let enrichedTitle = extracted.title
    let enrichedAuthors = extracted.authors
    let journal: string | undefined
    let volume: string | undefined
    let issue: string | undefined
    let pages: string | undefined
    let publisher: string | undefined
    let publicationDate: string | undefined
    let doi = extracted.doi
    let url: string | undefined

    if (doi) {
      const crossref = await lookupByDOI(doi)
      if (crossref) {
        enrichedTitle = crossref.title || enrichedTitle
        if (crossref.authors.length > 0) enrichedAuthors = crossref.authors
        journal = crossref.journal
        volume = crossref.volume
        issue = crossref.issue
        pages = crossref.pages
        publisher = crossref.publisher
        publicationDate = crossref.publication_date
        url = crossref.url
      }
    } else if (enrichedTitle) {
      const crossref = await lookupByTitle(enrichedTitle)
      if (crossref) {
        enrichedTitle = crossref.title || enrichedTitle
        if (crossref.authors.length > 0) enrichedAuthors = crossref.authors
        journal = crossref.journal
        volume = crossref.volume
        issue = crossref.issue
        pages = crossref.pages
        publisher = crossref.publisher
        publicationDate = crossref.publication_date
        doi = crossref.doi
        url = crossref.url
      }
    }

    // Step 5: Insert into database
    const paper = insertPaper(
      {
        file_path: storedName,
        file_hash: extracted.fileHash,
        file_size: extracted.fileSize,
        page_count: extracted.pageCount,
        title: enrichedTitle,
        abstract: extracted.abstract,
        doi,
        journal,
        volume,
        issue,
        pages,
        publisher,
        publication_date: publicationDate,
        language: 'en',
        url,
        read_status: 'unread',
        favorite: 0
      },
      enrichedAuthors.map((a, i) => ({
        given_name: a.given_name,
        family_name: a.family_name,
        position: i + 1
      }))
    )

    // Step 6: Index for full-text search
    indexPaperForSearch(paper.id, extracted.fullText)

    // Step 7: AI summarization (non-blocking, best effort)
    if (isAIConfigured()) {
      onProgress?.({ file: fileName, step: 'ai-summary' })
      try {
        const collections = getAllCollections()
        const categoryNames = collections.map((c) => c.name)

        const aiResult = await summarizePaper(
          paper.title || '',
          paper.abstract || '',
          extracted.fullText,
          categoryNames
        )

        updatePaper(paper.id, {
          summary: aiResult.summary,
          ai_category: aiResult.suggested_category
        })

        // Auto-assign to suggested collection
        if (aiResult.suggested_category) {
          const matchedCollection = collections.find(
            (c) => c.name.toLowerCase() === aiResult.suggested_category!.toLowerCase()
          )
          if (matchedCollection) {
            addPapersToCollection(matchedCollection.id, [paper.id])
          }
        }
      } catch {
        // AI failure shouldn't block import
      }
    }

    onProgress?.({ file: fileName, step: 'done', paperId: paper.id })
    return { paperId: paper.id, status: 'success' }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error'
    onProgress?.({ file: fileName, step: 'error', error: errorMsg })
    return { paperId: null, status: 'error' }
  }
}

export async function importMultiplePdfs(
  filePaths: string[],
  onProgress?: ProgressCallback
): Promise<{ imported: number; duplicates: number; errors: number }> {
  let imported = 0
  let duplicates = 0
  let errors = 0

  for (const filePath of filePaths) {
    const result = await importPdf(filePath, onProgress)
    if (result.status === 'success') imported++
    else if (result.status === 'duplicate') duplicates++
    else errors++
  }

  return { imported, duplicates, errors }
}
