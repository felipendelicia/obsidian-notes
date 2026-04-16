import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getNoteByPath, parseFrontmatter, parseHeadings, getBacklinks } from '../utils/notes.js'
import NoteRenderer from '../components/NoteRenderer.jsx'
import TOC from '../components/TOC.jsx'

function BackIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path fillRule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
    </svg>
  )
}

function ForwardIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path fillRule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8z"/>
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
      <path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1 1 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4 4 0 0 1-.128-1.287z"/>
      <path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.775-.776a2 2 0 0 1-.896-3.346L9.12 3.55a2 2 0 1 1 2.83 2.83l-.793.792c.112.42.155.855.128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243z"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
      <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
    </svg>
  )
}

export default function Note() {
  const urlPath = useParams()['*']
  const navigate = useNavigate()
  const note = getNoteByPath(urlPath)
  const [copied, setCopied] = useState(false)

  // Scroll to top on note change
  useEffect(() => {
    document.querySelector('.content-area')?.scrollTo(0, 0)
  }, [urlPath])

  // Update document title + OG meta tags
  useEffect(() => {
    if (!note) return
    const title = note.relPath.split('/').pop()
    document.title = `${title} — Notas de Felipe`

    const setMeta = (sel, attr, val) => {
      let el = document.querySelector(sel)
      if (!el) {
        el = document.createElement('meta')
        const [attrName, attrVal] = attr.split('=')
        el.setAttribute(attrName, attrVal)
        document.head.appendChild(el)
      }
      el.setAttribute('content', val)
    }

    const fm = parseFrontmatter(note.content)
    const desc = (fm.description || fm.summary || title).slice(0, 160)

    setMeta('meta[name="description"]', 'name=description', desc)
    setMeta('meta[property="og:title"]', 'property=og:title', title)
    setMeta('meta[property="og:description"]', 'property=og:description', desc)
    setMeta('meta[property="og:url"]', 'property=og:url', window.location.href)
    setMeta('meta[property="og:type"]', 'property=og:type', 'article')

    return () => {
      document.title = 'Notas de Felipe'
    }
  }, [note, urlPath])

  if (!note) {
    return (
      <div className="not-found">
        <p style={{ color: 'var(--text-muted)' }}>Note not found: {urlPath}</p>
      </div>
    )
  }

  const title = note.relPath.split('/').pop()
  const breadcrumbParts = note.relPath.split('/').slice(0, -1)
  const fm = parseFrontmatter(note.content)
  const tags = Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : []
  const date = fm.date || fm.created || fm['date created'] || null
  const tocItems = parseHeadings(note.content)
  const backlinks = getBacklinks(note.relPath)

  const canGoBack = (window.history.state?.idx ?? 0) > 0
  const canGoForward = (window.history.state?.idx ?? 0) < window.history.length - 1

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="note-layout">
      <article className="note-body">

        {/* Navigation row */}
        <div className="note-nav">
          <div className="note-nav-left">
            <button
              className={`nav-btn${!canGoBack ? ' disabled' : ''}`}
              onClick={() => canGoBack && navigate(-1)}
              title="Go back"
            >
              <BackIcon />
            </button>
            <button
              className={`nav-btn${!canGoForward ? ' disabled' : ''}`}
              onClick={() => canGoForward && navigate(1)}
              title="Go forward"
            >
              <ForwardIcon />
            </button>
            {breadcrumbParts.length > 0 && (
              <nav className="breadcrumb">
                {breadcrumbParts.map((part, i) => (
                  <span key={i}>
                    <span className="breadcrumb-segment">{part}</span>
                    {i < breadcrumbParts.length - 1 && <span className="breadcrumb-sep">/</span>}
                  </span>
                ))}
              </nav>
            )}
          </div>
          <button className="share-btn" onClick={handleShare} title="Copy link">
            {copied ? <CheckIcon /> : <LinkIcon />}
            <span>{copied ? 'Copied!' : 'Copy link'}</span>
          </button>
        </div>

        {/* Title */}
        <h1 className="note-title">{title}</h1>

        {/* Meta: tags + date */}
        {(tags.length > 0 || date) && (
          <div className="note-meta">
            {tags.map((tag) => (
              <span key={tag} className="note-tag">#{tag}</span>
            ))}
            {date && <span className="note-date">{date}</span>}
          </div>
        )}

        <div className="note-divider" />

        <NoteRenderer content={note.content} />

        {/* Backlinks */}
        {backlinks.length > 0 && (
          <div className="backlinks">
            <div className="backlinks-header">
              <span className="backlinks-icon">←</span>
              {backlinks.length} linked {backlinks.length === 1 ? 'note' : 'notes'}
            </div>
            <div className="backlinks-list">
              {backlinks.map((bl) => (
                <button
                  key={bl.relPath}
                  className="backlink-item"
                  onClick={() => navigate(bl.urlPath)}
                >
                  {bl.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </article>

      <TOC items={tocItems} />
    </div>
  )
}
