#!/usr/bin/env node
/**
 * setup-icons.js — generates ScholarDesk app icons for all platforms.
 *
 * Behaviour:
 *   - If resources/icon.png already exists, it is kept as-is and used
 *     as the source for generating .ico and .icns.
 *   - If resources/icon.png does NOT exist, a placeholder is generated
 *     (navy square with gold border).
 *
 * Creates / overwrites:
 *   resources/icon.ico   (Windows)
 *   resources/icon.icns  (macOS)
 *
 * Usage: node scripts/setup-icons.js
 */

const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

const NAVY = [0x1B, 0x2A, 0x4A]
const GOLD  = [0xC9, 0xA8, 0x4C]

// ── CRC32 ─────────────────────────────────────────────────────────────────────

function makeCrcTable() {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c
  }
  return table
}
const CRC_TABLE = makeCrcTable()
function crc32(buf) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8)
  return (crc ^ 0xFFFFFFFF) >>> 0
}

// ── PNG builder (placeholder only) ───────────────────────────────────────────

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.concat([typeBytes, data])
  const crcVal = Buffer.alloc(4)
  crcVal.writeUInt32BE(crc32(crcBuf))
  return Buffer.concat([len, typeBytes, data, crcVal])
}

function createPlaceholderPng(size) {
  const [br, bg, bb] = NAVY
  const [fr, fg, fb] = GOLD
  const borderW = Math.max(2, Math.floor(size * 0.1))
  const margin   = Math.max(2, Math.floor(size * 0.12))
  const rowLen = 1 + size * 3
  const raw = Buffer.alloc(size * rowLen)

  for (let y = 0; y < size; y++) {
    raw[y * rowLen] = 0
    for (let x = 0; x < size; x++) {
      const off = y * rowLen + 1 + x * 3
      const lx = x - margin
      const ly = y - margin
      const innerSize = size - margin * 2
      const isBorder = lx >= 0 && lx < innerSize && ly >= 0 && ly < innerSize &&
                       (lx < borderW || lx >= innerSize - borderW ||
                        ly < borderW || ly >= innerSize - borderW)
      if (isBorder) {
        raw[off] = fr; raw[off + 1] = fg; raw[off + 2] = fb
      } else {
        raw[off] = br; raw[off + 1] = bg; raw[off + 2] = bb
      }
    }
  }

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2  // bit depth 8, color type RGB

  const compressed = zlib.deflateSync(raw, { level: 6 })
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', compressed), pngChunk('IEND', Buffer.alloc(0))])
}

// ── ICO (PNG-in-ICO, Windows Vista+) — single image from source PNG ───────────

function createIco(pngBuf) {
  // One directory entry pointing to the PNG data.
  // Width/height = 0 means 256×256; modern Windows accepts any PNG here.
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)  // reserved
  header.writeUInt16LE(1, 2)  // type: ICO
  header.writeUInt16LE(1, 4)  // image count: 1

  const dir = Buffer.alloc(16)
  dir[0] = 0    // width  (0 = 256)
  dir[1] = 0    // height (0 = 256)
  dir[2] = 0    // color count
  dir[3] = 0    // reserved
  dir.writeUInt16LE(1,  4)  // color planes
  dir.writeUInt16LE(32, 6)  // bits per pixel
  dir.writeUInt32LE(pngBuf.length, 8)
  dir.writeUInt32LE(22, 12) // data offset = 6 (header) + 16 (dir entry)

  return Buffer.concat([header, dir, pngBuf])
}

// ── ICNS (PNG icon, macOS 10.7+) ─────────────────────────────────────────────

function createIcns(pngBuf) {
  // ic09 = 512×512 PNG. macOS accepts any resolution PNG here and scales.
  const osType = 'ic09'
  const chunkHead = Buffer.alloc(8)
  Buffer.from(osType, 'ascii').copy(chunkHead, 0)
  chunkHead.writeUInt32BE(pngBuf.length + 8, 4)

  const body = Buffer.concat([chunkHead, pngBuf])
  const fileHead = Buffer.alloc(8)
  Buffer.from('icns', 'ascii').copy(fileHead, 0)
  fileHead.writeUInt32BE(body.length + 8, 4)

  return Buffer.concat([fileHead, body])
}

// ── Main ──────────────────────────────────────────────────────────────────────

const resourcesDir = path.join(__dirname, '..', 'resources')
fs.mkdirSync(resourcesDir, { recursive: true })

const iconPngPath = path.join(resourcesDir, 'icon.png')
let sourcePng

if (fs.existsSync(iconPngPath)) {
  sourcePng = fs.readFileSync(iconPngPath)
  console.log('✓ resources/icon.png  (using your existing artwork)')
} else {
  sourcePng = createPlaceholderPng(512)
  fs.writeFileSync(iconPngPath, sourcePng)
  console.log('✓ resources/icon.png  (placeholder generated — replace with your 1024×1024 PNG)')
}

fs.writeFileSync(path.join(resourcesDir, 'icon.ico'), createIco(sourcePng))
console.log('✓ resources/icon.ico  (Windows)')

fs.writeFileSync(path.join(resourcesDir, 'icon.icns'), createIcns(sourcePng))
console.log('✓ resources/icon.icns (macOS)\n')
