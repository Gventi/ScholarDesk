import { ipcMain } from 'electron'
import {
  getAllProjects, getProjectById, createProject, updateProject, deleteProject,
  archiveProject, unarchiveProject, addPapersToProject, removePapersFromProject,
  getPapersForProject, getProjectsForPaper, updateProjectNotes
} from '../database/projects-repo'
import { getAllTemplates } from '../database/templates-repo'

export function registerProjectsIpc(): void {
  ipcMain.handle('projects:getAll', (_event, includeArchived?: boolean) => {
    return getAllProjects(includeArchived)
  })

  ipcMain.handle('projects:getById', (_event, id: string) => {
    return getProjectById(id)
  })

  ipcMain.handle('projects:create', (_event, data) => {
    return createProject(data)
  })

  ipcMain.handle('projects:update', (_event, id: string, data) => {
    return updateProject(id, data)
  })

  ipcMain.handle('projects:delete', (_event, id: string) => {
    deleteProject(id)
    return true
  })

  ipcMain.handle('projects:archive', (_event, id: string) => {
    archiveProject(id)
    return true
  })

  ipcMain.handle('projects:unarchive', (_event, id: string) => {
    unarchiveProject(id)
    return true
  })

  ipcMain.handle('projects:addPapers', (_event, projectId: string, paperIds: string[]) => {
    addPapersToProject(projectId, paperIds)
    return true
  })

  ipcMain.handle('projects:removePapers', (_event, projectId: string, paperIds: string[]) => {
    removePapersFromProject(projectId, paperIds)
    return true
  })

  ipcMain.handle('projects:getPapers', (_event, projectId: string) => {
    return getPapersForProject(projectId)
  })

  ipcMain.handle('projects:getForPaper', (_event, paperId: string) => {
    return getProjectsForPaper(paperId)
  })

  ipcMain.handle('projects:updateNotes', (_event, projectId: string, notes: string) => {
    updateProjectNotes(projectId, notes)
    return true
  })

  ipcMain.handle('templates:getAll', () => {
    return getAllTemplates()
  })
}
