# 📖 BookReader — PDF to Book

A mobile-first PWA that transforms any PDF into an immersive book reading experience.

## ✨ Features

| Feature | Description |
|---|---|
| 📖 Page-by-page reading | Swipe left/right or tap nav buttons |
| 🔖 Bookmarks | Save and jump to any page |
| 📝 Notes | Add notes to any page |
| 🔍 Full-text search | Search across the entire PDF |
| 🎯 Go to page | Jump directly to any page number |
| 🌙 4 reading themes | Parchment, Sepia, Night, Modern |
| 🔎 Zoom control | Adjustable page scale |
| 📚 Library | Manage multiple books |
| 📱 PWA | Install on iOS/Android home screen |
| 💾 Progress tracking | Auto-saves your reading position |

## 🚀 Deploy to Vercel (3 steps)

### Step 1 — Push to GitHub
```bash
cd pdf-book-reader
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/pdf-book-reader.git
git push -u origin main
```

### Step 2 — Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo `pdf-book-reader`
3. Framework: **Vite** (auto-detected)
4. Click **Deploy** ✅

That's it! Vercel auto-deploys on every push to `main`.

### Step 3 — Add to Phone Home Screen (PWA)
**iPhone (iOS Safari):**
1. Open your Vercel URL in Safari
2. Tap the **Share** button (box with arrow)
3. Tap **Add to Home Screen**
4. Tap **Add**

**Android (Chrome):**
1. Open your Vercel URL in Chrome
2. Tap the **⋮ menu** → **Add to Home screen**
3. Tap **Add**

## 🔧 Optional: GitHub Actions CI/CD

Add these secrets to your GitHub repo (Settings → Secrets):
- `VERCEL_TOKEN` — from vercel.com/account/tokens
- `VERCEL_ORG_ID` — from .vercel/project.json after first deploy
- `VERCEL_PROJECT_ID` — from .vercel/project.json after first deploy

## 🛠 Local Development

```bash
npm install
npm run dev
```

Visit http://localhost:5173

## 📦 Tech Stack
- **React 18** + **Vite**
- **PDF.js** for PDF rendering & text extraction
- **localStorage** for library, bookmarks, notes, progress
- **PWA** manifest for mobile install
- **CSS-in-JS** with Google Fonts (Playfair Display + Crimson Pro)
