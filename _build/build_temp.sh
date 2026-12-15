#!/bin/sh
# site-v1 내용을 main 체크아웃의 temp/ 미리보기로 만든다.
# 사용: sh _build/build_temp.sh <main 브랜치 체크아웃 경로>
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd)
DEST="$1/temp"
rm -rf "$DEST"
BASE=/temp OUT="$DEST" python3 "$SRC/_build/build.py"
rm -f "$DEST/404.html"
mkdir -p "$DEST/assets"
cp "$SRC"/assets/* "$DEST/assets/"
for d in "$SRC"/works/*/; do
  slug=$(basename "$d")
  for f in images stream hero.mp4 hero-poster.jpg thumbnail.jpg; do
    [ -e "$d$f" ] && cp -r "$d$f" "$DEST/works/$slug/"
  done
done
[ -d "$SRC/_concepts" ] && mkdir -p "$DEST/concepts" && cp "$SRC"/_concepts/index.html "$DEST/concepts/"
find "$DEST" -name '*.html' -exec sed -i 's|<meta name="viewport" content="width=device-width,initial-scale=1">|&\n<meta name="robots" content="noindex">|' {} +
echo "temp preview built at $DEST"
