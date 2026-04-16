import { useState, useRef, useEffect } from 'react'
import { getNotePreview } from '../utils/notes.js'

const DELAY_MS = 350
const PREVIEW_WIDTH = 280
const PREVIEW_MAX_HEIGHT = 180

export default function LinkPreview({ href, navigate, children }) {
  const [preview, setPreview] = useState(null)
  const [pos, setPos] = useState({ x: 0, y: 0, above: false })
  const timerRef = useRef(null)
  const linkRef = useRef(null)

  const show = () => {
    timerRef.current = setTimeout(() => {
      const data = getNotePreview(href)
      if (!data) return
      const rect = linkRef.current?.getBoundingClientRect()
      if (!rect) return
      const spaceBelow = window.innerHeight - rect.bottom
      const above = spaceBelow < PREVIEW_MAX_HEIGHT + 16
      let x = rect.left
      if (x + PREVIEW_WIDTH > window.innerWidth - 12) {
        x = window.innerWidth - PREVIEW_WIDTH - 12
      }
      setPos({ x, y: above ? rect.top - 8 : rect.bottom + 8, above })
      setPreview(data)
    }, DELAY_MS)
  }

  const hide = () => {
    clearTimeout(timerRef.current)
    setPreview(null)
  }

  // Clean up on unmount
  useEffect(() => () => clearTimeout(timerRef.current), [])

  return (
    <>
      <a
        ref={linkRef}
        href={href}
        onMouseEnter={show}
        onMouseLeave={hide}
        onClick={(e) => { e.preventDefault(); hide(); navigate(href) }}
      >
        {children}
      </a>
      {preview && (
        <div
          className={`link-preview${pos.above ? ' above' : ''}`}
          style={{ left: pos.x, top: pos.above ? undefined : pos.y, bottom: pos.above ? window.innerHeight - pos.y : undefined }}
          onMouseEnter={hide}
        >
          <div className="link-preview-title">{preview.title}</div>
          {preview.text && <div className="link-preview-text">{preview.text}</div>}
        </div>
      )}
    </>
  )
}
