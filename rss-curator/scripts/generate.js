import { loadConfig } from './config.js';
import { saveData, loadAllData, ensureDir, outputPath, getToday } from './storage.js';
import { dedupItems, dedupAcrossSources } from './dedup.js';
import { filterByDate, getLocalDate } from './filter.js';
import { RssFetcher } from './fetchers/rss.js';
import fs from 'fs/promises';
import path from 'path';

async function loadSpecialFetcher(name) {
  const mod = await import(`./fetchers/${name}.js`);
  return Object.values(mod)[0];
}

async function runFetch(config, date) {
  const rssSources = config.rss_sources || [];
  const specialSources = config.special_sources || {};
  const results = {};

  console.log(`\n📡 Fetching data for ${date}...`);
  console.log(`   RSS sources: ${rssSources.length}, Special sources: ${Object.keys(specialSources).filter(k => specialSources[k].enabled).join(', ')}\n`);

  for (const source of rssSources) {
    try {
      const fetcher = new RssFetcher(source);
      console.log(`  ⏳ ${source.name || source.url}...`);
      const items = await fetcher.fetch();
      const sourceKey = fetcher.sourceKey;
      await saveData(sourceKey, items, date);
      results[sourceKey] = items;
      console.log(`  ✅ ${source.name || source.url}: ${items.length} items`);
    } catch (e) {
      console.error(`  ❌ ${source.name || source.url}: ${e.message}`);
    }
  }

  for (const [name, cfg] of Object.entries(specialSources)) {
    if (!cfg.enabled) continue;
    try {
      const FetcherClass = await loadSpecialFetcher(name);
      const fetcher = new FetcherClass(cfg);
      console.log(`  ⏳ ${name}...`);
      const items = await fetcher.fetch();
      await saveData(name, items, date);
      results[name] = items;
      console.log(`  ✅ ${name}: ${items.length} items`);
    } catch (e) {
      console.error(`  ❌ ${name}: ${e.message}`);
      results[name] = [];
    }
  }

  return results;
}

async function runDedupAndFilter(data, date) {
  console.log(`\n🔄 Deduplicating and filtering for ${date}...`);

  const deduped = dedupAcrossSources(data);

  let totalBefore = 0;
  let totalAfter = 0;
  for (const [source, items] of Object.entries(data)) {
    totalBefore += items.length;
  }
  for (const [source, items] of Object.entries(deduped)) {
    totalAfter += items.length;
  }
  console.log(`  Dedup: ${totalBefore} → ${totalAfter} items`);

  const filtered = {};
  for (const [source, items] of Object.entries(deduped)) {
    filtered[source] = filterByDate(items, date);
  }

  return filtered;
}

async function runFetchOnly(config, date) {
  const raw = await runFetch(config, date);
  const processed = await runDedupAndFilter(raw, date);

  for (const [source, items] of Object.entries(processed)) {
    await saveData(source, items, date);
  }

  return processed;
}

async function main() {
  const args = process.argv.slice(2);
  const fetchOnly = args.includes('--fetch-only');
  const render = !args.includes('--no-render');
  const date = getLocalDate();

  const config = await loadConfig();
  const data = await runFetchOnly(config, date);

  if (!fetchOnly && render) {
    try {
      const { renderPage } = await import('./template.js');
      const html = await renderPage(data, {
        date,
        title: config.template?.title || 'Daily Digest',
        subtitle: config.template?.subtitle || 'Your personal information newspaper',
        language: config.template?.language || 'zh-CN',
      });

      const outPath = outputPath(date);
      await ensureDir(path.dirname(outPath));
      await fs.writeFile(outPath, html, 'utf-8');
      console.log(`\n📄 Page saved: ${outPath}`);
    } catch (e) {
      console.log(`\n⚠️  Template rendering skipped: ${e.message}`);
      console.log(`   Data saved to data/${date}/ as JSON`);
    }
  }

  const jsonOutPath = path.join(path.dirname(outputPath(date)), `${date}.json`);
  await ensureDir(path.dirname(jsonOutPath));
  await fs.writeFile(jsonOutPath, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`📊 Data saved: ${jsonOutPath}`);

  console.log(`\n🎉 Done!`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

export { runFetch, runFetchOnly, runDedupAndFilter };
