#!/usr/bin/env bash
set -euo pipefail

# Load .env if present (handles spaces in values)
if [[ -f ".env" ]]; then
  while IFS='=' read -r key value; do
    [[ -z "$key" || "$key" == \#* ]] && continue
    export "$key=$value"
  done < .env
fi

: "${VAULT_PATH:?Need VAULT_PATH set in .env or environment}"

CONTENT_DIR="src/content"
IMAGES_DIR="public/images"

mkdir -p "$CONTENT_DIR" "$IMAGES_DIR"

# Clear old synced content
find "${CONTENT_DIR}" -type f -delete
find "${IMAGES_DIR}" -type f -delete

echo "Syncing notes with publish: true from $VAULT_PATH..."

SYNCED=0
SKIPPED=0

while IFS= read -r -d '' file; do
  # Check frontmatter block for publish: true
  if awk '
    BEGIN { in_front=0; found=0 }
    /^---/ { in_front++; next }
    in_front==1 && /^publish:[[:space:]]*true/ { found=1 }
    in_front>=2 { exit }
    END { exit !found }
  ' "$file"; then
    rel_path="${file#$VAULT_PATH/}"
    dest="$CONTENT_DIR/$rel_path"
    mkdir -p "$(dirname "$dest")"
    cp "$file" "$dest"
    echo "  + $rel_path"
    SYNCED=$((SYNCED + 1))

    # Extract ![[image]] and ![[image|size]] wikilink embeds
    while IFS= read -r img_raw; do
      # Strip optional |alias or |size suffix: "img.png|300" → "img.png"
      img="${img_raw%%|*}"
      img="$(basename "$img")"
      [[ -z "$img" ]] && continue
      found_img=$(find "$VAULT_PATH" -iname "$img" -type f 2>/dev/null | head -1)
      if [[ -n "$found_img" ]]; then
        cp "$found_img" "$IMAGES_DIR/$img"
        echo "    img: $img"
      else
        echo "    WARN: image not found: $img"
      fi
    done < <(grep -oP '!\[\[\K[^\]]+(?=\]\])' "$file" || true)

    # Extract standard markdown images ![alt](path)
    while IFS= read -r img; do
      [[ "$img" =~ ^https?:// ]] && continue
      img="$(basename "$img")"
      [[ -z "$img" ]] && continue
      found_img=$(find "$VAULT_PATH" -iname "$img" -type f 2>/dev/null | head -1)
      if [[ -n "$found_img" ]]; then
        cp "$found_img" "$IMAGES_DIR/$img"
        echo "    img: $img"
      else
        echo "    WARN: image not found: $img"
      fi
    done < <(grep -oP '!\[.*?\]\(\K[^)]+(?=\))' "$file" || true)
  else
    SKIPPED=$((SKIPPED + 1))
  fi
done < <(find "$VAULT_PATH" -name "*.md" -not -path "*/.obsidian/*" -print0)

echo ""
echo "Done. Synced: $SYNCED | Skipped: $SKIPPED"
