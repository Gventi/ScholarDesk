import { ipcMain, dialog } from 'electron'
import { exportReferenceList, exportProjectReport } from '../exports/docx-exporter'
import { exportMatrix, exportLibrary } from '../exports/xlsx-exporter'
import { exportMatrixCsv, exportLibraryCsv } from '../exports/csv-exporter'
import { createBackup, restoreBackup } from '../exports/backup'

export function registerExportsIpc(): void {
  // Reference list (.docx) — all library papers
  ipcMain.handle('exports:referenceList', async () => {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Reference List',
      defaultPath: 'references.docx',
      filters: [{ name: 'Word Document', extensions: ['docx'] }]
    })
    if (!filePath) return false
    await exportReferenceList(filePath)
    return true
  })

  // Project report (.docx) — project + matrix + references
  ipcMain.handle('exports:projectReport', async (_event, projectId: string) => {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Project Report',
      defaultPath: 'project-report.docx',
      filters: [{ name: 'Word Document', extensions: ['docx'] }]
    })
    if (!filePath) return false
    await exportProjectReport(projectId, filePath)
    return true
  })

  // Matrix (.xlsx)
  ipcMain.handle('exports:matrixXlsx', async (_event, projectId: string) => {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Matrix to Excel',
      defaultPath: 'matrix.xlsx',
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
    })
    if (!filePath) return false
    await exportMatrix(projectId, filePath)
    return true
  })

  // Library (.xlsx)
  ipcMain.handle('exports:libraryXlsx', async () => {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Library to Excel',
      defaultPath: 'library.xlsx',
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
    })
    if (!filePath) return false
    await exportLibrary(filePath)
    return true
  })

  // Matrix (.csv) — saves via dialog
  ipcMain.handle('exports:matrixCsv', async (_event, projectId: string) => {
    const csvContent = exportMatrixCsv(projectId)
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Matrix to CSV',
      defaultPath: 'matrix.csv',
      filters: [{ name: 'CSV File', extensions: ['csv'] }]
    })
    if (!filePath) return false
    const fs = await import('fs')
    fs.writeFileSync(filePath, csvContent, 'utf-8')
    return true
  })

  // Library (.csv) — saves via dialog
  ipcMain.handle('exports:libraryCsv', async () => {
    const csvContent = exportLibraryCsv()
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Library to CSV',
      defaultPath: 'library.csv',
      filters: [{ name: 'CSV File', extensions: ['csv'] }]
    })
    if (!filePath) return false
    const fs = await import('fs')
    fs.writeFileSync(filePath, csvContent, 'utf-8')
    return true
  })

  // Backup
  ipcMain.handle('exports:backup', async () => {
    const { filePath } = await dialog.showSaveDialog({
      title: 'Create Backup',
      defaultPath: `scholardesk-backup-${new Date().toISOString().substring(0, 10)}.zip`,
      filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
    })
    if (!filePath) return false
    createBackup(filePath)
    return true
  })

  // Restore
  ipcMain.handle('exports:restore', async () => {
    const { filePaths } = await dialog.showOpenDialog({
      title: 'Restore from Backup',
      filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
      properties: ['openFile']
    })
    if (!filePaths || filePaths.length === 0) return false
    await restoreBackup(filePaths[0])
    return true
  })
}
