import { lazy, Suspense, useRef, useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar.jsx'
import { SearchProvider, useSearch } from './context/SearchContext.jsx'
import './index.css'

const Home = lazy(() => import('./pages/Home.jsx'))
const Note = lazy(() => import('./pages/Note.jsx'))

const MIN_WIDTH = 180
const MAX_WIDTH = 480

function Layout({ theme, onToggleTheme }) {
  const [sidebarWidth, setSidebarWidth] = useState(260)
  const [isZen, setIsZen] = useState(false)
  const isResizing = useRef(false)
  const { focusSearch } = useSearch()

  const toggleZen = useCallback(() => setIsZen((v) => !v), [])

  const onMouseDown = useCallback(() => {
    isResizing.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!isResizing.current) return
      setSidebarWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, e.clientX)))
    }
    const onMouseUp = () => {
      if (!isResizing.current) return
      isResizing.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable

      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        focusSearch()
        return
      }
      if (e.key === 'z' && !isInput && !e.ctrlKey && !e.metaKey) {
        toggleZen()
      }
      if (e.key === 'Escape' && isZen) {
        setIsZen(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [focusSearch, toggleZen, isZen])

  return (
    <div className={`layout${isZen ? ' layout--zen' : ''}`}>
      <Sidebar width={sidebarWidth} theme={theme} onToggleTheme={onToggleTheme} onToggleZen={toggleZen} isZen={isZen} />
      <div className="resize-handle" onMouseDown={onMouseDown} />
      <main className="content-area">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/note/*" element={<Note />} />
          </Routes>
        </Suspense>
      </main>
      {isZen && (
        <button className="zen-exit-btn" onClick={() => setIsZen(false)} title="Exit zen (Z)">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z"/>
          </svg>
        </button>
      )}
      <div className="version-badge">v{__APP_VERSION__}</div>
    </div>
  )
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  return (
    <BrowserRouter>
      <SearchProvider>
        <Layout theme={theme} onToggleTheme={toggleTheme} />
      </SearchProvider>
    </BrowserRouter>
  )
}
