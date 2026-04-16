import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface MatrixColumn {
  id: string
  project_id: string
  name: string
  column_type: string
  description?: string
  ai_extraction_prompt?: string
  options?: string  // JSON string for dropdown/multi_select
  sort_order: number
  is_default: number
}

export interface MatrixCell {
  id: string
  project_id: string
  paper_id: string
  column_id: string
  value?: string
  source_quote?: string
  source_page?: number
  color?: string
}

export interface MatrixRow {
  paper_id: string
  paper_title: string
  paper_authors: string
  paper_year: string
  cells: Record<string, MatrixCell>
}

export interface MatrixData {
  columns: MatrixColumn[]
  rows: MatrixRow[]
}

export function getColumnsForProject(projectId: string): MatrixColumn[] {
  const db = getDatabase()
  const stmt = db.prepare(
    'SELECT * FROM matrix_columns WHERE project_id = ? ORDER BY sort_order, rowid'
  )
  stmt.bind([projectId])
  const columns: MatrixColumn[] = []
  while (stmt.step()) {
    columns.push(stmt.getAsObject() as unknown as MatrixColumn)
  }
  stmt.free()
  return columns
}

export function createColumn(projectId: string, data: {
  name: string
  column_type?: string
  description?: string
  ai_extraction_prompt?: string
  options?: string
}): MatrixColumn {
  const db = getDatabase()
  const id = uuidv4()

  // Get next sort order
  const countStmt = db.prepare(
    'SELECT MAX(sort_order) as max_order FROM matrix_columns WHERE project_id = ?'
  )
  countStmt.bind([projectId])
  let sortOrder = 0
  if (countStmt.step()) {
    const row = countStmt.getAsObject() as { max_order: number | null }
    sortOrder = (row.max_order ?? -1) + 1
  }
  countStmt.free()

  db.run(
    `INSERT INTO matrix_columns (id, project_id, name, column_type, description, ai_extraction_prompt, options, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, projectId, data.name, data.column_type || 'text',
     data.description || null, data.ai_extraction_prompt || null,
     data.options || null, sortOrder]
  )
  saveDatabase()

  return {
    id, project_id: projectId, name: data.name,
    column_type: data.column_type || 'text',
    description: data.description,
    ai_extraction_prompt: data.ai_extraction_prompt,
    options: data.options,
    sort_order: sortOrder,
    is_default: 0
  }
}

export function updateColumn(id: string, data: Partial<MatrixColumn>): MatrixColumn | null {
  const db = getDatabase()
  const fields: string[] = []
  const values: unknown[] = []
  const allowed = ['name', 'column_type', 'description', 'ai_extraction_prompt', 'options', 'sort_order']
  for (const field of allowed) {
    if (field in data) {
      fields.push(`${field} = ?`)
      values.push((data as Record<string, unknown>)[field])
    }
  }
  if (fields.length === 0) return null
  values.push(id)
  db.run(`UPDATE matrix_columns SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()

  const stmt = db.prepare('SELECT * FROM matrix_columns WHERE id = ?')
  stmt.bind([id])
  if (!stmt.step()) { stmt.free(); return null }
  const col = stmt.getAsObject() as unknown as MatrixColumn
  stmt.free()
  return col
}

export function deleteColumn(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM matrix_cells WHERE column_id = ?', [id])
  db.run('DELETE FROM matrix_columns WHERE id = ?', [id])
  saveDatabase()
}

export function reorderColumns(projectId: string, columnIds: string[]): void {
  const db = getDatabase()
  for (let i = 0; i < columnIds.length; i++) {
    db.run(
      'UPDATE matrix_columns SET sort_order = ? WHERE id = ? AND project_id = ?',
      [i, columnIds[i], projectId]
    )
  }
  saveDatabase()
}

export function getMatrixData(projectId: string): MatrixData {
  const db = getDatabase()
  const columns = getColumnsForProject(projectId)

  // Get all papers in this project with basic info
  const paperStmt = db.prepare(
    `SELECT p.id, p.title, p.publication_date,
            GROUP_CONCAT(a.family_name, ', ') as author_names
     FROM papers p
     INNER JOIN project_papers pp ON p.id = pp.paper_id
     LEFT JOIN authors a ON p.id = a.paper_id
     WHERE pp.project_id = ?
     GROUP BY p.id
     ORDER BY pp.sort_order, pp.date_added DESC`
  )
  paperStmt.bind([projectId])

  const papers: { id: string; title: string; authors: string; year: string }[] = []
  while (paperStmt.step()) {
    const row = paperStmt.getAsObject() as {
      id: string; title: string; publication_date: string; author_names: string
    }
    const year = row.publication_date ? row.publication_date.substring(0, 4) : ''
    papers.push({
      id: row.id,
      title: row.title || 'Untitled',
      authors: row.author_names || '',
      year
    })
  }
  paperStmt.free()

  // Get all cells for this project
  const cellStmt = db.prepare(
    'SELECT * FROM matrix_cells WHERE project_id = ?'
  )
  cellStmt.bind([projectId])
  const cellMap: Record<string, Record<string, MatrixCell>> = {}
  while (cellStmt.step()) {
    const cell = cellStmt.getAsObject() as unknown as MatrixCell
    if (!cellMap[cell.paper_id]) cellMap[cell.paper_id] = {}
    cellMap[cell.paper_id][cell.column_id] = cell
  }
  cellStmt.free()

  const rows: MatrixRow[] = papers.map(p => ({
    paper_id: p.id,
    paper_title: p.title,
    paper_authors: p.authors,
    paper_year: p.year,
    cells: cellMap[p.id] || {}
  }))

  return { columns, rows }
}

export function upsertCell(
  projectId: string, paperId: string, columnId: string,
  data: { value?: string; source_quote?: string; source_page?: number; color?: string }
): MatrixCell {
  const db = getDatabase()

  // Check if cell exists
  const checkStmt = db.prepare(
    'SELECT id FROM matrix_cells WHERE project_id = ? AND paper_id = ? AND column_id = ?'
  )
  checkStmt.bind([projectId, paperId, columnId])
  const exists = checkStmt.step()
  let cellId: string

  if (exists) {
    const row = checkStmt.getAsObject() as { id: string }
    cellId = row.id
    checkStmt.free()

    const fields: string[] = []
    const values: unknown[] = []
    if ('value' in data) { fields.push('value = ?'); values.push(data.value ?? null) }
    if ('source_quote' in data) { fields.push('source_quote = ?'); values.push(data.source_quote ?? null) }
    if ('source_page' in data) { fields.push('source_page = ?'); values.push(data.source_page ?? null) }
    if ('color' in data) { fields.push('color = ?'); values.push(data.color ?? null) }

    if (fields.length > 0) {
      values.push(cellId)
      db.run(`UPDATE matrix_cells SET ${fields.join(', ')} WHERE id = ?`, values)
    }
  } else {
    checkStmt.free()
    cellId = uuidv4()
    db.run(
      `INSERT INTO matrix_cells (id, project_id, paper_id, column_id, value, source_quote, source_page, color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [cellId, projectId, paperId, columnId,
       data.value ?? null, data.source_quote ?? null,
       data.source_page ?? null, data.color ?? null]
    )
  }
  saveDatabase()

  return {
    id: cellId, project_id: projectId, paper_id: paperId, column_id: columnId,
    value: data.value, source_quote: data.source_quote,
    source_page: data.source_page, color: data.color
  }
}

export function getCompletionStats(projectId: string): {
  totalCells: number
  filledCells: number
  byColumn: Record<string, { total: number; filled: number }>
  byPaper: Record<string, { total: number; filled: number }>
} {
  const db = getDatabase()
  const columns = getColumnsForProject(projectId)

  // Count papers in project
  const paperCountStmt = db.prepare(
    'SELECT COUNT(*) as cnt FROM project_papers WHERE project_id = ?'
  )
  paperCountStmt.bind([projectId])
  paperCountStmt.step()
  const paperCount = (paperCountStmt.getAsObject() as { cnt: number }).cnt
  paperCountStmt.free()

  const totalCells = columns.length * paperCount

  // Count filled cells
  const filledStmt = db.prepare(
    "SELECT COUNT(*) as cnt FROM matrix_cells WHERE project_id = ? AND value IS NOT NULL AND value != ''"
  )
  filledStmt.bind([projectId])
  filledStmt.step()
  const filledCells = (filledStmt.getAsObject() as { cnt: number }).cnt
  filledStmt.free()

  // Per-column stats
  const byColumn: Record<string, { total: number; filled: number }> = {}
  for (const col of columns) {
    const colStmt = db.prepare(
      "SELECT COUNT(*) as cnt FROM matrix_cells WHERE column_id = ? AND project_id = ? AND value IS NOT NULL AND value != ''"
    )
    colStmt.bind([col.id, projectId])
    colStmt.step()
    const filled = (colStmt.getAsObject() as { cnt: number }).cnt
    colStmt.free()
    byColumn[col.id] = { total: paperCount, filled }
  }

  // Per-paper stats
  const byPaper: Record<string, { total: number; filled: number }> = {}
  const paperStmt = db.prepare(
    'SELECT paper_id FROM project_papers WHERE project_id = ?'
  )
  paperStmt.bind([projectId])
  while (paperStmt.step()) {
    const row = paperStmt.getAsObject() as { paper_id: string }
    const pStmt = db.prepare(
      "SELECT COUNT(*) as cnt FROM matrix_cells WHERE paper_id = ? AND project_id = ? AND value IS NOT NULL AND value != ''"
    )
    pStmt.bind([row.paper_id, projectId])
    pStmt.step()
    const filled = (pStmt.getAsObject() as { cnt: number }).cnt
    pStmt.free()
    byPaper[row.paper_id] = { total: columns.length, filled }
  }
  paperStmt.free()

  return { totalCells, filledCells, byColumn, byPaper }
}

export function initializeDefaultColumns(projectId: string, templateColumns: string[]): void {
  const db = getDatabase()
  for (let i = 0; i < templateColumns.length; i++) {
    const id = uuidv4()
    db.run(
      `INSERT INTO matrix_columns (id, project_id, name, column_type, sort_order, is_default)
       VALUES (?, ?, ?, 'text', ?, 1)`,
      [id, projectId, templateColumns[i], i]
    )
  }
  saveDatabase()
}
