import { createHash } from 'crypto';

export function dedupItems(items, options = {}) {
  const { byId = true, byContent = true } = options;
  const seen = new Set();
  const result = [];

  for (const item of items) {
    let key;

    if (byId && item.id) {
      key = `id:${item.id}`;
    } else if (byContent) {
      const content = `${item.title || ''}::${item.url || ''}`;
      key = `content:${createHash('md5').update(content).digest('hex')}`;
    } else {
      result.push(item);
      continue;
    }

    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}

export function dedupAcrossSources(sourceData) {
  const contentSeen = new Set();
  const result = {};

  for (const [source, items] of Object.entries(sourceData)) {
    result[source] = items.filter(item => {
      const content = `${item.title || ''}::${item.url || ''}`;
      const key = createHash('md5').update(content).digest('hex');
      if (contentSeen.has(key)) return false;
      contentSeen.add(key);
      return true;
    });
  }

  return result;
}
