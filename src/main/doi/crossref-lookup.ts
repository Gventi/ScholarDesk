import { net } from 'electron'

export interface CrossRefResult {
  title?: string
  authors: { given_name: string; family_name: string; orcid?: string }[]
  journal?: string
  volume?: string
  issue?: string
  pages?: string
  publisher?: string
  publication_date?: string
  doi?: string
  url?: string
}

async function fetchJson(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = net.request(url)
    let data = ''

    request.on('response', (response) => {
      response.on('data', (chunk) => {
        data += chunk.toString()
      })
      response.on('end', () => {
        try {
          resolve(JSON.parse(data))
        } catch {
          reject(new Error('Invalid JSON response'))
        }
      })
    })

    request.on('error', reject)
    request.end()
  })
}

function parseDate(dateParts: number[][] | undefined): string | undefined {
  if (!dateParts || dateParts.length === 0 || dateParts[0].length === 0) return undefined
  const parts = dateParts[0]
  if (parts.length >= 3) return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`
  if (parts.length >= 2) return `${parts[0]}-${String(parts[1]).padStart(2, '0')}`
  return String(parts[0])
}

function parseWork(work: Record<string, unknown>): CrossRefResult {
  const title = (work.title as string[])?.[0]
  const containerTitle = (work['container-title'] as string[])?.[0]
  const volume = work.volume as string | undefined
  const issue = work.issue as string | undefined
  const pages = work.page as string | undefined
  const publisher = work.publisher as string | undefined
  const doi = work.DOI as string | undefined

  const rawAuthors = (work.author as Record<string, string>[]) || []
  const authors = rawAuthors.map((a) => ({
    given_name: a.given || '',
    family_name: a.family || '',
    orcid: a.ORCID
  }))

  const published = work.published as Record<string, unknown> | undefined
  const dateParts = published?.['date-parts'] as number[][] | undefined
  const publication_date = parseDate(dateParts)

  return {
    title,
    authors,
    journal: containerTitle,
    volume,
    issue,
    pages,
    publisher,
    publication_date,
    doi,
    url: doi ? `https://doi.org/${doi}` : undefined
  }
}

export async function lookupByDOI(doi: string): Promise<CrossRefResult | null> {
  try {
    const cleanDoi = doi.replace(/^https?:\/\/doi\.org\//, '')
    const url = `https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`
    const data = (await fetchJson(url)) as { message?: Record<string, unknown> }
    if (data?.message) {
      return parseWork(data.message)
    }
  } catch {
    // DOI not found or network error
  }
  return null
}

export async function lookupByTitle(title: string): Promise<CrossRefResult | null> {
  try {
    const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(title)}&rows=1`
    const data = (await fetchJson(url)) as {
      message?: { items?: Record<string, unknown>[] }
    }
    const items = data?.message?.items
    if (items && items.length > 0) {
      const result = parseWork(items[0])
      // Only return if title is a reasonable match
      if (
        result.title &&
        title.toLowerCase().includes(result.title.toLowerCase().substring(0, 20))
      ) {
        return result
      }
    }
  } catch {
    // Search failed
  }
  return null
}
