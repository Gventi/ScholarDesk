import { getAllPapers } from '../database/papers-repo'
import { getMatrixData } from '../database/matrix-repo'

function cell(val: string | number | undefined | null): string {
  const s = String(val ?? '')
  return `"${s.replace(/"/g, '""')}"`
}

export function exportMatrixCsv(projectId: string): string {
  const { columns, rows } = getMatrixData(projectId)
  const header = [cell('Paper'), cell('Authors'), cell('Year'), ...columns.map(c => cell(c.name))].join(',')
  const dataRows = rows.map(row => {
    const rowCells = columns.map(col => cell(row.cells[col.id]?.value))
    return [cell(row.paper_title), cell(row.paper_authors), cell(row.paper_year), ...rowCells].join(',')
  })
  return [header, ...dataRows].join('\r\n')
}

export function exportLibraryCsv(): string {
  const papers = getAllPapers()
  const header = [
    cell('Title'), cell('Authors'), cell('Year'), cell('Journal'),
    cell('DOI'), cell('Source Type'), cell('Read Status'), cell('Rating'), cell('AI Category'), cell('Notes')
  ].join(',')
  const rows = papers.map(p => {
    const authors = p.authors
      ? p.authors.sort((a, b) => a.position - b.position).map(a => `${a.family_name}, ${a.given_name}`).join('; ')
      : ''
    const year = p.publication_date ? p.publication_date.substring(0, 4) : ''
    return [
      cell(p.title), cell(authors), cell(year), cell(p.journal),
      cell(p.doi), cell(p.source_type || 'journal-article'), cell(p.read_status),
      cell(p.rating), cell(p.ai_category), cell(p.notes)
    ].join(',')
  })
  return [header, ...rows].join('\r\n')
}
