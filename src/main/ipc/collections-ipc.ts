import { ipcMain } from 'electron'
import { getAllCollections, createCollection, addPapersToCollection, removePapersFromCollection, deleteCollection } from '../database/collections-repo'

export function registerCollectionsIpc(): void {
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
}
