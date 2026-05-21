# rss-curator

A Claude Code skill for personal RSS subscription management and content curation.

Subscribe to blogs, YouTube channels, podcasts, arXiv categories, and GitHub Trending — then fetch, deduplicate, and render a daily digest as a self-contained HTML page or export to Feishu docs.

## What it does

- **Subscribe / unsubscribe** — add or remove any RSS/Atom feed, YouTube channel, podcast, arXiv category, or Substack
- **Fetch & deduplicate** — pulls all sources, merges items, removes duplicates across sources
- **Daily digest** — renders a newspaper-style HTML page with dark mode and source filtering
- **Multi-format output** — HTML, JSON, Feishu doc, Markdown

## Requirements

- Node.js 18+
- npm

## Installation

```bash
# Copy the skill into your Claude skills directory
cp -r rss-curator ~/.claude/skills/rss-curator
cd ~/.claude/skills/rss-curator

# Install dependencies
npm install

# Create your personal config
cp config.yaml.example config.yaml
# Edit config.yaml to add your own feeds
```

Restart Claude Code (or run `/refresh`) to activate.

## Configuration

Edit `config.yaml` inside the skill directory:

```yaml
rss_sources:
  - url: "https://example.com/feed"
    name: "Display Name"
    type: ""            # optional: youtube | podcast | arxiv | twitter

special_sources:
  github-trending:
    enabled: true       # set false to disable GitHub Trending

template:
  title: "Daily Digest"
  subtitle: "Your personal information newspaper"
  language: "zh-CN"    # or en, ja, etc.
```

`type` values:
| Value | Effect |
|---|---|
| `youtube` | Filters out YouTube Shorts |
| `arxiv` | Converts `/abs/` links to `/pdf/` |
| `twitter` | Normalizes nitter/RSSHub URLs to x.com |
| `podcast` | Extracts audio enclosure metadata |
| (omitted) | No post-processing |

## Usage

Claude will invoke this skill automatically when you say things like:
- "帮我订阅 Simon Willison 的博客"
- "获取今天的 RSS 日报"
- "把今天的内容整理成飞书文档"

You can also trigger it directly: `/rss-curator`

### Generate today's digest

The simplest way — just ask Claude, or run directly:

```bash
cd ~/.claude/skills/rss-curator && node scripts/generate.js
```

Output files:
- `output/YYYY-MM-DD.html` — self-contained digest page (open in browser)
- `output/YYYY-MM-DD.json` — raw data

### Common feed patterns

| Source | Feed URL pattern |
|---|---|
| Blog | Look for `/rss`, `/feed`, `/atom.xml` |
| YouTube channel | `https://www.youtube.com/feeds/videos.xml?channel_id=<ID>` |
| arXiv category | `http://arxiv.org/rss/cs.AI` |
| Substack | `https://<publication>.substack.com/feed` |
| Podcast | Search "podcast name RSS feed" |

More patterns in [`references/feed-patterns.md`](./references/feed-patterns.md).

## Directory layout

```
rss-curator/
├── SKILL.md               # Claude Code skill definition
├── README.md              # This file
├── config.yaml.example    # Example configuration (copy to config.yaml)
├── config.yaml            # Your personal config (gitignored if preferred)
├── package.json
├── scripts/
│   ├── generate.js        # Main entry point: fetch + dedup + render
│   ├── config.js          # Config management (addSource, removeSource)
│   ├── validate.js        # Feed URL validation
│   ├── fetchers/
│   │   └── rss.js         # RSS/Atom fetcher with type post-processing
│   ├── dedup.js           # Deduplication
│   ├── filter.js          # Date filtering
│   ├── template.js        # HTML rendering
│   ├── storage.js         # JSON data persistence
│   └── http.js            # HTTP client with proxy auto-detection
├── assets/
│   └── digest-template.html  # HTML template (placeholder only)
├── evals/
│   └── evals.json         # Evaluation test cases
└── references/
    └── feed-patterns.md   # Feed URL discovery reference
```

## Notes

- The skill is self-contained: `config.yaml`, `data/`, and `output/` all live inside the skill directory
- HTTP proxy is auto-detected at common local ports (7890, 7891, 1080, etc.)
- arXiv feeds may rate-limit (HTTP 429) — the fetcher handles this gracefully
- Twitter/X requires a self-hosted [RSSHub](https://github.com/DIYgod/RSSHub) instance
- All dates are timezone-aware; default timezone is `Asia/Shanghai`
