import { ipcMain, clipboard } from 'electron'
import { getPaperById } from '../database/papers-repo'
import { formatAPA7, formatAPA7Html, formatInTextCitation } from '../citations/apa7-formatter'
import { formatBibTeX } from '../citations/bibtex-formatter'

export function registerCitationsIpc(): void {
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

  ipcMain.handle('citations:formatInText', (_event, paperId: string, mode: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return ''
    return formatInTextCitation(paper, mode as 'parenthetical' | 'narrative')
  })

  ipcMain.handle('citations:exportBibTeX', (_event, paperId: string) => {
    const paper = getPaperById(paperId)
    if (!paper) return ''
    const bibtex = formatBibTeX(paper)
    clipboard.writeText(bibtex)
    return bibtex
  })
}
