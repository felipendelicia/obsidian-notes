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
  const isResizing = useRef(false)
  const { focusSearch } = useSearch()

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

  // Ctrl+K → focus search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        focusSearch()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [focusSearch])

  return (
    <div className="layout">
      <Sidebar width={sidebarWidth} theme={theme} onToggleTheme={onToggleTheme} />
      <div className="resize-handle" onMouseDown={onMouseDown} />
      <main className="content-area">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/note/*" element={<Note />} />
          </Routes>
        </Suspense>
      </main>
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
