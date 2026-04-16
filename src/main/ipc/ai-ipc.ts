import { ipcMain, BrowserWindow } from 'electron'
import { getPaperById, updatePaper, getFullText } from '../database/papers-repo'
import { getAllCollections } from '../database/collections-repo'
import { isAIConfigured, summarizePaper, checkOllamaHealth } from '../ai/summarizer'

// Batch summarize cancel tokens keyed by batchId
const batchCancelTokens = new Map<string, { cancelled: boolean }>()
let batchCounter = 0

export function registerAiIpc(): void {
  ipcMain.handle('ai:isConfigured', () => {
    return isAIConfigured()
  })

  // No-op stub — Ollama needs no API key; kept for preload API compatibility
  ipcMain.handle('ai:setApiKey', () => {
    return true
  })

  ipcMain.handle('ai:checkOllama', async () => {
    return await checkOllamaHealth()
  })

  ipcMain.handle('ai:summarize', async (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) throw new Error('Paper not found')

    const collections = getAllCollections()
    const categoryNames = collections.map((c) => c.name)

    const fullText = getFullText(paperId)
    const result = await summarizePaper(
      paper.title || '',
      paper.abstract || '',
      fullText,
      categoryNames
    )

    updatePaper(paperId, {
      summary: result.summary,
      ai_category: result.suggested_category,
      ai_keywords: result.keywords.length > 0 ? JSON.stringify(result.keywords) : undefined,
      ai_key_findings: result.key_findings?.length ? JSON.stringify(result.key_findings) : undefined,
      ai_methodology: result.methodology || undefined,
      ai_limitations: result.limitations || undefined
    })

    return result
  })

  // Fire-and-forget batch summarize
  ipcMain.handle('ai:batchSummarize', (_event, paperIds: string[]) => {
    const batchId = `batch-${++batchCounter}`
    const cancelToken = { cancelled: false }
    batchCancelTokens.set(batchId, cancelToken)

    const collections = getAllCollections()
    const categoryNames = collections.map(c => c.name)

    ;(async () => {
      const total = paperIds.length
      for (let i = 0; i < paperIds.length; i++) {
        if (cancelToken.cancelled) break
        const paper = getPaperById(paperIds[i])
        if (!paper || paper.summary) {
          const win = BrowserWindow.getAllWindows()[0]
          win?.webContents.send('ai:batchProgress', { batchId, done: i + 1, total, paperId: paperIds[i] })
          continue
        }
        try {
          const paperFullText = getFullText(paper.id)
          const result = await summarizePaper(paper.title || '', paper.abstract || '', paperFullText, categoryNames)
          updatePaper(paper.id, {
            summary: result.summary,
            ai_category: result.suggested_category,
            ai_keywords: result.keywords.length > 0 ? JSON.stringify(result.keywords) : undefined,
            ai_key_findings: result.key_findings?.length ? JSON.stringify(result.key_findings) : undefined,
            ai_methodology: result.methodology || undefined,
            ai_limitations: result.limitations || undefined
          })
        } catch (err) {
          console.error(`Batch summarize error for ${paperIds[i]}:`, err)
        }
        const win = BrowserWindow.getAllWindows()[0]
        win?.webContents.send('ai:batchProgress', { batchId, done: i + 1, total, paperId: paperIds[i] })
      }
      batchCancelTokens.delete(batchId)
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send('ai:batchProgress', { batchId, done: -1, total })
    })().catch(err => {
      console.error('Batch summarize error:', err)
      batchCancelTokens.delete(batchId)
    })

    return { batchId }
  })

  ipcMain.handle('ai:cancelBatch', (_event, batchId: string) => {
    const token = batchCancelTokens.get(batchId)
    if (token) token.cancelled = true
    return true
  })
}

