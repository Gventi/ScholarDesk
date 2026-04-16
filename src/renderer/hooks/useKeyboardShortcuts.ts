import { useEffect } from 'react'

interface UseKeyboardShortcutsProps {
  onOpenPalette: () => void
  onImport: () => void
  onNewProject: () => void
  onClosePalette: () => void
}

export function useKeyboardShortcuts({
  onOpenPalette,
  onImport,
  onNewProject,
  onClosePalette
}: UseKeyboardShortcutsProps): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey

      if (e.key === 'Escape') {
        onClosePalette()
        return
      }

      if (ctrl && e.key === 'k') {
        e.preventDefault()
        onOpenPalette()
        return
      }

      if (ctrl && e.key === 'i') {
        e.preventDefault()
        onImport()
        return
      }

      if (ctrl && e.shiftKey && e.key === 'N') {
        e.preventDefault()
        onNewProject()
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onOpenPalette, onImport, onNewProject, onClosePalette])
}
