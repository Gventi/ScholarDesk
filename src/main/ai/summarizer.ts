import OpenAI from 'openai'

const OLLAMA_BASE_URL = 'http://localhost:11434/v1'
const MODEL = 'gemma4:27b'

let client: OpenAI | null = null

export function initAI(): void {
  client = new OpenAI({ baseURL: OLLAMA_BASE_URL, apiKey: 'ollama' })
}

export function isAIConfigured(): boolean {
  return client !== null
}

export function getClient(): OpenAI | null {
  return client
}

export async function checkOllamaHealth(): Promise<{ running: boolean; modelAvailable: boolean }> {
  try {
    const res = await fetch('http://localhost:11434/api/tags')
    if (!res.ok) return { running: false, modelAvailable: false }
    const data = await res.json() as { models: { name: string }[] }
    const modelAvailable = data.models.some(m => m.name.startsWith('gemma4'))
    return { running: true, modelAvailable }
  } catch {
    return { running: false, modelAvailable: false }
  }
}

export interface AISummaryResult {
  summary: string
  keywords: string[]
  suggested_category?: string
  key_findings?: string[]
  methodology?: string
  limitations?: string
}

export async function summarizePaper(
  title: string,
  abstract: string,
  bodyText: string,
  existingCategories: string[]
): Promise<AISummaryResult> {
  if (!client) {
    throw new Error('AI not configured. Ensure Ollama is running.')
  }

  const truncatedBody = bodyText.substring(0, 2000)
  const categoriesStr =
    existingCategories.length > 0
      ? `\n\nExisting categories in the user's library: ${existingCategories.join(', ')}. Prefer assigning to one of these. Only suggest a new category if none fit.`
      : ''

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1200,
    messages: [
      {
        role: 'system',
        content: `You are a research assistant helping a Psychology/Social Science scholar organize their PDF library. Given information about an academic paper, provide a structured analysis.${categoriesStr}`
      },
      {
        role: 'user',
        content: `Analyze this paper:

Title: ${title || 'Unknown'}
Abstract: ${abstract || 'Not available'}
Opening text: ${truncatedBody}

Respond in this exact JSON format (no markdown, no code fences):
{
  "summary": "2-3 sentence summary focusing on the paper's contribution and key findings",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "suggested_category": "Most appropriate category name",
  "key_findings": ["Finding 1", "Finding 2", "Finding 3"],
  "methodology": "Brief description of research methods used",
  "limitations": "Key limitations noted by authors or evident from the abstract"
}`
      }
    ]
  })

  const text = response.choices[0].message.content ?? ''

  try {
    const parsed = JSON.parse(text) as AISummaryResult
    return {
      summary: parsed.summary || '',
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
      suggested_category: parsed.suggested_category,
      key_findings: Array.isArray(parsed.key_findings) ? parsed.key_findings : undefined,
      methodology: parsed.methodology || undefined,
      limitations: parsed.limitations || undefined
    }
  } catch {
    return {
      summary: text.substring(0, 500),
      keywords: [],
      suggested_category: undefined
    }
  }
}
