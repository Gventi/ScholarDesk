import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface Collection {
  id: string
  name: string
  description?: string
  color?: string
  icon?: string
  parent_id?: string
  sort_order: number
  is_smart: number
  smart_query?: string
  date_created: string
  paper_count?: number
}

export function getAllCollections(): Collection[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT c.*, COUNT(pc.paper_id) as paper_count
    FROM collections c
    LEFT JOIN paper_collections pc ON c.id = pc.collection_id
    GROUP BY c.id
    ORDER BY c.sort_order, c.name
  `)
  const collections: Collection[] = []
  while (stmt.step()) {
    collections.push(stmt.getAsObject() as unknown as Collection)
  }
  stmt.free()
  return collections
}

export function createCollection(data: {
  name: string
  description?: string
  color?: string
  parent_id?: string
}): Collection {
  const db = getDatabase()
  const id = uuidv4()
  db.run(
    `INSERT INTO collections (id, name, description, color, parent_id)
     VALUES (?, ?, ?, ?, ?)`,
    [id, data.name, data.description || null, data.color || null, data.parent_id || null]
  )
  saveDatabase()

  const stmt = db.prepare('SELECT * FROM collections WHERE id = ?')
  stmt.bind([id])
  stmt.step()
  const collection = stmt.getAsObject() as unknown as Collection
  stmt.free()
  return collection
}

export function addPapersToCollection(collectionId: string, paperIds: string[]): void {
  const db = getDatabase()
  for (const paperId of paperIds) {
    db.run(
      `INSERT OR IGNORE INTO paper_collections (paper_id, collection_id) VALUES (?, ?)`,
      [paperId, collectionId]
    )
  }
  saveDatabase()
}

export function removePapersFromCollection(collectionId: string, paperIds: string[]): void {
  const db = getDatabase()
  for (const paperId of paperIds) {
    db.run(
      `DELETE FROM paper_collections WHERE paper_id = ? AND collection_id = ?`,
      [paperId, collectionId]
    )
  }
  saveDatabase()
}

export function deleteCollection(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM collections WHERE id = ?', [id])
  saveDatabase()
}
