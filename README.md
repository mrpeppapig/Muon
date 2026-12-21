# Muon — Package Discovery Studio

Muon is a modern, cross-platform software package discovery and project stack studio built to help developers find, evaluate, compare, and assemble the right packages for their projects across **npm**, **PyPI**, **Crates.io**, and **GitHub**.

Rebuilt from the ground up using a shared **Vite + React 19 + TypeScript** codebase packaged for **Windows Desktop (`.exe`) via Electron 45** and **Android (`.apk`) via Capacitor 8**.

## Key Features

- **Multi-Ecosystem Live Search**: Query **npm**, **PyPI**, **Crates.io**, and **GitHub** from a single command bar (`Ctrl/Cmd + K` or `/`).
- **Transparent Health Scoring**: Every package displays a 0–100 health score broken down by maintenance recency, adoption, documentation, and license clarity.
- **Side-by-Side Compare**: Pin up to 4 packages to compare scores, downloads, stars, licenses, recency, and install commands with top-metric highlights.
- **Project Stacks & Bulk Install Scripts**: Organize packages into project stacks and generate one-click combined install scripts for `npm`/`pnpm`/`yarn`/`bun`, `pip`/`uv`/`poetry`, `cargo`, and `git`.
- **Add Any Library**: Fetch live metadata for any npm package, PyPI package, Rust crate, or GitHub `owner/repo` and track it in your workspace.
- **Modern Developer Studio UI**: Crisp Dark & Light themes, responsive desktop sidebar + mobile bottom navigation, offline-ready curated starter catalog, and JSON workspace export/import.

## Getting Started

```bash
npm install
```

### Run in Development

```bash
# Web Studio (http://localhost:5173)
npm run dev

# Electron Desktop App
npm run dev:electron
```

### Verify & Test

```bash
npm run typecheck
npm test
npm run build
```

### Packaging Releases

```bash
# Windows NSIS Installer & Portable .exe
npm run package:win

# Linux AppImage
npm run package:linux

# Sync Web Bundle into Android Project
npm run cap:sync
```

Pushing a version tag (e.g. `v1.0.0`) automatically triggers `.github/workflows/release.yml` to build Windows `.exe` installers and a signed Android `.apk`, publishing them directly to GitHub Releases.

## License

MIT © [Muon](https://github.com/mrpeppapig/Muon)
