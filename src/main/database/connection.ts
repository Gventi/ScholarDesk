import initSqlJs, { Database } from 'sql.js'
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'
import path from 'path'
import fs from 'fs'

let db: Database | null = null

// Versioned migrations — only migrations newer than current schema_version are run
const MIGRATIONS: Record<number, string[]> = {
  1: [
    // Initial schema
    `CREATE TABLE IF NOT EXISTS papers (
      id            TEXT PRIMARY KEY,
      file_path     TEXT NOT NULL,
      file_hash     TEXT NOT NULL,
      file_size     INTEGER NOT NULL,
      page_count    INTEGER,
      title         TEXT,
      abstract      TEXT,
      doi           TEXT UNIQUE,
      journal       TEXT,
      volume        TEXT,
      issue         TEXT,
      pages         TEXT,
      publisher     TEXT,
      publication_date TEXT,
      language      TEXT DEFAULT 'en',
      url           TEXT,
      summary       TEXT,
      ai_category   TEXT,
      notes         TEXT,
      rating        INTEGER CHECK(rating BETWEEN 1 AND 5),
      read_status   TEXT DEFAULT 'unread',
      favorite      INTEGER DEFAULT 0,
      date_added    TEXT NOT NULL DEFAULT (datetime('now')),
      date_modified TEXT NOT NULL DEFAULT (datetime('now')),
      date_read     TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS authors (
      id         TEXT PRIMARY KEY,
      paper_id   TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      given_name TEXT,
      family_name TEXT NOT NULL,
      suffix     TEXT,
      orcid      TEXT,
      position   INTEGER NOT NULL,
      UNIQUE(paper_id, position)
    )`,
    `CREATE TABLE IF NOT EXISTS collections (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      description TEXT,
      color       TEXT,
      icon        TEXT,
      parent_id   TEXT REFERENCES collections(id) ON DELETE CASCADE,
      sort_order  INTEGER DEFAULT 0,
      is_smart    INTEGER DEFAULT 0,
      smart_query TEXT,
      date_created TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS paper_collections (
      paper_id      TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      date_added    TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (paper_id, collection_id)
    )`,
    `CREATE TABLE IF NOT EXISTS tags (
      id    TEXT PRIMARY KEY,
      name  TEXT NOT NULL UNIQUE,
      color TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS paper_tags (
      paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      tag_id   TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (paper_id, tag_id)
    )`,
    `CREATE TABLE IF NOT EXISTS highlights (
      id         TEXT PRIMARY KEY,
      paper_id   TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      page       INTEGER NOT NULL,
      rects      TEXT NOT NULL,
      color      TEXT DEFAULT '#FFEB3B',
      note       TEXT,
      date_created TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_papers_doi ON papers(doi)`,
    `CREATE INDEX IF NOT EXISTS idx_papers_date_added ON papers(date_added)`,
    `CREATE INDEX IF NOT EXISTS idx_papers_title ON papers(title)`,
    `CREATE INDEX IF NOT EXISTS idx_papers_file_hash ON papers(file_hash)`,
    `CREATE INDEX IF NOT EXISTS idx_authors_paper ON authors(paper_id)`,
    `CREATE INDEX IF NOT EXISTS idx_authors_family ON authors(family_name)`,
    `CREATE INDEX IF NOT EXISTS idx_collections_parent ON collections(parent_id)`
  ],

  2: [
    // Full-text search table (plain table — sql.js lacks FTS5)
    `CREATE TABLE IF NOT EXISTS papers_fulltext (
      paper_id TEXT PRIMARY KEY REFERENCES papers(id) ON DELETE CASCADE,
      full_text TEXT
    )`
  ],

  3: [
    // Seed default Psychology collections
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-cognitive', 'Cognitive Psychology', 'Perception, memory, attention, language, problem solving', '#3B82F6', 1)`,
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-clinical', 'Clinical Psychology', 'Mental health, psychotherapy, assessment, disorders', '#EF4444', 2)`,
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-developmental', 'Developmental Psychology', 'Lifespan development, child psychology, aging', '#10B981', 3)`,
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-social', 'Social Psychology', 'Social cognition, attitudes, group behavior, identity', '#8B5CF6', 4)`,
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-neuroscience', 'Neuroscience', 'Brain, neural mechanisms, neuroimaging, neuropsychology', '#F59E0B', 5)`,
    `INSERT OR IGNORE INTO collections (id, name, description, color, sort_order) VALUES
      ('col-methods', 'Research Methods', 'Statistics, methodology, measurement, replication', '#6B7280', 6)`
  ],

  4: [
    // Projects system
    `CREATE TABLE IF NOT EXISTS project_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      default_columns TEXT,
      default_tags TEXT
    )`,
    `INSERT OR IGNORE INTO project_templates (id, name, description, default_columns, default_tags) VALUES
      ('tpl-litreview', 'Literature Review', 'Standard lit review matrix',
       '["Study Purpose","Sample/Participants","Methodology/Design","Key Findings","Limitations","Relevance to Project","Strength of Evidence","Theme Tags"]', '[]')`,
    `INSERT OR IGNORE INTO project_templates (id, name, description, default_columns, default_tags) VALUES
      ('tpl-annotbib', 'Annotated Bibliography', 'Summary and evaluation per source',
       '["Summary","Evaluation","Relevance","Key Quotes"]', '[]')`,
    `INSERT OR IGNORE INTO project_templates (id, name, description, default_columns, default_tags) VALUES
      ('tpl-sysreview', 'Systematic Review', 'PRISMA-style systematic review',
       '["Study Purpose","Sample Size","Methodology/Design","Intervention","Outcome Measures","Key Findings","Risk of Bias","Quality Rating"]', '[]')`,
    `INSERT OR IGNORE INTO project_templates (id, name, description, default_columns, default_tags) VALUES
      ('tpl-course', 'Course Assignment', 'General course paper workspace',
       '["Relevance to Topic","Key Arguments","Supporting Evidence","Notes"]', '[]')`,
    `CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      course TEXT,
      due_date TEXT,
      template_name TEXT,
      project_notes TEXT,
      is_archived INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      date_created TEXT NOT NULL DEFAULT (datetime('now')),
      date_modified TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS project_papers (
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      sort_order INTEGER DEFAULT 0,
      date_added TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (project_id, paper_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_project_papers_project ON project_papers(project_id)`,
    `CREATE INDEX IF NOT EXISTS idx_project_papers_paper ON project_papers(paper_id)`,
    `CREATE INDEX IF NOT EXISTS idx_projects_archived ON projects(is_archived)`
  ],

  5: [
    // Synthesis Matrix
    `CREATE TABLE IF NOT EXISTS matrix_columns (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      column_type TEXT NOT NULL DEFAULT 'text',
      description TEXT,
      ai_extraction_prompt TEXT,
      options TEXT,
      sort_order INTEGER DEFAULT 0,
      is_default INTEGER DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS matrix_cells (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      column_id TEXT NOT NULL REFERENCES matrix_columns(id) ON DELETE CASCADE,
      value TEXT,
      source_quote TEXT,
      source_page INTEGER,
      color TEXT,
      UNIQUE(project_id, paper_id, column_id)
    )`,
    `CREATE TABLE IF NOT EXISTS synthesis_reports (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT,
      date_created TEXT NOT NULL DEFAULT (datetime('now')),
      date_modified TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_matrix_columns_project ON matrix_columns(project_id)`,
    `CREATE INDEX IF NOT EXISTS idx_matrix_cells_project ON matrix_cells(project_id)`,
    `CREATE INDEX IF NOT EXISTS idx_matrix_cells_paper ON matrix_cells(paper_id)`,
    `CREATE INDEX IF NOT EXISTS idx_matrix_cells_column ON matrix_cells(column_id)`,
    `CREATE INDEX IF NOT EXISTS idx_synthesis_reports_project ON synthesis_reports(project_id)`
  ],

  6: [
    // Extended paper metadata for multi-source citation formatting
    `ALTER TABLE papers ADD COLUMN source_type TEXT DEFAULT 'journal-article'`,
    `ALTER TABLE papers ADD COLUMN edition TEXT`,
    `ALTER TABLE papers ADD COLUMN editors TEXT`,
    `ALTER TABLE papers ADD COLUMN book_title TEXT`,
    `ALTER TABLE papers ADD COLUMN conference_name TEXT`,
    `ALTER TABLE papers ADD COLUMN institution TEXT`,
    `ALTER TABLE papers ADD COLUMN access_date TEXT`
  ],

  7: [
    // AI-extracted keywords stored as JSON array
    `ALTER TABLE papers ADD COLUMN ai_keywords TEXT`
  ],

  8: [
    // Richer AI summary fields
    `ALTER TABLE papers ADD COLUMN ai_key_findings TEXT`,
    `ALTER TABLE papers ADD COLUMN ai_methodology TEXT`,
    `ALTER TABLE papers ADD COLUMN ai_limitations TEXT`
  ],

  9: [
    // Research focus for projects + analysis table
    `ALTER TABLE projects ADD COLUMN research_focus TEXT`,
    `CREATE TABLE IF NOT EXISTS project_analyses (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      study_design TEXT,
      sample_description TEXT,
      key_statistics TEXT,
      qualitative_findings TEXT,
      theoretical_framework TEXT,
      relevance_assessment TEXT,
      relevance_rating INTEGER CHECK(relevance_rating BETWEEN 1 AND 5),
      is_extracted INTEGER DEFAULT 0,
      date_extracted TEXT,
      UNIQUE(project_id, paper_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_analyses_project ON project_analyses(project_id)`
  ]
}

export function getDataDir(): string {
  const dataDir = path.join(app.getPath('userData'), 'scholardesk-data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
  return dataDir
}

export function getPdfsDir(): string {
  const pdfsDir = path.join(getDataDir(), 'pdfs')
  if (!fs.existsSync(pdfsDir)) {
    fs.mkdirSync(pdfsDir, { recursive: true })
  }
  return pdfsDir
}

function getDbPath(): string {
  return path.join(getDataDir(), 'scholardesk.db')
}

function getSchemaVersion(): number {
  try {
    const stmt = db!.prepare("SELECT value FROM app_settings WHERE key = 'schema_version'")
    if (stmt.step()) {
      const row = stmt.getAsObject() as { value: string }
      stmt.free()
      return parseInt(row.value, 10) || 0
    }
    stmt.free()
  } catch {
    // app_settings table may not exist yet
  }
  return 0
}

function setSchemaVersion(version: number): void {
  db!.run(
    `INSERT OR REPLACE INTO app_settings (key, value) VALUES ('schema_version', ?)`,
    [String(version)]
  )
}

export async function initDatabase(): Promise<Database> {
  if (db) return db

  const SQL = await initSqlJs({
    locateFile: () =>
      is.dev
        ? path.join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm')
        : path.join(process.resourcesPath, 'sql-wasm.wasm')
  })
  const dbPath = getDbPath()

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON;')

  // Run versioned migrations
  const currentVersion = getSchemaVersion()
  const versions = Object.keys(MIGRATIONS).map(Number).sort((a, b) => a - b)

  for (const version of versions) {
    if (version <= currentVersion) continue

    const statements = MIGRATIONS[version]
    for (const stmt of statements) {
      try {
        db.run(stmt)
      } catch (err) {
        // Tolerate "duplicate column" and "table already exists" errors for idempotency
        const msg = err instanceof Error ? err.message : ''
        if (!msg.includes('already exists') && !msg.includes('duplicate column')) {
          console.error(`Migration ${version} error:`, msg)
        }
      }
    }

    setSchemaVersion(version)
  }

  saveDatabase()
  return db
}

export function getDatabase(): Database {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.')
  return db
}

export function saveDatabase(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(getDbPath(), buffer)
}

export function closeDatabase(): void {
  if (db) {
    saveDatabase()
    db.close()
    db = null
  }
}
