#!/bin/bash
# ──────────────────────────────────────────────────────────────────────────────
# ScholarDesk — double-click this file on macOS to launch the app.
# First run installs Node.js (if missing) and dependencies (~2 min).
# Subsequent launches are near-instant.
# ──────────────────────────────────────────────────────────────────────────────

cd "$(dirname "$0")"

echo ""
echo "  ╔══════════════════════════════════════╗"
echo "  ║        ScholarDesk  v1.0.0           ║"
echo "  ║   Research PDF Organizer & Analyzer  ║"
echo "  ╚══════════════════════════════════════╝"
echo ""

# ── 1. Check for Node.js ─────────────────────────────────────────────────────

if ! command -v node &> /dev/null; then
    echo "→ Node.js not found. Installing..."
    echo ""

    # Install Homebrew if missing
    if ! command -v brew &> /dev/null; then
        echo "  Installing Homebrew (macOS package manager)..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

        # Add Homebrew to PATH for Apple Silicon Macs
        if [ -f /opt/homebrew/bin/brew ]; then
            eval "$(/opt/homebrew/bin/brew shellenv)"
        fi
    fi

    echo "  Installing Node.js..."
    brew install node
    echo ""
fi

NODE_VERSION=$(node --version)
echo "→ Node.js $NODE_VERSION"

# ── 2. Install dependencies (first run only) ─────────────────────────────────

if [ ! -d "node_modules" ]; then
    echo "→ Installing dependencies (first run — takes 1-2 minutes)..."
    npm install
    echo ""
fi

# ── 3. Build the app (first run or after updates) ────────────────────────────

if [ ! -d "out" ] || [ ! -f "out/main/index.js" ]; then
    echo "→ Building app..."
    npm run build
    echo ""
fi

# ── 4. Launch ─────────────────────────────────────────────────────────────────

echo "→ Launching ScholarDesk..."
echo "  (Close this terminal window after you're done)"
echo ""

npx electron .
