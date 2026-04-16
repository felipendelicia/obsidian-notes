import GithubSlugger from 'github-slugger'

const raw = import.meta.glob('../content/**/*.md', { query: '?raw', import: 'default', eager: true })

function toRelPath(globPath) {
  return globPath.replace(/^\.\.\/content\//, '')
}

export function noteUrl(relPath) {
  return (
    '/note/' +
    relPath
      .replace(/\.md$/, '')
      .split('/')
      .map(encodeURIComponent)
      .join('/')
  )
}

// filename (lowercase, no ext) → relPath (with .md)
const filenameToPath = {}
for (const globPath of Object.keys(raw)) {
  const relPath = toRelPath(globPath)
  const filename = relPath.split('/').pop().replace(/\.md$/, '')
  filenameToPath[filename.toLowerCase()] = relPath
}

export function resolveWikilink(target) {
  const match = filenameToPath[target.toLowerCase()]
  return match ? noteUrl(match) : `/note/${encodeURIComponent(target)}`
}

export function getNoteByPath(urlPath) {
  for (const [globPath, content] of Object.entries(raw)) {
    const relPath = toRelPath(globPath).replace(/\.md$/, '')
    if (relPath === urlPath) return { content, relPath }
  }
  return null
}

// ─── Frontmatter parser ───────────────────────────────────────────
export function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}

  const result = {}
  let currentKey = null
  let arrayMode = false

  for (const line of match[1].split('\n')) {
    if ((line.startsWith('  ') || line.startsWith('\t'))) {
      const item = line.match(/^\s*-\s+(.+)/)
      if (item && arrayMode && currentKey) {
        if (!Array.isArray(result[currentKey])) result[currentKey] = []
        result[currentKey].push(item[1].trim())
      }
      continue
    }
    const kv = line.match(/^([a-zA-Z_][a-zA-Z0-9_-]*):\s*(.*)$/)
    if (!kv) continue
    const [, key, val] = kv
    currentKey = key
    arrayMode = false
    if (val === '') {
      arrayMode = true
      result[key] = []
    } else if (val.startsWith('[') && val.endsWith(']')) {
      result[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else if (val === 'true') result[key] = true
    else if (val === 'false') result[key] = false
    else result[key] = val.replace(/^["']|["']$/g, '')
  }

  return result
}

// ─── Backlinks ────────────────────────────────────────────────────
const backlinksMap = {}

for (const [globPath, content] of Object.entries(raw)) {
  const sourceRelPath = toRelPath(globPath).replace(/\.md$/, '')
  const sourceName = sourceRelPath.split('/').pop()
  for (const [, target] of content.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)) {
    const targetPath = filenameToPath[target.trim().toLowerCase()]
    if (!targetPath) continue
    const targetRelPath = targetPath.replace(/\.md$/, '')
    if (targetRelPath === sourceRelPath) continue
    if (!backlinksMap[targetRelPath]) backlinksMap[targetRelPath] = []
    // avoid dupes
    if (!backlinksMap[targetRelPath].some((b) => b.relPath === sourceRelPath)) {
      backlinksMap[targetRelPath].push({
        name: sourceName,
        relPath: sourceRelPath,
        urlPath: noteUrl(toRelPath(globPath)),
      })
    }
  }
}

export function getBacklinks(relPath) {
  return backlinksMap[relPath] ?? []
}

// ─── Full-text search ─────────────────────────────────────────────
function stripMarkdown(content) {
  return content
    .replace(/^---[\s\S]*?---\n?/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/\$[^$\n]+\$/g, '')
    .replace(/!\[\[.*?\]\]/g, '')
    .replace(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*`_~>]/g, '')
    .replace(/\n+/g, ' ')
    .trim()
}

export function getNotePreview(href) {
  // href = /note/Folder/Note%20Name → decode → Folder/Note Name
  const urlPath = href
    .replace(/^\/note\//, '')
    .split('/')
    .map(decodeURIComponent)
    .join('/')
  const note = getNoteByPath(urlPath)
  if (!note) return null
  const title = urlPath.split('/').pop()
  const text = stripMarkdown(note.content).slice(0, 300)
  return { title, text }
}

export function getContentSnippet(content, query) {
  const text = stripMarkdown(content)
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return null
  const start = Math.max(0, idx - 40)
  const end = Math.min(text.length, idx + query.length + 80)
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '')
}

export function getAllNotes() {
  return Object.entries(raw).map(([globPath, content]) => {
    const relPath = toRelPath(globPath)
    const name = relPath.split('/').pop().replace(/\.md$/, '')
    return {
      name,
      relPath: relPath.replace(/\.md$/, ''),
      urlPath: noteUrl(relPath),
      content,
      tags: (() => { const t = parseFrontmatter(content).tags; return Array.isArray(t) ? t : [] })(),
    }
  })
}

// ─── TOC helpers ─────────────────────────────────────────────────
export function parseHeadings(content) {
  const text = content.replace(/^---[\s\S]*?---\n?/, '')
  const slugger = new GithubSlugger()
  return text
    .split('\n')
    .map((line) => line.match(/^(#{1,6})\s+(.+)$/))
    .filter(Boolean)
    .map(([, hashes, text]) => ({ level: hashes.length, text: text.trim(), id: slugger.slug(text.trim()) }))
}

// ─── Tree builder ─────────────────────────────────────────────────
export function buildTree() {
  const root = { name: 'root', type: 'folder', children: [] }

  for (const globPath of Object.keys(raw)) {
    const relPath = toRelPath(globPath)
    const parts = relPath.split('/')
    let node = root
    let accPath = ''
    parts.forEach((part, i) => {
      const isFile = i === parts.length - 1
      accPath = accPath ? `${accPath}/${part}` : part
      if (isFile) {
        const title = part.replace(/\.md$/, '')
        node.children.push({ name: title, type: 'file', urlPath: noteUrl(relPath), relPath: relPath.replace(/\.md$/, '') })
      } else {
        let folder = node.children.find((c) => c.type === 'folder' && c.name === part)
        if (!folder) { folder = { name: part, type: 'folder', folderPath: accPath, children: [] }; node.children.push(folder) }
        node = folder
      }
    })
  }

  function sort(n) {
    if (!n.children) return
    n.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    n.children.forEach(sort)
  }
  sort(root)
  return root.children
}
