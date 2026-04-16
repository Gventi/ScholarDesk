import AdmZip from 'adm-zip'
import path from 'path'
import fs from 'fs'
import { BrowserWindow } from 'electron'
import { getDataDir, getPdfsDir, closeDatabase, initDatabase, saveDatabase } from '../database/connection'

export function createBackup(savePath: string): void {
  // Flush latest data to disk first
  saveDatabase()

  const zip = new AdmZip()
  const dbPath = path.join(getDataDir(), 'scholardesk.db')

  if (fs.existsSync(dbPath)) {
    zip.addLocalFile(dbPath)
  }

  const pdfsDir = getPdfsDir()
  if (fs.existsSync(pdfsDir)) {
    zip.addLocalFolder(pdfsDir, 'pdfs')
  }

  zip.writeZip(savePath)
}

export async function restoreBackup(zipPath: string): Promise<void> {
  const dataDir = getDataDir()
  const pdfsDir = getPdfsDir()

  // Close database to release file lock
  closeDatabase()

  const zip = new AdmZip(zipPath)
  const entries = zip.getEntries()

  for (const entry of entries) {
    if (entry.isDirectory) continue

    if (entry.entryName === 'scholardesk.db') {
      const dbPath = path.join(dataDir, 'scholardesk.db')
      zip.extractEntryTo(entry, dataDir, false, true)
    } else if (entry.entryName.startsWith('pdfs/')) {
      const relativePath = entry.entryName.substring(5)
      const destDir = path.dirname(path.join(pdfsDir, relativePath))
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true })
      zip.extractEntryTo(entry, destDir, false, true)
    }
  }

  // Reinitialize database with restored data
  await initDatabase()

  // Notify renderer to reload
  const win = BrowserWindow.getAllWindows()[0]
  win?.webContents.send('app:restoreComplete')
}
