import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface PaperAnalysis {
  id: string
  project_id: string
  paper_id: string
  study_design?: string
  sample_description?: string
  key_statistics?: string
  qualitative_findings?: string
  theoretical_framework?: string
  relevance_assessment?: string
  relevance_rating?: number
  is_extracted: number
  date_extracted?: string
  // Joined from papers
  paper_title?: string
  paper_authors?: string
  publication_date?: string
}

export function getAnalyses(projectId: string): PaperAnalysis[] {
  const db = getDatabase()
  const stmt = db.prepare(
    `SELECT pa.*, p.title as paper_title, p.publication_date,
       GROUP_CONCAT(a.family_name, ', ') as paper_authors
     FROM project_analyses pa
     JOIN papers p ON pa.paper_id = p.id
     LEFT JOIN authors a ON a.paper_id = p.id
     WHERE pa.project_id = ?
     GROUP BY pa.id
     ORDER BY pa.date_extracted DESC`
  )
  stmt.bind([projectId])
  const results: PaperAnalysis[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as PaperAnalysis)
  }
  stmt.free()
  return results
}

export function getAnalysis(projectId: string, paperId: string): PaperAnalysis | null {
  const db = getDatabase()
  const stmt = db.prepare(
    `SELECT * FROM project_analyses WHERE project_id = ? AND paper_id = ?`
  )
  stmt.bind([projectId, paperId])
  if (!stmt.step()) { stmt.free(); return null }
  const result = stmt.getAsObject() as unknown as PaperAnalysis
  stmt.free()
  return result
}

export function upsertAnalysis(
  projectId: string,
  paperId: string,
  data: Partial<PaperAnalysis>
): PaperAnalysis {
  const db = getDatabase()
  const existing = getAnalysis(projectId, paperId)

  if (existing) {
    const fields: string[] = []
    const values: unknown[] = []
    const allowed = [
      'study_design', 'sample_description', 'key_statistics',
      'qualitative_findings', 'theoretical_framework',
      'relevance_assessment', 'relevance_rating', 'is_extracted', 'date_extracted'
    ]
    for (const field of allowed) {
      if (field in data) {
        fields.push(`${field} = ?`)
        values.push((data as Record<string, unknown>)[field])
      }
    }
    if (fields.length > 0) {
      values.push(existing.id)
      db.run(`UPDATE project_analyses SET ${fields.join(', ')} WHERE id = ?`, values)
    }
    saveDatabase()
    return getAnalysis(projectId, paperId)!
  }

  const id = uuidv4()
  db.run(
    `INSERT INTO project_analyses (id, project_id, paper_id, study_design, sample_description,
     key_statistics, qualitative_findings, theoretical_framework, relevance_assessment,
     relevance_rating, is_extracted, date_extracted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, projectId, paperId,
      data.study_design || null,
      data.sample_description || null,
      data.key_statistics || null,
      data.qualitative_findings || null,
      data.theoretical_framework || null,
      data.relevance_assessment || null,
      data.relevance_rating || null,
      data.is_extracted ?? 0,
      data.date_extracted || null
    ]
  )
  saveDatabase()
  return getAnalysis(projectId, paperId)!
}

export function deleteAnalyses(projectId: string): void {
  const db = getDatabase()
  db.run('DELETE FROM project_analyses WHERE project_id = ?', [projectId])
  saveDatabase()
}
