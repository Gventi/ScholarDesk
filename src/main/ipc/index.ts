import { registerPapersIpc } from './papers-ipc'
import { registerCollectionsIpc } from './collections-ipc'
import { registerTagsIpc } from './tags-ipc'
import { registerCitationsIpc } from './citations-ipc'
import { registerAiIpc } from './ai-ipc'
import { registerSettingsIpc } from './settings-ipc'
import { registerProjectsIpc } from './projects-ipc'
import { registerMatrixIpc } from './matrix-ipc'
import { registerStatsIpc } from './stats-ipc'
import { registerExportsIpc } from './exports-ipc'
import { registerAnalysisIpc } from './analysis-ipc'
import { registerLibrarianIpc } from './librarian-ipc'

export function registerIpcHandlers(): void {
  registerPapersIpc()
  registerCollectionsIpc()
  registerTagsIpc()
  registerCitationsIpc()
  registerAiIpc()
  registerSettingsIpc()
  registerProjectsIpc()
  registerMatrixIpc()
  registerStatsIpc()
  registerExportsIpc()
  registerAnalysisIpc()
  registerLibrarianIpc()
}
