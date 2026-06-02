<div align="center">

# 🌱 DevDiary

### *Your commits, annotated.*

**Turn your GitHub history into a human story.**  
Log notes, moods, and reflections — commit by commit.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_App-a8e063?style=for-the-badge)](https://YOUR-USERNAME.github.io/devdiary/)
[![GitHub Pages](https://img.shields.io/badge/Deployed_on-GitHub_Pages-181717?style=for-the-badge&logo=github)](https://pages.github.com)
[![Made with React](https://img.shields.io/badge/Made_with-React_18-61dafb?style=for-the-badge&logo=react)](https://react.dev)

</div>

---

## ✨ What is DevDiary?

Every developer knows the feeling: you push a commit, close the laptop, and two weeks later you have **no idea what you were thinking**.

DevDiary fixes that. It connects to your GitHub activity and gives you a space to write *why* you made a change, how you were feeling at the time, and what you learned — turning a cold commit hash into a rich developer memory.

---

## 🖼️ Screenshots

| Home | Journal View | Entries |
|------|-------------|---------|
| ![Home screen](./docs/screenshot-home.png) | ![Journal editor](./docs/screenshot-journal.png) | ![Entry list](./docs/screenshot-entries.png) |

> *Replace these with real screenshots after deploying!*

---

## 🚀 Features

- **🔗 Live GitHub API** — enter any GitHub username to pull real public commits (no token needed)
- **✍️ Commit journal editor** — click any commit to open a rich annotation panel
- **😤 Mood tracking** — log how you were feeling: In the zone, Grinding, Figuring it out, Low energy, or Shipped it!
- **🏷️ Tag system** — categorize work as `#bug`, `#feature`, `#refactor`, `#docs`, `#learning`, `#blocked`, or `#breakthrough`
- **💾 Persistent storage** — all entries saved to `localStorage`, always available
- **🎨 Polished dark UI** — custom typography (Instrument Serif + DM Mono), smooth animations, fully responsive
- **🧪 Sample data mode** — works immediately without any GitHub account

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 (functional components + hooks) |
| Build tool | Vite 5 |
| Data | GitHub Public Events API |
| Storage | localStorage |
| Styling | CSS-in-JS (zero dependencies) |
| Fonts | Google Fonts — Instrument Serif + DM Mono |
| Deploy | GitHub Pages (via GitHub Actions) |

---

## 📦 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Local development

```bash
# 1. Clone the repo
git clone https://github.com/YOUR-USERNAME/devdiary.git
cd devdiary

# 2. Install dependencies
npm install

# 3. Start dev server
npm run dev

# 4. Open in browser
# http://localhost:5173/devdiary/
```

### Build for production

```bash
npm run build
# Output in ./dist/
```

---

## 🌐 Deploying to GitHub Pages

This repo includes a GitHub Actions workflow that auto-deploys on every push to `main`.

**One-time setup:**

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set Source to **GitHub Actions**
4. Push to `main` — the workflow handles the rest ✅

Your app will be live at:  
`https://YOUR-USERNAME.github.io/devdiary/`

---

## 📁 Project Structure

```
devdiary/
├── src/
│   ├── main.jsx          # React entry point
│   └── DevDiary.jsx      # Main app component (all-in-one)
├── public/
│   └── favicon.svg       # App icon
├── .github/
│   └── workflows/
│       └── deploy.yml    # Auto-deploy to GitHub Pages
├── index.html            # HTML shell
├── vite.config.js        # Vite configuration
├── package.json
└── README.md
```

---

## 🗺️ Roadmap

- [ ] GitHub OAuth for private repo access
- [ ] Weekly retrospective view (grouped by date range)
- [ ] Export journal as Markdown or PDF
- [ ] Streak tracking for consistent journaling
- [ ] Search and filter entries by tag/mood
- [ ] Dark/light theme toggle

---

## 🏆 GitHub Finish-Up-A-Thon

This project was revived and completed for the [GitHub Finish-Up-A-Thon Challenge](https://dev.to/challenges/github) on DEV.to.

**The before:** A single `index.html` with hardcoded fake data, zero styling, and no persistence.  
**The after:** A fully deployed React app with live GitHub API, persistent journal, and polished UI.

GitHub Copilot helped bridge the gap — especially with the localStorage persistence logic and CSS micro-interactions that kept getting pushed down the priority list.

---

## 📄 License

MIT © 2026

---

<div align="center">
  <sub>Built with ☕ and GitHub Copilot · <a href="https://YOUR-USERNAME.github.io/devdiary/">Try it live</a></sub>
</div>
