# Mula Anime

A sleek, 100% serverless, GitHub Pages-ready anime discovery & watch hub — featuring a dark obsidian-emerald aesthetic, glowing category pills, interactive cursor-reactive ambient effects, and real-time anime posters with **zero API keys required**.

## Highlights
- **Zero Backend & Zero API Keys**: Powered by pre-cached `data/catalog.json` + live **AniList GraphQL API** (with **Jikan / MAL API** automatic fallback).
- **Premium Glowing UI**: Luminous emerald search bar (`⌘ K` / `Ctrl+K`), breathing glowing category pills, spotlight-bordered 3D tilt poster cards, and a dark cinema details modal.
- **Interactive Cursor FX**: Smooth 60fps `<canvas>` layer filling the dark backdrop with a cursor-following emerald aurora, magnetically revealed dot-matrix grid, bioluminescent floating motes, constellation threads, and click ripples (toggleable in the Profile menu).
- **100% Client-Side Personalization (`localStorage`)**: Watchlist, Continue Watching progress, Watched Episode markers, Daily Streak, and JSON Export/Import backup.
- **Future-Ready Watch Room (`player.html`)**: Supports Official YouTube trailers right away plus plug-in custom streams (`.mp4`, YouTube, or embeds) and `data/episodes/<id>.json` manifests.
- **Automated Daily Sync**: Includes `.github/workflows/update-catalog.yml` to automatically refresh `data/catalog.json` via GitHub Actions every day.

## Run Locally
```bash
python -m http.server 8765
# Open http://localhost:8765/index.html
```

## Deploy to GitHub Pages (Free, No Server)
1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch** → `main` / `/ (root)` → **Save**.
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/` in 1–2 minutes!
