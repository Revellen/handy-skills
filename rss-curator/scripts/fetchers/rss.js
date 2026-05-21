import { BaseFetcher } from './base.js';
import { httpFetch } from '../http.js';

const TYPE_META = {
  youtube: { icon: '▶️', color: '#ff0000' },
  podcast: { icon: '🎧', color: '#8b5cf6' },
  arxiv: { icon: '📄', color: '#b31b1b' },
  twitter: { icon: '🐦', color: '#1da1f2' },
};

export class RssFetcher extends BaseFetcher {
  constructor(sourceConfig) {
    super('rss', sourceConfig);
    this.url = sourceConfig.url;
    this.displayName = sourceConfig.name || sourceConfig.url;
    this.type = sourceConfig.type || 'default';
    this.sourceKey = sourceConfig.sourceKey || `rss-${Buffer.from(this.url).toString('base64').slice(0, 16)}`;
  }

  async fetch() {
    const resp = await httpFetch(this.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'application/rss+xml, application/atom+xml, text/xml, application/xml',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} for ${this.url}`);
    }

    const text = await resp.text();
    let items;

    if (text.includes('<feed') && text.includes('xmlns')) {
      items = this.parseAtom(text);
    } else {
      items = this.parseRSS(text);
    }

    items = this.postProcess(items);
    return this.normalizeItems(items);
  }

  parseRSS(xml) {
    const items = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;

    while ((match = itemRegex.exec(xml)) !== null) {
      const itemXml = match[1];
      const title = this.extractTag(itemXml, 'title');
      const link = this.extractTag(itemXml, 'link');
      const description = this.stripHtml(this.extractTag(itemXml, 'description'));
      const pubDate = this.extractTag(itemXml, 'pubDate');
      const dcCreator = this.extractTag(itemXml, 'dc:creator');
      const guid = this.extractTag(itemXml, 'guid');

      const enclosureMatch = itemXml.match(/<enclosure[^>]+url="([^"]+)"[^>]*type="([^"]+)"/);
      const duration = this.extractTag(itemXml, 'itunes:duration');
      const itunesSubtitle = this.extractTag(itemXml, 'itunes:subtitle');

      const metadata = { pubDate };
      if (enclosureMatch) {
        metadata.audioUrl = enclosureMatch[1];
        metadata.audioType = enclosureMatch[2];
      }
      if (duration) metadata.duration = duration;

      items.push({
        id: guid || `rss-${Buffer.from(link || this.url + title).toString('base64').slice(0, 16)}`,
        title: title || 'Untitled',
        url: link || '',
        description: (itunesSubtitle || description).slice(0, 500),
        author: dcCreator || this.name,
        tags: [this.type],
        metadata,
      });
    }

    return items.slice(0, 50);
  }

  parseAtom(xml) {
    const items = [];
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;

    while ((match = entryRegex.exec(xml)) !== null) {
      const entryXml = match[1];
      const title = this.extractTag(entryXml, 'title').replace(/\s+/g, ' ').trim();
      const id = this.extractTag(entryXml, 'id');
      const summary = this.extractTag(entryXml, 'summary') || this.extractTag(entryXml, 'content');
      const updated = this.extractTag(entryXml, 'updated');
      const published = this.extractTag(entryXml, 'published');

      const authors = [];
      const authorRegex = /<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/g;
      let authorMatch;
      while ((authorMatch = authorRegex.exec(entryXml)) !== null) {
        authors.push(authorMatch[1].trim());
      }

      const linkMatch = entryXml.match(/<link[^>]+rel="alternate"[^>]+href="([^"]+)"/)
        || entryXml.match(/<link[^>]+href="([^"]+)"[^>]+rel="alternate"/)
        || entryXml.match(/<link[^>]+href="([^"]+)"/);
      const link = linkMatch ? linkMatch[1] : id;

      items.push({
        id: `atom-${Buffer.from(id).toString('base64').slice(0, 16)}`,
        title: title || 'Untitled',
        url: link || id,
        description: summary.replace(/\s+/g, ' ').trim().slice(0, 500),
        author: authors.join(', ') || this.name,
        tags: [this.type],
        metadata: {
          pubDate: published || updated,
          published,
          updated,
        },
      });
    }

    return items.slice(0, 50);
  }

  postProcess(items) {
    switch (this.type) {
      case 'youtube':
        return items.filter(item => !item.url.includes('/shorts/'));
      case 'arxiv':
        return items.map(item => ({
          ...item,
          url: item.url.replace('/abs/', '/pdf/'),
          tags: ['arxiv'],
        }));
      case 'twitter':
        return items.map(item => this.normalizeTwitterUrl(item));
      case 'podcast':
        return items;
      default:
        return items;
    }
  }

  normalizeTwitterUrl(item) {
    let url = item.url;
    if (url.includes('nitter.')) {
      url = url.replace(/nitter\.[^/]+\//, 'x.com/');
    } else if (url.includes('/twitter/status/')) {
      const statusMatch = url.match(/\/twitter\/status\/(\d+)/);
      if (statusMatch) {
        url = `https://x.com/i/web/status/${statusMatch[1]}`;
      }
    }
    return { ...item, url };
  }

  extractTag(xml, tag) {
    const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const match = xml.match(regex);
    if (!match) return '';
    let content = match[1];
    const cdataMatch = content.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
    if (cdataMatch) return cdataMatch[1].trim();
    return content.trim();
  }

  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ').trim();
  }
}

export { TYPE_META };
