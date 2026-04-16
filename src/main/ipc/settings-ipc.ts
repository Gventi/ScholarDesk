import { ipcMain } from 'electron'
import { getDatabase, saveDatabase, getPdfsDir } from '../database/connection'
import path from 'path'

export function registerSettingsIpc(): void {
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

  ipcMain.handle('file:getPdfPath', (_event, relativePath: string) => {
    return path.join(getPdfsDir(), relativePath)
  })
}
