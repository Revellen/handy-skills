import { BaseFetcher } from './base.js';
import * as cheerio from 'cheerio';
import { httpFetch } from '../http.js';

export class GithubTrendingFetcher extends BaseFetcher {
  constructor(config) {
    super('github-trending', config);
  }

  async fetch() {
    const items = await this.fetchTrending();
    return this.normalizeItems(items);
  }

  async fetchTrending() {
    const url = 'https://github.com/trending?since=daily';

    const resp = await httpFetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html',
      },
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} for ${url}`);
    }

    const html = await resp.text();
    const $ = cheerio.load(html);
    const items = [];

    $('article.Box-row').each((_, el) => {
      const $el = $(el);
      const repoLink = $el.find('h2 a');
      const href = repoLink.attr('href') || '';
      const fullName = href.replace(/^\//, '');
      const description = $el.find('p').text().trim();
      const languageEl = $el.find('[itemprop="programmingLanguage"]');
      const lang = languageEl.text().trim();
      const starsToday = $el.find('.float-sm-right').text().trim();
      const totalStars = $el.find('a.Link--muted svg.octicon-star').parent().text().trim().replace(/\s+/g, ' ').trim();

      items.push({
        id: `gh-${fullName.replace('/', '-')}`,
        title: fullName,
        url: `https://github.com${href}`,
        description,
        author: fullName.split('/')[0],
        tags: lang ? [lang] : [],
        metadata: {
          language: lang,
          starsToday: starsToday,
          totalStars: totalStars,
        },
      });
    });

    return items;
  }
}
