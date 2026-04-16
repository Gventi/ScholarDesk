import { Author, Paper } from '../database/papers-repo'

const ENTRY_TYPE_MAP: Record<string, string> = {
  'journal-article': 'article',
  'book': 'book',
  'book-chapter': 'inbook',
  'conference-paper': 'inproceedings',
  'report': 'techreport',
  'dissertation': 'phdthesis',
  'webpage': 'misc'
}

function bibtexAuthors(authors: Author[]): string {
  if (!authors || authors.length === 0) return ''
  const sorted = [...authors].sort((a, b) => a.position - b.position)
  return sorted
    .map(a => a.given_name ? `${a.family_name}, ${a.given_name}` : a.family_name)
    .join(' and ')
}

function citeKey(paper: Paper): string {
  const firstAuthor = paper.authors && paper.authors.length > 0
    ? paper.authors.sort((a, b) => a.position - b.position)[0].family_name.replace(/\s+/g, '')
    : 'Unknown'
  const year = paper.publication_date ? paper.publication_date.substring(0, 4) : 'n.d.'
  return `${firstAuthor}${year}`
}

function escapeBib(val: string): string {
  return val.replace(/[{}"\\]/g, c => `\\${c}`)
}

function field(key: string, val: string | undefined | null): string | null {
  if (!val) return null
  return `  ${key} = {${escapeBib(val)}}`
}

export function formatBibTeX(paper: Paper): string {
  const sourceType = paper.source_type || 'journal-article'
  const entryType = ENTRY_TYPE_MAP[sourceType] || 'misc'
  const key = citeKey(paper)
  const year = paper.publication_date ? paper.publication_date.substring(0, 4) : undefined

  const authorsStr = paper.authors && paper.authors.length > 0
    ? bibtexAuthors(paper.authors)
    : undefined

  const fields: (string | null)[] = [
    field('author', authorsStr),
    field('title', paper.title),
    field('year', year),
  ]

  if (entryType === 'article') {
    fields.push(
      field('journal', paper.journal),
      field('volume', paper.volume),
      field('number', paper.issue),
      field('pages', paper.pages),
      field('publisher', paper.publisher),
      field('doi', paper.doi),
      field('url', paper.url)
    )
  } else if (entryType === 'book') {
    fields.push(
      field('edition', paper.edition),
      field('publisher', paper.publisher),
      field('address', paper.institution),
      field('doi', paper.doi),
      field('url', paper.url)
    )
  } else if (entryType === 'inbook') {
    fields.push(
      field('booktitle', paper.book_title),
      field('editor', paper.editors),
      field('pages', paper.pages),
      field('publisher', paper.publisher),
      field('doi', paper.doi)
    )
  } else if (entryType === 'inproceedings') {
    fields.push(
      field('booktitle', paper.conference_name),
      field('pages', paper.pages),
      field('doi', paper.doi),
      field('url', paper.url)
    )
  } else if (entryType === 'techreport') {
    fields.push(
      field('institution', paper.institution),
      field('number', paper.issue),
      field('url', paper.url)
    )
  } else if (entryType === 'phdthesis') {
    fields.push(
      field('school', paper.institution),
      field('url', paper.url)
    )
  } else {
    // misc / webpage
    fields.push(
      field('howpublished', paper.url ? `\\url{${paper.url}}` : undefined),
      field('note', paper.access_date ? `Accessed: ${paper.access_date}` : undefined)
    )
  }

  const fieldLines = fields.filter(Boolean).join(',\n')
  return `@${entryType}{${key},\n${fieldLines}\n}`
}

export function batchBibTeX(papers: Paper[]): string {
  return papers.map(formatBibTeX).join('\n\n')
}
