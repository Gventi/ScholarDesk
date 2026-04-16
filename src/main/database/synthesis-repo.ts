import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface SynthesisReport {
  id: string
  project_id: string
  title: string
  content?: string
  date_created: string
  date_modified: string
}

export function getReportsForProject(projectId: string): SynthesisReport[] {
  const db = getDatabase()
  const stmt = db.prepare(
    'SELECT * FROM synthesis_reports WHERE project_id = ? ORDER BY date_modified DESC'
  )
  stmt.bind([projectId])
  const reports: SynthesisReport[] = []
  while (stmt.step()) {
    reports.push(stmt.getAsObject() as unknown as SynthesisReport)
  }
  stmt.free()
  return reports
}

export function getReportById(id: string): SynthesisReport | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM synthesis_reports WHERE id = ?')
  stmt.bind([id])
  if (!stmt.step()) { stmt.free(); return null }
  const report = stmt.getAsObject() as unknown as SynthesisReport
  stmt.free()
  return report
}

export function createReport(projectId: string, title: string, content: string): SynthesisReport {
  const db = getDatabase()
  const id = uuidv4()
  db.run(
    `INSERT INTO synthesis_reports (id, project_id, title, content)
     VALUES (?, ?, ?, ?)`,
    [id, projectId, title, content]
  )
  saveDatabase()
  return getReportById(id)!
}

export function updateReport(id: string, data: { title?: string; content?: string }): SynthesisReport | null {
  const db = getDatabase()
  const fields: string[] = []
  const values: unknown[] = []
  if ('title' in data) { fields.push('title = ?'); values.push(data.title) }
  if ('content' in data) { fields.push('content = ?'); values.push(data.content) }
  if (fields.length === 0) return getReportById(id)
  fields.push("date_modified = datetime('now')")
  values.push(id)
  db.run(`UPDATE synthesis_reports SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return getReportById(id)
}

export function deleteReport(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM synthesis_reports WHERE id = ?', [id])
  saveDatabase()
}
