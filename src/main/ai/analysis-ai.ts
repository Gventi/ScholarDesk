import { getClient } from './summarizer'
import { getFullText } from '../database/papers-repo'
import { getPapersForProject, getProjectById } from '../database/projects-repo'
import { upsertAnalysis } from '../database/analysis-repo'

const MODEL = 'gemma4:27b'

export interface AnalysisExtractionResult {
  study_design: string
  sample_description: string
  key_statistics: string
  qualitative_findings: string
  theoretical_framework: string
  relevance_assessment: string
  relevance_rating: number
}

export async function extractPaperAnalysis(
  paper: { id: string; title?: string; abstract?: string; summary?: string; fullText?: string },
  researchFocus?: string
): Promise<AnalysisExtractionResult> {
  const client = getClient()
  if (!client) throw new Error('AI not configured.')

  const truncatedBody = paper.fullText ? paper.fullText.substring(0, 6000) : ''

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1500,
    messages: [
      {
        role: 'system',
        content: `You are an academic research assistant performing structured data extraction from scholarly papers. Extract information systematically and precisely. Use the full text when available for detailed extraction of statistics, sample information, and theoretical frameworks.
Research Focus: ${researchFocus || 'Not specified'}`
      },
      {
        role: 'user',
        content: `Extract structured analysis from this paper:

TITLE: ${paper.title || 'Unknown'}
ABSTRACT: ${paper.abstract || 'Not available'}
SUMMARY: ${paper.summary || 'Not available'}
${truncatedBody ? `\nFULL TEXT (excerpt):\n${truncatedBody}` : ''}

Respond in this exact JSON format (no markdown, no code fences):
{
  "study_design": "Quantitative / Qualitative / Mixed Methods / Theoretical / Meta-Analysis / Systematic Review",
  "sample_description": "Sample size, demographics, recruitment details. Use 'N/A' if not applicable.",
  "key_statistics": "Effect sizes, p-values, confidence intervals, statistical tests used. Use 'N/A' for qualitative/theoretical papers.",
  "qualitative_findings": "Themes, codes, key participant quotes. Use 'N/A' for purely quantitative papers.",
  "theoretical_framework": "Theories, paradigms, conceptual models referenced or used",
  "relevance_assessment": "How this paper connects to the research focus. Be specific.",
  "relevance_rating": 3
}

For relevance_rating: 1=tangentially related, 2=somewhat related, 3=moderately relevant, 4=highly relevant, 5=directly addresses the research focus.`
      }
    ]
  })

  const text = response.choices[0].message.content?.trim() ?? '{}'

  try {
    const parsed = JSON.parse(text) as AnalysisExtractionResult
    return {
      study_design: parsed.study_design || 'Unknown',
      sample_description: parsed.sample_description || 'N/A',
      key_statistics: parsed.key_statistics || 'N/A',
      qualitative_findings: parsed.qualitative_findings || 'N/A',
      theoretical_framework: parsed.theoretical_framework || 'Not identified',
      relevance_assessment: parsed.relevance_assessment || 'Not assessed',
      relevance_rating: Math.min(5, Math.max(1, parsed.relevance_rating || 3))
    }
  } catch {
    return {
      study_design: 'Unknown',
      sample_description: 'N/A',
      key_statistics: 'N/A',
      qualitative_findings: 'N/A',
      theoretical_framework: 'Not identified',
      relevance_assessment: 'Extraction failed',
      relevance_rating: 3
    }
  }
}

export interface AnalysisBatchProgress {
  done: number
  total: number
  paperId?: string
}

export async function batchExtractAnalyses(
  projectId: string,
  cancelToken: { cancelled: boolean },
  onProgress: (progress: AnalysisBatchProgress) => void
): Promise<void> {
  const project = getProjectById(projectId)
  if (!project) throw new Error('Project not found')

  const papers = getPapersForProject(projectId)
  const total = papers.length

  for (let i = 0; i < papers.length; i++) {
    if (cancelToken.cancelled) break

    const paper = papers[i]
    try {
      const fullText = getFullText(paper.id)
      const result = await extractPaperAnalysis(
        { id: paper.id, title: paper.title, abstract: paper.abstract, summary: paper.summary, fullText },
        project.research_focus
      )
      upsertAnalysis(projectId, paper.id, {
        ...result,
        is_extracted: 1,
        date_extracted: new Date().toISOString()
      })
    } catch (err) {
      console.error(`Analysis extraction error for paper ${paper.id}:`, err)
    }

    onProgress({ done: i + 1, total, paperId: paper.id })
  }
}
