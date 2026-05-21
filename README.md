# Handy Skills

A collection of Claude Code skills for personal productivity and information management.

## What are Claude Code skills?

[Claude Code skills](https://docs.anthropic.com/en/docs/claude-code/skills) are reusable agent capabilities you install into Claude Code. Each skill is a `SKILL.md` file (plus supporting scripts and assets) that teaches Claude a specific set of actions — fetching RSS feeds, managing a reading list, generating digests, etc.

Claude automatically selects the right skill based on your request. You can also invoke one directly with `/skill-name`.

## Skills

| Skill | Description |
|---|---|
| [rss-curator](./rss-curator/) | Subscribe to RSS/Atom feeds, YouTube channels, podcasts, arXiv categories, and GitHub Trending. Fetch, deduplicate, and render a daily digest as HTML or export to Feishu docs. |

## Installation

### Install a single skill

```bash
# Clone the repo (or download just the skill folder you want)
git clone https://github.com/<your-username>/handy-skills.git

# Copy the skill into your Claude skills directory
cp -r handy-skills/rss-curator ~/.claude/skills/rss-curator

# Install the skill's dependencies (if any)
cd ~/.claude/skills/rss-curator && npm install
```

### Configure the skill

Each skill ships with a `config.yaml.example`. Copy it to `config.yaml` and edit to your preferences:

```bash
cp ~/.claude/skills/rss-curator/config.yaml.example \
   ~/.claude/skills/rss-curator/config.yaml
```

### Activate

Restart Claude Code (or run `/refresh`). The skill is now available — Claude will invoke it automatically when relevant, or you can call it with `/rss-curator`.

## Development

Each skill lives in its own directory and follows this layout:

```
skill-name/
├── SKILL.md              # Claude Code skill definition (required)
├── README.md             # Human-readable docs (this file)
├── config.yaml.example   # Example configuration
├── package.json          # Node.js dependencies (if any)
├── scripts/              # Implementation scripts
├── assets/               # Static assets (templates, etc.)
├── evals/                # Evaluation test cases
└── references/           # Research notes and reference material
```

To add a new skill, create a directory following this layout and open a PR.

## License

MIT
