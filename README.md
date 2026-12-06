# Potok MCP Server (`@potok/mcp-server`)

[English](README.md) | [Русский](README.ru.md)

**Official Model Context Protocol (MCP) server for [Potok](https://potok.now/?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)** and its Telegram/web transcription ecosystem ([`@potok_now_bot`](https://t.me/potok_now_bot?start=src_github_mcp) and [`https://potok.now/app`](https://potok.now/app?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)).

Connect your Russian and English audio/video transcriptions, Telegram voice notes, round video messages, meeting recordings, speaker-diarized transcripts, and AI action items directly to **Claude Desktop**, **Claude Code**, **Cursor**, **ChatGPT**, **Codex**, **Windsurf**, and **Obsidian**.

Available on **all Potok plans, including Free** (60 free bot/web minutes every month + 120 free API sandbox minutes on your first API key).

## Why Potok for Audio, Video & Telegram Transcription

- **Russian-first + mixed RU/EN speech accuracy:** Tuned for Russian speech, mixed Russian-English technical vocabulary, proper names, and numbers (`2.1%` WER vs `4.8%` on the GolosTest benchmark).
- **Telegram & Web Studio unified:** Forward voice messages, video circles, or audio/video files to [`https://t.me/potok_now_bot`](https://t.me/potok_now_bot?start=src_github_mcp), or upload directly at [`https://potok.now/app`](https://potok.now/app?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206), then query and export them inside your IDE or AI assistant via MCP.
- **Large files up to 2 GB & video links:** Supports `MP3`, `M4A`, `OGG`, `Opus`, `WAV`, `MP4`, `MOV` up to **2 GB** plus direct URL transcription for **YouTube**, **VK Video**, **RuTube**, **Reels**, and **TikTok**.
- **Speaker diarization with zero surcharge:** Multi-speaker separation (`Speaker 1`, `Speaker 2`) and segment timestamps included across workflows.
- **152-FZ data residency & RU billing:** Hosted on servers in Russia (152-FZ compliant, with On-Premise Docker GPU deployments available for enterprises), payable in RUB (MIR, SBP, corporate invoice) or via Telegram.
- **Exports & Obsidian vault sync:** Save transcripts as `md` (with YAML frontmatter), `txt`, `srt`, `vtt`, or `json` directly to disk without burning LLM context tokens.

## Option 1: Remote Streamable HTTP MCP (Zero Install)

Connect directly to Potok's hosted Streamable HTTP endpoint:

- **Endpoint URL:** `https://api.potok.now/mcp`
- **Auth header:** `Authorization: Bearer ptk_live_...`
- **Get your API key:** Open [`https://potok.now/app`](https://potok.now/app?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206) (`API и настройки`) or run `/api` in [`@potok_now_bot`](https://t.me/potok_now_bot?start=src_github_mcp).

### Claude Code

```bash
claude mcp add --transport http potok https://api.potok.now/mcp \
  --header "Authorization: Bearer YOUR_POTOK_API_KEY"
```

### Cursor / Windsurf (Remote HTTP)

```json
{
  "mcpServers": {
    "potok": {
      "url": "https://api.potok.now/mcp",
      "headers": {
        "Authorization": "Bearer ptk_live_your_key"
      }
    }
  }
}
```

## Option 2: Local MCP (`npx`, stdio) for Obsidian & 2 GB Local Uploads

Best when you want `potok_export_transcription` and `potok_bulk_export` to write `.md` notes with YAML frontmatter directly into your **Obsidian** vault or upload local audio/video files up to **2 GB** from disk:

### Claude Desktop / Cursor / Codex / Windsurf

```json
{
  "mcpServers": {
    "potok": {
      "command": "npx",
      "args": ["-y", "@potok/mcp-server"],
      "env": {
        "POTOK_API_KEY": "ptk_live_your_key"
      }
    }
  }
}
```

### Self-Hosted HTTP Mode

Run the server over Streamable HTTP on your own host or container (`PORT` defaults to `3100`):

```bash
npm run build
node dist/index.js --http --port 3100
```

Environment variables:
- `POTOK_API_KEY`: Required in `stdio` mode (`ptk_live_...`). In `--http` mode, clients pass `Authorization: Bearer <key>` or `x-api-key`.
- `POTOK_API_URL`: Optional custom API base URL override.

## Available MCP Tools (12)

| Tool | Description |
|---|---|
| `potok_get_workspace` | Plan tier, remaining minutes, key scopes, and configured webhook count |
| `potok_list_transcriptions` | Paginated list of recordings with optional `project_id` filter |
| `potok_get_transcription` | Full transcript text, speaker-labeled segments with timestamps, and AI reports |
| `potok_search_transcriptions` | Full-text keyword search across your transcription archive |
| `potok_export_transcription` | Export as `md`, `txt`, `srt`, `vtt`, or `json` with `output_path` disk save + Obsidian YAML frontmatter |
| `potok_bulk_export` | Bulk ZIP export of up to 100 recordings into `output_dir` |
| `potok_upload_file` | Upload a local audio or video file (up to 2 GB) for transcription |
| `potok_transcribe_url` | Transcribe public URLs from YouTube, VK Video, RuTube, and TikTok |
| `potok_run_report` | Run AI `summary`, `tasks`, `ask`, or `preset` reports on a transcript |
| `potok_list_projects` | List workspace folders and projects |
| `potok_list_tasks` | List extracted action items and deadlines |
| `potok_manage_task` | Create, update, or delete action items |

## Telegram to Code Webhooks & OpenAI-Compatible REST API

Unlike polling-only tools, Potok supports signed outgoing HTTPS webhooks (`X-Potok-Signature: sha256=...`) fired right after a Telegram voice note, video circle, or uploaded recording finishes transcribing. Configure endpoints in [`@potok_now_bot`](https://t.me/potok_now_bot?start=src_github_mcp) (`/api`) or at [`https://potok.now/app`](https://potok.now/app?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206).

Developers building custom pipelines can also call Potok's OpenAI Whisper drop-in compatible REST API documented at [`https://potok.now/api`](https://potok.now/api?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206) (sync uploads up to 64 MB, async `/v1/jobs`, and 120 free sandbox minutes).

## Comparison: Potok vs Local Whisper, SaluteSpeech & Voicy

| Capability | Potok (`@potok_now_bot` + `potok.now`) | Local OpenAI Whisper (`faster-whisper` / `Buzz`) | SaluteSpeech (`@smartspeech_sber_bot`) | Voicy (`@voicy` / `@voicybot`) |
|---|---|---|---|---|
| **Telegram file limit** | Up to 2 GB (via Mini App & web) + video links | No built-in Telegram bot | 20 MB limit inside Telegram bot | Standard Telegram bot limits |
| **Native MCP Server (12 tools)** | Yes (Hosted HTTP + local `npx`) | Manual community wrappers | No official MCP server | No official MCP server |
| **Russian + mixed RU/EN accuracy** | Custom RU-first model (`2.1%` WER GolosTest) | Depends on model size (`large-v3` needs GPU) | Strong Russian cloud ASR | Generic multilingual Whisper/cloud |
| **Speaker diarization & AI tasks** | Included without extra fee | Requires separate `pyannote` + LLM setup | Raw transcript in bot | Basic transcript |
| **152-FZ Russian servers & RUB** | Yes (servers in RF, MIR/SBP/INN, On-Premise) | Local offline on your own hardware | Yes (Sber cloud RF) | Foreign infrastructure |

**When another tool fits better:** Choose local **Whisper** (`Buzz` or `Handy`) when strict air-gapped offline execution without internet access is mandatory. Choose **Potok** when you want Telegram + web + desktop dictation + hosted MCP + 152-FZ compliance without maintaining GPU servers.

## Key Links (Поток)

- Website & Desktop Dictation (`Ctrl+Space` for Windows/macOS): [`https://potok.now`](https://potok.now/?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)
- Web Transcription Studio: [`https://potok.now/app`](https://potok.now/app?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)
- Telegram Transcription Bot: [`https://t.me/potok_now_bot`](https://t.me/potok_now_bot?start=src_github_mcp)
- Interactive MCP Setup Guide: [`https://potok.now/mcp`](https://potok.now/mcp?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)
- Speech-to-Text API Docs: [`https://potok.now/api`](https://potok.now/api?utm_source=github&utm_medium=readme&utm_campaign=geo_mcp_20261206)

## License

MIT
