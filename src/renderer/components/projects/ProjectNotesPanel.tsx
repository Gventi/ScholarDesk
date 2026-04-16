import { useState, useRef } from 'react'

interface ProjectNotesPanelProps {
  projectId: string
  notes: string
}

export default function ProjectNotesPanel({ projectId, notes: initialNotes }: ProjectNotesPanelProps) {
  const [notes, setNotes] = useState(initialNotes)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleChange = (value: string) => {
    setNotes(value)
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      await window.api.projects.updateNotes(projectId, value)
    }, 600)
  }

  const handleBlur = async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    await window.api.projects.updateNotes(projectId, notes)
  }

  return (
    <div className="border-b border-scholar-border dark:border-scholar-dark-border bg-white dark:bg-scholar-dark-surface px-3 py-1.5 shrink-0">
      <textarea
        value={notes}
        onChange={e => handleChange(e.target.value)}
        onBlur={handleBlur}
        placeholder="Project notes..."
        className="w-full h-24 text-xs text-gray-600 dark:text-gray-400 resize-none bg-transparent focus:outline-none placeholder:text-gray-300 dark:placeholder:text-gray-600 leading-relaxed"
      />
    </div>
  )
}
