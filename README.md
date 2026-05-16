# Discord Analyzer

A browser-based visualizer for Discord chat history exported via [DiscordChatExporter](https://github.com/tyrrrz/DiscordChatExporter). Upload one or more JSON exports and get per-user stats, word frequencies, activity timelines, and hourly heatmaps — all processed client-side with no backend.

## Project structure

```
discord-analyzer/
├── DiscordChatExporter.Cli.osx-arm64/  # CLI tool (not committed)
├── exports/                             # Per-year JSON exports (gitignored)
├── export_by_year.sh                    # Script to automate yearly exports
└── webapp/                              # React + TypeScript app
```

## Exporting chat data

The `export_by_year.sh` script uses the DiscordChatExporter CLI to pull each year of a channel's history into its own JSON file.

**Setup (one time):**
```bash
# Remove macOS quarantine flag so the CLI can run
xattr -dr com.apple.quarantine DiscordChatExporter.Cli.osx-arm64/

# Set your bot token (get it from discord.com/developers → your app → Bot → Reset Token)
export DISCORD_TOKEN=your_bot_token_here
```

**Run:**
```bash
./export_by_year.sh
```

Exports land in `exports/2017.json`, `exports/2018.json`, etc. Already-exported years are skipped on re-runs. Edit `START_YEAR` / `END_YEAR` at the top of the script to adjust the range.

**Bot requirements:** The bot must be in the server with Read Message History permission, and **Message Content Intent** must be enabled in the Discord Developer Portal (Bot → Privileged Gateway Intents), otherwise exports will be empty.

## Running the webapp locally

```bash
cd webapp
npm install
npm run dev
```

Open http://localhost:5173, drop in one or more JSON files from `exports/`, and hit Analyze.

## Deploying to babbitt.dev/discord-analyzer

The app is hosted as a subfolder of the [Will-Babbitt](https://github.com/Will-Babbitt/Will-Babbitt) GitHub Pages repo.

**Steps to deploy an update:**

1. Build the app:
   ```bash
   cd webapp
   npm run build
   ```

2. Copy the build output into the personal site repo:
   ```bash
   rm -rf ../Will-Babbitt/discord-analyzer
   cp -r webapp/dist ../Will-Babbitt/discord-analyzer
   ```

3. Commit and push from the personal site repo:
   ```bash
   cd ../Will-Babbitt
   git add discord-analyzer/
   git commit -m "update discord-analyzer"
   git push
   ```

GitHub Pages picks up the push automatically. The `base: '/discord-analyzer/'` setting in `webapp/vite.config.ts` ensures all asset paths are correct for the subdirectory.
