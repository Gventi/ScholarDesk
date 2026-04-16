export interface ElectronAPI {
  papers: {
    getAll(filter?: unknown): Promise<unknown[]>
    getById(id: string): Promise<unknown>
    update(id: string, data: unknown): Promise<unknown>
    delete(ids: string[]): Promise<boolean>
    search(query: string): Promise<unknown[]>
    count(): Promise<number>
    import(): Promise<{ imported: number; duplicates: number; errors: number }>
    importFiles(paths: string[]): Promise<{ imported: number; duplicates: number; errors: number }>
  }
  collections: {
    getAll(): Promise<unknown[]>
    create(data: unknown): Promise<unknown>
    addPapers(collectionId: string, paperIds: string[]): Promise<boolean>
    removePapers(collectionId: string, paperIds: string[]): Promise<boolean>
    delete(id: string): Promise<boolean>
  }
  tags: {
    getAll(): Promise<unknown[]>
    create(name: string, color?: string): Promise<unknown>
    addToPaper(paperId: string, tagId: string): Promise<boolean>
    removeFromPaper(paperId: string, tagId: string): Promise<boolean>
    getForPaper(paperId: string): Promise<unknown[]>
    delete(id: string): Promise<boolean>
  }
  citations: {
    formatAPA7(paperId: string): Promise<string>
    formatAPA7Html(paperId: string): Promise<string>
    copyToClipboard(paperId: string): Promise<boolean>
    formatInText(paperId: string, mode: string): Promise<string>
    exportBibTeX(paperId: string): Promise<string>
  }
  ai: {
    isConfigured(): Promise<boolean>
    setApiKey(key: string): Promise<boolean>
    checkOllama(): Promise<{ running: boolean; modelAvailable: boolean }>
    summarize(paperId: string): Promise<{ summary: string; keywords: string[]; suggested_category?: string; key_findings?: string[]; methodology?: string; limitations?: string }>
    batchSummarize(paperIds: string[]): Promise<{ batchId: string }>
    cancelBatch(batchId: string): Promise<boolean>
  }
  settings: {
    get(key: string): Promise<string | null>
    set(key: string, value: string): Promise<boolean>
    getTheme(): Promise<string>
  }
  file: {
    getPdfPath(relativePath: string): Promise<string>
    openPdf(paperId: string): Promise<boolean>
  }
  projects: {
    getAll(includeArchived?: boolean): Promise<unknown[]>
    getById(id: string): Promise<unknown>
    create(data: unknown): Promise<unknown>
    update(id: string, data: unknown): Promise<unknown>
    delete(id: string): Promise<boolean>
    archive(id: string): Promise<boolean>
    unarchive(id: string): Promise<boolean>
    addPapers(projectId: string, paperIds: string[]): Promise<boolean>
    removePapers(projectId: string, paperIds: string[]): Promise<boolean>
    getPapers(projectId: string): Promise<unknown[]>
    getForPaper(paperId: string): Promise<unknown[]>
    updateNotes(projectId: string, notes: string): Promise<boolean>
  }
  templates: {
    getAll(): Promise<unknown[]>
  }
  stats: {
    getLibrary(): Promise<unknown>
    getProject(projectId: string): Promise<unknown>
  }
  exports: {
    referenceList(): Promise<boolean>
    projectReport(projectId: string): Promise<boolean>
    matrixXlsx(projectId: string): Promise<boolean>
    libraryXlsx(): Promise<boolean>
    matrixCsv(projectId: string): Promise<boolean>
    libraryCsv(): Promise<boolean>
    backup(): Promise<boolean>
    restore(): Promise<boolean>
  }
  matrix: {
    getColumns(projectId: string): Promise<unknown[]>
    createColumn(projectId: string, data: unknown): Promise<unknown>
    updateColumn(id: string, data: unknown): Promise<unknown>
    deleteColumn(id: string): Promise<boolean>
    reorderColumns(projectId: string, columnIds: string[]): Promise<boolean>
    getData(projectId: string): Promise<unknown>
    upsertCell(projectId: string, paperId: string, columnId: string, data: unknown): Promise<unknown>
    getCompletionStats(projectId: string): Promise<unknown>
    initColumns(projectId: string, templateColumns: string[]): Promise<boolean>
    aiExtractCell(projectId: string, paperId: string, columnId: string): Promise<unknown>
    aiExtractColumn(projectId: string, columnId: string): Promise<{ started: boolean }>
    cancelBatchFill(projectId: string, columnId: string): Promise<boolean>
  }
  analysis: {
    getData(projectId: string): Promise<unknown[]>
    extract(projectId: string, paperId: string): Promise<unknown>
    extractAll(projectId: string): Promise<{ started: boolean }>
    cancelExtract(projectId: string): Promise<boolean>
  }
  librarian: {
    scan(researchQuestion: string): Promise<{ scanId: string; totalPapers: number }>
    cancelScan(scanId: string): Promise<boolean>
    createProjectWithPapers(data: {
      name: string; researchFocus: string; paperIds: string[];
      searchStrings: { pubmed: string; psycinfo: string; googleScholar: string }
    }): Promise<unknown>
  }
  synthesis: {
    getReports(projectId: string): Promise<unknown[]>
    createReport(projectId: string, title: string, content: string): Promise<unknown>
    updateReport(id: string, data: unknown): Promise<unknown>
    deleteReport(id: string): Promise<boolean>
    generateReport(projectId: string): Promise<unknown>
  }
  on: {
    importProgress(callback: (progress: unknown) => void): void
    batchProgress(callback: (payload: { projectId: string; columnId: string; done: number; total: number; paperId?: string }) => void): void
    aiBatchProgress(callback: (payload: { batchId: string; done: number; total: number; paperId?: string }) => void): void
    analysisProgress(callback: (payload: { projectId: string; done: number; total: number; paperId?: string }) => void): void
    librarianScanProgress(callback: (payload: { scanId: string; done: number; total: number }) => void): void
    librarianScanComplete(callback: (payload: { scanId: string; results: unknown[]; searchStrings: unknown }) => void): void
    restoreComplete(callback: () => void): void
  }
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
