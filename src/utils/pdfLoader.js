let pdfjsLib = null

export async function loadPDFJS() {
  if (pdfjsLib) return pdfjsLib
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.js',
    import.meta.url
  ).toString()
  pdfjsLib = pdfjs
  return pdfjs
}

export async function loadPDF(file, onProgress) {
  const pdfjs = await loadPDFJS()
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({
    data: arrayBuffer,
    useWorkerFetch: false,
    isEvalSupported: false,
  }).promise

  const totalPages = pdf.numPages

  // Extract metadata
  let title = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ')
  let author = 'Unknown Author'
  try {
    const meta = await pdf.getMetadata()
    if (meta?.info?.Title) title = meta.info.Title
    if (meta?.info?.Author) author = meta.info.Author
  } catch {}

  // Render first page thumbnail
  const firstPage = await pdf.getPage(1)
  const viewport = firstPage.getViewport({ scale: 0.3 })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  const ctx = canvas.getContext('2d')
  await firstPage.render({ canvasContext: ctx, viewport }).promise
  const thumbnail = canvas.toDataURL('image/jpeg', 0.7)

  return {
    id: `book_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    title,
    author,
    totalPages,
    currentPage: 1,
    thumbnail,
    addedAt: new Date().toISOString(),
    lastRead: new Date().toISOString(),
    _pdfData: arrayBuffer, // keep in memory for current session
    fileName: file.name
  }
}

export async function renderPageToCanvas(pdfData, pageNum, scale, canvas) {
  const pdfjs = await loadPDFJS()
  const pdf = await pdfjs.getDocument({ data: pdfData }).promise
  const page = await pdf.getPage(pageNum)
  const viewport = page.getViewport({ scale })
  canvas.width = viewport.width
  canvas.height = viewport.height
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport }).promise
  return { width: viewport.width, height: viewport.height }
}

export async function extractPageText(pdfData, pageNum) {
  const pdfjs = await loadPDFJS()
  const pdf = await pdfjs.getDocument({ data: pdfData }).promise
  const page = await pdf.getPage(pageNum)
  const textContent = await page.getTextContent()
  return textContent.items.map(i => i.str).join(' ')
}

export async function searchInPDF(pdfData, query, totalPages, onProgress) {
  const pdfjs = await loadPDFJS()
  const pdf = await pdfjs.getDocument({ data: pdfData }).promise
  const results = []
  const q = query.toLowerCase()

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const text = textContent.items.map(t => t.str).join(' ')
    const lText = text.toLowerCase()
    if (lText.includes(q)) {
      const idx = lText.indexOf(q)
      const snippet = text.substring(Math.max(0, idx - 60), idx + q.length + 60)
      results.push({ page: i, snippet, matchIndex: idx })
    }
    if (onProgress) onProgress(Math.round((i / totalPages) * 100))
  }
  return results
}
