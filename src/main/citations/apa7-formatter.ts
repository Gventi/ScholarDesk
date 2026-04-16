import { Author, Paper } from '../database/papers-repo'

function formatAuthorName(author: Author): string {
  const familyName = author.family_name
  const initials = author.given_name
    ? author.given_name
        .split(/[\s-]+/)
        .map((n) => n.charAt(0).toUpperCase() + '.')
        .join(' ')
    : ''
  const suffix = author.suffix ? `, ${author.suffix}` : ''
  return initials ? `${familyName}, ${initials}${suffix}` : `${familyName}${suffix}`
}

function formatAuthors(authors: Author[]): string {
  if (!authors || authors.length === 0) return ''

  const sorted = [...authors].sort((a, b) => a.position - b.position)

  if (sorted.length === 1) {
    return formatAuthorName(sorted[0])
  }

  if (sorted.length === 2) {
    return `${formatAuthorName(sorted[0])}, & ${formatAuthorName(sorted[1])}`
  }

  if (sorted.length <= 20) {
    const allButLast = sorted.slice(0, -1).map(formatAuthorName).join(', ')
    const last = formatAuthorName(sorted[sorted.length - 1])
    return `${allButLast}, & ${last}`
  }

  // 21+ authors: first 19, ellipsis, last author
  const first19 = sorted.slice(0, 19).map(formatAuthorName).join(', ')
  const last = formatAuthorName(sorted[sorted.length - 1])
  return `${first19}, . . . ${last}`
}

function formatDate(date?: string): string {
  if (!date) return '(n.d.)'

  if (/^\d{4}$/.test(date)) {
    return `(${date})`
  }
  if (/^\d{4}-\d{2}$/.test(date)) {
    const [year, month] = date.split('-')
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    const monthName = monthNames[parseInt(month, 10) - 1] || month
    return `(${year}, ${monthName})`
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
    const [year, month, day] = date.split('-')
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    const monthName = monthNames[parseInt(month, 10) - 1] || month
    return `(${year}, ${monthName} ${parseInt(day, 10)})`
  }

  return `(${date})`
}

function extractYear(date?: string): string {
  if (!date) return 'n.d.'
  return date.substring(0, 4) || 'n.d.'
}

function toSentenceCase(title: string): string {
  if (!title) return ''
  const lower = title.toLowerCase()
  let result = lower.charAt(0).toUpperCase() + lower.slice(1)
  result = result.replace(/:\s*([a-z])/g, (_, letter) => ': ' + letter.toUpperCase())
  return result
}

function formatDoi(doi?: string): string {
  if (!doi) return ''
  const cleanDoi = doi.replace(/^https?:\/\/doi\.org\//, '')
  return `https://doi.org/${cleanDoi}`
}

// ── In-text citation ──────────────────────────────────────────────────────────

export function formatInTextCitation(paper: Paper, mode: 'parenthetical' | 'narrative'): string {
  const authors = paper.authors ? [...paper.authors].sort((a, b) => a.position - b.position) : []
  const year = extractYear(paper.publication_date)

  let authorPart: string
  if (authors.length === 0) {
    authorPart = 'Unknown'
  } else if (authors.length === 1) {
    authorPart = authors[0].family_name
  } else if (authors.length === 2) {
    if (mode === 'parenthetical') {
      authorPart = `${authors[0].family_name} & ${authors[1].family_name}`
    } else {
      authorPart = `${authors[0].family_name} and ${authors[1].family_name}`
    }
  } else {
    authorPart = `${authors[0].family_name} et al.`
  }

  if (mode === 'parenthetical') {
    return `(${authorPart}, ${year})`
  } else {
    return `${authorPart} (${year})`
  }
}

// ── APA 7 reference list ──────────────────────────────────────────────────────

function formatJournalArticle(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''
  const doi = formatDoi(paper.doi)

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) citation += `${title}. `

  if (paper.journal) {
    let journalPart = paper.journal
    if (paper.volume) journalPart += `, ${paper.volume}`
    if (paper.issue) journalPart += `(${paper.issue})`
    if (paper.pages) journalPart += `, ${paper.pages}`
    citation += journalPart + '.'
  }
  if (doi) citation += ` ${doi}`
  return citation.trim()
}

function formatBook(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''
  const doi = formatDoi(paper.doi)

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) {
    const editionStr = paper.edition ? ` (${paper.edition} ed.)` : ''
    citation += `${title}${editionStr}. `
  }
  if (paper.publisher) citation += `${paper.publisher}.`
  if (doi) citation += ` ${doi}`
  return citation.trim()
}

function formatBookChapter(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const chapterTitle = paper.title ? toSentenceCase(paper.title) : ''
  const bookTitle = paper.book_title || 'Untitled book'
  const doi = formatDoi(paper.doi)

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (chapterTitle) citation += `${chapterTitle}. `

  citation += `In `
  if (paper.editors) citation += `${paper.editors} (Ed${paper.editors.includes(',') ? 's' : ''}.), `
  citation += `${bookTitle}`
  if (paper.pages) citation += ` (pp. ${paper.pages})`
  citation += '.'
  if (paper.publisher) citation += ` ${paper.publisher}.`
  if (doi) citation += ` ${doi}`
  return citation.trim()
}

function formatConferencePaper(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''
  const doi = formatDoi(paper.doi)

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) citation += `${title}. `
  if (paper.conference_name) citation += `${paper.conference_name}.`
  if (doi) citation += ` ${doi}`
  return citation.trim()
}

function formatReport(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''
  const doi = formatDoi(paper.doi)

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) {
    const reportNo = paper.issue ? ` (Report No. ${paper.issue})` : ''
    citation += `${title}${reportNo}. `
  }
  if (paper.institution) citation += `${paper.institution}.`
  if (doi) citation += ` ${doi}`
  else if (paper.url) citation += ` ${paper.url}`
  return citation.trim()
}

function formatDissertation(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) citation += `${title} `
  citation += '[Doctoral dissertation'
  if (paper.institution) citation += `, ${paper.institution}`
  citation += '].'
  if (paper.url) citation += ` ${paper.url}`
  return citation.trim()
}

function formatWebpage(paper: Paper): string {
  const authorStr = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''

  let citation = authorStr ? `${authorStr} ` : ''
  citation += `${date}. `
  if (title) citation += `${title}. `
  if (paper.publisher) citation += `${paper.publisher}. `
  if (paper.url) citation += paper.url
  if (paper.access_date) citation += ` (Retrieved ${paper.access_date})`
  return citation.trim()
}

export function formatAPA7(paper: Paper): string {
  const sourceType = paper.source_type || 'journal-article'

  switch (sourceType) {
    case 'book': return formatBook(paper)
    case 'book-chapter': return formatBookChapter(paper)
    case 'conference-paper': return formatConferencePaper(paper)
    case 'report': return formatReport(paper)
    case 'dissertation': return formatDissertation(paper)
    case 'webpage': return formatWebpage(paper)
    default: return formatJournalArticle(paper)
  }
}

export function formatAPA7Html(paper: Paper): string {
  const authors = formatAuthors(paper.authors || [])
  const date = formatDate(paper.publication_date)
  const title = paper.title ? toSentenceCase(paper.title) : ''

  let html = ''
  if (authors) html += `${escapeHtml(authors)} `
  html += `${escapeHtml(date)}. `
  if (title) html += `${escapeHtml(title)}. `

  if (paper.journal) {
    html += `<i>${escapeHtml(paper.journal)}</i>`
    if (paper.volume) html += `, <i>${escapeHtml(paper.volume)}</i>`
    if (paper.issue) html += `(${escapeHtml(paper.issue)})`
    if (paper.pages) html += `, ${escapeHtml(paper.pages)}`
    html += '.'
  }

  if (paper.doi) {
    const doiUrl = formatDoi(paper.doi)
    html += ` <a href="${escapeHtml(doiUrl)}">${escapeHtml(doiUrl)}</a>`
  }

  return `<p style="padding-left:2em;text-indent:-2em">${html}</p>`
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
