import { useEffect, useState } from 'react'
import { Sparkles, Loader2, X, BookText, Download } from 'lucide-react'
import { useMatrixStore, MatrixColumn } from '../../stores/matrix-store'
import MatrixCell from './MatrixCell'
import CompletionBar from './CompletionBar'
import ColumnConfigDialog from './ColumnConfigDialog'
import SynthesisPanel from './SynthesisPanel'
import CellSourceDialog from './CellSourceDialog'

interface MatrixViewProps {
  projectId: string
}

export default function MatrixView({ projectId }: MatrixViewProps) {
  const {
    columns, rows, stats, isLoading,
    loadMatrix, loadStats,
    aiFillingColumn, batchProgress,
    startBatchFill, cancelBatchFill, applyBatchProgress
  } = useMatrixStore()

  const [configColumn, setConfigColumn] = useState<MatrixColumn | undefined>(undefined)
  const [showAddColumn, setShowAddColumn] = useState(false)
  const [showSynthesis, setShowSynthesis] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [sourceCell, setSourceCell] = useState<{
    paperId: string; columnId: string; columnName: string
  } | null>(null)

  useEffect(() => {
    loadMatrix(projectId)
    loadStats(projectId)
  }, [projectId, loadMatrix, loadStats])

  // Listen for batch fill progress events from main process
  useEffect(() => {
    window.api.on.batchProgress((payload) => {
      if (payload.projectId !== projectId) return
      applyBatchProgress(payload.columnId, payload.done, payload.total)
      if (payload.done === -1) {
        // Batch complete — reload matrix to show filled cells
        loadMatrix(projectId)
        loadStats(projectId)
      }
    })
  }, [projectId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading && rows.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <p className="text-sm">Loading matrix...</p>
      </div>
    )
  }

  if (columns.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-4 p-8">
        <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
            d="M3 10h18M3 14h18M3 6h18M3 18h18M10 3v18M14 3v18" />
        </svg>
        <div className="text-center">
          <p className="text-lg font-serif text-gray-500">No columns yet</p>
          <p className="text-sm mt-1">Add columns to start extracting data from your papers.</p>
        </div>
        <button onClick={() => setShowAddColumn(true)} className="scholar-btn-primary">
          Add First Column
        </button>
        {showAddColumn && (
          <ColumnConfigDialog projectId={projectId} onClose={() => setShowAddColumn(false)} />
        )}
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-4 p-8">
        <p className="text-lg font-serif text-gray-500">No papers in this project</p>
        <p className="text-sm">Add papers to the project to start filling the matrix.</p>
      </div>
    )
  }

  const overallFilled = stats?.filledCells || 0
  const overallTotal = stats?.totalCells || 0

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-scholar-border dark:border-scholar-dark-border bg-white dark:bg-scholar-dark-surface shrink-0">
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500">
            {rows.length} paper{rows.length !== 1 ? 's' : ''} × {columns.length} column{columns.length !== 1 ? 's' : ''}
          </span>
          {overallTotal > 0 && (
            <CompletionBar filled={overallFilled} total={overallTotal} className="w-32" />
          )}
          {aiFillingColumn && batchProgress && batchProgress.total > 0 && (
            <span className="text-[11px] text-scholar-gold">
              Filling {batchProgress.done}/{batchProgress.total}…
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSynthesis(s => !s)}
            className={`flex items-center gap-1 !py-1 !px-2.5 !text-xs scholar-btn-secondary ${showSynthesis ? 'bg-scholar-navy/10 dark:bg-scholar-navy/30' : ''}`}
            title="Synthesis reports"
          >
            <BookText className="w-3 h-3" /> Synthesis
          </button>
          {/* Export dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExport(s => !s)}
              className="scholar-btn-secondary !py-1 !px-2.5 !text-xs flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> Export
            </button>
            {showExport && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowExport(false)} />
                <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-lg border border-scholar-border dark:border-scholar-dark-border py-1 z-20">
                  <button
                    onClick={() => { window.api.exports.matrixCsv(projectId); setShowExport(false) }}
                    className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    CSV
                  </button>
                  <button
                    onClick={() => { window.api.exports.matrixXlsx(projectId); setShowExport(false) }}
                    className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    XLSX
                  </button>
                </div>
              </>
            )}
          </div>
          <button
            onClick={() => setShowAddColumn(true)}
            className="scholar-btn-secondary !py-1 !px-3 !text-xs"
          >
            + Column
          </button>
        </div>
      </div>

      {/* Content area: grid + optional synthesis sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Spreadsheet grid */}
        <div className="flex-1 overflow-auto">
          <table className="border-collapse min-w-full">
            <thead className="sticky top-0 z-10">
              <tr className="bg-gray-50 dark:bg-scholar-dark-surface">
                {/* Frozen citation column */}
                <th className="sticky left-0 z-20 bg-gray-50 dark:bg-scholar-dark-surface border-b border-r border-scholar-border dark:border-scholar-dark-border px-3 py-2 text-left min-w-[220px] max-w-[220px]">
                  <span className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
                    Paper
                  </span>
                </th>

                {/* Data columns */}
                {columns.map(col => {
                  const isFilling = aiFillingColumn === col.id
                  return (
                    <th
                      key={col.id}
                      className="border-b border-r border-scholar-border dark:border-scholar-dark-border px-2 py-2 text-left min-w-[160px] max-w-[200px] group"
                    >
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setConfigColumn(col)}
                          className="text-xs font-medium text-gray-700 dark:text-gray-300 hover:text-scholar-navy dark:hover:text-scholar-navy-light truncate text-left flex-1"
                          title={col.description || col.name}
                        >
                          {col.name}
                        </button>
                        <span className="text-[9px] text-gray-400 shrink-0">
                          {col.column_type === 'text' ? '' : col.column_type}
                        </span>
                        {isFilling ? (
                          <button
                            onClick={() => cancelBatchFill(projectId, col.id)}
                            className="shrink-0 p-0.5 text-scholar-gold hover:text-red-500 transition-colors"
                            title="Cancel AI fill"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            onClick={() => startBatchFill(projectId, col.id)}
                            className="shrink-0 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-scholar-gold"
                            title="AI fill column"
                          >
                            <Sparkles className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {isFilling && (
                          <Loader2 className="w-2.5 h-2.5 text-scholar-gold animate-spin shrink-0" />
                        )}
                        {stats?.byColumn[col.id] && (
                          <CompletionBar
                            filled={stats.byColumn[col.id].filled}
                            total={stats.byColumn[col.id].total}
                            className="flex-1"
                          />
                        )}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>

            <tbody>
              {rows.map(row => (
                <tr key={row.paper_id} className="group hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                  {/* Frozen citation column */}
                  <td className="sticky left-0 z-10 bg-white dark:bg-scholar-dark-bg group-hover:bg-gray-50/80 dark:group-hover:bg-gray-800/50 border-b border-r border-scholar-border dark:border-scholar-dark-border px-3 py-2 min-w-[220px] max-w-[220px]">
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate" title={row.paper_title}>
                      {row.paper_title}
                    </p>
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">
                      {row.paper_authors}{row.paper_year && ` (${row.paper_year})`}
                    </p>
                    {stats?.byPaper[row.paper_id] && (
                      <CompletionBar
                        filled={stats.byPaper[row.paper_id].filled}
                        total={stats.byPaper[row.paper_id].total}
                        className="mt-1"
                      />
                    )}
                  </td>

                  {/* Data cells */}
                  {columns.map(col => (
                    <td
                      key={col.id}
                      className="border-b border-r border-scholar-border dark:border-scholar-dark-border min-w-[160px] max-w-[200px] h-[72px] align-top"
                    >
                      <MatrixCell
                        projectId={projectId}
                        paperId={row.paper_id}
                        column={col}
                        cell={row.cells[col.id]}
                        onOpenSource={() => setSourceCell({
                          paperId: row.paper_id,
                          columnId: col.id,
                          columnName: col.name
                        })}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Synthesis panel */}
        {showSynthesis && (
          <SynthesisPanel
            projectId={projectId}
            onClose={() => setShowSynthesis(false)}
          />
        )}
      </div>

      {/* Column config dialog */}
      {(showAddColumn || configColumn) && (
        <ColumnConfigDialog
          projectId={projectId}
          column={configColumn}
          onClose={() => { setShowAddColumn(false); setConfigColumn(undefined); loadStats(projectId) }}
        />
      )}

      {/* Cell source dialog */}
      {sourceCell && (
        <CellSourceDialog
          projectId={projectId}
          paperId={sourceCell.paperId}
          columnId={sourceCell.columnId}
          columnName={sourceCell.columnName}
          cell={rows.find(r => r.paper_id === sourceCell.paperId)?.cells[sourceCell.columnId]}
          onClose={() => setSourceCell(null)}
        />
      )}
    </div>
  )
}
