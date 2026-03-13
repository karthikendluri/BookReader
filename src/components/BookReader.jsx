import React, { useState, useEffect, useRef, useCallback, useReducer } from 'react'
import { renderPageToCanvas, extractPageText, searchInPDF } from '../utils/pdfLoader.js'
import { StorageManager } from '../utils/storage.js'

// ─── State ─────────────────────────────────────────────────────
const initialState = {
  currentPage: 1,
  scale: 1.2,
  fontSize: 18,
  renderMode: 'canvas', // canvas | text
  isLoading: false,
  showUI: true,
  showMenu: false,
  showBookmarks: false,
  showNotes: false,
  showSearch: false,
  showGoTo: false,
  showTOC: false,
  searchQuery: '',
  searchResults: [],
  searchProgress: 0,
  isSearching: false,
  bookmarks: [],
  notes: [],
  activeNote: null,
  uiTimeout: null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET': return { ...state, ...action.payload }
    case 'TOGGLE': return { ...state, [action.key]: !state[action.key] }
    case 'CLOSE_ALL': return {
      ...state,
      showMenu: false, showBookmarks: false, showNotes: false,
      showSearch: false, showGoTo: false, showTOC: false,
    }
    default: return state
  }
}

// ─── Main Component ─────────────────────────────────────────────
export default function BookReader({ book, theme, onThemeChange, onBack, onUpdateProgress }) {
  const [state, dispatch] = useReducer(reducer, {
    ...initialState,
    currentPage: book.currentPage || 1,
    bookmarks: StorageManager.getBookmarks(book.id),
    notes: StorageManager.getNotes(book.id),
  })

  const canvasRef = useRef(null)
  const touchStartX = useRef(null)
  const touchStartY = useRef(null)
  const uiTimerRef = useRef(null)
  const pdfDataRef = useRef(null)

  // Get PDF data from session cache
  useEffect(() => {
    pdfDataRef.current = window._pdfCache?.[book.id] || book._pdfData
  }, [book.id])

  const set = useCallback((payload) => dispatch({ type: 'SET', payload }), [])
  const closeAll = useCallback(() => dispatch({ type: 'CLOSE_ALL' }), [])

  // ─── Page Rendering ──────────────────────────────────────────
  useEffect(() => {
    renderPage()
  }, [state.currentPage, state.scale])

  const renderPage = useCallback(async () => {
    if (!pdfDataRef.current || !canvasRef.current) return
    set({ isLoading: true })
    try {
      await renderPageToCanvas(
        pdfDataRef.current,
        state.currentPage,
        state.scale,
        canvasRef.current
      )
    } catch (e) {
      console.error('Render error:', e)
    } finally {
      set({ isLoading: false })
    }
  }, [state.currentPage, state.scale])

  // ─── Page Navigation ─────────────────────────────────────────
  const goToPage = useCallback((page) => {
    const p = Math.max(1, Math.min(book.totalPages, page))
    set({ currentPage: p })
    onUpdateProgress(book.id, p)
    closeAll()
  }, [book.totalPages, book.id])

  const nextPage = useCallback(() => goToPage(state.currentPage + 1), [state.currentPage, goToPage])
  const prevPage = useCallback(() => goToPage(state.currentPage - 1), [state.currentPage, goToPage])

  // ─── Touch Gestures ───────────────────────────────────────────
  const handleTouchStart = useCallback((e) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }, [])

  const handleTouchEnd = useCallback((e) => {
    if (!touchStartX.current) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    const dy = e.changedTouches[0].clientY - touchStartY.current
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx < 0) nextPage()
      else prevPage()
    } else if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
      // Tap — toggle UI
      set({ showUI: !state.showUI })
      resetUITimer()
    }
    touchStartX.current = null
  }, [nextPage, prevPage, state.showUI])

  const resetUITimer = useCallback(() => {
    if (uiTimerRef.current) clearTimeout(uiTimerRef.current)
    uiTimerRef.current = setTimeout(() => set({ showUI: false }), 4000)
  }, [])

  // ─── Bookmarks ────────────────────────────────────────────────
  const isBookmarked = state.bookmarks.some(b => b.page === state.currentPage)

  const toggleBookmark = useCallback(() => {
    let updated
    if (isBookmarked) {
      updated = state.bookmarks.filter(b => b.page !== state.currentPage)
    } else {
      updated = [...state.bookmarks, {
        page: state.currentPage,
        addedAt: new Date().toISOString(),
        note: ''
      }].sort((a, b) => a.page - b.page)
    }
    StorageManager.saveBookmarks(book.id, updated)
    set({ bookmarks: updated })
  }, [isBookmarked, state.bookmarks, state.currentPage, book.id])

  // ─── Notes ────────────────────────────────────────────────────
  const addNote = useCallback((text) => {
    if (!text.trim()) return
    const note = {
      id: Date.now(),
      page: state.currentPage,
      text: text.trim(),
      createdAt: new Date().toISOString()
    }
    const updated = [...state.notes, note]
    StorageManager.saveNotes(book.id, updated)
    set({ notes: updated, activeNote: null })
  }, [state.currentPage, state.notes, book.id])

  const deleteNote = useCallback((noteId) => {
    const updated = state.notes.filter(n => n.id !== noteId)
    StorageManager.saveNotes(book.id, updated)
    set({ notes: updated })
  }, [state.notes, book.id])

  // ─── Search ───────────────────────────────────────────────────
  const handleSearch = useCallback(async () => {
    if (!state.searchQuery.trim() || !pdfDataRef.current) return
    set({ isSearching: true, searchResults: [], searchProgress: 0 })
    try {
      const results = await searchInPDF(
        pdfDataRef.current,
        state.searchQuery,
        book.totalPages,
        (p) => set({ searchProgress: p })
      )
      set({ searchResults: results, isSearching: false })
    } catch {
      set({ isSearching: false })
    }
  }, [state.searchQuery, book.totalPages])

  // ─── Progress ────────────────────────────────────────────────
  const progress = Math.round(((state.currentPage) / book.totalPages) * 100)

  // ─── Render ───────────────────────────────────────────────────
  const themeStyle = getThemeStyle(theme)

  return (
    <div style={{ ...styles.container, background: themeStyle.bg }} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>

      {/* TOP BAR */}
      {state.showUI && (
        <div style={{ ...styles.topBar, background: themeStyle.uiBg }}>
          <button style={{ ...styles.uiBtn, color: themeStyle.uiText }} onClick={() => { closeAll(); onBack() }}>← Back</button>
          <div style={styles.topCenter}>
            <p style={{ ...styles.topTitle, color: themeStyle.uiText }}>{book.title}</p>
          </div>
          <button style={{ ...styles.uiBtn, color: themeStyle.uiText }} onClick={() => { set({ showMenu: !state.showMenu }); }}>☰</button>
        </div>
      )}

      {/* PAGE CANVAS */}
      <div style={{ ...styles.pageWrapper, background: themeStyle.bg }}>
        {state.isLoading && (
          <div style={styles.loadingOverlay}>
            <div style={{ ...styles.spinner, borderTopColor: themeStyle.accent }} />
          </div>
        )}
        <canvas ref={canvasRef} style={styles.canvas} />
      </div>

      {/* BOTTOM BAR */}
      {state.showUI && (
        <div style={{ ...styles.bottomBar, background: themeStyle.uiBg }}>
          {/* Page navigation */}
          <div style={styles.navRow}>
            <button style={styles.navBtn} onClick={prevPage} disabled={state.currentPage <= 1}>‹</button>
            <div style={styles.pageInfo}>
              <div style={{ ...styles.progressTrack, background: themeStyle.track }}>
                <div style={{ ...styles.progressFill, width: `${progress}%`, background: themeStyle.accent }} />
              </div>
              <p style={{ ...styles.pageText, color: themeStyle.uiText }}>
                {state.currentPage} / {book.totalPages}
              </p>
            </div>
            <button style={styles.navBtn} onClick={nextPage} disabled={state.currentPage >= book.totalPages}>›</button>
          </div>

          {/* Tools */}
          <div style={styles.toolRow}>
            {TOOLS.map(t => (
              <button
                key={t.id}
                style={{
                  ...styles.toolBtn,
                  color: state[t.panel] || (t.id === 'bookmark' && isBookmarked) ? themeStyle.accent : themeStyle.uiText,
                }}
                onClick={() => {
                  closeAll()
                  if (t.id === 'bookmark') toggleBookmark()
                  else if (t.panel) set({ [t.panel]: true })
                }}
              >
                {t.id === 'bookmark' && isBookmarked ? '🔖' : t.icon}
                <span style={styles.toolLabel}>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ─── PANELS ─── */}

      {/* MENU PANEL */}
      {state.showMenu && (
        <Panel title="Reading Options" onClose={closeAll} theme={themeStyle}>
          <div style={styles.menuSection}>
            <p style={{ ...styles.menuSectionTitle, color: themeStyle.mutedText }}>THEME</p>
            <div style={styles.themeGrid}>
              {THEMES.map(t => (
                <button key={t.id} style={{ ...styles.themeChip, background: t.bg, color: t.text, borderColor: theme === t.id ? t.accent : 'transparent' }}
                  onClick={() => onThemeChange(t.id)}>{t.label}</button>
              ))}
            </div>
          </div>
          <div style={styles.menuSection}>
            <p style={{ ...styles.menuSectionTitle, color: themeStyle.mutedText }}>ZOOM</p>
            <div style={styles.sliderRow}>
              <button style={{ ...styles.sliderBtn, color: themeStyle.text }} onClick={() => set({ scale: Math.max(0.6, state.scale - 0.2) })}>−</button>
              <span style={{ ...styles.sliderVal, color: themeStyle.text }}>{Math.round(state.scale * 100)}%</span>
              <button style={{ ...styles.sliderBtn, color: themeStyle.text }} onClick={() => set({ scale: Math.min(3, state.scale + 0.2) })}>+</button>
            </div>
          </div>
          <div style={styles.menuSection}>
            <p style={{ ...styles.menuSectionTitle, color: themeStyle.mutedText }}>BOOK INFO</p>
            <div style={{ ...styles.infoBox, background: themeStyle.cardBg }}>
              <p style={{ ...styles.infoTitle, color: themeStyle.text }}>{book.title}</p>
              <p style={{ ...styles.infoSub, color: themeStyle.mutedText }}>{book.author}</p>
              <p style={{ ...styles.infoSub, color: themeStyle.mutedText }}>{book.totalPages} pages · {progress}% read</p>
            </div>
          </div>
        </Panel>
      )}

      {/* BOOKMARKS PANEL */}
      {state.showBookmarks && (
        <Panel title={`Bookmarks (${state.bookmarks.length})`} onClose={closeAll} theme={themeStyle}
          action={{ label: isBookmarked ? '− Remove' : '+ Add', fn: toggleBookmark }}>
          {state.bookmarks.length === 0 ? (
            <EmptyState icon="🔖" text="No bookmarks yet. Tap the bookmark button while reading to add one." theme={themeStyle} />
          ) : (
            state.bookmarks.map(b => (
              <div key={b.page} style={{ ...styles.listItem, background: themeStyle.cardBg }}
                onClick={() => goToPage(b.page)}>
                <span style={{ ...styles.listItemIcon, color: themeStyle.accent }}>🔖</span>
                <div>
                  <p style={{ ...styles.listItemTitle, color: themeStyle.text }}>Page {b.page}</p>
                  <p style={{ ...styles.listItemSub, color: themeStyle.mutedText }}>{new Date(b.addedAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))
          )}
        </Panel>
      )}

      {/* NOTES PANEL */}
      {state.showNotes && (
        <Panel title={`Notes (${state.notes.length})`} onClose={closeAll} theme={themeStyle}
          action={{ label: '+ New Note', fn: () => set({ activeNote: '' }) }}>
          {state.activeNote !== null && (
            <NoteEditor
              initialText={state.activeNote}
              onSave={addNote}
              onCancel={() => set({ activeNote: null })}
              currentPage={state.currentPage}
              theme={themeStyle}
            />
          )}
          {state.notes.length === 0 && state.activeNote === null ? (
            <EmptyState icon="📝" text="No notes yet. Tap '+ New Note' to add one to the current page." theme={themeStyle} />
          ) : (
            state.notes.map(n => (
              <div key={n.id} style={{ ...styles.noteCard, background: themeStyle.cardBg }}>
                <div style={styles.noteHeader}>
                  <span style={{ ...styles.notePageBadge, background: themeStyle.accent, color: '#fff' }}>p.{n.page}</span>
                  <button style={{ ...styles.noteDelete, color: themeStyle.mutedText }}
                    onClick={() => deleteNote(n.id)}>✕</button>
                </div>
                <p style={{ ...styles.noteText, color: themeStyle.text }}>{n.text}</p>
                <button style={{ ...styles.noteGoto, color: themeStyle.accent }}
                  onClick={() => goToPage(n.page)}>Go to page →</button>
              </div>
            ))
          )}
        </Panel>
      )}

      {/* SEARCH PANEL */}
      {state.showSearch && (
        <Panel title="Search" onClose={closeAll} theme={themeStyle}>
          <div style={styles.searchInputRow}>
            <input
              style={{ ...styles.searchInput, background: themeStyle.cardBg, color: themeStyle.text, borderColor: themeStyle.accent }}
              placeholder="Search in book..."
              value={state.searchQuery}
              onChange={e => set({ searchQuery: e.target.value })}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              autoFocus
            />
            <button style={{ ...styles.searchBtn, background: themeStyle.accent }} onClick={handleSearch}>
              {state.isSearching ? '...' : '🔍'}
            </button>
          </div>
          {state.isSearching && (
            <div style={styles.searchProgress}>
              <div style={{ ...styles.searchProgressBar, width: `${state.searchProgress}%`, background: themeStyle.accent }} />
              <p style={{ ...styles.searchProgressText, color: themeStyle.mutedText }}>Searching... {state.searchProgress}%</p>
            </div>
          )}
          {state.searchResults.length > 0 && (
            <p style={{ ...styles.resultCount, color: themeStyle.mutedText }}>{state.searchResults.length} result{state.searchResults.length !== 1 ? 's' : ''}</p>
          )}
          {state.searchResults.map((r, i) => (
            <div key={i} style={{ ...styles.listItem, background: themeStyle.cardBg }} onClick={() => goToPage(r.page)}>
              <span style={{ ...styles.listItemIcon, color: themeStyle.accent }}>📄</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ ...styles.listItemTitle, color: themeStyle.text }}>Page {r.page}</p>
                <p style={{ ...styles.snippetText, color: themeStyle.mutedText }}>{r.snippet.trim()}</p>
              </div>
            </div>
          ))}
          {!state.isSearching && state.searchQuery && state.searchResults.length === 0 && (
            <EmptyState icon="🔍" text="No results found. Try different keywords." theme={themeStyle} />
          )}
        </Panel>
      )}

      {/* GO TO PAGE */}
      {state.showGoTo && (
        <GoToPanel
          totalPages={book.totalPages}
          onGo={goToPage}
          onClose={closeAll}
          theme={themeStyle}
        />
      )}
    </div>
  )
}

// ─── Sub-components ─────────────────────────────────────────────

function Panel({ title, children, onClose, theme, action }) {
  return (
    <div style={styles.panelOverlay} onClick={onClose}>
      <div style={{ ...styles.panel, background: theme.panelBg, borderColor: theme.border }}
        onClick={e => e.stopPropagation()}>
        <div style={styles.panelHeader}>
          <h3 style={{ ...styles.panelTitle, color: theme.text }}>{title}</h3>
          <div style={styles.panelHeaderRight}>
            {action && <button style={{ ...styles.panelAction, color: theme.accent }} onClick={action.fn}>{action.label}</button>}
            <button style={{ ...styles.panelClose, color: theme.mutedText }} onClick={onClose}>✕</button>
          </div>
        </div>
        <div style={{ ...styles.panelBody, WebkitOverflowScrolling: 'touch' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

function NoteEditor({ initialText, onSave, onCancel, currentPage, theme }) {
  const [text, setText] = useState(initialText)
  return (
    <div style={{ ...styles.noteEditorCard, background: theme.cardBg, borderColor: theme.accent }}>
      <p style={{ ...styles.noteEditorLabel, color: theme.accent }}>Note for Page {currentPage}</p>
      <textarea
        style={{ ...styles.noteTextarea, color: theme.text, background: 'transparent' }}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Write your note here..."
        autoFocus
        rows={4}
      />
      <div style={styles.noteEditorBtns}>
        <button style={{ ...styles.cancelBtn, color: theme.mutedText }} onClick={onCancel}>Cancel</button>
        <button style={{ ...styles.saveBtn, background: theme.accent }} onClick={() => onSave(text)}>Save</button>
      </div>
    </div>
  )
}

function GoToPanel({ totalPages, onGo, onClose, theme }) {
  const [val, setVal] = useState('')
  return (
    <div style={styles.panelOverlay} onClick={onClose}>
      <div style={{ ...styles.goToPanel, background: theme.panelBg, borderColor: theme.border }}
        onClick={e => e.stopPropagation()}>
        <p style={{ ...styles.panelTitle, color: theme.text }}>Go to Page</p>
        <p style={{ ...styles.goToSub, color: theme.mutedText }}>Enter a page number (1 – {totalPages})</p>
        <input
          style={{ ...styles.searchInput, background: theme.cardBg, color: theme.text, borderColor: theme.accent, width: '100%' }}
          type="number"
          min="1"
          max={totalPages}
          placeholder={`1 – ${totalPages}`}
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onGo(parseInt(val))}
          autoFocus
        />
        <button style={{ ...styles.saveBtn, background: theme.accent, width: '100%', marginTop: 12 }}
          onClick={() => onGo(parseInt(val))}>Jump to Page</button>
      </div>
    </div>
  )
}

function EmptyState({ icon, text, theme }) {
  return (
    <div style={styles.emptyState}>
      <span style={styles.emptyIcon}>{icon}</span>
      <p style={{ ...styles.emptyText, color: theme.mutedText }}>{text}</p>
    </div>
  )
}

// ─── Config ──────────────────────────────────────────────────────
const TOOLS = [
  { id: 'bookmark', icon: '🔖', label: 'Mark', panel: null },
  { id: 'search', icon: '🔍', label: 'Search', panel: 'showSearch' },
  { id: 'notes', icon: '📝', label: 'Notes', panel: 'showNotes' },
  { id: 'bookmarks', icon: '📑', label: 'Marks', panel: 'showBookmarks' },
  { id: 'goto', icon: '🎯', label: 'Go To', panel: 'showGoTo' },
  { id: 'menu', icon: '⚙️', label: 'Options', panel: 'showMenu' },
]

const THEMES = [
  { id: 'parchment', label: 'Parchment', bg: '#fdf8ef', text: '#2c1810', accent: '#c9a84c' },
  { id: 'sepia', label: 'Sepia', bg: '#f4ecd8', text: '#3d2b1f', accent: '#b8860b' },
  { id: 'night', label: 'Night', bg: '#1a1a2e', text: '#c8c8e0', accent: '#7c6af5' },
  { id: 'modern', label: 'Clean', bg: '#ffffff', text: '#1a1a1a', accent: '#3b82f6' },
]

function getThemeStyle(theme) {
  const map = {
    parchment: {
      bg: '#fdf8ef', text: '#2c1810', uiBg: 'rgba(26,15,10,0.95)',
      uiText: '#f5edd8', accent: '#c9a84c', mutedText: '#a08060',
      track: 'rgba(245,237,216,0.15)', panelBg: '#2c1810',
      cardBg: 'rgba(245,237,216,0.08)', border: 'rgba(201,168,76,0.2)',
    },
    night: {
      bg: '#1a1a2e', text: '#c8c8e0', uiBg: 'rgba(10,10,20,0.95)',
      uiText: '#a8a8d0', accent: '#7c6af5', mutedText: '#5a5a80',
      track: 'rgba(200,200,224,0.1)', panelBg: '#12122a',
      cardBg: 'rgba(200,200,224,0.06)', border: 'rgba(124,106,245,0.2)',
    },
    sepia: {
      bg: '#f4ecd8', text: '#3d2b1f', uiBg: 'rgba(44,31,21,0.95)',
      uiText: '#e8d9c0', accent: '#b8860b', mutedText: '#906840',
      track: 'rgba(232,217,192,0.15)', panelBg: '#2c1f15',
      cardBg: 'rgba(232,217,192,0.08)', border: 'rgba(184,134,11,0.2)',
    },
    modern: {
      bg: '#ffffff', text: '#1a1a1a', uiBg: 'rgba(24,24,27,0.95)',
      uiText: '#fafafa', accent: '#3b82f6', mutedText: '#71717a',
      track: 'rgba(250,250,250,0.1)', panelBg: '#18181b',
      cardBg: 'rgba(250,250,250,0.06)', border: 'rgba(59,130,246,0.2)',
    },
  }
  return map[theme] || map.parchment
}

// ─── Styles ──────────────────────────────────────────────────────
const styles = {
  container: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative',
    userSelect: 'none',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '48px 12px 10px',
    zIndex: 10,
    position: 'relative',
  },
  uiBtn: {
    background: 'none',
    border: 'none',
    fontSize: 15,
    fontFamily: "'Crimson Pro', serif",
    cursor: 'pointer',
    padding: '4px 8px',
  },
  topCenter: {
    flex: 1,
    textAlign: 'center',
    overflow: 'hidden',
    padding: '0 8px',
  },
  topTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 14,
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  pageWrapper: {
    flex: 1,
    overflow: 'auto',
    WebkitOverflowScrolling: 'touch',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    position: 'relative',
  },
  canvas: {
    display: 'block',
    maxWidth: '100%',
    boxShadow: '0 4px 40px rgba(0,0,0,0.3)',
  },
  loadingOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    background: 'rgba(0,0,0,0.05)',
  },
  spinner: {
    width: 32,
    height: 32,
    border: '3px solid rgba(128,128,128,0.2)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  bottomBar: {
    padding: '10px 12px 28px',
    zIndex: 10,
  },
  navRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  navBtn: {
    background: 'none',
    border: 'none',
    fontSize: 28,
    color: '#f5edd8',
    cursor: 'pointer',
    padding: '0 4px',
    lineHeight: 1,
    opacity: 0.8,
  },
  pageInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    transition: 'width 0.4s ease',
  },
  pageText: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 13,
    margin: 0,
  },
  toolRow: {
    display: 'flex',
    justifyContent: 'space-around',
  },
  toolBtn: {
    background: 'none',
    border: 'none',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    cursor: 'pointer',
    padding: '4px 8px',
  },
  toolLabel: {
    fontSize: 9,
    fontFamily: "'Crimson Pro', serif",
    letterSpacing: '0.3px',
    opacity: 0.7,
  },
  // Panel
  panelOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.5)',
    zIndex: 50,
    display: 'flex',
    alignItems: 'flex-end',
  },
  panel: {
    width: '100%',
    maxHeight: '75vh',
    borderRadius: '24px 24px 0 0',
    border: '1px solid',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 20px 12px',
    borderBottom: '1px solid rgba(128,128,128,0.1)',
    flexShrink: 0,
  },
  panelTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 18,
    margin: 0,
  },
  panelHeaderRight: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
  },
  panelAction: {
    background: 'none',
    border: 'none',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 14,
    cursor: 'pointer',
    fontWeight: 600,
  },
  panelClose: {
    background: 'none',
    border: 'none',
    fontSize: 16,
    cursor: 'pointer',
  },
  panelBody: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  // Menu
  menuSection: { marginBottom: 16 },
  menuSectionTitle: {
    fontSize: 11,
    letterSpacing: '1px',
    fontFamily: "'Crimson Pro', serif",
    marginBottom: 10,
  },
  themeGrid: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  themeChip: {
    padding: '8px 16px',
    borderRadius: 100,
    border: '2px solid',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  sliderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
  },
  sliderBtn: {
    background: 'none',
    border: 'none',
    fontSize: 24,
    cursor: 'pointer',
    padding: '4px 12px',
    borderRadius: 8,
    fontWeight: 300,
  },
  sliderVal: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 16,
    minWidth: 50,
    textAlign: 'center',
  },
  infoBox: {
    padding: '14px 16px',
    borderRadius: 12,
  },
  infoTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 15,
    margin: '0 0 4px',
  },
  infoSub: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 13,
    margin: '2px 0',
  },
  // List items
  listItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 14px',
    borderRadius: 12,
    cursor: 'pointer',
  },
  listItemIcon: { fontSize: 18, flexShrink: 0, marginTop: 2 },
  listItemTitle: { fontFamily: "'Playfair Display', serif", fontSize: 14, margin: '0 0 2px' },
  listItemSub: { fontFamily: "'Crimson Pro', serif", fontSize: 12, margin: 0 },
  snippetText: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 12,
    margin: 0,
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    textOverflow: 'ellipsis',
  },
  // Search
  searchInputRow: { display: 'flex', gap: 8 },
  searchInput: {
    flex: 1,
    padding: '10px 14px',
    borderRadius: 12,
    border: '2px solid',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    outline: 'none',
  },
  searchBtn: {
    padding: '10px 16px',
    border: 'none',
    borderRadius: 12,
    fontSize: 16,
    cursor: 'pointer',
  },
  searchProgress: { },
  searchProgressBar: {
    height: 3,
    borderRadius: 2,
    transition: 'width 0.3s',
    marginBottom: 4,
  },
  searchProgressText: { fontFamily: "'Crimson Pro', serif", fontSize: 12, margin: 0 },
  resultCount: { fontFamily: "'Crimson Pro', serif", fontSize: 13 },
  // Notes
  noteCard: { padding: '12px 14px', borderRadius: 12 },
  noteHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  notePageBadge: { fontSize: 11, padding: '2px 8px', borderRadius: 100, fontFamily: "'Crimson Pro', serif", fontWeight: 600 },
  noteDelete: { background: 'none', border: 'none', fontSize: 14, cursor: 'pointer' },
  noteText: { fontFamily: "'Crimson Pro', serif", fontSize: 14, lineHeight: 1.5, margin: '0 0 8px' },
  noteGoto: { background: 'none', border: 'none', fontFamily: "'Crimson Pro', serif", fontSize: 13, cursor: 'pointer', padding: 0 },
  noteEditorCard: { padding: '14px', borderRadius: 14, border: '2px solid', marginBottom: 4 },
  noteEditorLabel: { fontFamily: "'Crimson Pro', serif", fontSize: 12, fontWeight: 600, letterSpacing: '0.3px', marginBottom: 8 },
  noteTextarea: {
    width: '100%',
    border: 'none',
    outline: 'none',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    lineHeight: 1.6,
    resize: 'none',
  },
  noteEditorBtns: { display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 },
  cancelBtn: { background: 'none', border: 'none', fontFamily: "'Crimson Pro', serif", fontSize: 14, cursor: 'pointer' },
  saveBtn: { padding: '8px 20px', border: 'none', borderRadius: 100, color: '#fff', fontFamily: "'Crimson Pro', serif", fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  // GoTo
  goToPanel: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    padding: '24px 24px 48px',
    borderRadius: '24px 24px 0 0',
    border: '1px solid',
    zIndex: 55,
  },
  goToSub: { fontFamily: "'Crimson Pro', serif", fontSize: 14, margin: '4px 0 16px' },
  // Empty
  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '24px 0' },
  emptyIcon: { fontSize: 36 },
  emptyText: { fontFamily: "'Crimson Pro', serif", fontSize: 14, textAlign: 'center', lineHeight: 1.5 },
}
