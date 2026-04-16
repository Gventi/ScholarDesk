import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'
import { Paper, getAuthorsForPaper } from './papers-repo'

export interface Project {
  id: string
  name: string
  description?: string
  course?: string
  due_date?: string
  template_name?: string
  research_focus?: string
  project_notes?: string
  is_archived: number
  sort_order: number
  date_created: string
  date_modified: string
  paper_count?: number
}

export function getAllProjects(includeArchived = false): Project[] {
  const db = getDatabase()
  const query = includeArchived
    ? `SELECT p.*, COUNT(pp.paper_id) as paper_count
       FROM projects p LEFT JOIN project_papers pp ON p.id = pp.project_id
       GROUP BY p.id ORDER BY p.is_archived, p.sort_order, p.date_created DESC`
    : `SELECT p.*, COUNT(pp.paper_id) as paper_count
       FROM projects p LEFT JOIN project_papers pp ON p.id = pp.project_id
       WHERE p.is_archived = 0
       GROUP BY p.id ORDER BY p.sort_order, p.date_created DESC`
  const stmt = db.prepare(query)
  const projects: Project[] = []
  while (stmt.step()) {
    projects.push(stmt.getAsObject() as unknown as Project)
  }
  stmt.free()
  return projects
}

export function getProjectById(id: string): Project | null {
  const db = getDatabase()
  const stmt = db.prepare(
    `SELECT p.*, COUNT(pp.paper_id) as paper_count
     FROM projects p LEFT JOIN project_papers pp ON p.id = pp.project_id
     WHERE p.id = ? GROUP BY p.id`
  )
  stmt.bind([id])
  if (!stmt.step()) { stmt.free(); return null }
  const project = stmt.getAsObject() as unknown as Project
  stmt.free()
  return project
}

export function createProject(data: {
  name: string
  description?: string
  course?: string
  due_date?: string
  template_name?: string
  research_focus?: string
}): Project {
  const db = getDatabase()
  const id = uuidv4()
  db.run(
    `INSERT INTO projects (id, name, description, course, due_date, template_name, research_focus)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, data.name, data.description || null, data.course || null,
     data.due_date || null, data.template_name || null, data.research_focus || null]
  )
  saveDatabase()
  return getProjectById(id)!
}

export function updateProject(id: string, data: Partial<Project>): Project | null {
  const db = getDatabase()
  const fields: string[] = []
  const values: unknown[] = []
  const allowed = ['name', 'description', 'course', 'due_date', 'project_notes', 'sort_order', 'research_focus']
  for (const field of allowed) {
    if (field in data) {
      fields.push(`${field} = ?`)
      values.push((data as Record<string, unknown>)[field])
    }
  }
  if (fields.length === 0) return getProjectById(id)
  fields.push("date_modified = datetime('now')")
  values.push(id)
  db.run(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return getProjectById(id)
}

export function deleteProject(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM projects WHERE id = ?', [id])
  saveDatabase()
}

export function archiveProject(id: string): void {
  const db = getDatabase()
  db.run("UPDATE projects SET is_archived = 1, date_modified = datetime('now') WHERE id = ?", [id])
  saveDatabase()
}

export function unarchiveProject(id: string): void {
  const db = getDatabase()
  db.run("UPDATE projects SET is_archived = 0, date_modified = datetime('now') WHERE id = ?", [id])
  saveDatabase()
}

export function addPapersToProject(projectId: string, paperIds: string[]): void {
  const db = getDatabase()
  for (const paperId of paperIds) {
    db.run(
      `INSERT OR IGNORE INTO project_papers (project_id, paper_id) VALUES (?, ?)`,
      [projectId, paperId]
    )
  }
  saveDatabase()
}

export function removePapersFromProject(projectId: string, paperIds: string[]): void {
  const db = getDatabase()
  for (const paperId of paperIds) {
    db.run(
      `DELETE FROM project_papers WHERE project_id = ? AND paper_id = ?`,
      [projectId, paperId]
    )
  }
  saveDatabase()
}

export function getPapersForProject(projectId: string): Paper[] {
  const db = getDatabase()
  const stmt = db.prepare(
    `SELECT p.* FROM papers p
     INNER JOIN project_papers pp ON p.id = pp.paper_id
     WHERE pp.project_id = ?
     ORDER BY pp.sort_order, pp.date_added DESC`
  )
  stmt.bind([projectId])
  const papers: Paper[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject() as unknown as Paper
    row.authors = getAuthorsForPaper(row.id)
    papers.push(row)
  }
  stmt.free()
  return papers
}

export function getProjectsForPaper(paperId: string): Project[] {
  const db = getDatabase()
  const stmt = db.prepare(
    `SELECT p.* FROM projects p
     INNER JOIN project_papers pp ON p.id = pp.project_id
     WHERE pp.paper_id = ?
     ORDER BY p.name`
  )
  stmt.bind([paperId])
  const projects: Project[] = []
  while (stmt.step()) {
    projects.push(stmt.getAsObject() as unknown as Project)
  }
  stmt.free()
  return projects
}

export function updateProjectNotes(projectId: string, notes: string): void {
  const db = getDatabase()
  db.run(
    "UPDATE projects SET project_notes = ?, date_modified = datetime('now') WHERE id = ?",
    [notes, projectId]
  )
  saveDatabase()
}
