---
name: rss-curator
description: >
  RSS subscription management and content curation skill. Use this skill when the user wants to
  subscribe to information sources (blogs, YouTube channels, podcasts, arXiv categories, Twitter/X
  accounts, any RSS/Atom feed), manage their subscriptions, fetch latest content, deduplicate,
  and output in various formats (HTML digest page, Feishu doc, JSON, etc.). Also use when the user
  mentions "订阅", "RSS", "feed", "信息源", "日报", "daily digest", "curate", "subscribe",
  "unsubscribe", "follow", or wants to build a personal information aggregation page.
---

# RSS Curator

You manage a personal RSS subscription system that fetches, deduplicates, and outputs curated content.

## Quick Start — Generate Today's Digest

The most common action. Run this single command to fetch all subscriptions, deduplicate, and generate an HTML digest page:

```bash
cd <skill-dir> && node scripts/generate.js
```

This produces:
- `<skill-dir>/output/YYYY-MM-DD.html` — the digest page with real fetched content
- `<skill-dir>/output/YYYY-MM-DD.json` — the raw data as JSON

**Do NOT** read `assets/digest-template.html` and return it directly — that file is an empty template with placeholders. The only way to get a digest with real content is to run `node scripts/generate.js`.

## Setup

The skill is **fully self-contained**. All scripts, config, data, and dependencies live inside the skill directory (`<skill-dir>`):

```
<skill-dir>/
├── config.yaml      ← subscription sources (addSource/removeSource modify this file)
├── package.json     ← Node.js dependencies
├── node_modules/    ← installed dependencies
├── data/            ← fetched content (auto-created, organized by date)
├── output/          ← rendered HTML pages (auto-created)
├── scripts/         ← executable source code
├── assets/          ← standalone HTML template (for advanced use only)
└── references/      ← feed discovery docs
```

**First-time setup**: run `npm install` inside `<skill-dir>`.

## Core Commands

All commands are run from `<skill-dir>`:

| Action | Command |
|---|---|
| **Generate digest** (fetch + dedup + HTML + JSON) | `node scripts/generate.js` |
| **Fetch only** (no HTML, just JSON data) | `node scripts/generate.js --fetch-only` |
| **Fetch + JSON** (skip HTML rendering) | `node scripts/generate.js --no-render` |

The generated HTML file is a self-contained newspaper-style page with dark mode, mobile-first layout, and source filtering. Open it in a browser to view.

## Programmatic API

All modules are ESM. Import from `<skill-dir>/scripts/`.

### Config Management (`scripts/config.js`)

```js
import { loadConfig, addSource, removeSource, listSources, saveConfig } from '<skill-dir>/scripts/config.js';

await loadConfig();          // → { rss_sources: [...], special_sources: {...}, template: {...} }
await listSources();         // → [{ url, name, type? }, ...]
await addSource(url, name, type?);  // → true (added) | false (duplicate)
await removeSource(url);     // → true (removed) | false (not found)
await saveConfig(config);    // persists to config.yaml
```

### Feed Validation (`scripts/validate.js`)

```js
import { validateFeed } from '<skill-dir>/scripts/validate.js';

const result = await validateFeed(url);
// → { valid: boolean, url, format: 'rss'|'atom'|null, title, itemCount, error }
```

Always validate before adding a new source. If `valid` is false, report the error to the user and suggest alternatives.

### Fetching (`scripts/fetchers/rss.js`)

```js
import { RssFetcher } from '<skill-dir>/scripts/fetchers/rss.js';

const fetcher = new RssFetcher({ url, name, type? });
const items = await fetcher.fetch();
// → [{ id, source, title, url, description, author, tags, metadata, fetchedAt }, ...]
```

`type` triggers post-processing:
- `youtube` — filters out Shorts
- `arxiv` — converts `/abs/` URLs to `/pdf/`
- `twitter` — normalizes nitter/RSSHub URLs to x.com
- `podcast` — extracts audio enclosure metadata
- omitted/`default` — no post-processing

### Dedup (`scripts/dedup.js`)

```js
import { dedupItems, dedupAcrossSources } from '<skill-dir>/scripts/dedup.js';

dedupItems(items, { byId: true, byContent: true });
dedupAcrossSources(sourceData);
```

### Date Filter (`scripts/filter.js`)

```js
import { filterByDate, filterByDateRange, getLocalDate } from '<skill-dir>/scripts/filter.js';

filterByDate(items, '2026-05-20', 'Asia/Shanghai');
filterByDateRange(items, '2026-05-18', '2026-05-20', 'Asia/Shanghai');
getLocalDate('Asia/Shanghai');  // → '2026-05-20'
```

### Full Pipeline (`scripts/generate.js`)

```js
import { runFetchOnly } from '<skill-dir>/scripts/generate.js';

const config = await loadConfig();
const data = await runFetchOnly(config, date);  // fetch + dedup + filter
```

### HTML Rendering (`scripts/template.js`)

```js
import { renderPage } from '<skill-dir>/scripts/template.js';

const html = await renderPage(data, { date, title, subtitle, language });
```

## Workflow Guide

### Adding a subscription

When the user says "subscribe to X" or "follow X":

1. **Identify the source type** — blog, YouTube channel, podcast, arXiv category, Twitter account, etc.
2. **Find the RSS feed URL** — search the web for the feed URL. Common patterns in `references/feed-patterns.md`:
   - Blog: look for `/rss`, `/feed`, `/atom.xml` on the site
   - YouTube: `https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID`
   - Podcast: search for the podcast name + "RSS feed"
   - arXiv: `http://arxiv.org/rss/CATEGORY` (e.g. `cs.AI`)
   - Twitter/X: requires a self-hosted RSSHub instance
   - Substack: `https://<publication>.substack.com/feed`
3. **Validate** — call `validateFeed(url)`. If invalid, search for alternatives.
4. **Add** — call `addSource(url, name, type)`.
5. **Confirm** — tell the user what was added and show the feed title from validation.

### Removing a subscription

1. Call `listSources()` to find the source
2. Call `removeSource(url)` with the exact URL
3. Confirm removal

### Generating a digest

**The simplest way** — just run the command:
```bash
cd <skill-dir> && node scripts/generate.js
```

**Programmatic way** — if you need the data for custom output:
```js
const config = await loadConfig();
const data = await runFetchOnly(config, date);
// Now route `data` to any output format
```

### Outputting to different formats

The processed data (`data` from `runFetchOnly`) is a `{ [sourceKey]: [items] }` object. Route it to the user's desired format:

- **HTML digest page**: run `node scripts/generate.js` — the file is saved to `output/`
- **Feishu/Lark doc**: use the `lark-doc` skill to create a document with the curated content from the JSON data
- **JSON**: the data is already saved to `output/YYYY-MM-DD.json` by `generate.js`
- **Markdown**: format the items into a markdown document
- **Any other format**: iterate over `Object.entries(data)` and format each source's items

## Config Structure

`config.yaml` (inside `<skill-dir>`):

```yaml
rss_sources:
  - url: "https://example.com/rss.xml"
    name: "Display Name"
    type: ""              # optional: youtube | podcast | arxiv | twitter | default

special_sources:
  github-trending:
    enabled: true

template:
  title: "Daily Digest"
  subtitle: "Your personal information newspaper"
  language: "zh-CN"
```

## Data Structure

Each item in the fetched data:

```js
{
  id: string,
  source: 'rss',        // or 'github-trending' for special sources
  title: string,
  url: string,
  description: string,  // truncated to 500 chars
  author: string,
  tags: [string],       // ['youtube'], ['podcast'], ['arxiv'], ['default']
  metadata: {
    pubDate: string,
    audioUrl?: string,   // podcast
    audioType?: string,
    duration?: string,
  },
  fetchedAt: string,
}
```

## Important Notes

- The skill is self-contained: `config.yaml`, `data/`, and `output/` all live inside `<skill-dir>`. `addSource`/`removeSource` modify the skill's own `config.yaml`.
- **Never return `assets/digest-template.html` as the digest** — it's an empty template with placeholders. Always run `node scripts/generate.js` to get a digest with real content.
- The system auto-detects HTTP proxy at common local ports (7890, 7891, 1080, etc.).
- arXiv RSS feeds may rate-limit (429). The fetcher handles this gracefully.
- Twitter/X has no free public API. Only works with a self-hosted RSSHub instance.
- GitHub Trending is the only non-RSS source, handled as a special source with HTML scraping.
- All dates are timezone-aware. Default timezone is `Asia/Shanghai`.
