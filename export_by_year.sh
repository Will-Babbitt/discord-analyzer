#!/usr/bin/env bash
set -euo pipefail

# ── Config ────────────────────────────────────────────────────────────────────
CLI="./DiscordChatExporter.Cli.osx-arm64/DiscordChatExporter.Cli"
CHANNEL="156954077748658176"   # spice-rack-discussion-only
OUTPUT_DIR="./exports"
START_YEAR=2017
END_YEAR=2026
# ──────────────────────────────────────────────────────────────────────────────

if [[ -z "${DISCORD_TOKEN:-}" ]]; then
  echo "Error: DISCORD_TOKEN env var is not set."
  echo "Run: export DISCORD_TOKEN=your_bot_token_here"
  exit 1
fi

mkdir -p "$OUTPUT_DIR"

for year in $(seq $START_YEAR $END_YEAR); do
  out="$OUTPUT_DIR/${year}.json"

  if [[ -f "$out" ]]; then
    echo "[$year] Already exists, skipping. (delete to re-export)"
    continue
  fi

  echo "[$year] Exporting..."
  "$CLI" export \
    --token "$DISCORD_TOKEN" \
    --channel "$CHANNEL" \
    --format Json \
    --after  "${year}-01-01" \
    --before "${year}-12-31" \
    --output "$out"

  echo "[$year] Done → $out"
done

echo ""
echo "All done. Files in $OUTPUT_DIR/"
