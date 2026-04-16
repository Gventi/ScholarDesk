import { ipcMain, dialog, BrowserWindow, clipboard, safeStorage } from 'electron'
import { getAllPapers, getPaperById, updatePaper, deletePapers, searchPapers, getPaperCount } from './database/papers-repo'
import { getAllCollections, createCollection, addPapersToCollection, removePapersFromCollection, deleteCollection } from './database/collections-repo'
import { getAllTags, createTag, addTagToPaper, removeTagFromPaper, getTagsForPaper, deleteTag } from './database/tags-repo'
import { getDatabase, saveDatabase } from './database/connection'
import { formatAPA7, formatAPA7Html } from './citations/apa7-formatter'
import { importMultiplePdfs } from './services/import-service'
import { initAI, isAIConfigured, summarizePaper } from './ai/summarizer'
import { getPdfsDir } from './database/connection'
import path from 'path'

export function registerIpcHandlers(): void {
  // ---- Papers ----
  ipcMain.handle('papers:getAll', (_event, filter) => {
    return getAllPapers(filter)
  })

  ipcMain.handle('papers:getById', (_event, id: string) => {
    return getPaperById(id)
  })

  ipcMain.handle('papers:update', (_event, id: string, data) => {
    return updatePaper(id, data)
  })

  ipcMain.handle('papers:delete', (_event, ids: string[]) => {
    deletePapers(ids)
    return true
  })

  ipcMain.handle('papers:search', (_event, query: string) => {
    return searchPapers(query)
  })

  ipcMain.handle('papers:count', () => {
    return getPaperCount()
  })

  ipcMain.handle('papers:import', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { imported: 0, duplicates: 0, errors: 0 }
    }

    const window = BrowserWindow.fromWebContents(event.sender)

    return importMultiplePdfs(result.filePaths, (progress) => {
      window?.webContents.send('import:progress', progress)
    })
  })

  ipcMain.handle('papers:importFiles', async (event, filePaths: string[]) => {
    const window = BrowserWindow.fromWebContents(event.sender)

    return importMultiplePdfs(filePaths, (progress) => {
      window?.webContents.send('import:progress', progress)
    })
  })

  // ---- Collections ----
  ipcMain.handle('collections:getAll', () => {
    return getAllCollections()
  })

  ipcMain.handle('collections:create', (_event, data) => {
    return createCollection(data)
  })

  ipcMain.handle('collections:addPapers', (_event, collectionId: string, paperIds: string[]) => {
    addPapersToCollection(collectionId, paperIds)
    return true
  })

  ipcMain.handle('collections:removePapers', (_event, collectionId: string, paperIds: string[]) => {
    removePapersFromCollection(collectionId, paperIds)
    return true
  })

  ipcMain.handle('collections:delete', (_event, id: string) => {
    deleteCollection(id)
    return true
  })

  // ---- Tags ----
  ipcMain.handle('tags:getAll', () => {
    return getAllTags()
  })

  ipcMain.handle('tags:create', (_event, name: string, color?: string) => {
    return createTag(name, color)
  })

  ipcMain.handle('tags:addToPaper', (_event, paperId: string, tagId: string) => {
    addTagToPaper(paperId, tagId)
    return true
  })

  ipcMain.handle('tags:removeFromPaper', (_event, paperId: string, tagId: string) => {
    removeTagFromPaper(paperId, tagId)
    return true
  })

  ipcMain.handle('tags:getForPaper', (_event, paperId: string) => {
    return getTagsForPaper(paperId)
  })

  ipcMain.handle('tags:delete', (_event, id: string) => {
    deleteTag(id)
    return true
  })

  // ---- Citations ----
  ipcMain.handle('citations:formatAPA7', (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return ''
    return formatAPA7(paper)
  })

  ipcMain.handle('citations:formatAPA7Html', (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return ''
    return formatAPA7Html(paper)
  })

  ipcMain.handle('citations:copyToClipboard', (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return false
    const citation = formatAPA7(paper)
    clipboard.writeText(citation)
    return true
  })

  // ---- AI ----
  ipcMain.handle('ai:isConfigured', () => {
    return isAIConfigured()
  })

  ipcMain.handle('ai:setApiKey', (_event, apiKey: string) => {
    const db = getDatabase()
    const encrypted = safeStorage.encryptString(apiKey).toString('base64')
    db.run(
      `INSERT OR REPLACE INTO app_settings (key, value) VALUES ('api_key', ?)`,
      [encrypted]
    )
    saveDatabase()
    initAI(apiKey)
    return true
  })

  ipcMain.handle('ai:summarize', async (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) throw new Error('Paper not found')

    const collections = getAllCollections()
    const categoryNames = collections.map((c) => c.name)

    const result = await summarizePaper(
      paper.title || '',
      paper.abstract || '',
      '',
      categoryNames
    )

    updatePaper(paperId, {
      summary: result.summary,
      ai_category: result.suggested_category
    })

    return result
  })

  // ---- Settings ----
  ipcMain.handle('settings:get', (_event, key: string) => {
    const db = getDatabase()
    const stmt = db.prepare('SELECT value FROM app_settings WHERE key = ?')
    stmt.bind([key])
    if (stmt.step()) {
      const row = stmt.getAsObject() as { value: string }
      stmt.free()
      return row.value
    }
    stmt.free()
    return null
  })

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    const db = getDatabase()
    db.run('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [key, value])
    saveDatabase()
    return true
  })

  ipcMain.handle('settings:getTheme', () => {
    const db = getDatabase()
    const stmt = db.prepare("SELECT value FROM app_settings WHERE key = 'theme'")
    if (stmt.step()) {
      const row = stmt.getAsObject() as { value: string }
      stmt.free()
      return row.value
    }
    stmt.free()
    return 'light'
  })

  // ---- File Operations ----
  ipcMain.handle('file:getPdfPath', (_event, relativePath: string) => {
    return path.join(getPdfsDir(), relativePath)
  })
}
