import fs from 'fs'
import crypto from 'crypto'
import pdfParse from 'pdf-parse'

export interface ExtractedPdfData {
  title?: string
  authors: { given_name: string; family_name: string }[]
  abstract?: string
  doi?: string
  fullText: string
  pageCount: number
  fileHash: string
  fileSize: number
}

function extractDOI(text: string): string | undefined {
  const doiPattern = /\b(10\.\d{4,}(?:\.\d+)*\/\S+?)(?:\s|$|[,;)\]}])/i
  const match = text.match(doiPattern)
  if (match) {
    // Clean trailing punctuation
    return match[1].replace(/[.,;:)\]}>]+$/, '')
  }
  return undefined
}

function extractAbstract(text: string): string | undefined {
  const abstractPattern = /(?:^|\n)\s*abstract\s*[:\-—]?\s*\n?([\s\S]{50,2000}?)(?=\n\s*(?:keywords?|introduction|1\s*[\.\)]|$))/i
  const match = text.match(abstractPattern)
  if (match) {
    return match[1].trim().replace(/\s+/g, ' ')
  }
  return undefined
}

function extractTitle(info: Record<string, string>, text: string): string | undefined {
  // Try PDF metadata first
  if (info?.Title && info.Title.length > 3 && info.Title.length < 300) {
    return info.Title
  }

  // Heuristic: first substantial line of text (likely the title)
  const lines = text.split('\n').filter((l) => l.trim().length > 5)
  if (lines.length > 0) {
    const candidate = lines[0].trim()
    if (candidate.length > 5 && candidate.length < 300) {
      return candidate
    }
  }
  return undefined
}

function extractAuthorsFromMetadata(info: Record<string, string>): { given_name: string; family_name: string }[] {
  if (!info?.Author) return []

  const authorStr = info.Author
  // Handle common separators: comma, semicolon, "and"
  const parts = authorStr.split(/[;]|\band\b/i).map((s) => s.trim()).filter(Boolean)

  return parts.map((name) => {
    const segments = name.split(/[,]/).map((s) => s.trim())
    if (segments.length >= 2) {
      // "Last, First" format
      return { family_name: segments[0], given_name: segments[1] }
    }
    // "First Last" format
    const words = name.trim().split(/\s+/)
    if (words.length >= 2) {
      return {
        given_name: words.slice(0, -1).join(' '),
        family_name: words[words.length - 1]
      }
    }
    return { given_name: '', family_name: name.trim() }
  })
}

export async function extractPdfData(filePath: string): Promise<ExtractedPdfData> {
  const fileBuffer = fs.readFileSync(filePath)

  // Compute hash
  const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex')
  const fileSize = fileBuffer.length

  const parsed = await pdfParse(fileBuffer)
  const text = parsed.text || ''
  const info = parsed.info || {}

  const title = extractTitle(info, text)
  const authors = extractAuthorsFromMetadata(info)
  const abstract = extractAbstract(text)
  const doi = extractDOI(text)

  return {
    title,
    authors,
    abstract,
    doi,
    fullText: text,
    pageCount: parsed.numpages || 0,
    fileHash,
    fileSize
  }
}
