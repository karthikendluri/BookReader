import React, { useState } from 'react'

export default function Library({ books, onOpenBook, onDeleteBook, onAddNew, theme, onThemeChange }) {
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [showSettings, setShowSettings] = useState(false)

  const formatDate = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const progress = (book) => {
    if (!book.totalPages) return 0
    return Math.round(((book.currentPage || 1) / book.totalPages) * 100)
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>My Library</h1>
          <p style={styles.subtitle}>{books.length} book{books.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={styles.headerRight}>
          <button style={styles.iconBtn} onClick={() => setShowSettings(!showSettings)}>⚙️</button>
          <button style={styles.addBtn} onClick={onAddNew}>+ Add PDF</button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div style={styles.settingsPanel}>
          <p style={styles.settingsLabel}>Reading Theme</p>
          <div style={styles.themeRow}>
            {THEMES.map(t => (
              <button
                key={t.id}
                style={{
                  ...styles.themeBtn,
                  ...(theme === t.id ? styles.themeBtnActive : {}),
                  background: t.bg,
                  color: t.text,
                  borderColor: theme === t.id ? t.accent : 'transparent',
                }}
                onClick={() => onThemeChange(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Book Grid */}
      <div style={styles.scroll}>
        <div style={styles.grid}>
          {books.map(book => (
            <div key={book.id} style={styles.bookCard} onClick={() => onOpenBook(book)}>
              {/* Cover */}
              <div style={styles.cover}>
                {book.thumbnail ? (
                  <img src={book.thumbnail} style={styles.coverImg} alt={book.title} />
                ) : (
                  <div style={styles.coverPlaceholder}>
                    <span style={styles.coverEmoji}>📚</span>
                  </div>
                )}
                {/* Progress overlay */}
                <div style={styles.progressOverlay}>
                  <div style={{ ...styles.progressBar, width: `${progress(book)}%` }} />
                </div>
                <div style={styles.progressLabel}>{progress(book)}%</div>
                {/* Delete button */}
                <button
                  style={styles.deleteBtn}
                  onClick={e => { e.stopPropagation(); setDeleteConfirm(book.id) }}
                >✕</button>
              </div>

              {/* Info */}
              <div style={styles.bookInfo}>
                <p style={styles.bookTitle}>{book.title}</p>
                <p style={styles.bookMeta}>
                  p.{book.currentPage || 1}/{book.totalPages} · {formatDate(book.lastRead)}
                </p>
              </div>
            </div>
          ))}

          {/* Add New Card */}
          <div style={styles.addCard} onClick={onAddNew}>
            <div style={styles.addIcon}>+</div>
            <p style={styles.addLabel}>Add Book</p>
          </div>
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div style={styles.modalOverlay} onClick={() => setDeleteConfirm(null)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Remove Book?</h3>
            <p style={styles.modalText}>This will remove the book from your library.</p>
            <div style={styles.modalBtns}>
              <button style={styles.cancelBtn} onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button style={styles.confirmBtn} onClick={() => { onDeleteBook(deleteConfirm); setDeleteConfirm(null) }}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const THEMES = [
  { id: 'parchment', label: 'Parchment', bg: '#fdf8ef', text: '#2c1810', accent: '#c9a84c' },
  { id: 'sepia', label: 'Sepia', bg: '#f4ecd8', text: '#3d2b1f', accent: '#b8860b' },
  { id: 'night', label: 'Night', bg: '#1a1a2e', text: '#c8c8e0', accent: '#7c6af5' },
  { id: 'modern', label: 'Clean', bg: '#ffffff', text: '#1a1a1a', accent: '#3b82f6' },
]

const styles = {
  container: {
    height: '100%',
    background: 'linear-gradient(160deg, #1a0f0a 0%, #2c1810 100%)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '52px 20px 16px',
    borderBottom: '1px solid rgba(201,168,76,0.15)',
  },
  title: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 26,
    color: '#f5edd8',
    margin: 0,
  },
  subtitle: {
    fontSize: 13,
    color: '#c9a84c',
    fontFamily: "'Crimson Pro', serif",
    marginTop: 2,
  },
  headerRight: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    fontSize: 20,
    cursor: 'pointer',
    padding: 4,
  },
  addBtn: {
    padding: '8px 16px',
    background: 'linear-gradient(135deg, #c9a84c, #e8c97a)',
    color: '#1a0f0a',
    border: 'none',
    borderRadius: 100,
    fontFamily: "'Crimson Pro', serif",
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  settingsPanel: {
    padding: '16px 20px',
    background: 'rgba(245,237,216,0.04)',
    borderBottom: '1px solid rgba(201,168,76,0.1)',
  },
  settingsLabel: {
    fontSize: 12,
    color: '#a08060',
    fontFamily: "'Crimson Pro', serif",
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  themeRow: {
    display: 'flex',
    gap: 8,
  },
  themeBtn: {
    padding: '8px 14px',
    borderRadius: 100,
    border: '2px solid transparent',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  themeBtnActive: {
    transform: 'scale(1.05)',
  },
  scroll: {
    flex: 1,
    overflowY: 'auto',
    WebkitOverflowScrolling: 'touch',
    padding: '20px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 16,
  },
  bookCard: {
    cursor: 'pointer',
    borderRadius: 14,
    overflow: 'hidden',
    background: 'rgba(245,237,216,0.06)',
    border: '1px solid rgba(201,168,76,0.12)',
    transition: 'transform 0.2s, box-shadow 0.2s',
    ':active': { transform: 'scale(0.97)' },
  },
  cover: {
    position: 'relative',
    aspectRatio: '3/4',
    background: '#2c1810',
    overflow: 'hidden',
  },
  coverImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #2c1810, #3d2516)',
  },
  coverEmoji: {
    fontSize: 40,
  },
  progressOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    background: 'rgba(0,0,0,0.4)',
  },
  progressBar: {
    height: '100%',
    background: 'linear-gradient(90deg, #c9a84c, #e8c97a)',
    transition: 'width 0.5s ease',
  },
  progressLabel: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    fontSize: 10,
    color: '#f5edd8',
    background: 'rgba(0,0,0,0.6)',
    padding: '2px 6px',
    borderRadius: 100,
    fontFamily: "'Crimson Pro', serif",
  },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    background: 'rgba(0,0,0,0.6)',
    border: 'none',
    borderRadius: '50%',
    color: '#f5edd8',
    fontSize: 11,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookInfo: {
    padding: '10px 12px',
  },
  bookTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 13,
    color: '#f5edd8',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  bookMeta: {
    fontSize: 11,
    color: '#a08060',
    fontFamily: "'Crimson Pro', serif",
    marginTop: 3,
  },
  addCard: {
    borderRadius: 14,
    border: '2px dashed rgba(201,168,76,0.25)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    aspectRatio: 'unset',
    minHeight: 200,
    cursor: 'pointer',
    gap: 8,
    transition: 'all 0.2s',
  },
  addIcon: {
    fontSize: 28,
    color: 'rgba(201,168,76,0.5)',
  },
  addLabel: {
    fontSize: 13,
    color: '#806040',
    fontFamily: "'Crimson Pro', serif",
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: 24,
  },
  modal: {
    background: '#2c1810',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    border: '1px solid rgba(201,168,76,0.2)',
  },
  modalTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 20,
    color: '#f5edd8',
    marginBottom: 8,
  },
  modalText: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    color: '#a08060',
    marginBottom: 20,
  },
  modalBtns: {
    display: 'flex',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    padding: 12,
    background: 'rgba(245,237,216,0.08)',
    border: '1px solid rgba(245,237,216,0.15)',
    borderRadius: 12,
    color: '#f5edd8',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    cursor: 'pointer',
  },
  confirmBtn: {
    flex: 1,
    padding: 12,
    background: '#8b2020',
    border: 'none',
    borderRadius: 12,
    color: '#f5edd8',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    cursor: 'pointer',
  },
}
