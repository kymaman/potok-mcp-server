# Potok MCP Server (`@potok/mcp-server`)

[English](README.md) | **Русский**

Официальный MCP-сервер Потока: подключите ваши расшифровки из Telegram-бота `@potok_now_bot` и веб-кабинета `https://potok.now/app` напрямую к **Claude Desktop**, **Claude Code**, **Cursor**, **ChatGPT**, **Codex**, **Windsurf** и **Obsidian**.

Работает на **всех тарифах, включая бесплатный**. Получить ключ можно в кабинете (`API и настройки`) или в боте командой `/api`.

## Вариант 1: Удалённый MCP (без установки)

- **URL:** `https://api.potok.now/mcp`
- **Авторизация:** `Authorization: Bearer ptk_live_...`

```bash
claude mcp add --transport http potok https://api.potok.now/mcp \
  --header "Authorization: Bearer YOUR_POTOK_API_KEY"
```

## Вариант 2: Локальный MCP (`npx`, stdio)

Подходит для сохранения `.md`-заметок с YAML frontmatter прямо в папку **Obsidian** (без сжигания контекста LLM) и загрузки локальных файлов до 2 ГБ:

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

## 12 инструментов MCP

- `potok_get_workspace`: тариф, остаток минут, права ключа, число вебхуков
- `potok_list_transcriptions`: список расшифровок с фильтром по проекту
- `potok_get_transcription`: полный текст, сегменты со спикерами и таймкодами, AI-отчёты
- `potok_search_transcriptions`: полнотекстовый поиск по всем записям
- `potok_export_transcription`: экспорт в `md`, `txt`, `srt`, `vtt`, `json` с записью на диск (`output_path`) и YAML-шапкой для Obsidian
- `potok_bulk_export`: массовая выгрузка до 100 записей в ZIP-архив
- `potok_upload_file`: загрузка локального аудио или видео
- `potok_transcribe_url`: расшифровка ссылки (YouTube, VK, RuTube, TikTok)
- `potok_run_report`: запуск AI-отчёта (`summary`, `tasks`, `ask`, `preset`)
- `potok_list_projects`: список проектов/папок
- `potok_list_tasks`: список задач из созвонов
- `potok_manage_task`: создание, обновление и удаление задач

## Telegram -> ваш код за 10 секунд (вебхуки)

Помимо MCP, Поток умеет мгновенно отправлять подписанный `POST`-запрос (`X-Potok-Signature: sha256=...`) сразу после расшифровки голосового или видео из Telegram. Настройте URL вебхука в боте `/api` или в веб-кабинете.

## Лицензия

MIT
