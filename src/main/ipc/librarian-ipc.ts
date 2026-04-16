import { ipcMain, BrowserWindow } from 'electron'
import { getAllPapers } from '../database/papers-repo'
import { createProject, addPapersToProject } from '../database/projects-repo'
import { scanLibraryRelevance, generateSearchStrings, PaperMetadata } from '../ai/librarian-ai'

const scanCancelTokens = new Map<string, { cancelled: boolean }>()
let scanCounter = 0

export function registerLibrarianIpc(): void {
  // Fire-and-forget scan — sends progress + completion via webContents
  ipcMain.handle('librarian:scan', (_event, researchQuestion: string) => {
    const scanId = `scan-${++scanCounter}`
    const cancelToken = { cancelled: false }
    scanCancelTokens.set(scanId, cancelToken)

    const papers = getAllPapers()
    const metadata: PaperMetadata[] = papers.map(p => ({
      id: p.id,
      title: p.title,
      abstract: p.abstract,
      summary: p.summary,
      ai_keywords: p.ai_keywords
    }))

    scanLibraryRelevance(researchQuestion, metadata, cancelToken, (progress) => {
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('librarian:scanProgress', { scanId, ...progress })
    }).then(async (results) => {
      // After scanning, generate search strings for matched papers
      const matched = results.filter(r => r.score >= 3)
      const titles = matched.map(r => r.title || '').filter(Boolean)
      const allKeywords: string[] = []
      for (const r of matched) {
        const paper = papers.find(p => p.id === r.paperId)
        if (paper?.ai_keywords) {
          try {
            const kw = JSON.parse(paper.ai_keywords) as string[]
            allKeywords.push(...kw)
          } catch { /* ignore */ }
        }
      }

      let searchStrings = { pubmed: '', psycinfo: '', googleScholar: '', concepts: [] as string[] }
      if (!cancelToken.cancelled) {
        try {
          searchStrings = await generateSearchStrings(researchQuestion, titles, allKeywords)
        } catch (err) {
          console.error('Search string generation error:', err)
        }
      }

      scanCancelTokens.delete(scanId)
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('librarian:scanComplete', { scanId, results, searchStrings })
    }).catch(err => {
      console.error('Librarian scan error:', err)
      scanCancelTokens.delete(scanId)
    })

    return { scanId, totalPapers: metadata.length }
  })

  ipcMain.handle('librarian:cancelScan', (_event, scanId: string) => {
    const token = scanCancelTokens.get(scanId)
    if (token) token.cancelled = true
    return true
  })

  ipcMain.handle('librarian:createProjectWithPapers', (_event, data: {
    name: string
    researchFocus: string
    paperIds: string[]
    searchStrings: { pubmed: string; psycinfo: string; googleScholar: string }
  }) => {
    const searchDesc = [
      data.searchStrings.pubmed ? `PubMed: ${data.searchStrings.pubmed}` : '',
      data.searchStrings.psycinfo ? `PsycINFO: ${data.searchStrings.psycinfo}` : '',
      data.searchStrings.googleScholar ? `Google Scholar: ${data.searchStrings.googleScholar}` : ''
    ].filter(Boolean).join('\n\n')

    const description = searchDesc
      ? `Search strings for finding additional papers:\n\n${searchDesc}`
      : undefined

    const project = createProject({
      name: data.name,
      research_focus: data.researchFocus,
      description
    })

    if (data.paperIds.length > 0) {
      addPapersToProject(project.id, data.paperIds)
    }

    return project
  })
}
