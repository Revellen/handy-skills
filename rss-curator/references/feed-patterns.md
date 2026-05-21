# RSS Feed Discovery Patterns

How to find RSS/Atom feed URLs for popular platforms.

## Blogs & Websites

| Platform | Feed URL Pattern |
|---|---|
| Generic blog | Check `<link rel="alternate" type="application/rss+xml">` in HTML `<head>` |
| WordPress | `/feed/` or `/?feed=rss2` |
| Ghost | `/rss/` |
| Hugo | `/index.xml` or `/feed.xml` |
| Jekyll | `/feed.xml` |
| Medium | `/feed` or `medium.com/feed/@username` |
| Substack | `https://<publication>.substack.com/feed` |
| Hashnode | `https://<blog>.hashnode.dev/rss.xml` |
| Dev.to | `https://dev.to/feed/<username>` |

## YouTube

```
https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID
```

How to find `channel_id`:
- View page source → search for `channelId`
- Or run in browser console on the channel page: `document.querySelector('meta[itemprop="channelId"]').content`

## Podcasts

| Platform | Feed URL Pattern |
|---|---|
| Apple Podcasts | Search the podcast page for the RSS link in HTML |
| Buzzsprout | `https://feeds.buzzsprout.com/<ID>.rss` |
| Podbean | `https://feed.podbean.com/<name>/feed.xml` |
| Anchor/Spotify | `https://anchor.fm/s/<hash>/podcast/rss` |
| Substack podcast | `https://<publication>.substack.com/feed` |
| Transistor | `https://feeds.transistor.fm/<slug>` |

General approach: search `"podcast name" RSS feed` — most podcast directories list the feed URL.

## arXiv

```
http://arxiv.org/rss/<CATEGORY>
```

Common categories: `cs.AI`, `cs.IR`, `cs.CL`, `cs.LG`, `cs.CV`, `stat.ML`

Full list: https://arxiv.org/category_taxonomy

## Twitter/X

No free public API. Requires self-hosted RSSHub:

```
<RSSHUB_URL>/twitter/user/<username>
```

Setup: deploy RSSHub via Docker, configure Twitter cookie (`auth_token` + `ct0` from browser DevTools).

## GitHub

GitHub Trending has no RSS feed. Use the built-in `github-trending` special source which scrapes HTML.

For individual repo releases:
```
https://github.com/<owner>/<repo>/releases.atom
```

## Product Hunt

```
https://www.producthunt.com/feed
```

Note: frequently blocked by Cloudflare. May require proxy or cookie.

## Reddit

```
https://www.reddit.com/r/<subreddit>/.rss
```

## Hacker News

```
https://hnrss.org/frontpage
https://hnrss.org/newest
```
