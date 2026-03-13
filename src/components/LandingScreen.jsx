import React, { useState, useRef, useCallback } from 'react'
import { loadPDF } from '../utils/pdfLoader.js'

export default function LandingScreen({ onPDFLoaded, onOpenLibrary, hasBooks }) {
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const handleFile = useCallback(async (file) => {
    if (!file || !file.name.match(/\.pdf$/i)) {
      setError('Please select a valid PDF file')
      return
    }
    if (file.size > 100 * 1024 * 1024) {
      setError('File too large. Max 100MB supported.')
      return
    }
    setError('')
    setLoading(true)
    setProgress(10)
    try {
      setProgress(30)
      const bookData = await loadPDF(file, setProgress)
      setProgress(90)
      // Store raw array buffer in session (not localStorage - too large)
      sessionStorage.setItem(`br_pdfdata_${bookData.id}`, 'loaded')
      window._pdfCache = window._pdfCache || {}
      window._pdfCache[bookData.id] = bookData._pdfData
      setProgress(100)
      onPDFLoaded(bookData)
    } catch (e) {
      console.error(e)
      setError('Failed to load PDF. Please try another file.')
    } finally {
      setLoading(false)
      setProgress(0)
    }
  }, [onPDFLoaded])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }, [handleFile])

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = () => setIsDragging(false)

  return (
    <div style={styles.container}>
      {/* Decorative background */}
      <div style={styles.bgDecor} />
      <div style={styles.bgLines} />

      <div style={styles.inner}>
        {/* Logo */}
        <div style={styles.logoArea}>
          <div style={styles.logoIcon}>📖</div>
          <h1 style={styles.logoTitle}>BookReader</h1>
          <p style={styles.logoSub}>Transform PDFs into beautiful books</p>
        </div>

        {/* Upload Zone */}
        <div
          style={{
            ...styles.dropZone,
            ...(isDragging ? styles.dropZoneDragging : {}),
            ...(loading ? styles.dropZoneLoading : {})
          }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !loading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])}
          />

          {loading ? (
            <div style={styles.loadingInner}>
              <div style={styles.spinner} />
              <p style={styles.loadingText}>Opening your book...</p>
              <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${progress}%` }} />
              </div>
              <p style={styles.progressNum}>{progress}%</p>
            </div>
          ) : (
            <div style={styles.dropInner}>
              <div style={styles.dropIcon}>
                {isDragging ? '✨' : '📄'}
              </div>
              <p style={styles.dropTitle}>
                {isDragging ? 'Drop your PDF here' : 'Open a PDF'}
              </p>
              <p style={styles.dropSub}>
                Tap to browse or drag & drop<br />
                <span style={styles.dropNote}>Up to 100MB supported</span>
              </p>
              <button style={styles.browseBtn} onClick={e => { e.stopPropagation(); fileInputRef.current?.click() }}>
                Choose PDF File
              </button>
            </div>
          )}
        </div>

        {error && <p style={styles.error}>⚠️ {error}</p>}

        {/* Features Grid */}
        <div style={styles.features}>
          {FEATURES.map((f, i) => (
            <div key={i} style={styles.featureCard}>
              <span style={styles.featureIcon}>{f.icon}</span>
              <span style={styles.featureLabel}>{f.label}</span>
            </div>
          ))}
        </div>

        {/* Library button */}
        {hasBooks && (
          <button style={styles.libraryBtn} onClick={onOpenLibrary}>
            📚 Open My Library
          </button>
        )}
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: '📖', label: 'Page Flip' },
  { icon: '🔖', label: 'Bookmarks' },
  { icon: '🔍', label: 'Search' },
  { icon: '📝', label: 'Notes' },
  { icon: '🌙', label: 'Night Mode' },
  { icon: '📏', label: 'Font Size' },
  { icon: '📑', label: 'TOC' },
  { icon: '🎯', label: 'Go To Page' },
]

const styles = {
  container: {
    height: '100%',
    background: 'linear-gradient(160deg, #1a0f0a 0%, #2c1810 50%, #1a0f0a 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    position: 'relative',
    overflow: 'hidden',
  },
  bgDecor: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `radial-gradient(circle at 20% 20%, rgba(201,168,76,0.08) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(139,69,19,0.15) 0%, transparent 50%)`,
    pointerEvents: 'none',
  },
  bgLines: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 40px, rgba(201,168,76,0.03) 40px, rgba(201,168,76,0.03) 41px)`,
    pointerEvents: 'none',
  },
  inner: {
    width: '100%',
    maxWidth: 420,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 24,
    zIndex: 1,
  },
  logoArea: {
    textAlign: 'center',
  },
  logoIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  logoTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 32,
    fontWeight: 700,
    color: '#f5edd8',
    letterSpacing: '-0.5px',
    margin: 0,
  },
  logoSub: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 16,
    color: '#c9a84c',
    marginTop: 4,
  },
  dropZone: {
    width: '100%',
    background: 'rgba(245,237,216,0.06)',
    border: '2px dashed rgba(201,168,76,0.4)',
    borderRadius: 20,
    padding: '32px 24px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    textAlign: 'center',
  },
  dropZoneDragging: {
    background: 'rgba(201,168,76,0.12)',
    borderColor: '#c9a84c',
    transform: 'scale(1.02)',
  },
  dropZoneLoading: {
    cursor: 'default',
    pointerEvents: 'none',
  },
  dropInner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
  },
  dropIcon: {
    fontSize: 40,
  },
  dropTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 20,
    color: '#f5edd8',
    margin: 0,
  },
  dropSub: {
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    color: '#a08060',
    lineHeight: 1.5,
    margin: 0,
  },
  dropNote: {
    fontSize: 13,
    color: '#806040',
  },
  browseBtn: {
    marginTop: 8,
    padding: '10px 28px',
    background: 'linear-gradient(135deg, #c9a84c, #e8c97a)',
    color: '#1a0f0a',
    border: 'none',
    borderRadius: 100,
    fontFamily: "'Crimson Pro', serif",
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: '0.3px',
  },
  loadingInner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
  },
  spinner: {
    width: 36,
    height: 36,
    border: '3px solid rgba(201,168,76,0.3)',
    borderTopColor: '#c9a84c',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 16,
    color: '#f5edd8',
  },
  progressBar: {
    width: '80%',
    height: 4,
    background: 'rgba(201,168,76,0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #c9a84c, #e8c97a)',
    borderRadius: 2,
    transition: 'width 0.3s ease',
  },
  progressNum: {
    fontSize: 13,
    color: '#c9a84c',
  },
  error: {
    color: '#e88060',
    fontFamily: "'Crimson Pro', serif",
    fontSize: 14,
    textAlign: 'center',
    background: 'rgba(232,128,96,0.1)',
    padding: '8px 16px',
    borderRadius: 8,
    width: '100%',
  },
  features: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8,
    width: '100%',
  },
  featureCard: {
    background: 'rgba(245,237,216,0.05)',
    borderRadius: 12,
    padding: '10px 4px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    border: '1px solid rgba(201,168,76,0.1)',
  },
  featureIcon: {
    fontSize: 18,
  },
  featureLabel: {
    fontSize: 10,
    color: '#a08060',
    fontFamily: "'Crimson Pro', serif",
    letterSpacing: '0.3px',
  },
  libraryBtn: {
    width: '100%',
    padding: '14px',
    background: 'rgba(201,168,76,0.1)',
    border: '1px solid rgba(201,168,76,0.3)',
    borderRadius: 14,
    color: '#c9a84c',
    fontFamily: "'Playfair Display', serif",
    fontSize: 16,
    cursor: 'pointer',
    letterSpacing: '0.3px',
  }
}
