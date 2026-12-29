# IGCSE Pseudocode IDE

Web-based IDE for Cambridge IGCSE Computer Science 0478 (2026) pseudocode.

## Features implemented

- Strict pseudocode parsing/execution
  - Uppercase keyword enforcement
  - Declaration-before-use enforcement
- Monaco editor with toggleable syntax highlighting
- Run modes
  - Full speed
  - 1 line per second
  - Step-by-step
- Line highlighting + trace table
- Output console and error diagnostics
- In-memory file handling simulation
  - `OPENFILE`, `READFILE`, `WRITEFILE`, `CLOSEFILE`
- Exercise system (JSON-driven)
  - Exercise menu
  - Visible tests
  - Pass/fail results
  - Progress saved in browser
- Save/open in browser storage
- Upload/download local project files
- Link-only sharing (URL hash payload)
- GitHub Pages deployment workflow

## Tech stack

- React + TypeScript + Vite
- Monaco Editor
- IndexedDB (`idb`) + localStorage

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Test

```bash
npm test
```

## Deploy to GitHub Pages

- Push to `main`
- GitHub Action at `.github/workflows/deploy.yml` builds and publishes `dist`

## Exercise authoring

See `docs/exercise-authoring.md`.

## Share links

See `docs/share-link-format.md`.
