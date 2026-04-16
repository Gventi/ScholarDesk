import ExcelJS from 'exceljs'
import { getAllPapers } from '../database/papers-repo'
import { getMatrixData } from '../database/matrix-repo'

const GOLD = 'FFC9A84C'
const NAVY = 'FF1B2A4A'
const WHITE = 'FFFFFFFF'

export async function exportMatrix(projectId: string, savePath: string): Promise<void> {
  const { columns, rows } = getMatrixData(projectId)
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Matrix')

  ws.views = [{ state: 'frozen', xSplit: 1, ySplit: 1 }]

  // Header row
  const headerValues = ['Paper', ...columns.map(c => c.name)]
  const headerRow = ws.addRow(headerValues)
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } }
    cell.font = { bold: true, color: { argb: NAVY }, size: 10 }
    cell.alignment = { vertical: 'middle', wrapText: true }
  })
  ws.getRow(1).height = 22

  // Column widths
  ws.getColumn(1).width = 28
  columns.forEach((_, i) => { ws.getColumn(i + 2).width = 20 })

  // Data rows
  for (const row of rows) {
    const values = [row.paper_title, ...columns.map(col => row.cells[col.id]?.value || '')]
    const wsRow = ws.addRow(values)
    wsRow.eachCell(cell => {
      cell.alignment = { vertical: 'top', wrapText: true }
      cell.font = { size: 9 }
    })
  }

  await wb.xlsx.writeFile(savePath)
}

export async function exportLibrary(savePath: string): Promise<void> {
  const papers = getAllPapers()
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Library')

  ws.views = [{ state: 'frozen', ySplit: 1 }]

  const headers = ['Title', 'Authors', 'Year', 'Journal', 'DOI', 'Source Type', 'Read Status', 'Rating', 'Category', 'Notes']
  const headerRow = ws.addRow(headers)
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
    cell.font = { bold: true, color: { argb: WHITE }, size: 10 }
    cell.alignment = { vertical: 'middle' }
  })
  ws.getRow(1).height = 20
  ws.getColumn(1).width = 40
  ws.getColumn(2).width = 28
  ;[3, 4, 5, 6, 7, 8, 9, 10].forEach(i => { ws.getColumn(i).width = 16 })

  for (const p of papers) {
    const authors = p.authors
      ? p.authors.sort((a, b) => a.position - b.position).map(a => `${a.family_name}, ${a.given_name}`).join('; ')
      : ''
    const year = p.publication_date ? p.publication_date.substring(0, 4) : ''
    ws.addRow([
      p.title || '', authors, year, p.journal || '',
      p.doi || '', p.source_type || 'journal-article', p.read_status,
      p.rating || '', p.ai_category || '', p.notes || ''
    ])
  }

  await wb.xlsx.writeFile(savePath)
}
