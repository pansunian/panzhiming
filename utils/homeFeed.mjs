// A single-article sync can update a publication date without reordering the index.
export function latestHomeItems(items = []) {
  return [...items].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '') ||
    (b.lastEditedTime || '').localeCompare(a.lastEditedTime || '')
  ).slice(0, 6);
}
