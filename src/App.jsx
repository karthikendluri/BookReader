import React, { useState, useEffect, useCallback, useRef } from 'react'
import LandingScreen from './components/LandingScreen.jsx'
import BookReader from './components/BookReader.jsx'
import Library from './components/Library.jsx'
import { StorageManager } from './utils/storage.js'

export default function App() {
  const [screen, setScreen] = useState('landing') // landing | library | reader
  const [currentBook, setCurrentBook] = useState(null)
  const [library, setLibrary] = useState([])
  const [theme, setTheme] = useState('parchment') // parchment | night | sepia | modern

  useEffect(() => {
    const books = StorageManager.getLibrary()
    setLibrary(books)
    const savedTheme = localStorage.getItem('br_theme') || 'parchment'
    setTheme(savedTheme)
    if (books.length > 0) setScreen('library')
  }, [])

  const handlePDFLoaded = useCallback((bookData) => {
    const updated = StorageManager.saveBook(bookData)
    setLibrary(updated)
    setCurrentBook(bookData)
    setScreen('reader')
  }, [])

  const handleOpenBook = useCallback((book) => {
    setCurrentBook(book)
    setScreen('reader')
  }, [])

  const handleDeleteBook = useCallback((bookId) => {
    const updated = StorageManager.deleteBook(bookId)
    setLibrary(updated)
    if (updated.length === 0) setScreen('landing')
  }, [])

  const handleThemeChange = useCallback((t) => {
    setTheme(t)
    localStorage.setItem('br_theme', t)
  }, [])

  const handleBack = useCallback(() => {
    setScreen(library.length > 0 ? 'library' : 'landing')
  }, [library])

  const handleUpdateProgress = useCallback((bookId, page) => {
    StorageManager.updateProgress(bookId, page)
    setLibrary(prev => prev.map(b => b.id === bookId ? { ...b, currentPage: page } : b))
  }, [])

  return (
    <div className={`app-root theme-${theme}`} style={getThemeVars(theme)}>
      {screen === 'landing' && (
        <LandingScreen
          onPDFLoaded={handlePDFLoaded}
          onOpenLibrary={() => setScreen('library')}
          hasBooks={library.length > 0}
        />
      )}
      {screen === 'library' && (
        <Library
          books={library}
          onOpenBook={handleOpenBook}
          onDeleteBook={handleDeleteBook}
          onAddNew={() => setScreen('landing')}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      )}
      {screen === 'reader' && currentBook && (
        <BookReader
          book={currentBook}
          theme={theme}
          onThemeChange={handleThemeChange}
          onBack={handleBack}
          onUpdateProgress={handleUpdateProgress}
        />
      )}
    </div>
  )
}

function getThemeVars(theme) {
  const themes = {
    parchment: {
      '--page-bg': '#fdf8ef',
      '--page-text': '#2c1810',
      '--page-margin': '#e8d9b8',
      '--ui-bg': '#1a0f0a',
      '--ui-text': '#f5edd8',
      '--accent': '#c9a84c',
    },
    night: {
      '--page-bg': '#1a1a2e',
      '--page-text': '#c8c8e0',
      '--page-margin': '#16213e',
      '--ui-bg': '#0f0f23',
      '--ui-text': '#a8a8d0',
      '--accent': '#7c6af5',
    },
    sepia: {
      '--page-bg': '#f4ecd8',
      '--page-text': '#3d2b1f',
      '--page-margin': '#ddd0b8',
      '--ui-bg': '#2c1f15',
      '--ui-text': '#e8d9c0',
      '--accent': '#b8860b',
    },
    modern: {
      '--page-bg': '#ffffff',
      '--page-text': '#1a1a1a',
      '--page-margin': '#f0f0f0',
      '--ui-bg': '#18181b',
      '--ui-text': '#fafafa',
      '--accent': '#3b82f6',
    }
  }
  return themes[theme] || themes.parchment
}
