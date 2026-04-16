import { ipcMain, BrowserWindow } from 'electron'
import { getAnalyses, upsertAnalysis } from '../database/analysis-repo'
import { getPaperById, getFullText } from '../database/papers-repo'
import { getProjectById } from '../database/projects-repo'
import { extractPaperAnalysis, batchExtractAnalyses } from '../ai/analysis-ai'

const analysisCancelTokens = new Map<string, { cancelled: boolean }>()

export function registerAnalysisIpc(): void {
  ipcMain.handle('analysis:getData', (_event, projectId: string) => {
    return getAnalyses(projectId)
  })

  ipcMain.handle('analysis:extract', async (_event, projectId: string, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return null
    const project = getProjectById(projectId)

    const fullText = getFullText(paperId)
    const result = await extractPaperAnalysis(
      { id: paper.id, title: paper.title, abstract: paper.abstract, summary: paper.summary, fullText },
      project?.research_focus
    )
    return upsertAnalysis(projectId, paperId, {
      ...result,
      is_extracted: 1,
      date_extracted: new Date().toISOString()
    })
  })

  ipcMain.handle('analysis:extractAll', (_event, projectId: string) => {
    const cancelToken = { cancelled: false }
    analysisCancelTokens.set(projectId, cancelToken)

    batchExtractAnalyses(projectId, cancelToken, (progress) => {
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('analysis:batchProgress', { projectId, ...progress })
    }).then(() => {
      analysisCancelTokens.delete(projectId)
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('analysis:batchProgress', { projectId, done: -1, total: -1 })
    }).catch(err => {
      console.error('Analysis batch error:', err)
      analysisCancelTokens.delete(projectId)
    })

    return { started: true }
  })

  ipcMain.handle('analysis:cancelExtract', (_event, projectId: string) => {
    const token = analysisCancelTokens.get(projectId)
    if (token) token.cancelled = true
    return true
  })
}
