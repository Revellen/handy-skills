import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');

export function getToday() {
  return new Date().toISOString().split('T')[0];
}

export function dataDir(date) {
  return path.join(SKILL_ROOT, 'data', date);
}

export function outputPath(date) {
  return path.join(SKILL_ROOT, 'output', `${date}.html`);
}

export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

export async function saveData(source, items, date = getToday()) {
  const dir = dataDir(date);
  await ensureDir(dir);
  const filePath = path.join(dir, `${source}.json`);
  await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf-8');
  return filePath;
}

export async function loadData(source, date = getToday()) {
  const filePath = path.join(dataDir(date), `${source}.json`);
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return [];
  }
}

export async function loadAllData(date = getToday()) {
  const dir = dataDir(date);
  try {
    const files = await fs.readdir(dir);
    const result = {};
    for (const file of files) {
      if (file.endsWith('.json')) {
        const source = file.replace('.json', '');
        result[source] = await loadData(source, date);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export async function listDates() {
  const dataPath = path.join(SKILL_ROOT, 'data');
  try {
    const dirs = await fs.readdir(dataPath);
    return dirs.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse();
  } catch {
    return [];
  }
}
