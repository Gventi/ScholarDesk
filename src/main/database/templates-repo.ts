import { getDatabase } from './connection'

export interface ProjectTemplate {
  id: string
  name: string
  description?: string
  default_columns: string  // JSON string
  default_tags: string     // JSON string
}

export function getAllTemplates(): ProjectTemplate[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM project_templates ORDER BY name')
  const templates: ProjectTemplate[] = []
  while (stmt.step()) {
    templates.push(stmt.getAsObject() as unknown as ProjectTemplate)
  }
  stmt.free()
  return templates
}

export function getTemplateById(id: string): ProjectTemplate | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM project_templates WHERE id = ?')
  stmt.bind([id])
  if (!stmt.step()) { stmt.free(); return null }
  const template = stmt.getAsObject() as unknown as ProjectTemplate
  stmt.free()
  return template
}

export function getTemplateColumns(templateName: string): string[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT default_columns FROM project_templates WHERE name = ?')
  stmt.bind([templateName])
  if (!stmt.step()) { stmt.free(); return [] }
  const row = stmt.getAsObject() as { default_columns: string }
  stmt.free()
  try {
    return JSON.parse(row.default_columns)
  } catch {
    return []
  }
}
