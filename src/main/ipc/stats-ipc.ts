import { ipcMain } from 'electron'
import { getLibraryStats, getProjectStats } from '../database/stats-repo'

export function registerStatsIpc(): void {
  ipcMain.handle('stats:getLibrary', () => {
    return getLibraryStats()
  })

  ipcMain.handle('stats:getProject', (_event, projectId: string) => {
    return getProjectStats(projectId)
  })
}
