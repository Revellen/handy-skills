import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(SKILL_ROOT, 'config.yaml');

let _config = null;

export async function loadConfig() {
  if (_config) return _config;
  const content = await fs.readFile(CONFIG_PATH, 'utf-8');
  _config = yaml.load(content);
  return _config;
}

export function resetConfig() {
  _config = null;
}

export async function saveConfig(config) {
  const content = yaml.dump(config, { lineWidth: -1, noRefs: true });
  await fs.writeFile(CONFIG_PATH, content, 'utf-8');
  _config = config;
}

export async function addSource(url, name, type = '') {
  const config = await loadConfig();
  const sources = config.rss_sources || [];

  if (sources.some(s => s.url === url)) {
    return false;
  }

  const source = { url, name };
  if (type) source.type = type;

  sources.push(source);
  config.rss_sources = sources;
  await saveConfig(config);
  return true;
}

export async function removeSource(url) {
  const config = await loadConfig();
  const sources = config.rss_sources || [];
  const before = sources.length;
  config.rss_sources = sources.filter(s => s.url !== url);

  if (config.rss_sources.length === before) {
    return false;
  }

  await saveConfig(config);
  return true;
}

export async function listSources() {
  const config = await loadConfig();
  return (config.rss_sources || []).map(s => ({ ...s }));
}
