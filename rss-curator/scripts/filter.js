export function filterByDate(items, date, timezone = 'Asia/Shanghai') {
  const targetStart = new Date(`${date}T00:00:00`);
  const targetEnd = new Date(`${date}T23:59:59.999`);

  return items.filter(item => {
    const pubDate = item.metadata?.pubDate || item.metadata?.published || item.metadata?.updated;
    if (!pubDate) return true;

    const d = new Date(pubDate);
    if (isNaN(d.getTime())) return true;

    const localDateStr = d.toLocaleDateString('sv-SE', { timeZone: timezone });
    return localDateStr === date;
  });
}

export function filterByDateRange(items, startDate, endDate, timezone = 'Asia/Shanghai') {
  return items.filter(item => {
    const pubDate = item.metadata?.pubDate || item.metadata?.published || item.metadata?.updated;
    if (!pubDate) return true;

    const d = new Date(pubDate);
    if (isNaN(d.getTime())) return true;

    const localDateStr = d.toLocaleDateString('sv-SE', { timeZone: timezone });
    return localDateStr >= startDate && localDateStr <= endDate;
  });
}

export function getLocalDate(timezone = 'Asia/Shanghai') {
  return new Date().toLocaleDateString('sv-SE', { timeZone: timezone });
}
