import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface Tag {
  id: string
  name: string
  color?: string
  paper_count?: number
}

export function getAllTags(): Tag[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT t.*, COUNT(pt.paper_id) as paper_count
    FROM tags t
    LEFT JOIN paper_tags pt ON t.id = pt.tag_id
    GROUP BY t.id
    ORDER BY t.name
  `)
  const tags: Tag[] = []
  while (stmt.step()) {
    tags.push(stmt.getAsObject() as unknown as Tag)
  }
  stmt.free()
  return tags
}

export function createTag(name: string, color?: string): Tag {
  const db = getDatabase()
  const id = uuidv4()
  db.run('INSERT INTO tags (id, name, color) VALUES (?, ?, ?)', [id, name, color || null])
  saveDatabase()
  return { id, name, color }
}

export function addTagToPaper(paperId: string, tagId: string): void {
  const db = getDatabase()
  db.run('INSERT OR IGNORE INTO paper_tags (paper_id, tag_id) VALUES (?, ?)', [paperId, tagId])
  saveDatabase()
}

export function removeTagFromPaper(paperId: string, tagId: string): void {
  const db = getDatabase()
  db.run('DELETE FROM paper_tags WHERE paper_id = ? AND tag_id = ?', [paperId, tagId])
  saveDatabase()
}

export function getTagsForPaper(paperId: string): Tag[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT t.* FROM tags t
    INNER JOIN paper_tags pt ON t.id = pt.tag_id
    WHERE pt.paper_id = ?
    ORDER BY t.name
  `)
  stmt.bind([paperId])
  const tags: Tag[] = []
  while (stmt.step()) {
    tags.push(stmt.getAsObject() as unknown as Tag)
  }
  stmt.free()
  return tags
}

export function deleteTag(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM tags WHERE id = ?', [id])
  saveDatabase()
}
