export const StorageManager = {
  getLibrary() {
    try {
      return JSON.parse(localStorage.getItem('br_library') || '[]')
    } catch { return [] }
  },

  saveBook(book) {
    const library = this.getLibrary()
    const existing = library.findIndex(b => b.id === book.id)
    if (existing >= 0) {
      library[existing] = { ...library[existing], ...book }
    } else {
      library.unshift(book)
    }
    localStorage.setItem('br_library', JSON.stringify(library))
    return library
  },

  deleteBook(bookId) {
    const library = this.getLibrary().filter(b => b.id !== bookId)
    localStorage.setItem('br_library', JSON.stringify(library))
    // Also clear cached pages
    const keys = Object.keys(localStorage).filter(k => k.startsWith(`br_pages_${bookId}`))
    keys.forEach(k => localStorage.removeItem(k))
    return library
  },

  updateProgress(bookId, page) {
    const library = this.getLibrary()
    const idx = library.findIndex(b => b.id === bookId)
    if (idx >= 0) {
      library[idx].currentPage = page
      library[idx].lastRead = new Date().toISOString()
      localStorage.setItem('br_library', JSON.stringify(library))
    }
  },

  saveBookmarks(bookId, bookmarks) {
    localStorage.setItem(`br_bookmarks_${bookId}`, JSON.stringify(bookmarks))
  },

  getBookmarks(bookId) {
    try {
      return JSON.parse(localStorage.getItem(`br_bookmarks_${bookId}`) || '[]')
    } catch { return [] }
  },

  saveNotes(bookId, notes) {
    localStorage.setItem(`br_notes_${bookId}`, JSON.stringify(notes))
  },

  getNotes(bookId) {
    try {
      return JSON.parse(localStorage.getItem(`br_notes_${bookId}`) || '[]')
    } catch { return [] }
  },

  saveHighlights(bookId, highlights) {
    localStorage.setItem(`br_highlights_${bookId}`, JSON.stringify(highlights))
  },

  getHighlights(bookId) {
    try {
      return JSON.parse(localStorage.getItem(`br_highlights_${bookId}`) || '[]')
    } catch { return [] }
  },

  cachePageText(bookId, page, text) {
    try {
      localStorage.setItem(`br_text_${bookId}_${page}`, text)
    } catch {}
  },

  getCachedPageText(bookId, page) {
    return localStorage.getItem(`br_text_${bookId}_${page}`) || null
  }
}
