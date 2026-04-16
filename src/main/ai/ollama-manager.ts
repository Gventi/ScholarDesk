import { spawn, ChildProcess } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'

const OLLAMA_HOST = 'http://localhost:11434'
const READY_TIMEOUT_MS = 30_000
const POLL_INTERVAL_MS = 500

let ollamaProcess: ChildProcess | null = null
let weStartedIt = false

async function isOllamaRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

function waitForReady(): Promise<boolean> {
  return new Promise((resolve) => {
    const deadline = Date.now() + READY_TIMEOUT_MS
    const poll = async () => {
      if (await isOllamaRunning()) { resolve(true); return }
      if (Date.now() >= deadline) { resolve(false); return }
      setTimeout(poll, POLL_INTERVAL_MS)
    }
    poll()
  })
}

function ollamaExecutable(): string {
  if (process.platform === 'win32') {
    const local = process.env['LOCALAPPDATA'] ?? ''
    return path.join(local, 'Programs', 'Ollama', 'ollama.exe')
  }
  if (process.platform === 'darwin') {
    // Try known install locations — Electron GUI apps don't inherit the full shell PATH
    const candidates = [
      '/usr/local/bin/ollama',     // Ollama.app standard installer (Intel + Apple Silicon)
      '/opt/homebrew/bin/ollama',  // Homebrew on Apple Silicon
      '/usr/bin/ollama',           // Rare system-wide install
    ]
    return candidates.find(p => existsSync(p)) ?? 'ollama'
  }
  // Linux: check Homebrew and common system paths before falling back to PATH
  const linuxCandidates = ['/usr/local/bin/ollama', '/usr/bin/ollama']
  return linuxCandidates.find(p => existsSync(p)) ?? 'ollama'
}

export async function ensureOllama(): Promise<void> {
  if (await isOllamaRunning()) return

  const exe = ollamaExecutable()
  try {
    ollamaProcess = spawn(exe, ['serve'], {
      detached: false,
      stdio: 'ignore',
      windowsHide: true
    })
    ollamaProcess.on('error', (err) => {
      console.warn('Ollama could not be started:', err.message)
      ollamaProcess = null
    })
    weStartedIt = true
    await waitForReady()
  } catch (err) {
    console.warn('Failed to launch Ollama:', err)
  }
}

export function stopOllama(): void {
  if (weStartedIt && ollamaProcess) {
    ollamaProcess.kill()
    ollamaProcess = null
  }
}
