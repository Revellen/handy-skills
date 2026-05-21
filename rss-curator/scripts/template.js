const TYPE_META = {
  youtube: { label: 'YouTube', icon: '▶️', color: '#ff0000' },
  podcast: { label: 'Podcasts', icon: '🎧', color: '#8b5cf6' },
  arxiv: { label: 'arXiv Papers', icon: '📄', color: '#b31b1b' },
  twitter: { label: 'Twitter/X', icon: '🐦', color: '#1da1f2' },
  default: { label: 'RSS Feed', icon: '📰', color: '#2c3e50' },
};

const SPECIAL_META = {
  'github-trending': { label: 'GitHub Trending', icon: '🐙', color: '#24292e' },
};

function getSourceMeta(sourceKey, sampleItem) {
  if (SPECIAL_META[sourceKey]) return SPECIAL_META[sourceKey];

  const type = sampleItem?.tags?.[0] || 'default';
  return TYPE_META[type] || TYPE_META.default;
}

export async function renderPage(data, options = {}) {
  const date = options.date || new Date().toISOString().split('T')[0];
  const title = options.title || 'Daily Digest';
  const subtitle = options.subtitle || 'Your personal information newspaper';
  const language = options.language || 'zh-CN';

  const activeSources = Object.entries(data)
    .filter(([_, items]) => items && items.length > 0);

  const filterChips = activeSources.map(([source, items]) => {
    const meta = getSourceMeta(source, items[0]);
    const label = items[0]?.author || meta.label;
    return `<label class="filter-chip" data-source="${source}">
      <input type="checkbox" value="${source}" checked>
      <span>${meta.icon} ${escapeHtml(label)}</span>
      <span class="check-indicator"></span>
    </label>`;
  }).join('\n');

  const sections = activeSources
    .map(([source, items]) => renderSection(source, items))
    .join('\n');

  const dateObj = new Date(date + 'T00:00:00');
  const weekday = dateObj.toLocaleDateString(language, { weekday: 'long' });
  const dateDisplay = dateObj.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });

  const html = `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
<title>${title} - ${date}</title>
<style>
  :root {
    --bg: #faf9f6;
    --surface: #ffffff;
    --text: #1a1a1a;
    --text-secondary: #666666;
    --text-muted: #999999;
    --border: #e8e6e1;
    --accent: #c0392b;
    --accent-light: #f9e9e7;
    --shadow: 0 1px 3px rgba(0,0,0,0.06);
    --radius: 8px;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0f0f0f;
      --surface: #1a1a1a;
      --text: #e8e6e1;
      --text-secondary: #aaaaaa;
      --text-muted: #666666;
      --border: #2a2a2a;
      --accent: #e74c3c;
      --accent-light: #2a1515;
      --shadow: 0 1px 3px rgba(0,0,0,0.3);
    }
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }

  .newspaper {
    max-width: 680px;
    margin: 0 auto;
    padding: 0 16px 48px;
  }

  .top-bar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--bg);
    padding: 12px 0;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .filter-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border: 1px solid var(--border);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    white-space: nowrap;
    box-shadow: var(--shadow);
  }

  .filter-btn:hover {
    border-color: var(--accent);
  }

  .filter-btn.active {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }

  .filter-btn svg {
    width: 14px;
    height: 14px;
  }

  .active-filters {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    flex: 1;
    min-width: 0;
  }

  .active-filter-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 12px;
    background: var(--accent-light);
    color: var(--accent);
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }

  .filter-panel {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 200;
    display: none;
  }

  .filter-panel.open {
    display: block;
  }

  .filter-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0,0,0,0.4);
  }

  .filter-drawer {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: min(300px, 85vw);
    background: var(--surface);
    padding: 24px 20px;
    overflow-y: auto;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .filter-panel.open .filter-drawer {
    transform: translateX(0);
  }

  .filter-drawer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  .filter-drawer-title {
    font-size: 18px;
    font-weight: 700;
  }

  .filter-close-btn {
    width: 32px;
    height: 32px;
    border: none;
    background: none;
    color: var(--text);
    font-size: 20px;
    cursor: pointer;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .filter-close-btn:hover {
    background: var(--accent-light);
  }

  .filter-group-label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--text-muted);
    margin-bottom: 10px;
    font-weight: 600;
  }

  .filter-chips {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .filter-chip {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--radius);
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .filter-chip:hover {
    background: var(--accent-light);
  }

  .filter-chip input {
    display: none;
  }

  .filter-chip span {
    font-size: 14px;
    font-weight: 500;
    flex: 1;
  }

  .filter-chip .check-indicator {
    width: 20px;
    height: 20px;
    border: 2px solid var(--border);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
    flex-shrink: 0;
  }

  .filter-chip input:checked ~ .check-indicator {
    background: var(--accent);
    border-color: var(--accent);
  }

  .filter-chip input:checked ~ .check-indicator::after {
    content: '✓';
    color: #fff;
    font-size: 12px;
    font-weight: 700;
  }

  .filter-actions {
    display: flex;
    gap: 8px;
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
  }

  .filter-action-btn {
    flex: 1;
    padding: 10px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
  }

  .filter-action-btn.primary {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }

  .masthead {
    text-align: center;
    padding: 24px 0 20px;
    border-bottom: 3px double var(--border);
    margin-bottom: 24px;
  }

  .masthead-title {
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.5px;
    color: var(--text);
    text-transform: uppercase;
  }

  .masthead-subtitle {
    font-size: 13px;
    color: var(--text-muted);
    margin-top: 4px;
    letter-spacing: 2px;
    text-transform: uppercase;
  }

  .masthead-date {
    font-size: 15px;
    color: var(--text-secondary);
    margin-top: 12px;
    font-weight: 500;
  }

  .section {
    margin-bottom: 28px;
  }

  .section.hidden {
    display: none;
  }

  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom: 2px solid var(--border);
    margin-bottom: 12px;
  }

  .section-icon {
    font-size: 20px;
  }

  .section-label {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.2px;
  }

  .section-count {
    font-size: 12px;
    color: var(--text-muted);
    margin-left: auto;
    background: var(--accent-light);
    color: var(--accent);
    padding: 2px 8px;
    border-radius: 10px;
    font-weight: 600;
  }

  .item {
    background: var(--surface);
    border-radius: var(--radius);
    padding: 14px 16px;
    margin-bottom: 8px;
    box-shadow: var(--shadow);
    transition: transform 0.15s ease;
  }

  .item:active {
    transform: scale(0.98);
  }

  .item-title {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    margin-bottom: 4px;
  }

  .item-title a {
    color: var(--accent);
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: border-color 0.15s ease;
  }

  .item-title a:hover {
    border-bottom-color: var(--accent);
  }

  .item-desc {
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .item-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    font-size: 12px;
    color: var(--text-muted);
    flex-wrap: wrap;
  }

  .item-author {
    font-weight: 500;
  }

  .item-tag {
    background: var(--accent-light);
    color: var(--accent);
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 500;
  }

  .item-stars {
    font-weight: 500;
  }

  .footer {
    text-align: center;
    padding: 24px 0;
    border-top: 2px solid var(--border);
    margin-top: 32px;
    font-size: 12px;
    color: var(--text-muted);
  }

  .empty-state {
    text-align: center;
    padding: 48px 16px;
    color: var(--text-muted);
    font-size: 14px;
  }
</style>
</head>
<body>
<div class="filter-panel" id="filterPanel">
  <div class="filter-overlay" onclick="closeFilter()"></div>
  <div class="filter-drawer">
    <div class="filter-drawer-header">
      <span class="filter-drawer-title">筛选分类</span>
      <button class="filter-close-btn" onclick="closeFilter()">✕</button>
    </div>
    <div class="filter-group-label">信息源</div>
    <div class="filter-chips" id="filterChips">
      ${filterChips}
    </div>
    <div class="filter-actions">
      <button class="filter-action-btn" onclick="selectAll(false)">全不选</button>
      <button class="filter-action-btn" onclick="selectAll(true)">全选</button>
      <button class="filter-action-btn primary" onclick="applyFilter()">应用</button>
    </div>
  </div>
</div>

<div class="newspaper">
  <div class="top-bar">
    <button class="filter-btn" id="filterBtn" onclick="openFilter()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="16" y2="12"/><line x1="4" y1="18" x2="12" y2="18"/></svg>
      筛选
    </button>
    <div class="active-filters" id="activeFilters"></div>
  </div>

  <header class="masthead">
    <div class="masthead-title">${title}</div>
    <div class="masthead-subtitle">${subtitle}</div>
    <div class="masthead-date">${weekday} · ${dateDisplay}</div>
  </header>

  ${sections || '<div class="empty-state">No data available for today. Run fetch to collect data.</div>'}

  <footer class="footer">
    Generated by Zen Page Builder · ${date}
  </footer>
</div>

<script>
(function() {
  function openFilter() {
    document.getElementById('filterPanel').classList.add('open');
  }

  function closeFilter() {
    document.getElementById('filterPanel').classList.remove('open');
  }

  function selectAll(checked) {
    document.querySelectorAll('#filterChips input').forEach(function(input) {
      input.checked = checked;
    });
  }

  function applyFilter() {
    var checked = [];
    document.querySelectorAll('#filterChips input').forEach(function(input) {
      if (input.checked) checked.push(input.value);
    });

    document.querySelectorAll('.section').forEach(function(section) {
      if (checked.indexOf(section.dataset.source) >= 0) {
        section.classList.remove('hidden');
      } else {
        section.classList.add('hidden');
      }
    });

    updateActiveTags(checked);
    closeFilter();
  }

  function updateActiveTags(checked) {
    var container = document.getElementById('activeFilters');
    var btn = document.getElementById('filterBtn');
    var total = document.querySelectorAll('#filterChips input').length;

    if (checked.length === total || checked.length === 0) {
      container.innerHTML = '';
      btn.classList.remove('active');
      return;
    }

    btn.classList.add('active');
    var html = '';
    checked.forEach(function(source) {
      var chip = document.querySelector('.filter-chip[data-source="' + source + '"]');
      if (chip) {
        html += '<span class="active-filter-tag">' + chip.querySelector('span').textContent + '</span>';
      }
    });
    container.innerHTML = html;
  }

  window.openFilter = openFilter;
  window.closeFilter = closeFilter;
  window.selectAll = selectAll;
  window.applyFilter = applyFilter;
})();
</script>
</body>
</html>`;

  return html;
}

function renderSection(source, items) {
  const meta = getSourceMeta(source, items[0]);
  const label = items[0]?.author || meta.label;
  const itemsHtml = items.map(item => renderItem(item, source)).join('\n');

  return `  <section class="section" data-source="${source}">
    <div class="section-header">
      <span class="section-icon">${meta.icon}</span>
      <span class="section-label">${escapeHtml(label)}</span>
      <span class="section-count">${items.length}</span>
    </div>
    ${itemsHtml}
  </section>`;
}

function renderItem(item, source) {
  const titleLink = item.url
    ? `<a href="${item.url}" target="_blank" rel="noopener">${escapeHtml(item.title)}</a>`
    : escapeHtml(item.title);

  const descHtml = item.description
    ? `<div class="item-desc">${escapeHtml(item.description)}</div>`
    : '';

  const metaParts = [];

  if (item.author) {
    metaParts.push(`<span class="item-author">${escapeHtml(item.author)}</span>`);
  }

  if (source === 'github-trending' && item.metadata) {
    if (item.metadata.language) {
      metaParts.push(`<span class="item-tag">${escapeHtml(item.metadata.language)}</span>`);
    }
    if (item.metadata.starsToday) {
      metaParts.push(`<span class="item-stars">⭐ ${escapeHtml(item.metadata.starsToday)}</span>`);
    }
  }

  if (item.metadata?.pubDate) {
    metaParts.push(`<span>${formatDate(item.metadata.pubDate)}</span>`);
  }

  if (item.metadata?.audioUrl) {
    metaParts.push(`<span class="item-tag">🎧 Audio</span>`);
  }

  const metaHtml = metaParts.length
    ? `<div class="item-meta">${metaParts.join('')}</div>`
    : '';

  return `    <div class="item">
      <div class="item-title">${titleLink}</div>
      ${descHtml}
      ${metaHtml}
    </div>`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}
