#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
# Produce one ESM file as required by the worker host.
{
  for part in gate accounts billiards pool screen swap; do
    sed -E '/^import /d; s/^export //' "$project_root/worker/$part.js"
  done
  sed '/^import /d' "$project_root/worker/index.js"
} > "$dist_root/server/index.js"
cp "$project_root/.openai/hosting.json" "$dist_root/.openai/hosting.json"

cp -R "$project_root/drizzle" "$dist_root/drizzle"
echo "Built $dist_root"
