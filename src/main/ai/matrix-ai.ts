import { getClient } from './summarizer'
import { getPaperById, getFullText } from '../database/papers-repo'
import { getColumnsForProject, upsertCell } from '../database/matrix-repo'
import { getProjectById } from '../database/projects-repo'
import { getMatrixData } from '../database/matrix-repo'

const MODEL = 'gemma4:27b'

export interface MatrixAIColumn {
  id: string
  name: string
  column_type: string
  description?: string
  ai_extraction_prompt?: string
}

export interface MatrixAIPaper {
  id: string
  title?: string
  abstract?: string
  summary?: string
  fullText?: string
}

export async function extractCellValue(
  paper: MatrixAIPaper,
  column: MatrixAIColumn
): Promise<string> {
  const client = getClient()
  if (!client) throw new Error('AI not configured.')

  const fieldDescription = column.ai_extraction_prompt || column.description || column.name
  const expectedFormat =
    column.column_type === 'number' ? 'a single number'
    : column.column_type === 'checkbox' ? 'true or false'
    : column.column_type === 'rating' ? 'a number from 1 to 5'
    : column.column_type === 'date' ? 'a date in YYYY-MM-DD format'
    : 'concise text (1-3 sentences max)'

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 200,
    messages: [
      {
        role: 'system',
        content: 'You are an academic research assistant performing systematic data extraction from papers. Be concise and precise.'
      },
      {
        role: 'user',
        content: `Extract the following field from this paper:

FIELD: ${column.name}
DESCRIPTION: ${fieldDescription}
EXPECTED FORMAT: ${expectedFormat}

PAPER TITLE: ${paper.title || 'Unknown'}
ABSTRACT: ${paper.abstract || 'Not available'}
SUMMARY: ${paper.summary || 'Not available'}
${paper.fullText ? `\nFULL TEXT (excerpt):\n${paper.fullText.substring(0, 4000)}` : ''}

Respond with ONLY the extracted value. If the information is not present or cannot be determined, respond exactly: Not reported.`
      }
    ]
  })

  const text = response.choices[0].message.content?.trim() ?? 'Not reported.'
  return text
}

export interface BatchProgress {
  done: number
  total: number
  paperId: string
}

export async function batchExtractColumn(
  projectId: string,
  columnId: string,
  cancelToken: { cancelled: boolean },
  onProgress: (progress: BatchProgress) => void
): Promise<void> {
  const columns = getColumnsForProject(projectId)
  const column = columns.find(c => c.id === columnId)
  if (!column) throw new Error('Column not found')

  const matrixData = getMatrixData(projectId)
  const rows = matrixData.rows
  const total = rows.length

  for (let i = 0; i < rows.length; i++) {
    if (cancelToken.cancelled) break

    const row = rows[i]
    const paper = getPaperById(row.paper_id)
    if (!paper) continue

    try {
      const fullText = getFullText(row.paper_id)
      const value = await extractCellValue(
        { id: paper.id, title: paper.title, abstract: paper.abstract, summary: paper.summary, fullText },
        column
      )
      upsertCell(projectId, row.paper_id, columnId, { value })
    } catch (err) {
      console.error(`AI extraction error for paper ${row.paper_id}:`, err)
    }

    onProgress({ done: i + 1, total, paperId: row.paper_id })
  }
}

export async function generateSynthesisReport(projectId: string): Promise<string> {
  const client = getClient()
  if (!client) throw new Error('AI not configured.')

  const project = getProjectById(projectId)
  if (!project) throw new Error('Project not found')

  const matrixData = getMatrixData(projectId)
  const { columns, rows } = matrixData

  const header = ['Paper', ...columns.map(c => c.name)].join(' | ')
  const separator = ['---', ...columns.map(() => '---')].join(' | ')
  const dataRows = rows.map(row => {
    const cells = columns.map(col => {
      const cell = row.cells[col.id]
      const val = cell?.value || '—'
      return val.length > 60 ? val.substring(0, 57) + '...' : val
    })
    const shortTitle = (row.paper_title || 'Untitled').substring(0, 40)
    return [shortTitle, ...cells].join(' | ')
  })

  const table = [header, separator, ...dataRows].join('\n')
  const truncatedTable = table.length > 8000 ? table.substring(0, 8000) + '\n[truncated]' : table

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 2000,
    messages: [
      {
        role: 'system',
        content: 'You are an expert academic research synthesizer. Generate a scholarly synthesis report based on the matrix data provided. Use APA in-text citations (Author, Year) format when referencing specific papers.'
      },
      {
        role: 'user',
        content: `PROJECT: ${project.name}
${project.description ? `DESCRIPTION: ${project.description}` : ''}

MATRIX DATA:
${truncatedTable}

Generate a synthesis report with these sections using markdown:
## Overview
## Convergent Findings
## Divergent Findings
## Methodological Patterns
## Research Gaps
## Thematic Summary

Be specific — reference actual data from the matrix. Use (Author, Year) citations.`
      }
    ]
  })

  return response.choices[0].message.content ?? ''
}
