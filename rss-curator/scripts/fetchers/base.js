export class BaseFetcher {
  constructor(name, config) {
    this.name = name;
    this.config = config;
  }

  async fetch() {
    throw new Error(`fetch() not implemented for ${this.name}`);
  }

  normalizeItem(item) {
    return {
      id: item.id || `${this.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      source: this.name,
      title: item.title || '',
      url: item.url || '',
      description: item.description || '',
      author: item.author || '',
      tags: item.tags || [],
      metadata: item.metadata || {},
      fetchedAt: new Date().toISOString(),
    };
  }

  normalizeItems(items) {
    return items.map(item => this.normalizeItem(item));
  }
}
