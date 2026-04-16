import { Link } from 'react-router-dom'
import { buildTree } from '../utils/notes.js'

const tree = buildTree()

function countFiles(nodes) {
  return nodes.reduce((acc, node) => {
    if (node.type === 'file') return acc + 1
    return acc + countFiles(node.children)
  }, 0)
}

export default function Home() {
  const total = countFiles(tree)

  return (
    <div className="home-page">
      <h1>Notes</h1>
      <p className="home-subtitle">
        {total === 0 ? 'No notes published yet.' : `${total} note${total !== 1 ? 's' : ''} published`}
      </p>
      {total === 0 && (
        <p className="home-empty">
          Add <code>publish: true</code> to a note's frontmatter and run <code>npm run sync</code>.
        </p>
      )}
    </div>
  )
}
