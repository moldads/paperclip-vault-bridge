// Escape untrusted text so the snapshot contains data, not executable Markdown.
export function markdownCell(value) {
  return String(value ?? '')
    .replace(/[\r\n\t\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/[\\`*_{}\[\]()#+.!|~^$]/g, '\\$&');
}

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export function buildSnapshot(company, goals, date = new Date()) {
  if (!uuid.test(company?.id ?? '') || typeof company.name !== 'string' || !Array.isArray(goals))
    throw Error('Invalid snapshot input');
  const known = ['planned', 'active', 'achieved', 'cancelled'];
  const counts = Object.fromEntries(known.map(key => [key, 0]));
  counts.other = 0;
  const ids = new Set();
  for (const goal of goals) {
    if (!uuid.test(goal?.id ?? '') || ids.has(goal.id.toLowerCase()) ||
        typeof goal.title !== 'string' || typeof goal.status !== 'string' ||
        (goal.parentId != null && !uuid.test(goal.parentId))) throw Error('Invalid goal record');
    ids.add(goal.id.toLowerCase());
    counts[known.includes(goal.status) ? goal.status : 'other']++;
  }
  const sorted = [...goals].sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const stamp = date.toISOString();
  const lines = [
    '# Paperclip goals snapshot', '',
    '**Company:** ' + markdownCell(company.name),
    '**Company ID:** `' + company.id + '`',
    '**Captured (UTC):** ' + stamp, '',
    'Read-only point-in-time export. Goal status is not proof of task acceptance.',
    'Keep this note private unless you have permission to share its contents.', '',
    '## Summary', '',
    'Total: ' + goals.length,
    ...Object.entries(counts).map(([key, n]) => '- ' + key + ': ' + n), '',
    '## Goals', '',
    '| Goal | Status | Goal ID | Parent ID |',
    '| --- | --- | --- | --- |',
    ...sorted.map(g => '| ' + [
      markdownCell(g.title), markdownCell(g.status), g.id,
      g.parentId ? g.parentId + (ids.has(g.parentId.toLowerCase()) ? '' : ' (not returned)') : '—'
    ].join(' | ') + ' |'),
    '', 'Descriptions are omitted intentionally. No changes were made to Paperclip.', ''
  ];
  return { markdown: lines.join('\n'), counts, filename: 'paperclip-goals-' +
    company.id.slice(0, 8) + '-' + stamp.replace(/[:.]/g, '-') + '.md' };
}
