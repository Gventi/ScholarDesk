import { useEffect, useState, useRef, useMemo } from 'react'
import { useLibraryStore, Paper, Tag } from '../../stores/library-store'
import { FileText, Star, Check, ClipboardCopy, Sparkles, ExternalLink, RefreshCw, Plus, X, Link2 } from 'lucide-react'

const SOURCE_TYPES = [
  { value: 'journal-article', label: 'Journal Article' },
  { value: 'book', label: 'Book' },
  { value: 'book-chapter', label: 'Book Chapter' },
  { value: 'conference-paper', label: 'Conference Paper' },
  { value: 'report', label: 'Report' },
  { value: 'dissertation', label: 'Dissertation' },
  { value: 'webpage', label: 'Webpage' }
]

export default function PaperDetail() {
  const { selectedPaperId, updatePaper, deletePapers, papers: allPapers, tags: allTags, selectPaper } = useLibraryStore()
  const [paper, setPaper] = useState<Paper | null>(null)
  const [citation, setCitation] = useState('')
  const [tags, setTags] = useState<Tag[]>([])
  const [copied, setCopied] = useState(false)
  const [copiedInText, setCopiedInText] = useState<string | null>(null)
  const [copiedBibTex, setCopiedBibTex] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [localNotes, setLocalNotes] = useState('')
  const [showTagInput, setShowTagInput] = useState(false)
  const [tagQuery, setTagQuery] = useState('')
  const notesTimerRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (!selectedPaperId) {
      setPaper(null)
      setLocalNotes('')
      setShowTagInput(false)
      return
    }

    window.api.papers.getById(selectedPaperId).then((p) => {
      const loaded = p as Paper
      setPaper(loaded)
      setLocalNotes(loaded.notes || '')
    })
    window.api.citations.formatAPA7(selectedPaperId).then(setCitation)
    window.api.tags.getForPaper(selectedPaperId).then((t) => setTags(t as Tag[]))
  }, [selectedPaperId])

  const relatedPapers = useMemo(() => {
    if (!paper) return []
    let paperKeywords: string[] = []
    try {
      if (paper.ai_keywords) paperKeywords = JSON.parse(paper.ai_keywords)
    } catch { /* ignore */ }
    const paperCategory = paper.ai_category
    if (paperKeywords.length === 0 && !paperCategory) return []
    return allPapers
      .filter(p => p.id !== paper.id)
      .map(p => {
        let score = 0
        try {
          const otherKws = p.ai_keywords ? JSON.parse(p.ai_keywords) as string[] : []
          score += paperKeywords.filter(k => otherKws.some(ok => ok.toLowerCase() === k.toLowerCase())).length * 2
        } catch { /* ignore */ }
        if (paperCategory && p.ai_category === paperCategory) score += 3
        return { paper: p, score }
      })
      .filter(r => r.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
  }, [paper?.id, paper?.ai_keywords, paper?.ai_category, allPapers])

  if (!paper) {
    return (
      <div className="w-80 shrink-0 bg-white dark:bg-scholar-dark-surface flex items-center justify-center text-gray-400 dark:text-gray-500">
        <div className="text-center px-8">
          <FileText className="w-10 h-10 mx-auto mb-3" strokeWidth={1} />
          <p className="text-sm">Select a paper to view details</p>
        </div>
      </div>
    )
  }

  const handleCopyCitation = async () => {
    await window.api.citations.copyToClipboard(paper.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyInText = async (mode: 'parenthetical' | 'narrative') => {
    const text = await window.api.citations.formatInText(paper.id, mode)
    await navigator.clipboard.writeText(text)
    setCopiedInText(mode)
    setTimeout(() => setCopiedInText(null), 2000)
  }

  const handleCopyBibTeX = async () => {
    await window.api.citations.exportBibTeX(paper.id)
    setCopiedBibTex(true)
    setTimeout(() => setCopiedBibTex(false), 2000)
  }

  const handleToggleFavorite = () => {
    updatePaper(paper.id, { favorite: paper.favorite ? 0 : 1 })
    setPaper({ ...paper, favorite: paper.favorite ? 0 : 1 })
  }

  const handleSummarize = async () => {
    setSummarizing(true)
    try {
      const result = await window.api.ai.summarize(paper.id)
      setPaper({
        ...paper,
        summary: result.summary,
        ai_category: result.suggested_category,
        ai_key_findings: result.key_findings?.length ? JSON.stringify(result.key_findings) : undefined,
        ai_methodology: result.methodology || undefined,
        ai_limitations: result.limitations || undefined
      })
    } catch {
      // AI error
    }
    setSummarizing(false)
  }

  const handleDelete = async () => {
    await deletePapers([paper.id])
  }

  const handleReadStatus = (status: 'unread' | 'reading' | 'read' | 'reviewed') => {
    updatePaper(paper.id, { read_status: status })
    setPaper({ ...paper, read_status: status as Paper['read_status'] })
  }

  const handleRating = (rating: number) => {
    const newRating = paper.rating === rating ? undefined : rating
    updatePaper(paper.id, { rating: newRating })
    setPaper({ ...paper, rating: newRating })
  }

  const handleSourceTypeChange = (sourceType: string) => {
    updatePaper(paper.id, { source_type: sourceType })
    setPaper({ ...paper, source_type: sourceType })
    // Refresh APA7 citation after type change
    setTimeout(() => {
      window.api.citations.formatAPA7(paper.id).then(setCitation)
    }, 100)
  }

  const handleFieldBlur = (field: keyof Paper, value: string) => {
    const trimmed = value.trim()
    updatePaper(paper.id, { [field]: trimmed || undefined })
  }

  const handleNotesChange = (value: string) => {
    setLocalNotes(value)
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current)
    notesTimerRef.current = setTimeout(() => {
      updatePaper(paper.id, { notes: value })
    }, 800)
  }

  const handleAddTag = async (tagId: string) => {
    await window.api.tags.addToPaper(paper.id, tagId)
    const updated = await window.api.tags.getForPaper(paper.id) as Tag[]
    setTags(updated)
    setShowTagInput(false)
    setTagQuery('')
  }

  const handleCreateAndAddTag = async (name: string) => {
    const tag = await window.api.tags.create(name) as Tag
    await window.api.tags.addToPaper(paper.id, tag.id)
    const updated = await window.api.tags.getForPaper(paper.id) as Tag[]
    setTags(updated)
    setShowTagInput(false)
    setTagQuery('')
  }

  const handleRemoveTag = async (tagId: string) => {
    await window.api.tags.removeFromPaper(paper.id, tagId)
    setTags(tags.filter(t => t.id !== tagId))
  }

  const filteredTags = allTags
    .filter(t => !tags.some(pt => pt.id === t.id))
    .filter(t => !tagQuery || t.name.toLowerCase().includes(tagQuery.toLowerCase()))

  const authors = paper.authors
    ? [...paper.authors]
        .sort((a, b) => a.position - b.position)
        .map((a) => `${a.given_name} ${a.family_name}`.trim())
        .join(', ')
    : 'Unknown'

  const sourceType = paper.source_type || 'journal-article'

  return (
    <div className="w-80 shrink-0 bg-white dark:bg-scholar-dark-surface overflow-y-auto">
      <div className="p-4 space-y-5">
        {/* Title & Authors */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-serif text-base font-semibold leading-snug text-gray-900 dark:text-gray-100">
              {paper.title || 'Untitled'}
            </h2>
            <div className="flex items-center gap-1 shrink-0 mt-0.5">
              <button
                onClick={() => window.api.file.openPdf(paper.id)}
                className="p-1 text-scholar-navy dark:text-scholar-navy-light hover:bg-scholar-navy/10 rounded transition-colors"
                title="Open PDF"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                onClick={handleToggleFavorite}
                title={paper.favorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star
                  className={`w-5 h-5 ${paper.favorite ? 'text-scholar-gold fill-scholar-gold' : 'text-gray-300 dark:text-gray-600'}`}
                  fill={paper.favorite ? 'currentColor' : 'none'}
                  strokeWidth={1.5}
                />
              </button>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{authors}</p>
          {paper.journal && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 italic">
              {paper.journal}
              {paper.volume && `, ${paper.volume}`}
              {paper.issue && `(${paper.issue})`}
              {paper.pages && `, ${paper.pages}`}
              {paper.publication_date && ` (${paper.publication_date.substring(0, 4)})`}
            </p>
          )}
          {paper.doi && (
            <p className="text-xs text-scholar-navy dark:text-scholar-navy-light mt-1 font-mono truncate">
              {paper.doi}
            </p>
          )}
        </div>

        {/* Source Type */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
            Source Type
          </p>
          <select
            value={sourceType}
            onChange={e => handleSourceTypeChange(e.target.value)}
            className="w-full text-xs px-2 py-1.5 border border-scholar-border dark:border-scholar-dark-border rounded bg-white dark:bg-scholar-dark-bg focus:outline-none focus:border-scholar-gold"
          >
            {SOURCE_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        {/* Conditional extra fields by source type */}
        {(sourceType === 'book' || sourceType === 'book-chapter') && (
          <div className="space-y-2">
            {sourceType === 'book-chapter' && (
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">Book Title</label>
                <input
                  type="text"
                  defaultValue={paper.book_title || ''}
                  onBlur={e => handleFieldBlur('book_title', e.target.value)}
                  className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
                  placeholder="Book title..."
                />
              </div>
            )}
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">
                {sourceType === 'book-chapter' ? 'Editors' : 'Edition'}
              </label>
              <input
                type="text"
                defaultValue={sourceType === 'book-chapter' ? (paper.editors || '') : (paper.edition || '')}
                onBlur={e => handleFieldBlur(sourceType === 'book-chapter' ? 'editors' : 'edition', e.target.value)}
                className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
                placeholder={sourceType === 'book-chapter' ? 'e.g. Smith, J.' : 'e.g. 3rd'}
              />
            </div>
          </div>
        )}

        {sourceType === 'conference-paper' && (
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">Conference</label>
            <input
              type="text"
              defaultValue={paper.conference_name || ''}
              onBlur={e => handleFieldBlur('conference_name', e.target.value)}
              className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
              placeholder="Conference name..."
            />
          </div>
        )}

        {(sourceType === 'report' || sourceType === 'dissertation') && (
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">Institution</label>
            <input
              type="text"
              defaultValue={paper.institution || ''}
              onBlur={e => handleFieldBlur('institution', e.target.value)}
              className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
              placeholder="Institution..."
            />
          </div>
        )}

        {sourceType === 'webpage' && (
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">Access Date</label>
            <input
              type="date"
              defaultValue={paper.access_date || ''}
              onBlur={e => handleFieldBlur('access_date', e.target.value)}
              className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
            />
          </div>
        )}

        {/* Read status */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
            Status
          </p>
          <div className="flex gap-1">
            {(['unread', 'reading', 'read', 'reviewed'] as const).map((status) => (
              <button
                key={status}
                onClick={() => handleReadStatus(status)}
                className={`px-2.5 py-1 rounded text-xs capitalize transition-colors ${
                  paper.read_status === status
                    ? 'bg-scholar-navy text-white dark:bg-scholar-navy-light'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Star Rating */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
            Rating
          </p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleRating(star)}
                className={`text-lg transition-colors ${
                  (paper.rating || 0) >= star
                    ? 'text-scholar-gold'
                    : 'text-gray-300 dark:text-gray-600 hover:text-scholar-gold/50'
                }`}
              >
                ★
              </button>
            ))}
            {paper.rating && (
              <span className="text-xs text-gray-400 ml-1 self-center">{paper.rating}/5</span>
            )}
          </div>
        </div>

        {/* APA 7 Citation */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
              APA 7 Citation
            </p>
            <button
              onClick={handleCopyCitation}
              className="text-xs text-scholar-navy dark:text-scholar-navy-light hover:underline flex items-center gap-1"
            >
              {copied ? (
                <><Check className="w-3 h-3" /> Copied</>
              ) : (
                <><ClipboardCopy className="w-3 h-3" /> Copy</>
              )}
            </button>
          </div>
          <div className="text-xs text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 leading-relaxed"
               style={{ textIndent: '-2em', paddingLeft: 'calc(0.75rem + 2em)' }}>
            {citation || 'Citation not available'}
          </div>
        </div>

        {/* In-text Citations */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
            In-Text Citation
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handleCopyInText('parenthetical')}
              className={`flex-1 text-xs py-1.5 px-2 rounded border transition-colors ${
                copiedInText === 'parenthetical'
                  ? 'border-scholar-gold bg-scholar-gold/10 text-scholar-gold'
                  : 'border-scholar-border dark:border-scholar-dark-border hover:border-scholar-gold text-gray-600 dark:text-gray-400'
              }`}
              title="(Author, Year)"
            >
              {copiedInText === 'parenthetical' ? <><Check className="w-3 h-3 inline mr-1" />Copied</> : 'Parenthetical'}
            </button>
            <button
              onClick={() => handleCopyInText('narrative')}
              className={`flex-1 text-xs py-1.5 px-2 rounded border transition-colors ${
                copiedInText === 'narrative'
                  ? 'border-scholar-gold bg-scholar-gold/10 text-scholar-gold'
                  : 'border-scholar-border dark:border-scholar-dark-border hover:border-scholar-gold text-gray-600 dark:text-gray-400'
              }`}
              title="Author (Year)"
            >
              {copiedInText === 'narrative' ? <><Check className="w-3 h-3 inline mr-1" />Copied</> : 'Narrative'}
            </button>
            <button
              onClick={handleCopyBibTeX}
              className={`text-xs py-1.5 px-2 rounded border transition-colors ${
                copiedBibTex
                  ? 'border-scholar-gold bg-scholar-gold/10 text-scholar-gold'
                  : 'border-scholar-border dark:border-scholar-dark-border hover:border-scholar-gold text-gray-600 dark:text-gray-400'
              }`}
              title="BibTeX"
            >
              {copiedBibTex ? <Check className="w-3 h-3" /> : 'BibTeX'}
            </button>
          </div>
        </div>

        {/* AI Analysis */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
              AI Analysis
            </p>
            <button
              onClick={handleSummarize}
              disabled={summarizing}
              className="text-xs text-scholar-gold dark:text-scholar-gold-light hover:underline disabled:opacity-50 flex items-center gap-1"
            >
              {paper.summary ? (
                <><RefreshCw className={`w-3 h-3 ${summarizing ? 'animate-spin' : ''}`} />{summarizing ? 'Analyzing...' : 'Regenerate'}</>
              ) : (
                <><Sparkles className="w-3 h-3" />{summarizing ? 'Analyzing...' : 'Generate'}</>
              )}
            </button>
          </div>

          {paper.summary ? (
            <div className="space-y-3">
              {/* Summary */}
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                {paper.summary}
              </p>

              {/* Key Findings */}
              {paper.ai_key_findings && (() => {
                try {
                  const findings = JSON.parse(paper.ai_key_findings) as string[]
                  if (findings.length > 0) {
                    return (
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">
                          Key Findings
                        </p>
                        <ul className="space-y-1">
                          {findings.map((f, i) => (
                            <li key={i} className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed flex gap-1.5">
                              <span className="text-scholar-gold shrink-0 mt-0.5">&#8226;</span>
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  }
                } catch { /* ignore */ }
                return null
              })()}

              {/* Methodology */}
              {paper.ai_methodology && (
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">
                    Methodology
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {paper.ai_methodology}
                  </p>
                </div>
              )}

              {/* Limitations */}
              {paper.ai_limitations && (
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">
                    Limitations
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {paper.ai_limitations}
                  </p>
                </div>
              )}

              {/* Category + Keywords */}
              <div className="flex flex-wrap gap-1.5">
                {paper.ai_category && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-scholar-gold/10 text-scholar-gold dark:text-scholar-gold-light font-medium">
                    {paper.ai_category}
                  </span>
                )}
                {paper.ai_keywords && (() => {
                  try {
                    const kws = JSON.parse(paper.ai_keywords) as string[]
                    return kws.map(kw => (
                      <span key={kw} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">
                        {kw}
                      </span>
                    ))
                  } catch { return null }
                })()}
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">
              {summarizing ? 'Generating analysis...' : 'No analysis yet'}
            </p>
          )}
        </div>

        {/* Notes */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
            Notes
          </p>
          <textarea
            value={localNotes}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder="Add notes about this paper..."
            className="w-full text-xs px-3 py-2 border border-scholar-border dark:border-scholar-dark-border rounded-lg bg-gray-50 dark:bg-gray-800/50 focus:outline-none focus:border-scholar-gold resize-none leading-relaxed"
            rows={4}
          />
        </div>

        {/* Tags */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
              Tags
            </p>
            <button
              onClick={() => setShowTagInput(!showTagInput)}
              className="text-gray-400 hover:text-scholar-navy dark:hover:text-scholar-navy-light transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 flex items-center gap-1 group"
                style={tag.color ? { backgroundColor: tag.color + '20', color: tag.color } : {}}
              >
                {tag.name}
                <button
                  onClick={() => handleRemoveTag(tag.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {tags.length === 0 && !showTagInput && (
              <span className="text-xs text-gray-400 italic">No tags</span>
            )}
          </div>
          {showTagInput && (
            <div className="mt-2">
              <input
                type="text"
                value={tagQuery}
                onChange={(e) => setTagQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tagQuery.trim()) {
                    const exact = filteredTags.find(t => t.name.toLowerCase() === tagQuery.toLowerCase())
                    if (exact) handleAddTag(exact.id)
                    else handleCreateAndAddTag(tagQuery.trim())
                  }
                  if (e.key === 'Escape') { setShowTagInput(false); setTagQuery('') }
                }}
                placeholder="Type tag name..."
                className="w-full text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded focus:outline-none focus:border-scholar-gold bg-white dark:bg-scholar-dark-bg"
                autoFocus
              />
              {tagQuery && filteredTags.length > 0 && (
                <div className="mt-1 border border-scholar-border dark:border-scholar-dark-border rounded bg-white dark:bg-scholar-dark-bg max-h-24 overflow-y-auto">
                  {filteredTags.slice(0, 5).map(t => (
                    <button
                      key={t.id}
                      onClick={() => handleAddTag(t.id)}
                      className="w-full text-left text-xs px-2 py-1 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Abstract */}
        {paper.abstract && (
          <div>
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
              Abstract
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {paper.abstract}
            </p>
          </div>
        )}

        {/* Related Papers */}
        {relatedPapers.length > 0 && (
          <div>
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1.5">
              <Link2 className="w-3 h-3 inline mr-1" />
              Related Papers
            </p>
            <div className="space-y-1">
              {relatedPapers.map(({ paper: rp }) => {
                const rpAuthor = rp.authors?.length
                  ? [...rp.authors].sort((a, b) => a.position - b.position)[0].family_name
                  : 'Unknown'
                const rpYear = rp.publication_date?.substring(0, 4) || ''
                return (
                  <button
                    key={rp.id}
                    onClick={() => selectPaper(rp.id)}
                    className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors group"
                  >
                    <span className="text-gray-600 dark:text-gray-400">
                      {rpAuthor}{rpYear ? ` (${rpYear})` : ''}
                    </span>
                    <span className="text-gray-400 mx-1">&mdash;</span>
                    <span className="text-gray-700 dark:text-gray-300 group-hover:text-scholar-navy dark:group-hover:text-scholar-navy-light">
                      {rp.title?.substring(0, 60)}{(rp.title?.length || 0) > 60 ? '...' : ''}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 border-t border-scholar-border dark:border-scholar-dark-border">
          <button
            onClick={handleDelete}
            className="text-xs text-red-500 hover:text-red-700 hover:underline"
          >
            Remove from library
          </button>
        </div>
      </div>
    </div>
  )
}
