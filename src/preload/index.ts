import { contextBridge, ipcRenderer } from 'electron'

const api = {
  papers: {
    getAll: (filter?: unknown) => ipcRenderer.invoke('papers:getAll', filter),
    getById: (id: string) => ipcRenderer.invoke('papers:getById', id),
    update: (id: string, data: unknown) => ipcRenderer.invoke('papers:update', id, data),
    delete: (ids: string[]) => ipcRenderer.invoke('papers:delete', ids),
    search: (query: string) => ipcRenderer.invoke('papers:search', query),
    count: () => ipcRenderer.invoke('papers:count'),
    import: () => ipcRenderer.invoke('papers:import'),
    importFiles: (paths: string[]) => ipcRenderer.invoke('papers:importFiles', paths)
  },
  collections: {
    getAll: () => ipcRenderer.invoke('collections:getAll'),
    create: (data: unknown) => ipcRenderer.invoke('collections:create', data),
    addPapers: (collectionId: string, paperIds: string[]) =>
      ipcRenderer.invoke('collections:addPapers', collectionId, paperIds),
    removePapers: (collectionId: string, paperIds: string[]) =>
      ipcRenderer.invoke('collections:removePapers', collectionId, paperIds),
    delete: (id: string) => ipcRenderer.invoke('collections:delete', id)
  },
  tags: {
    getAll: () => ipcRenderer.invoke('tags:getAll'),
    create: (name: string, color?: string) => ipcRenderer.invoke('tags:create', name, color),
    addToPaper: (paperId: string, tagId: string) =>
      ipcRenderer.invoke('tags:addToPaper', paperId, tagId),
    removeFromPaper: (paperId: string, tagId: string) =>
      ipcRenderer.invoke('tags:removeFromPaper', paperId, tagId),
    getForPaper: (paperId: string) => ipcRenderer.invoke('tags:getForPaper', paperId),
    delete: (id: string) => ipcRenderer.invoke('tags:delete', id)
  },
  citations: {
    formatAPA7: (paperId: string) => ipcRenderer.invoke('citations:formatAPA7', paperId),
    formatAPA7Html: (paperId: string) => ipcRenderer.invoke('citations:formatAPA7Html', paperId),
    copyToClipboard: (paperId: string) => ipcRenderer.invoke('citations:copyToClipboard', paperId),
    formatInText: (paperId: string, mode: string) => ipcRenderer.invoke('citations:formatInText', paperId, mode),
    exportBibTeX: (paperId: string) => ipcRenderer.invoke('citations:exportBibTeX', paperId)
  },
  ai: {
    isConfigured: () => ipcRenderer.invoke('ai:isConfigured'),
    setApiKey: (_key: string) => ipcRenderer.invoke('ai:setApiKey'),
    checkOllama: () => ipcRenderer.invoke('ai:checkOllama'),
    summarize: (paperId: string) => ipcRenderer.invoke('ai:summarize', paperId),
    batchSummarize: (paperIds: string[]) => ipcRenderer.invoke('ai:batchSummarize', paperIds),
    cancelBatch: (batchId: string) => ipcRenderer.invoke('ai:cancelBatch', batchId)
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    getTheme: () => ipcRenderer.invoke('settings:getTheme')
  },
  file: {
    getPdfPath: (relativePath: string) => ipcRenderer.invoke('file:getPdfPath', relativePath),
    openPdf: (paperId: string) => ipcRenderer.invoke('file:openPdf', paperId)
  },
  projects: {
    getAll: (includeArchived?: boolean) => ipcRenderer.invoke('projects:getAll', includeArchived),
    getById: (id: string) => ipcRenderer.invoke('projects:getById', id),
    create: (data: unknown) => ipcRenderer.invoke('projects:create', data),
    update: (id: string, data: unknown) => ipcRenderer.invoke('projects:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('projects:delete', id),
    archive: (id: string) => ipcRenderer.invoke('projects:archive', id),
    unarchive: (id: string) => ipcRenderer.invoke('projects:unarchive', id),
    addPapers: (projectId: string, paperIds: string[]) =>
      ipcRenderer.invoke('projects:addPapers', projectId, paperIds),
    removePapers: (projectId: string, paperIds: string[]) =>
      ipcRenderer.invoke('projects:removePapers', projectId, paperIds),
    getPapers: (projectId: string) => ipcRenderer.invoke('projects:getPapers', projectId),
    getForPaper: (paperId: string) => ipcRenderer.invoke('projects:getForPaper', paperId),
    updateNotes: (projectId: string, notes: string) =>
      ipcRenderer.invoke('projects:updateNotes', projectId, notes)
  },
  templates: {
    getAll: () => ipcRenderer.invoke('templates:getAll')
  },
  stats: {
    getLibrary: () => ipcRenderer.invoke('stats:getLibrary'),
    getProject: (projectId: string) => ipcRenderer.invoke('stats:getProject', projectId)
  },
  exports: {
    referenceList: () => ipcRenderer.invoke('exports:referenceList'),
    projectReport: (projectId: string) => ipcRenderer.invoke('exports:projectReport', projectId),
    matrixXlsx: (projectId: string) => ipcRenderer.invoke('exports:matrixXlsx', projectId),
    libraryXlsx: () => ipcRenderer.invoke('exports:libraryXlsx'),
    matrixCsv: (projectId: string) => ipcRenderer.invoke('exports:matrixCsv', projectId),
    libraryCsv: () => ipcRenderer.invoke('exports:libraryCsv'),
    backup: () => ipcRenderer.invoke('exports:backup'),
    restore: () => ipcRenderer.invoke('exports:restore')
  },
  matrix: {
    getColumns: (projectId: string) => ipcRenderer.invoke('matrix:getColumns', projectId),
    createColumn: (projectId: string, data: unknown) =>
      ipcRenderer.invoke('matrix:createColumn', projectId, data),
    updateColumn: (id: string, data: unknown) => ipcRenderer.invoke('matrix:updateColumn', id, data),
    deleteColumn: (id: string) => ipcRenderer.invoke('matrix:deleteColumn', id),
    reorderColumns: (projectId: string, columnIds: string[]) =>
      ipcRenderer.invoke('matrix:reorderColumns', projectId, columnIds),
    getData: (projectId: string) => ipcRenderer.invoke('matrix:getData', projectId),
    upsertCell: (projectId: string, paperId: string, columnId: string, data: unknown) =>
      ipcRenderer.invoke('matrix:upsertCell', projectId, paperId, columnId, data),
    getCompletionStats: (projectId: string) =>
      ipcRenderer.invoke('matrix:getCompletionStats', projectId),
    initColumns: (projectId: string, templateColumns: string[]) =>
      ipcRenderer.invoke('matrix:initColumns', projectId, templateColumns),
    aiExtractCell: (projectId: string, paperId: string, columnId: string) =>
      ipcRenderer.invoke('matrix:aiExtractCell', projectId, paperId, columnId),
    aiExtractColumn: (projectId: string, columnId: string) =>
      ipcRenderer.invoke('matrix:aiExtractColumn', projectId, columnId),
    cancelBatchFill: (projectId: string, columnId: string) =>
      ipcRenderer.invoke('matrix:cancelBatchFill', projectId, columnId)
  },
  analysis: {
    getData: (projectId: string) => ipcRenderer.invoke('analysis:getData', projectId),
    extract: (projectId: string, paperId: string) =>
      ipcRenderer.invoke('analysis:extract', projectId, paperId),
    extractAll: (projectId: string) => ipcRenderer.invoke('analysis:extractAll', projectId),
    cancelExtract: (projectId: string) => ipcRenderer.invoke('analysis:cancelExtract', projectId)
  },
  librarian: {
    scan: (researchQuestion: string) => ipcRenderer.invoke('librarian:scan', researchQuestion),
    cancelScan: (scanId: string) => ipcRenderer.invoke('librarian:cancelScan', scanId),
    createProjectWithPapers: (data: {
      name: string; researchFocus: string; paperIds: string[];
      searchStrings: { pubmed: string; psycinfo: string; googleScholar: string }
    }) => ipcRenderer.invoke('librarian:createProjectWithPapers', data)
  },
  synthesis: {
    getReports: (projectId: string) => ipcRenderer.invoke('synthesis:getReports', projectId),
    createReport: (projectId: string, title: string, content: string) =>
      ipcRenderer.invoke('synthesis:createReport', projectId, title, content),
    updateReport: (id: string, data: unknown) => ipcRenderer.invoke('synthesis:updateReport', id, data),
    deleteReport: (id: string) => ipcRenderer.invoke('synthesis:deleteReport', id),
    generateReport: (projectId: string) => ipcRenderer.invoke('synthesis:generateReport', projectId)
  },
  on: {
    importProgress: (callback: (progress: unknown) => void) => {
      ipcRenderer.on('import:progress', (_event, progress) => callback(progress))
    },
    batchProgress: (callback: (payload: { projectId: string; columnId: string; done: number; total: number; paperId?: string }) => void) => {
      ipcRenderer.on('matrix:batchProgress', (_event, payload) => callback(payload))
    },
    aiBatchProgress: (callback: (payload: { batchId: string; done: number; total: number; paperId?: string }) => void) => {
      ipcRenderer.on('ai:batchProgress', (_event, payload) => callback(payload))
    },
    analysisProgress: (callback: (payload: { projectId: string; done: number; total: number; paperId?: string }) => void) => {
      ipcRenderer.on('analysis:batchProgress', (_event, payload) => callback(payload))
    },
    librarianScanProgress: (callback: (payload: { scanId: string; done: number; total: number }) => void) => {
      ipcRenderer.on('librarian:scanProgress', (_event, payload) => callback(payload))
    },
    librarianScanComplete: (callback: (payload: { scanId: string; results: unknown[]; searchStrings: unknown }) => void) => {
      ipcRenderer.on('librarian:scanComplete', (_event, payload) => callback(payload))
    },
    restoreComplete: (callback: () => void) => {
      ipcRenderer.on('app:restoreComplete', () => callback())
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
