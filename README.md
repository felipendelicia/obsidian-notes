# obsidian-notes

Frontend estático en React que publica notas seleccionadas de una bóveda de Obsidian. Se despliega en Netlify.

## Cómo funciona

```
Bóveda Obsidian  →  sync-notes.sh  →  src/content/  →  Vite build  →  dist/  →  Netlify
```

1. `sync-notes.sh` lee `VAULT_PATH` del entorno, busca todos los `.md` que tengan `publish: true` en su frontmatter y los copia a `src/content/`.
2. Las imágenes referenciadas (`![[img.png]]` o `![](img.png)`) se copian a `public/images/`.
3. Vite importa todos los `.md` de `src/content/` en build time (`import.meta.glob`).
4. `NoteRenderer` convierte wikilinks de Obsidian (`[[Nota]]`, `![[img.png]]`) a links de React Router e `<img>` válidos antes de pasarlos a `react-markdown`.

### Publicar una nota

Agregar `publish: true` al frontmatter de cualquier nota:

```markdown
---
title: Mi nota
publish: true
---

Contenido...
```

Las notas sin ese campo (o con `publish: false`) son ignoradas por el script.

## Estructura

```
obsidian-notes/
├── sync-notes.sh          # copia notas e imágenes desde la bóveda
├── netlify.toml           # build command + redirect SPA
├── vite.config.js
├── public/
│   └── images/            # imágenes copiadas por sync (gitignored)
└── src/
    ├── content/           # notas copiadas por sync (gitignored)
    ├── components/
    │   └── NoteRenderer.jsx   # renderiza markdown + wikilinks
    └── pages/
        ├── Home.jsx           # lista de notas publicadas
        └── Note.jsx           # vista de nota individual
```

## Setup local

### 1. Clonar e instalar

```bash
git clone <repo>
cd obsidian-notes
npm install
```

### 2. Configurar la ruta de la bóveda

```bash
cp .env.example .env
```

Editar `.env`:

```
VAULT_PATH=/ruta/absoluta/a/tu/boveda
```

### 3. Sincronizar notas

```bash
npm run sync
```

Esto corre `sync-notes.sh` y popula `src/content/` y `public/images/`.

### 4. Dev server

```bash
npm run dev
```

### 5. Build de producción

```bash
npm run sync && npm run build
```

El resultado queda en `dist/`.

## Deploy en Netlify

### Variables de entorno

En el dashboard de Netlify: **Site settings → Environment variables**, agregar:

| Variable | Valor |
|---|---|
| `VAULT_PATH` | ruta absoluta a la bóveda dentro del agente de build |

> Para que esto funcione la bóveda debe ser accesible durante el build. La opción recomendada es tenerla en un repositorio Git privado separado, conectado como submodule o clonado en el build command.

### Build command personalizado con submodule

Si la bóveda vive en un repo privado, en `netlify.toml`:

```toml
[build]
  command = "git clone $VAULT_REPO_URL vault-private && VAULT_PATH=vault-private bash sync-notes.sh && npm run build"
  publish = "dist"
```

Agregar `VAULT_REPO_URL` como variable de entorno en Netlify.

### Build command estándar (bóveda en el mismo repo)

El `netlify.toml` incluido ya tiene:

```toml
[build]
  command = "bash sync-notes.sh && npm run build"
  publish = "dist"
```

## Dependencias principales

| Paquete | Uso |
|---|---|
| `react-markdown` | Renderiza Markdown a JSX |
| `remark-gfm` | Soporte para tablas, checklists, strikethrough |
| `react-router-dom` | Navegación entre notas |
| `github-slugger` | Genera slugs consistentes para las URLs |
