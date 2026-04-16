import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import { useNavigate } from 'react-router-dom'
import { resolveWikilink } from '../utils/notes.js'
import 'katex/dist/katex.min.css'

const MATH_RE = /\$[\s\S]*?\$/

function preprocessMarkdown(content) {
  return content
    .replace(/^---[\s\S]*?---\n?/, '')
    .replace(/!\[\[([^\]]+)\]\]/g, (_, src) => {
      const filename = src.split('/').pop()
      return `![${filename}](/images/${filename})`
    })
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
      return `[${alias || target}](${resolveWikilink(target.trim())})`
    })
}

export default function NoteRenderer({ content }) {
  const navigate = useNavigate()
  const hasMath = MATH_RE.test(content)

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={hasMath ? [remarkGfm, remarkMath] : [remarkGfm]}
        rehypePlugins={hasMath ? [rehypeSlug, rehypeKatex] : [rehypeSlug]}
        components={{
          a({ href, children }) {
            if (href?.startsWith('/')) {
              return (
                <a href={href} onClick={(e) => { e.preventDefault(); navigate(href) }}>
                  {children}
                </a>
              )
            }
            return <a href={href} target="_blank" rel="noreferrer">{children}</a>
          },
          img({ src, alt }) {
            return <img src={src} alt={alt} />
          },
        }}
      >
        {preprocessMarkdown(content)}
      </ReactMarkdown>
    </div>
  )
}
