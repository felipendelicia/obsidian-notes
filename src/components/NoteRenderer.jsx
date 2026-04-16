import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import rehypeHighlight from 'rehype-highlight'
import { useNavigate } from 'react-router-dom'
import { resolveWikilink, getNotePreview } from '../utils/notes.js'
import LinkPreview from './LinkPreview.jsx'
import 'katex/dist/katex.min.css'

const MATH_RE = /\$[\s\S]*?\$/

// ─── Callout config ───────────────────────────────────────────────
const CALLOUT_TYPES = {
  NOTE:      { color: '#4a9eff', icon: 'ℹ' },
  INFO:      { color: '#4a9eff', icon: 'ℹ' },
  TIP:       { color: '#3dd68c', icon: '💡' },
  HINT:      { color: '#3dd68c', icon: '💡' },
  SUCCESS:   { color: '#3dd68c', icon: '✓' },
  WARNING:   { color: '#f5a623', icon: '⚠' },
  CAUTION:   { color: '#f5a623', icon: '⚠' },
  ATTENTION: { color: '#f5a623', icon: '⚠' },
  DANGER:    { color: '#e05252', icon: '✕' },
  FAILURE:   { color: '#e05252', icon: '✕' },
  ERROR:     { color: '#e05252', icon: '✕' },
  BUG:       { color: '#e05252', icon: '🐛' },
  EXAMPLE:   { color: '#9b8fef', icon: '📋' },
  QUOTE:     { color: '#888',    icon: '"' },
  ABSTRACT:  { color: '#3dd68c', icon: '📄' },
  SUMMARY:   { color: '#3dd68c', icon: '📄' },
  TODO:      { color: '#4a9eff', icon: '☐' },
  QUESTION:  { color: '#f5a623', icon: '?' },
  IMPORTANT: { color: '#9b8fef', icon: '!' },
}

function CalloutBlock({ type, title, children }) {
  const cfg = CALLOUT_TYPES[type] ?? { color: '#888', icon: '•' }
  return (
    <div className="callout" style={{ '--callout-color': cfg.color }}>
      <div className="callout-title">
        <span className="callout-icon">{cfg.icon}</span>
        {title}
      </div>
      {children && <div className="callout-body">{children}</div>}
    </div>
  )
}

function CustomBlockquote({ children, node }) {
  // Peek at HAST to detect [!TYPE] in first paragraph
  const firstPara = node?.children?.find((n) => n.tagName === 'p')
  const firstNode = firstPara?.children?.[0]
  const text = firstNode?.type === 'text' ? firstNode.value : ''
  const match = text.match(/^\[!(\w+)\][ \t]*(.*)/)

  if (match) {
    const type = match[1].toUpperCase()
    const inlineTitle = match[2].trim()
    const title = inlineTitle || (type.charAt(0) + type.slice(1).toLowerCase())
    // Remaining children after the title paragraph
    const body = Array.isArray(children) ? children.slice(1) : null
    return <CalloutBlock type={type} title={title}>{body?.length ? body : null}</CalloutBlock>
  }

  return <blockquote>{children}</blockquote>
}

// ─── Markdown preprocessor ───────────────────────────────────────
function preprocessMarkdown(content) {
  return content
    .replace(/^---[\s\S]*?---\n?/, '')
    .replace(/!\[\[([^\]]+)\]\]/g, (_, src) => {
      const [pathPart] = src.split('|')
      const filename = pathPart.trim().split('/').pop()
      return `![${filename}](/images/${encodeURIComponent(filename)})`
    })
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
      return `[${alias || target}](${resolveWikilink(target.trim())})`
    })
}

export default function NoteRenderer({ content }) {
  const navigate = useNavigate()
  const hasMath = MATH_RE.test(content)

  const rehypePlugins = [
    rehypeSlug,
    rehypeHighlight,
    ...(hasMath ? [rehypeKatex] : []),
  ]

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={hasMath ? [remarkGfm, remarkMath] : [remarkGfm]}
        rehypePlugins={rehypePlugins}
        components={{
          a({ href, children }) {
            if (href?.startsWith('/note/')) {
              return <LinkPreview href={href} navigate={navigate}>{children}</LinkPreview>
            }
            if (href?.startsWith('/')) {
              return <a href={href} onClick={(e) => { e.preventDefault(); navigate(href) }}>{children}</a>
            }
            return <a href={href} target="_blank" rel="noreferrer">{children}</a>
          },
          img({ src, alt }) {
            return <img src={src} alt={alt} />
          },
          blockquote({ children, node }) {
            return <CustomBlockquote node={node}>{children}</CustomBlockquote>
          },
        }}
      >
        {preprocessMarkdown(content)}
      </ReactMarkdown>
    </div>
  )
}
