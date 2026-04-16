import { useState, useEffect } from 'react'
import { X, Check, Moon, Sun, AlertCircle, RefreshCw } from 'lucide-react'

interface SettingsDialogProps {
  onClose: () => void
}

export default function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [ollamaStatus, setOllamaStatus] = useState<{ running: boolean; modelAvailable: boolean } | null>(null)
  const [theme, setTheme] = useState('light')
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    window.api.settings.getTheme().then(setTheme)
    checkStatus()
  }, [])

  const checkStatus = async () => {
    setChecking(true)
    const status = await window.api.ai.checkOllama()
    setOllamaStatus(status)
    setChecking(false)
  }

  const handleToggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    await window.api.settings.set('theme', newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center">
      <div className="scholar-card w-[500px] max-h-[600px] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-scholar-border dark:border-scholar-dark-border flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-scholar-navy dark:text-scholar-navy-light">
            Settings
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* AI Configuration */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              AI — Local (Ollama · gemma4:27b)
            </h3>

            {ollamaStatus === null ? (
              <p className="text-xs text-gray-400">Checking Ollama status...</p>
            ) : ollamaStatus.running ? (
              <div className="space-y-1">
                <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Ollama is running
                </p>
                {ollamaStatus.modelAvailable ? (
                  <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    gemma4:27b is available
                  </p>
                ) : (
                  <p className="text-xs text-amber-600 dark:text-amber-400 flex items-start gap-1">
                    <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                    <span>gemma4:27b not found — run: <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">ollama pull gemma4:27b</code></span>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-red-500 flex items-start gap-1">
                <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                <span>Ollama is not running — start it with: <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">ollama serve</code></span>
              </p>
            )}

            <button
              onClick={checkStatus}
              disabled={checking}
              className="scholar-btn-secondary !text-xs !py-1.5 mt-2 flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Checking...' : 'Refresh Status'}
            </button>
          </div>

          {/* Theme */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Appearance
            </h3>
            <button
              onClick={handleToggleTheme}
              className="scholar-btn-secondary"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4" />
                  Switch to Dark Mode
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4" />
                  Switch to Light Mode
                </>
              )}
            </button>
          </div>

          {/* Data */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Data
            </h3>
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  onClick={() => window.api.exports.backup()}
                  className="scholar-btn-secondary !text-xs !py-1.5"
                >
                  Create Backup
                </button>
                <button
                  onClick={async () => {
                    await window.api.exports.restore()
                  }}
                  className="scholar-btn-secondary !text-xs !py-1.5"
                >
                  Restore from Backup
                </button>
              </div>
              <button
                onClick={() => window.api.exports.libraryXlsx()}
                className="scholar-btn-secondary !text-xs !py-1.5"
              >
                Export Library to XLSX
              </button>
            </div>
          </div>

          {/* About */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              About
            </h3>
            <p className="text-xs text-gray-500">
              ScholarDesk v1.0.0 — Research PDF Organizer & Analyzer
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Built for Psychology & Social Science research
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
