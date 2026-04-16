import { ipcMain, BrowserWindow } from 'electron'
import {
  getColumnsForProject, createColumn, updateColumn, deleteColumn, reorderColumns,
  getMatrixData, upsertCell, getCompletionStats, initializeDefaultColumns
} from '../database/matrix-repo'
import {
  getReportsForProject, createReport, updateReport, deleteReport
} from '../database/synthesis-repo'
import { getPaperById, getFullText } from '../database/papers-repo'
import { extractCellValue, batchExtractColumn, generateSynthesisReport } from '../ai/matrix-ai'

// Cancel tokens keyed by `${projectId}:${columnId}`
const batchCancelTokens = new Map<string, { cancelled: boolean }>()

export function registerMatrixIpc(): void {
  ipcMain.handle('matrix:getColumns', (_event, projectId: string) => {
    return getColumnsForProject(projectId)
  })

  ipcMain.handle('matrix:createColumn', (_event, projectId: string, data) => {
    return createColumn(projectId, data)
  })

  ipcMain.handle('matrix:updateColumn', (_event, id: string, data) => {
    return updateColumn(id, data)
  })

  ipcMain.handle('matrix:deleteColumn', (_event, id: string) => {
    deleteColumn(id)
    return true
  })

  ipcMain.handle('matrix:reorderColumns', (_event, projectId: string, columnIds: string[]) => {
    reorderColumns(projectId, columnIds)
    return true
  })

  ipcMain.handle('matrix:getData', (_event, projectId: string) => {
    return getMatrixData(projectId)
  })

  ipcMain.handle('matrix:upsertCell', (_event, projectId: string, paperId: string, columnId: string, data) => {
    return upsertCell(projectId, paperId, columnId, data)
  })

  ipcMain.handle('matrix:getCompletionStats', (_event, projectId: string) => {
    return getCompletionStats(projectId)
  })

  ipcMain.handle('matrix:initColumns', (_event, projectId: string, templateColumns: string[]) => {
    initializeDefaultColumns(projectId, templateColumns)
    return true
  })

  // AI fill — single cell
  ipcMain.handle('matrix:aiExtractCell', async (_event, projectId: string, paperId: string, columnId: string) => {
    const columns = getColumnsForProject(projectId)
    const column = columns.find(c => c.id === columnId)
    if (!column) return null
    const paper = getPaperById(paperId)
    if (!paper) return null

    const fullText = getFullText(paperId)
    const value = await extractCellValue(
      { id: paper.id, title: paper.title, abstract: paper.abstract, summary: paper.summary, fullText },
      column
    )
    return upsertCell(projectId, paperId, columnId, { value })
  })

  // AI fill — full column (fire-and-forget, sends progress via webContents.send)
  ipcMain.handle('matrix:aiExtractColumn', (_event, projectId: string, columnId: string) => {
    const key = `${projectId}:${columnId}`
    const cancelToken = { cancelled: false }
    batchCancelTokens.set(key, cancelToken)

    // Run async in background
    batchExtractColumn(projectId, columnId, cancelToken, (progress) => {
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('matrix:batchProgress', { projectId, columnId, ...progress })
    }).then(() => {
      batchCancelTokens.delete(key)
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('matrix:batchProgress', { projectId, columnId, done: -1, total: -1 }) // sentinel for done
    }).catch(err => {
      console.error('Batch extract error:', err)
      batchCancelTokens.delete(key)
    })

    return { started: true }
  })

  // Cancel an in-progress batch fill
  ipcMain.handle('matrix:cancelBatchFill', (_event, projectId: string, columnId: string) => {
    const key = `${projectId}:${columnId}`
    const token = batchCancelTokens.get(key)
    if (token) token.cancelled = true
    return true
  })

  // Synthesis reports
  ipcMain.handle('synthesis:getReports', (_event, projectId: string) => {
    return getReportsForProject(projectId)
  })

  ipcMain.handle('synthesis:createReport', (_event, projectId: string, title: string, content: string) => {
    return createReport(projectId, title, content)
  })

  ipcMain.handle('synthesis:updateReport', (_event, id: string, data) => {
    return updateReport(id, data)
  })

  ipcMain.handle('synthesis:deleteReport', (_event, id: string) => {
    deleteReport(id)
    return true
  })

  // AI synthesis report generation
  ipcMain.handle('synthesis:generateReport', async (_event, projectId: string) => {
    const content = await generateSynthesisReport(projectId)
    const title = `Synthesis Report — ${new Date().toLocaleDateString()}`
    return createReport(projectId, title, content)
  })
}
