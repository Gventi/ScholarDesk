import { getDatabase, saveDatabase } from './connection'
import { v4 as uuidv4 } from 'uuid'

export interface Author {
  id: string
  paper_id: string
  given_name: string
  family_name: string
  suffix?: string
  orcid?: string
  position: number
}

export interface Paper {
  id: string
  file_path: string
  file_hash: string
  file_size: number
  page_count?: number
  title?: string
  abstract?: string
  doi?: string
  journal?: string
  volume?: string
  issue?: string
  pages?: string
  publisher?: string
  publication_date?: string
  language: string
  url?: string
  summary?: string
  ai_category?: string
  ai_keywords?: string
  notes?: string
  rating?: number
  read_status: 'unread' | 'reading' | 'read'
  favorite: number
  source_type?: string
  edition?: string
  editors?: string
  book_title?: string
  conference_name?: string
  institution?: string
  access_date?: string
  date_added: string
  date_modified: string
  date_read?: string
  authors?: Author[]
}

export interface PaperFilter {
  search?: string
  collection_id?: string
  tag_ids?: string[]
  read_status?: string
  favorite?: boolean
  rating_min?: number
  year_from?: string
  year_to?: string
}

export function getAllPapers(filter?: PaperFilter): Paper[] {
  const db = getDatabase()
  let query = 'SELECT * FROM papers'
  const conditions: string[] = []
  const params: unknown[] = []

  if (filter?.collection_id) {
    query = `SELECT p.* FROM papers p
      INNER JOIN paper_collections pc ON p.id = pc.paper_id
      WHERE pc.collection_id = ?`
    params.push(filter.collection_id)
  }

  if (filter?.read_status) {
    conditions.push('read_status = ?')
    params.push(filter.read_status)
  }
  if (filter?.favorite) {
    conditions.push('favorite = 1')
  }
  if (filter?.rating_min) {
    conditions.push('rating >= ?')
    params.push(filter.rating_min)
  }

  if (conditions.length > 0) {
    const joiner = query.includes('WHERE') ? ' AND ' : ' WHERE '
    query += joiner + conditions.join(' AND ')
  }

  query += ' ORDER BY date_added DESC'

  const stmt = db.prepare(query)
  if (params.length > 0) stmt.bind(params)

  const papers: Paper[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject() as unknown as Paper
    row.authors = getAuthorsForPaper(row.id)
    papers.push(row)
  }
  stmt.free()
  return papers
}

export function getPaperById(id: string): Paper | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM papers WHERE id = ?')
  stmt.bind([id])
  if (!stmt.step()) {
    stmt.free()
    return null
  }
  const paper = stmt.getAsObject() as unknown as Paper
  stmt.free()
  paper.authors = getAuthorsForPaper(paper.id)
  return paper
}

export function getAuthorsForPaper(paperId: string): Author[] {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM authors WHERE paper_id = ? ORDER BY position')
  stmt.bind([paperId])
  const authors: Author[] = []
  while (stmt.step()) {
    authors.push(stmt.getAsObject() as unknown as Author)
  }
  stmt.free()
  return authors
}

export function insertPaper(
  paper: Omit<Paper, 'id' | 'date_added' | 'date_modified' | 'authors'>,
  authors?: Omit<Author, 'id' | 'paper_id'>[]
): Paper {
  const db = getDatabase()
  const id = uuidv4()

  db.run(
    `INSERT INTO papers (id, file_path, file_hash, file_size, page_count, title, abstract, doi,
     journal, volume, issue, pages, publisher, publication_date, language, url, summary, ai_category,
     read_status, favorite)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unread', 0)`,
    [
      id,
      paper.file_path,
      paper.file_hash,
      paper.file_size,
      paper.page_count || null,
      paper.title || null,
      paper.abstract || null,
      paper.doi || null,
      paper.journal || null,
      paper.volume || null,
      paper.issue || null,
      paper.pages || null,
      paper.publisher || null,
      paper.publication_date || null,
      paper.language || 'en',
      paper.url || null,
      paper.summary || null,
      paper.ai_category || null
    ]
  )

  if (authors && authors.length > 0) {
    for (const author of authors) {
      const authorId = uuidv4()
      db.run(
        `INSERT INTO authors (id, paper_id, given_name, family_name, suffix, orcid, position)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          authorId,
          id,
          author.given_name || null,
          author.family_name,
          author.suffix || null,
          author.orcid || null,
          author.position
        ]
      )
    }
  }

  saveDatabase()
  return getPaperById(id)!
}

export function updatePaper(id: string, data: Partial<Paper>): Paper | null {
  const db = getDatabase()
  const fields: string[] = []
  const values: unknown[] = []

  const allowedFields = [
    'title', 'abstract', 'doi', 'journal', 'volume', 'issue', 'pages',
    'publisher', 'publication_date', 'url', 'summary', 'ai_category', 'ai_keywords',
    'notes', 'rating', 'read_status', 'favorite', 'date_read',
    'source_type', 'edition', 'editors', 'book_title', 'conference_name', 'institution', 'access_date',
    'ai_key_findings', 'ai_methodology', 'ai_limitations'
  ]

  for (const field of allowedFields) {
    if (field in data) {
      fields.push(`${field} = ?`)
      values.push((data as Record<string, unknown>)[field])
    }
  }

  if (fields.length === 0) return getPaperById(id)

  fields.push("date_modified = datetime('now')")
  values.push(id)

  db.run(`UPDATE papers SET ${fields.join(', ')} WHERE id = ?`, values)
  saveDatabase()
  return getPaperById(id)
}

export function deletePapers(ids: string[]): void {
  const db = getDatabase()
  for (const id of ids) {
    db.run('DELETE FROM papers WHERE id = ?', [id])
  }
  saveDatabase()
}

export function checkDuplicate(fileHash: string, doi?: string): Paper | null {
  const db = getDatabase()

  // Check by hash first
  let stmt = db.prepare('SELECT * FROM papers WHERE file_hash = ?')
  stmt.bind([fileHash])
  if (stmt.step()) {
    const paper = stmt.getAsObject() as unknown as Paper
    stmt.free()
    return paper
  }
  stmt.free()

  // Check by DOI
  if (doi) {
    stmt = db.prepare('SELECT * FROM papers WHERE doi = ?')
    stmt.bind([doi])
    if (stmt.step()) {
      const paper = stmt.getAsObject() as unknown as Paper
      stmt.free()
      return paper
    }
    stmt.free()
  }

  return null
}

export function searchPapers(query: string): Paper[] {
  const db = getDatabase()
  const likeQuery = `%${query}%`

  // Search across title, abstract, authors, and stored full text
  const stmt = db.prepare(
    `SELECT DISTINCT p.* FROM papers p
     LEFT JOIN authors a ON p.id = a.paper_id
     LEFT JOIN papers_fulltext ft ON p.id = ft.paper_id
     WHERE p.title LIKE ?
        OR p.abstract LIKE ?
        OR p.notes LIKE ?
        OR p.journal LIKE ?
        OR a.family_name LIKE ?
        OR a.given_name LIKE ?
        OR ft.full_text LIKE ?
     ORDER BY p.date_added DESC`
  )
  stmt.bind([likeQuery, likeQuery, likeQuery, likeQuery, likeQuery, likeQuery, likeQuery])
  const papers: Paper[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject() as unknown as Paper
    row.authors = getAuthorsForPaper(row.id)
    papers.push(row)
  }
  stmt.free()
  return papers
}

export function getFullText(paperId: string): string {
  const db = getDatabase()
  const stmt = db.prepare('SELECT full_text FROM papers_fulltext WHERE paper_id = ?')
  stmt.bind([paperId])
  if (!stmt.step()) { stmt.free(); return '' }
  const row = stmt.getAsObject() as { full_text: string }
  stmt.free()
  return row.full_text || ''
}

export function indexPaperForSearch(paperId: string, fullText: string): void {
  const db = getDatabase()
  db.run('DELETE FROM papers_fulltext WHERE paper_id = ?', [paperId])
  db.run(
    `INSERT INTO papers_fulltext (paper_id, full_text) VALUES (?, ?)`,
    [paperId, fullText]
  )
  saveDatabase()
}

export function getPaperCount(): number {
  const db = getDatabase()
  const stmt = db.prepare('SELECT COUNT(*) as count FROM papers')
  stmt.step()
  const result = stmt.getAsObject() as { count: number }
  stmt.free()
  return result.count
}
