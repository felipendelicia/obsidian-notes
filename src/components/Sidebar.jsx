import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { buildTree, getAllNotes, getContentSnippet } from '../utils/notes.js'
import { useSearch } from '../context/SearchContext.jsx'

const tree = buildTree()
const allNotes = getAllNotes()

const FOLDER_STATE_KEY = 'folderOpenState'

function loadFolderState() {
  try { return JSON.parse(localStorage.getItem(FOLDER_STATE_KEY)) ?? {} }
  catch { return {} }
}

function saveFolderOpen(folderPath, open) {
  const state = loadFolderState()
  state[folderPath] = open
  localStorage.setItem(FOLDER_STATE_KEY, JSON.stringify(state))
}

function flattenTree(nodes, acc = []) {
  for (const node of nodes) {
    if (node.type === 'file') acc.push(node)
    else flattenTree(node.children, acc)
  }
  return acc
}

function FolderIcon() {
  return (
    <svg className="tree-icon" viewBox="0 0 16 16" fill="currentColor">
      <path d="M1.5 3A1.5 1.5 0 0 0 0 4.5v8A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H7.914a.5.5 0 0 1-.354-.146l-.853-.854A1.5 1.5 0 0 0 5.586 3H1.5Z" />
    </svg>
  )
}

function FileIcon() {
  return (
    <svg className="tree-icon" viewBox="0 0 16 16" fill="currentColor">
      <path d="M4 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.414A2 2 0 0 0 13.414 3L10 .586A2 2 0 0 0 8.586 0H4Zm4 1.5v2A1.5 1.5 0 0 0 9.5 5H12v9a.5.5 0 0 1-.5.5h-7A.5.5 0 0 1 4 14V2a.5.5 0 0 1 .5-.5h3Z" />
    </svg>
  )
}

function CaretIcon({ open }) {
  return (
    <svg className={`tree-caret${open ? ' open' : ''}`} viewBox="0 0 16 16" fill="currentColor">
      <path d="M6 4l4 4-4 4V4z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z"/>
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
      <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"/>
    </svg>
  )
}

function TreeNode({ node, depth = 0, activeRelPath }) {
  const [open, setOpen] = useState(() => loadFolderState()[node.folderPath] ?? false)
  const navigate = useNavigate()

  if (node.type === 'file') {
    const isActive = node.relPath === activeRelPath
    return (
      <div className="tree-node">
        <div
          className={`tree-row${isActive ? ' active' : ''}`}
          style={{ paddingLeft: `${8 + depth * 12}px` }}
          onClick={() => navigate(node.urlPath)}
          title={node.name}
        >
          <FileIcon />
          <span className="tree-label">{node.name}</span>
        </div>
      </div>
    )
  }

  const toggle = () => {
    const next = !open
    setOpen(next)
    saveFolderOpen(node.folderPath, next)
  }

  return (
    <div className="tree-node">
      <div
        className="tree-row"
        style={{ paddingLeft: `${8 + depth * 12}px` }}
        onClick={toggle}
        title={node.name}
      >
        <CaretIcon open={open} />
        <FolderIcon />
        <span className="tree-label">{node.name}</span>
      </div>
      {open && node.children.map((child) => (
        <TreeNode
          key={child.type === 'file' ? child.relPath : child.name}
          node={child}
          depth={depth + 1}
          activeRelPath={activeRelPath}
        />
      ))}
    </div>
  )
}

function highlightText(text, query) {
  if (!query) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  )
}

function ZenIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
      <path d="M1.5 1a.5.5 0 0 0-.5.5v4a.5.5 0 0 1-1 0v-4A1.5 1.5 0 0 1 1.5 0h4a.5.5 0 0 1 0 1h-4zM10 .5a.5.5 0 0 1 .5-.5h4A1.5 1.5 0 0 1 16 1.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 1-.5-.5zM.5 10a.5.5 0 0 1 .5.5v4a.5.5 0 0 0 .5.5h4a.5.5 0 0 1 0 1h-4A1.5 1.5 0 0 1 0 14.5v-4a.5.5 0 0 1 .5-.5zm15 0a.5.5 0 0 1 .5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a.5.5 0 0 1 0-1h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 1 .5-.5z"/>
    </svg>
  )
}

export default function Sidebar({ width, theme, onToggleTheme, onToggleZen, isZen }) {
  const urlPath = useParams()['*'] ?? ''
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const navigate = useNavigate()
  const { inputRef } = useSearch()

  const searchResults = useMemo(() => {
    const q = query.trim()
    if (!q) return null
    const lower = q.toLowerCase()
    return allNotes
      .map((note) => {
        const nameMatch = note.name.toLowerCase().includes(lower)
        const snippet = nameMatch ? null : getContentSnippet(note.content, q)
        if (!nameMatch && !snippet) return null
        return { ...note, nameMatch, snippet }
      })
      .filter(Boolean)
  }, [query])

  const handleKeyDown = useCallback((e) => {
    if (!searchResults) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => Math.min(i + 1, searchResults.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      const hit = searchResults[selectedIndex]
      if (hit) { navigate(hit.urlPath); setQuery(''); setSelectedIndex(-1) }
    } else if (e.key === 'Escape') {
      setQuery(''); setSelectedIndex(-1)
    }
  }, [searchResults, selectedIndex, navigate])

  // Reset selectedIndex on query change
  useMemo(() => setSelectedIndex(-1), [query])

  return (
    <aside className="sidebar" style={{ width, minWidth: width }}>
      <div className="sidebar-header">
        <span className="sidebar-header-title">Notas de Felipe</span>
        <div style={{ display: 'flex', gap: '2px' }}>
          <button className="theme-toggle" onClick={onToggleZen} title="Zen mode (Z)">
            <ZenIcon />
          </button>
          <button className="theme-toggle" onClick={onToggleTheme} title="Toggle theme">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>

      <div className="sidebar-search-wrap">
        <svg className="search-icon" viewBox="0 0 16 16" fill="currentColor">
          <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.099zm-5.242 1.156a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z" />
        </svg>
        <input
          ref={inputRef}
          className="sidebar-search"
          type="text"
          placeholder="Search… (Ctrl+K)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button className="search-clear" onClick={() => { setQuery(''); setSelectedIndex(-1) }} title="Clear">✕</button>
        )}
      </div>

      <div className="sidebar-scroll">
        {searchResults !== null ? (
          searchResults.length === 0 ? (
            <div className="search-empty">No results</div>
          ) : (
            searchResults.map((note, i) => (
              <div
                key={note.relPath}
                className={`search-result${note.relPath === urlPath ? ' active' : ''}${i === selectedIndex ? ' selected' : ''}`}
                onClick={() => { navigate(note.urlPath); setQuery(''); setSelectedIndex(-1) }}
              >
                <div className="search-result-name">
                  <FileIcon />
                  {highlightText(note.name, query)}
                </div>
                {note.snippet && (
                  <div className="search-result-snippet">
                    {highlightText(note.snippet, query)}
                  </div>
                )}
              </div>
            ))
          )
        ) : tree.length === 0 ? (
          <div style={{ padding: '1rem', fontSize: '12px', color: 'var(--text-faint)' }}>
            No notes published
          </div>
        ) : (
          tree.map((node) => (
            <TreeNode
              key={node.type === 'file' ? node.relPath : node.name}
              node={node}
              depth={0}
              activeRelPath={urlPath}
            />
          ))
        )}
      </div>
    </aside>
  )
}
