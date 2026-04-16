import { ipcMain, dialog, shell, BrowserWindow } from 'electron'
import path from 'path'
import { getAllPapers, getPaperById, updatePaper, deletePapers, searchPapers, getPaperCount } from '../database/papers-repo'
import { getPdfsDir } from '../database/connection'
import { importMultiplePdfs } from '../services/import-service'

export function registerPapersIpc(): void {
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

  ipcMain.handle('file:openPdf', async (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return false
    const fullPath = path.join(getPdfsDir(), paper.file_path)
    await shell.openPath(fullPath)
    return true
  })
}
