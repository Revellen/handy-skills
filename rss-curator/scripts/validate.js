import { httpFetch } from './http.js';

export async function validateFeed(url) {
  const result = { valid: false, url, format: null, title: null, itemCount: 0, error: null };

  try {
    const resp = await httpFetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'application/rss+xml, application/atom+xml, text/xml, application/xml',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!resp.ok) {
      result.error = `HTTP ${resp.status}`;
      return result;
    }

    const text = await resp.text();
    const isAtom = text.includes('<feed') && text.includes('xmlns');
    const isRSS = text.includes('<rss') || text.includes('<channel');

    if (!isAtom && !isRSS) {
      result.error = 'Response is not RSS or Atom feed';
      return result;
    }

    result.format = isAtom ? 'atom' : 'rss';
    result.valid = true;

    const titleMatch = text.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    if (titleMatch) {
      result.title = titleMatch[1].trim();
    }

    if (isAtom) {
      const entries = text.match(/<entry>/g);
      result.itemCount = entries ? entries.length : 0;
    } else {
      const items = text.match(/<item>/g);
      result.itemCount = items ? items.length : 0;
    }
  } catch (e) {
    result.error = e.message;
  }

  return result;
}
