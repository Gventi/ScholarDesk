import { getClient } from './summarizer'

const MODEL = 'gemma4:27b'

export interface PaperMetadata {
  id: string
  title?: string
  abstract?: string
  summary?: string
  ai_keywords?: string
}

export interface RelevanceResult {
  paperId: string
  score: number
  rationale: string
  title?: string
}

export interface ScanProgress {
  done: number
  total: number
}

export async function scanLibraryRelevance(
  researchQuestion: string,
  papers: PaperMetadata[],
  cancelToken: { cancelled: boolean },
  onProgress: (progress: ScanProgress) => void
): Promise<RelevanceResult[]> {
  const client = getClient()
  if (!client) throw new Error('AI not configured.')

  const results: RelevanceResult[] = []
  const batchSize = 10
  const totalBatches = Math.ceil(papers.length / batchSize)

  for (let b = 0; b < totalBatches; b++) {
    if (cancelToken.cancelled) break

    const batch = papers.slice(b * batchSize, (b + 1) * batchSize)

    const paperList = batch.map((p, i) => {
      const keywords = p.ai_keywords ? ` | Keywords: ${p.ai_keywords}` : ''
      const abstract = p.abstract ? p.abstract.substring(0, 300) : 'No abstract'
      const summary = p.summary ? ` | Summary: ${p.summary.substring(0, 200)}` : ''
      return `[${i}] "${p.title || 'Untitled'}" — ${abstract}${summary}${keywords}`
    }).join('\n\n')

    try {
      const response = await client.chat.completions.create({
        model: MODEL,
        max_tokens: 1500,
        messages: [
          {
            role: 'system',
            content: 'You are a research librarian. Given a research question and a batch of paper metadata, rate each paper\'s relevance from 1 (unrelated) to 5 (directly addresses the question). Be generous — include papers that are methodologically or theoretically relevant even if not a direct match.'
          },
          {
            role: 'user',
            content: `RESEARCH QUESTION: ${researchQuestion}

PAPERS:
${paperList}

Rate each paper's relevance. Respond in this exact JSON format (no markdown, no code fences):
[
  { "paper_index": 0, "score": 3, "rationale": "One sentence explanation" },
  ...
]

Include ALL papers in the batch. Score 1-5: 1=unrelated, 2=tangential, 3=somewhat relevant, 4=highly relevant, 5=directly addresses the question.`
          }
        ]
      })

      const text = response.choices[0].message.content?.trim() ?? '[]'
      try {
        const parsed = JSON.parse(text) as Array<{ paper_index: number; score: number; rationale: string }>
        for (const item of parsed) {
          const paper = batch[item.paper_index]
          if (paper) {
            results.push({
              paperId: paper.id,
              score: Math.min(5, Math.max(1, item.score || 1)),
              rationale: item.rationale || '',
              title: paper.title
            })
          }
        }
      } catch {
        for (const paper of batch) {
          results.push({ paperId: paper.id, score: 2, rationale: 'Could not assess', title: paper.title })
        }
      }
    } catch (err) {
      console.error(`Librarian scan batch ${b} error:`, err)
      for (const paper of batch) {
        results.push({ paperId: paper.id, score: 2, rationale: 'Scan error', title: paper.title })
      }
    }

    onProgress({ done: b + 1, total: totalBatches })
  }

  return results.sort((a, b) => b.score - a.score)
}

export interface SearchStrings {
  pubmed: string
  psycinfo: string
  googleScholar: string
  concepts: string[]
}

export async function generateSearchStrings(
  researchQuestion: string,
  matchedPaperTitles: string[],
  matchedKeywords: string[]
): Promise<SearchStrings> {
  const client = getClient()
  if (!client) throw new Error('AI not configured.')

  const titlesStr = matchedPaperTitles.slice(0, 15).map(t => `- ${t}`).join('\n')
  const keywordsStr = matchedKeywords.length > 0
    ? `\nKEYWORDS FROM MATCHED PAPERS: ${[...new Set(matchedKeywords)].slice(0, 30).join(', ')}`
    : ''

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1500,
    messages: [
      {
        role: 'system',
        content: 'You are an academic research librarian specializing in systematic review search strategy. Generate database-specific boolean search strings that will help find relevant papers.'
      },
      {
        role: 'user',
        content: `Generate boolean search strings for this research question:

RESEARCH QUESTION: ${researchQuestion}

RELEVANT PAPERS ALREADY FOUND:
${titlesStr}
${keywordsStr}

Generate search strings for three databases. Respond in this exact JSON format (no markdown, no code fences):
{
  "pubmed": "Boolean search string using MeSH terms where appropriate, AND/OR operators, field tags like [MeSH] and [tiab]",
  "psycinfo": "Boolean search string using APA thesaurus terms, field codes like DE and TI, AND/OR operators",
  "googleScholar": "Simpler search using quoted phrases and OR, suitable for Google Scholar's search box",
  "concepts": ["concept1", "concept2", "concept3"]
}

Make the search strings comprehensive but not overly broad. Use appropriate truncation (*) where helpful.`
      }
    ]
  })

  const text = response.choices[0].message.content?.trim() ?? '{}'
  try {
    const parsed = JSON.parse(text) as SearchStrings
    return {
      pubmed: parsed.pubmed || '',
      psycinfo: parsed.psycinfo || '',
      googleScholar: parsed.googleScholar || '',
      concepts: Array.isArray(parsed.concepts) ? parsed.concepts : []
    }
  } catch {
    return { pubmed: '', psycinfo: '', googleScholar: '', concepts: [] }
  }
}
