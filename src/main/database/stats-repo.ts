import { getDatabase } from './connection'

export interface LibraryStats {
  total: number
  byReadStatus: Record<string, number>
  byCategory: Array<{ category: string; count: number }>
  byYear: Array<{ year: string; count: number }>
  topAuthors: Array<{ name: string; count: number }>
  topKeywords: Array<{ word: string; count: number }>
  importedThisMonth: number
  averageRating: number
}

export interface ProjectStats {
  paperCount: number
  columnCount: number
  completionPercent: number
}

export function getLibraryStats(): LibraryStats {
  const db = getDatabase()

  // Total papers
  const totalStmt = db.prepare('SELECT COUNT(*) as count FROM papers')
  totalStmt.step()
  const total = (totalStmt.getAsObject() as { count: number }).count
  totalStmt.free()

  // By read status
  const statusStmt = db.prepare('SELECT read_status, COUNT(*) as count FROM papers GROUP BY read_status')
  const byReadStatus: Record<string, number> = {}
  while (statusStmt.step()) {
    const row = statusStmt.getAsObject() as { read_status: string; count: number }
    byReadStatus[row.read_status] = row.count
  }
  statusStmt.free()

  // By AI category
  const catStmt = db.prepare(
    'SELECT ai_category, COUNT(*) as count FROM papers WHERE ai_category IS NOT NULL GROUP BY ai_category ORDER BY count DESC LIMIT 15'
  )
  const byCategory: Array<{ category: string; count: number }> = []
  while (catStmt.step()) {
    const row = catStmt.getAsObject() as { ai_category: string; count: number }
    byCategory.push({ category: row.ai_category, count: row.count })
  }
  catStmt.free()

  // By publication year
  const yearStmt = db.prepare(
    `SELECT SUBSTR(publication_date, 1, 4) as year, COUNT(*) as count
     FROM papers WHERE publication_date IS NOT NULL AND LENGTH(publication_date) >= 4
     GROUP BY year ORDER BY year ASC LIMIT 30`
  )
  const byYear: Array<{ year: string; count: number }> = []
  while (yearStmt.step()) {
    const row = yearStmt.getAsObject() as { year: string; count: number }
    byYear.push({ year: row.year, count: row.count })
  }
  yearStmt.free()

  // Top authors by paper count
  const authorStmt = db.prepare(
    'SELECT family_name, COUNT(*) as count FROM authors GROUP BY family_name ORDER BY count DESC LIMIT 10'
  )
  const topAuthors: Array<{ name: string; count: number }> = []
  while (authorStmt.step()) {
    const row = authorStmt.getAsObject() as { family_name: string; count: number }
    topAuthors.push({ name: row.family_name, count: row.count })
  }
  authorStmt.free()

  // Top AI keywords (aggregate from JSON arrays)
  const topKeywords: Array<{ word: string; count: number }> = []
  try {
    const kwStmt = db.prepare('SELECT ai_keywords FROM papers WHERE ai_keywords IS NOT NULL')
    const kwMap: Record<string, number> = {}
    while (kwStmt.step()) {
      const row = kwStmt.getAsObject() as { ai_keywords: string }
      try {
        const kws = JSON.parse(row.ai_keywords) as string[]
        for (const kw of kws) {
          const lower = kw.toLowerCase().trim()
          if (lower) kwMap[lower] = (kwMap[lower] || 0) + 1
        }
      } catch { /* ignore unparseable */ }
    }
    kwStmt.free()
    Object.entries(kwMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .forEach(([word, count]) => topKeywords.push({ word, count }))
  } catch { /* ai_keywords column may not exist yet */ }

  // Imported this month
  const monthStmt = db.prepare(
    `SELECT COUNT(*) as count FROM papers WHERE date_added >= strftime('%Y-%m-01', 'now')`
  )
  monthStmt.step()
  const importedThisMonth = (monthStmt.getAsObject() as { count: number }).count
  monthStmt.free()

  // Average rating
  const ratingStmt = db.prepare('SELECT AVG(rating) as avg FROM papers WHERE rating IS NOT NULL')
  ratingStmt.step()
  const avgRow = ratingStmt.getAsObject() as { avg: number | null }
  const averageRating = avgRow.avg ? Math.round(avgRow.avg * 10) / 10 : 0
  ratingStmt.free()

  return { total, byReadStatus, byCategory, byYear, topAuthors, topKeywords, importedThisMonth, averageRating }
}

export function getProjectStats(projectId: string): ProjectStats {
  const db = getDatabase()

  const paperStmt = db.prepare('SELECT COUNT(*) as count FROM project_papers WHERE project_id = ?')
  paperStmt.bind([projectId])
  paperStmt.step()
  const paperCount = (paperStmt.getAsObject() as { count: number }).count
  paperStmt.free()

  const colStmt = db.prepare('SELECT COUNT(*) as count FROM matrix_columns WHERE project_id = ?')
  colStmt.bind([projectId])
  colStmt.step()
  const columnCount = (colStmt.getAsObject() as { count: number }).count
  colStmt.free()

  let completionPercent = 0
  const totalCells = paperCount * columnCount
  if (totalCells > 0) {
    const filledStmt = db.prepare(
      `SELECT COUNT(*) as count FROM matrix_cells
       WHERE project_id = ? AND value IS NOT NULL AND value != ''`
    )
    filledStmt.bind([projectId])
    filledStmt.step()
    const filledCells = (filledStmt.getAsObject() as { count: number }).count
    filledStmt.free()
    completionPercent = Math.round((filledCells / totalCells) * 100)
  }

  return { paperCount, columnCount, completionPercent }
}
