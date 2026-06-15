# Premium Free Fire–Style UI Overlay (Single Page)

This project is a vanilla HTML/CSS/JS single-page overlay that mimics a premium mobile shooter lobby/HUD look inspired by **Garena Free Fire** styling.

## Features
- Dark tactical canvas background (`#121212`-style)
- Center translucent HUD panel with glowing/industrial accents
- Header profile:
  - Orange avatar block (Kelly)
  - Rank display: **Diamond IV**
  - Player ID (numeric input)
  - Currency boxes:
    - Gold coins (orange)
    - Diamonds (cyan)
  - Small **SHOP** CTA
- Middle segmented pill tabs:
  - **KELLY** (active), **NOVA**, **EMBER**
  - Character title/subtitle under active tab
- Bottom-right controls:
  - **START GAME** button (primary)
- Simple tab switching logic (no framework)

## Tech
- Frontend: semantic HTML5 + modern CSS3 (Flexbox/Grid) + vanilla JS
- Backend (optional): Node.js + Express + SQLite
  - `GET /api/player/stats?playerId=...`
  - `POST /api/player/stats`

## Run locally

### 1) Install dependencies
```bash
npm install
```

### 2) Start server
```bash
npm start
```

Then open:
- http://localhost:3000 (or your PORT)

## Notes
- Backend is used to persist gold/diamonds/rank when starting/stopping the demo game loop.
- Visual character art is represented as styled UI placeholders (no external assets required).

