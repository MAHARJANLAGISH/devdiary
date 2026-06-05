import { useState, useEffect, useRef } from "react";

const MOODS = [
  { emoji: "🔥", label: "In the zone" },
  { emoji: "😤", label: "Grinding" },
  { emoji: "🤔", label: "Figuring it out" },
  { emoji: "😴", label: "Low energy" },
  { emoji: "🎉", label: "Shipped it!" },
];

const TAGS = ["bug", "feature", "refactor", "docs", "learning", "blocked", "breakthrough"];

const SAMPLE_COMMITS = [
  { sha: "a1b2c3d", message: "Add user authentication flow", date: "2025-05-27T14:32:00Z", repo: "devdiary-app" },
  { sha: "e4f5g6h", message: "Fix broken API endpoint for journals", date: "2025-05-26T09:15:00Z", repo: "devdiary-app" },
  { sha: "i7j8k9l", message: "Initial project scaffolding", date: "2025-05-24T18:00:00Z", repo: "devdiary-app" },
  { sha: "m1n2o3p", message: "Update README with setup instructions", date: "2025-05-23T11:45:00Z", repo: "portfolio" },
  { sha: "q4r5s6t", message: "Implement dark mode toggle", date: "2025-05-21T20:10:00Z", repo: "portfolio" },
];

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function GrainOverlay() {
  return (
    <svg style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, opacity: 0.04 }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}

export default function DevDiary() {
  const [username, setUsername] = useState("");
  const [inputVal, setInputVal] = useState("");
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [entries, setEntries] = useState(() => {
    try { return JSON.parse(localStorage.getItem("devdiary_entries") || "[]"); } catch { return []; }
  });
  const [activeCommit, setActiveCommit] = useState(null);
  const [draft, setDraft] = useState({ note: "", mood: null, tags: [] });
  const [view, setView] = useState("home"); // home | journal | entries
  const [toast, setToast] = useState("");
  const [animIn, setAnimIn] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    setTimeout(() => setAnimIn(true), 50);
  }, []);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(""), 2500); return () => clearTimeout(t); }
  }, [toast]);

  useEffect(() => {
    localStorage.setItem("devdiary_entries", JSON.stringify(entries));
  }, [entries]);

  async function fetchCommits(user) {
    setLoading(true);
    setError("");
    setIsDemo(false);
    try {
      // First try: public events API
      const res = await fetch(`https://api.github.com/users/${user}/events/public?per_page=30`);
      if (!res.ok) {
        const msg = res.status === 404 ? "GitHub user not found" : res.status === 403 ? "Rate limit hit" : "GitHub API error";
        throw new Error(msg);
      }
      const data = await res.json();
      const pushEvents = data.filter(e => e.type === "PushEvent");
      let allCommits = pushEvents.flatMap(e =>
        (e.payload.commits || []).map(c => ({
          sha: c.sha?.slice(0, 7),
          message: c.message,
          date: e.created_at,
          repo: e.repo?.name?.split("/")[1] || e.repo?.name,
        }))
      ).slice(0, 12);

      // Second try: if no push events, fetch their repos and get recent commits
      if (allCommits.length === 0) {
        const reposRes = await fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=5`);
        if (reposRes.ok) {
          const repos = await reposRes.json();
          const commitPromises = repos.slice(0, 3).map(r =>
            fetch(`https://api.github.com/repos/${user}/${r.name}/commits?per_page=4`)
              .then(r => r.ok ? r.json() : [])
              .then(commits => Array.isArray(commits) ? commits.map(c => ({
                sha: c.sha?.slice(0, 7),
                message: c.commit?.message?.split("\n")[0] || "commit",
                date: c.commit?.author?.date || new Date().toISOString(),
                repo: r.name,
              })) : [])
              .catch(() => [])
          );
          const results = await Promise.all(commitPromises);
          allCommits = results.flat().slice(0, 12);
        }
      }

      if (allCommits.length === 0) throw new Error("No commits found for this user");
      setCommits(allCommits);
      setView("journal");
    } catch (e) {
      setError(e.message);
      setIsDemo(true);
      setCommits(SAMPLE_COMMITS);
      setView("journal");
    } finally {
      setLoading(false);
    }
  }

  function handleConnect(e) {
    e.preventDefault();
    if (!inputVal.trim()) return;
    setUsername(inputVal.trim());
    fetchCommits(inputVal.trim());
  }

  function useSampleData() {
    setUsername("demo");
    setIsDemo(true);
    setCommits(SAMPLE_COMMITS);
    setView("journal");
  }

  function selectCommit(c) {
    setActiveCommit(c);
    setDraft({ note: "", mood: null, tags: [] });
    setTimeout(() => textRef.current?.focus(), 100);
  }

  function toggleTag(tag) {
    setDraft(d => ({
      ...d,
      tags: d.tags.includes(tag) ? d.tags.filter(t => t !== tag) : [...d.tags, tag],
    }));
  }

  function saveEntry() {
    if (!draft.note.trim()) return;
    const entry = {
      id: Date.now(),
      commit: activeCommit,
      ...draft,
      savedAt: new Date().toISOString(),
    };
    setEntries(prev => [entry, ...prev]);
    setActiveCommit(null);
    setDraft({ note: "", mood: null, tags: [] });
    setToast("Entry saved ✓");
  }

  function deleteEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id));
    setToast("Deleted");
  }

  const hasEntry = (sha) => entries.some(e => e.commit?.sha === sha);

  // ── Styles ──────────────────────────────────────────────────────────────
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0d0f0e;
      --surface: #141714;
      --surface2: #1c1f1c;
      --border: #2a2e2a;
      --accent: #a8e063;
      --accent2: #63e0a8;
      --text: #e8ede8;
      --muted: #7a8a7a;
      --danger: #e06363;
      --serif: 'Instrument Serif', Georgia, serif;
      --mono: 'DM Mono', 'Courier New', monospace;
    }

    body { background: var(--bg); color: var(--text); font-family: var(--mono); min-height: 100vh; }

    .app {
      min-height: 100vh;
      position: relative;
      opacity: 0;
      transform: translateY(12px);
      transition: opacity 0.6s ease, transform 0.6s ease;
    }
    .app.in { opacity: 1; transform: translateY(0); }

    /* ── Header ── */
    .header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 20px 32px;
      border-bottom: 1px solid var(--border);
      position: sticky; top: 0; z-index: 10;
      background: rgba(13,15,14,0.85);
      backdrop-filter: blur(12px);
    }
    .logo { font-family: var(--serif); font-size: 1.4rem; color: var(--accent); font-style: italic; letter-spacing: -0.02em; }
    .logo span { color: var(--muted); font-style: normal; font-size: 0.75rem; font-family: var(--mono); margin-left: 8px; }
    .nav { display: flex; gap: 4px; }
    .nav-btn {
      background: none; border: 1px solid transparent; color: var(--muted); font-family: var(--mono);
      font-size: 0.72rem; padding: 6px 14px; border-radius: 20px; cursor: pointer;
      transition: all 0.2s;
    }
    .nav-btn:hover { color: var(--text); border-color: var(--border); }
    .nav-btn.active { color: var(--accent); border-color: var(--accent); background: rgba(168,224,99,0.06); }
    .badge {
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--accent); color: #0d0f0e; font-size: 0.6rem;
      width: 16px; height: 16px; border-radius: 50%; margin-left: 5px; font-weight: 500;
    }

    /* ── Home ── */
    .home {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: calc(100vh - 65px); padding: 40px 24px; text-align: center;
    }
    .home-eyebrow { font-size: 0.7rem; color: var(--accent); letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 20px; }
    .home-title {
      font-family: var(--serif); font-size: clamp(2.8rem, 6vw, 5rem);
      line-height: 1.05; letter-spacing: -0.03em; margin-bottom: 16px;
      color: var(--text);
    }
    .home-title em { color: var(--accent); font-style: italic; }
    .home-sub { color: var(--muted); font-size: 0.85rem; max-width: 400px; line-height: 1.7; margin-bottom: 48px; }

    .connect-form { display: flex; gap: 10px; width: 100%; max-width: 440px; margin-bottom: 16px; }
    .connect-input {
      flex: 1; background: var(--surface); border: 1px solid var(--border);
      color: var(--text); font-family: var(--mono); font-size: 0.85rem;
      padding: 12px 16px; border-radius: 8px; outline: none;
      transition: border-color 0.2s;
    }
    .connect-input:focus { border-color: var(--accent); }
    .connect-input::placeholder { color: var(--muted); }
    .btn-primary {
      background: var(--accent); color: #0d0f0e; border: none; font-family: var(--mono);
      font-size: 0.8rem; font-weight: 500; padding: 12px 20px; border-radius: 8px;
      cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .btn-primary:hover { background: #bef078; transform: translateY(-1px); }
    .btn-primary:active { transform: translateY(0); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    .demo-link { font-size: 0.75rem; color: var(--muted); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
    .demo-link:hover { color: var(--text); }
    .error-msg { font-size: 0.75rem; color: var(--danger); margin-top: 8px; }

    /* ── Features grid ── */
    .features { display: flex; gap: 16px; margin-top: 56px; flex-wrap: wrap; justify-content: center; }
    .feature-card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 12px; padding: 20px; width: 180px; text-align: left;
    }
    .feature-icon { font-size: 1.4rem; margin-bottom: 10px; }
    .feature-title { font-size: 0.78rem; color: var(--text); margin-bottom: 4px; }
    .feature-desc { font-size: 0.7rem; color: var(--muted); line-height: 1.5; }

    /* ── Journal ── */
    .journal { display: grid; grid-template-columns: 1fr 1fr; gap: 0; min-height: calc(100vh - 65px); }

    .commit-list { border-right: 1px solid var(--border); overflow-y: auto; max-height: calc(100vh - 65px); }
    .commit-list-header { padding: 20px 24px 12px; border-bottom: 1px solid var(--border); }
    .commit-list-header h2 { font-family: var(--serif); font-size: 1.1rem; font-style: italic; color: var(--text); }
    .commit-list-header p { font-size: 0.7rem; color: var(--muted); margin-top: 2px; }

    .commit-item {
      display: flex; align-items: flex-start; gap: 12px;
      padding: 16px 24px; border-bottom: 1px solid var(--border);
      cursor: pointer; transition: background 0.15s; position: relative;
    }
    .commit-item:hover { background: var(--surface); }
    .commit-item.active { background: rgba(168,224,99,0.05); border-left: 2px solid var(--accent); padding-left: 22px; }
    .commit-item.done { opacity: 0.55; }
    .commit-sha { font-size: 0.65rem; color: var(--accent2); letter-spacing: 0.05em; white-space: nowrap; padding-top: 2px; }
    .commit-body { flex: 1; min-width: 0; }
    .commit-msg { font-size: 0.8rem; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px; }
    .commit-meta { font-size: 0.65rem; color: var(--muted); }
    .commit-meta strong { color: var(--text); }
    .done-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); margin-top: 6px; flex-shrink: 0; }

    /* ── Editor ── */
    .editor { padding: 32px; overflow-y: auto; max-height: calc(100vh - 65px); }
    .editor-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; color: var(--muted); gap: 12px; padding: 40px; }
    .editor-empty-icon { font-size: 2.5rem; opacity: 0.4; }
    .editor-empty p { font-size: 0.8rem; line-height: 1.6; max-width: 240px; }

    .editor-commit-ref {
      background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
      padding: 14px 16px; margin-bottom: 24px; display: flex; gap: 12px; align-items: flex-start;
    }
    .ref-sha { font-size: 0.65rem; color: var(--accent2); letter-spacing: 0.05em; white-space: nowrap; }
    .ref-msg { font-size: 0.82rem; color: var(--text); margin-bottom: 4px; }
    .ref-meta { font-size: 0.65rem; color: var(--muted); }

    .editor-section { margin-bottom: 24px; }
    .editor-label { font-size: 0.65rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 10px; }
    .note-area {
      width: 100%; background: var(--surface); border: 1px solid var(--border);
      color: var(--text); font-family: var(--mono); font-size: 0.82rem; line-height: 1.7;
      padding: 14px 16px; border-radius: 8px; resize: vertical; min-height: 120px; outline: none;
      transition: border-color 0.2s;
    }
    .note-area:focus { border-color: var(--accent); }
    .note-area::placeholder { color: var(--muted); }

    .mood-grid { display: flex; gap: 8px; flex-wrap: wrap; }
    .mood-btn {
      background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
      padding: 8px 14px; cursor: pointer; font-size: 0.75rem; color: var(--muted);
      font-family: var(--mono); transition: all 0.15s; display: flex; align-items: center; gap: 6px;
    }
    .mood-btn:hover { border-color: var(--accent); color: var(--text); }
    .mood-btn.selected { border-color: var(--accent); background: rgba(168,224,99,0.08); color: var(--text); }

    .tag-grid { display: flex; gap: 6px; flex-wrap: wrap; }
    .tag-btn {
      background: var(--surface); border: 1px solid var(--border); border-radius: 20px;
      padding: 5px 12px; cursor: pointer; font-size: 0.7rem; color: var(--muted);
      font-family: var(--mono); transition: all 0.15s;
    }
    .tag-btn:hover { border-color: var(--accent2); color: var(--text); }
    .tag-btn.selected { border-color: var(--accent2); background: rgba(99,224,168,0.08); color: var(--accent2); }

    .save-row { display: flex; gap: 10px; margin-top: 8px; }
    .btn-save {
      background: var(--accent); color: #0d0f0e; border: none; font-family: var(--mono);
      font-size: 0.78rem; font-weight: 500; padding: 10px 20px; border-radius: 8px;
      cursor: pointer; transition: all 0.2s;
    }
    .btn-save:hover { background: #bef078; }
    .btn-save:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-cancel {
      background: none; border: 1px solid var(--border); color: var(--muted); font-family: var(--mono);
      font-size: 0.78rem; padding: 10px 16px; border-radius: 8px; cursor: pointer; transition: all 0.2s;
    }
    .btn-cancel:hover { border-color: var(--muted); color: var(--text); }

    /* ── Entries ── */
    .entries-view { padding: 32px; max-width: 720px; margin: 0 auto; }
    .entries-header { margin-bottom: 32px; }
    .entries-header h2 { font-family: var(--serif); font-size: 1.8rem; font-style: italic; color: var(--text); margin-bottom: 6px; }
    .entries-header p { font-size: 0.75rem; color: var(--muted); }
    .entries-empty { text-align: center; padding: 80px 0; color: var(--muted); font-size: 0.8rem; }

    .entry-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 20px; margin-bottom: 16px; transition: border-color 0.2s;
    }
    .entry-card:hover { border-color: var(--border); }
    .entry-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
    .entry-commit-info { display: flex; gap: 8px; align-items: center; }
    .entry-sha { font-size: 0.65rem; color: var(--accent2); }
    .entry-repo { font-size: 0.65rem; color: var(--muted); }
    .entry-time { font-size: 0.65rem; color: var(--muted); }
    .entry-msg { font-size: 0.78rem; color: var(--text); margin-bottom: 12px; }
    .entry-note {
      font-size: 0.8rem; color: var(--muted); line-height: 1.7;
      border-left: 2px solid var(--border); padding-left: 12px; margin-bottom: 12px;
    }
    .entry-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .entry-mood { font-size: 0.75rem; }
    .entry-tag { font-size: 0.65rem; color: var(--accent2); background: rgba(99,224,168,0.08); border: 1px solid rgba(99,224,168,0.2); border-radius: 20px; padding: 2px 10px; }
    .btn-del { margin-left: auto; background: none; border: none; color: var(--muted); cursor: pointer; font-size: 0.65rem; font-family: var(--mono); padding: 4px 8px; border-radius: 4px; transition: all 0.2s; }
    .btn-del:hover { color: var(--danger); }

    /* ── Toast ── */
    .toast {
      position: fixed; bottom: 28px; right: 28px; z-index: 100;
      background: var(--surface2); border: 1px solid var(--accent); border-radius: 8px;
      padding: 10px 18px; font-size: 0.78rem; color: var(--accent);
      animation: toastIn 0.3s ease;
    }
    @keyframes toastIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

    /* ── Loading ── */
    .loading-dots span { animation: blink 1.2s infinite; display: inline-block; }
    .loading-dots span:nth-child(2) { animation-delay: 0.2s; }
    .loading-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes blink { 0%, 80%, 100% { opacity: 0.2; } 40% { opacity: 1; } }

    @media (max-width: 700px) {
      .journal { grid-template-columns: 1fr; }
      .commit-list { max-height: 40vh; border-right: none; border-bottom: 1px solid var(--border); }
      .editor { max-height: none; }
      .header { padding: 16px 20px; }
    }
  `;

  return (
    <>
      <style>{css}</style>
      <GrainOverlay />
      <div className={`app ${animIn ? "in" : ""}`} style={{ position: "relative", zIndex: 1 }}>

        {/* Header */}
        <header className="header">
          <div className="logo">
            DevDiary <span>v1.0</span>
          </div>
          <nav className="nav">
            <button className={`nav-btn ${view === "home" ? "active" : ""}`} onClick={() => setView("home")}>home</button>
            <button className={`nav-btn ${view === "journal" ? "active" : ""}`} onClick={() => commits.length ? setView("journal") : null} style={{ opacity: commits.length ? 1 : 0.4 }}>journal</button>
            <button className={`nav-btn ${view === "entries" ? "active" : ""}`} onClick={() => setView("entries")}>
              entries {entries.length > 0 && <span className="badge">{entries.length}</span>}
            </button>
          </nav>
        </header>

        {/* Home */}
        {view === "home" && (
          <main className="home">
            <p className="home-eyebrow">🌱 GitHub Finish-Up-A-Thon</p>
            <h1 className="home-title">Your commits,<br /><em>annotated.</em></h1>
            <p className="home-sub">Turn your GitHub history into a developer journal. Log what you were thinking, feeling, and learning — commit by commit.</p>

            <form className="connect-form" onSubmit={handleConnect}>
              <input
                className="connect-input"
                placeholder="github username"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
              />
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span> : "Connect →"}
              </button>
            </form>

            {error && <p className="error-msg">{error} — showing sample data instead</p>}
            <span className="demo-link" onClick={useSampleData}>or try with sample data</span>

            <div className="features">
              {[
                { icon: "⚡", title: "Live GitHub data", desc: "Pulls your real public commits via GitHub API" },
                { icon: "📝", title: "Annotate commits", desc: "Add notes, moods and tags to any commit" },
                { icon: "🗂️", title: "Persistent journal", desc: "Entries saved locally, always available" },
                { icon: "🎯", title: "Tag your work", desc: "Categorize: bug, feature, breakthrough..." },
              ].map(f => (
                <div className="feature-card" key={f.title}>
                  <div className="feature-icon">{f.icon}</div>
                  <div className="feature-title">{f.title}</div>
                  <div className="feature-desc">{f.desc}</div>
                </div>
              ))}
            </div>
          </main>
        )}

        {/* Journal */}
        {view === "journal" && (
          <div className="journal">
            <div className="commit-list">
              <div className="commit-list-header">
                <h2>Recent commits</h2>
                <p>{username ? `@${username}` : "sample data"} · {commits.length} commits</p>
              </div>
              {isDemo && (
                <div style={{ padding: "10px 24px", background: "rgba(186,117,23,0.1)", borderBottom: "1px solid rgba(186,117,23,0.3)", fontSize: "0.7rem", color: "#EF9F27" }}>
                  ⚠ Showing demo data — GitHub API rate limit reached or no commits found. Try again in 1 min.
                </div>
              )}
              {commits.map(c => (
                <div
                  key={c.sha}
                  className={`commit-item ${activeCommit?.sha === c.sha ? "active" : ""} ${hasEntry(c.sha) ? "done" : ""}`}
                  onClick={() => selectCommit(c)}
                >
                  <span className="commit-sha">{c.sha}</span>
                  <div className="commit-body">
                    <div className="commit-msg">{c.message}</div>
                    <div className="commit-meta"><strong>{c.repo}</strong> · {timeAgo(c.date)}</div>
                  </div>
                  {hasEntry(c.sha) && <div className="done-dot" title="Journaled" />}
                </div>
              ))}
            </div>

            <div className="editor">
              {!activeCommit ? (
                <div className="editor-empty">
                  <div className="editor-empty-icon">✍️</div>
                  <p>Select a commit on the left to add a journal entry.</p>
                </div>
              ) : (
                <>
                  <div className="editor-commit-ref">
                    <span className="ref-sha">{activeCommit.sha}</span>
                    <div>
                      <div className="ref-msg">{activeCommit.message}</div>
                      <div className="ref-meta">{activeCommit.repo} · {formatDate(activeCommit.date)}</div>
                    </div>
                  </div>

                  <div className="editor-section">
                    <div className="editor-label">Your note</div>
                    <textarea
                      ref={textRef}
                      className="note-area"
                      placeholder="What were you thinking? What did you learn? What was hard?"
                      value={draft.note}
                      onChange={e => setDraft(d => ({ ...d, note: e.target.value }))}
                    />
                  </div>

                  <div className="editor-section">
                    <div className="editor-label">Mood</div>
                    <div className="mood-grid">
                      {MOODS.map(m => (
                        <button
                          key={m.label}
                          className={`mood-btn ${draft.mood?.label === m.label ? "selected" : ""}`}
                          onClick={() => setDraft(d => ({ ...d, mood: d.mood?.label === m.label ? null : m }))}
                        >
                          {m.emoji} {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="editor-section">
                    <div className="editor-label">Tags</div>
                    <div className="tag-grid">
                      {TAGS.map(tag => (
                        <button
                          key={tag}
                          className={`tag-btn ${draft.tags.includes(tag) ? "selected" : ""}`}
                          onClick={() => toggleTag(tag)}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="save-row">
                    <button className="btn-save" onClick={saveEntry} disabled={!draft.note.trim()}>Save entry</button>
                    <button className="btn-cancel" onClick={() => setActiveCommit(null)}>Cancel</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Entries */}
        {view === "entries" && (
          <div className="entries-view">
            <div className="entries-header">
              <h2>Journal entries</h2>
              <p>{entries.length} reflection{entries.length !== 1 ? "s" : ""} saved</p>
            </div>
            {entries.length === 0 ? (
              <div className="entries-empty">No entries yet — start journaling your commits.</div>
            ) : (
              entries.map(entry => (
                <div className="entry-card" key={entry.id}>
                  <div className="entry-top">
                    <div>
                      <div className="entry-commit-info">
                        <span className="entry-sha">{entry.commit?.sha}</span>
                        <span className="entry-repo">· {entry.commit?.repo}</span>
                      </div>
                      <div className="entry-msg">{entry.commit?.message}</div>
                    </div>
                    <span className="entry-time">{timeAgo(entry.savedAt)}</span>
                  </div>
                  <div className="entry-note">{entry.note}</div>
                  <div className="entry-footer">
                    {entry.mood && <span className="entry-mood">{entry.mood.emoji} {entry.mood.label}</span>}
                    {entry.tags.map(t => <span className="entry-tag" key={t}>#{t}</span>)}
                    <button className="btn-del" onClick={() => deleteEntry(entry.id)}>delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>
    </>
  );
}
