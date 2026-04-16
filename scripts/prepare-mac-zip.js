#!/usr/bin/env node
/**
 * prepare-mac-zip.js — creates a zip of the project for Mac distribution.
 *
 * Includes only source code + config. The Mac user's .command script
 * will install node_modules and build on first launch.
 *
 * Usage: node scripts/prepare-mac-zip.js
 * Output: release/ScholarDesk-Mac.zip
 */

const AdmZip = require('adm-zip')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const OUTPUT = path.join(ROOT, 'release', 'ScholarDesk-Mac.zip')

// Folders to SKIP (they're rebuilt on the Mac)
const SKIP_DIRS = new Set([
  'node_modules', 'out', 'release', '.git', '.claude', '.github'
])

// File patterns to skip
const SKIP_FILES = new Set([
  'builder-debug.yml', '.DS_Store', 'Thumbs.db'
])

function shouldSkip(relativePath) {
  const parts = relativePath.split(/[/\\]/)
  // Skip if any path segment matches a skip directory
  for (const part of parts) {
    if (SKIP_DIRS.has(part)) return true
  }
  // Skip specific files
  const filename = parts[parts.length - 1]
  if (SKIP_FILES.has(filename)) return true
  if (filename.endsWith('.blockmap')) return true
  return false
}

function addDirToZip(zip, dirPath, zipPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name)
    const entryZipPath = zipPath ? `${zipPath}/${entry.name}` : entry.name
    const relative = path.relative(ROOT, fullPath).replace(/\\/g, '/')

    if (shouldSkip(relative)) continue

    if (entry.isDirectory()) {
      addDirToZip(zip, fullPath, entryZipPath)
    } else {
      zip.addLocalFile(fullPath, zipPath || '')
    }
  }
}

// Ensure release/ exists
fs.mkdirSync(path.join(ROOT, 'release'), { recursive: true })

console.log('Creating Mac distribution zip...\n')
const zip = new AdmZip()

// Add everything under a "ScholarDesk/" top-level folder in the zip
const entries = fs.readdirSync(ROOT, { withFileTypes: true })
for (const entry of entries) {
  const relative = entry.name
  if (shouldSkip(relative)) continue

  const fullPath = path.join(ROOT, entry.name)
  if (entry.isDirectory()) {
    addDirToZip(zip, fullPath, `ScholarDesk/${entry.name}`)
  } else {
    zip.addLocalFile(fullPath, 'ScholarDesk')
  }
}

zip.writeZip(OUTPUT)
const sizeMB = (fs.statSync(OUTPUT).size / 1024 / 1024).toFixed(1)
console.log(`✓ ${path.relative(ROOT, OUTPUT)}  (${sizeMB} MB)`)
console.log('\nSend this zip to Mac users. They unzip and double-click ScholarDesk.command.\n')
