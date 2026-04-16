import { ipcMain } from 'electron'
import { getAllTags, createTag, addTagToPaper, removeTagFromPaper, getTagsForPaper, deleteTag } from '../database/tags-repo'

export function registerTagsIpc(): void {
  ipcMain.handle('tags:getAll', () => {
    return getAllTags()
  })

  ipcMain.handle('tags:create', (_event, name: string, color?: string) => {
    return createTag(name, color)
  })

  ipcMain.handle('tags:addToPaper', (_event, paperId: string, tagId: string) => {
    addTagToPaper(paperId, tagId)
    return true
  })

  ipcMain.handle('tags:removeFromPaper', (_event, paperId: string, tagId: string) => {
    removeTagFromPaper(paperId, tagId)
    return true
  })

  ipcMain.handle('tags:getForPaper', (_event, paperId: string) => {
    return getTagsForPaper(paperId)
  })

  ipcMain.handle('tags:delete', (_event, id: string) => {
    deleteTag(id)
    return true
  })
}
