// This function is also serialized by chrome.scripting.executeScript.
// Keep it self-contained. It reads only documented, local Paperclip endpoints.
export async function readFromPaperclip({ origin, mode, companyId }) {
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
  const allowed = (url) =>
    ['http:', 'https:'].includes(url.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const page = new URL(location.href);
  if (!allowed(page) || page.origin !== origin) throw Error('Open the original local Paperclip tab.');
  const checkedId = (id) => typeof id === 'string' && uuid.test(id);
  const read = async (path, cap) => {
    const response = await fetch(new URL(path, page.origin), {
      method: 'GET', credentials: 'same-origin', redirect: 'error',
      cache: 'no-store', signal: AbortSignal.timeout(15000),
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw Error('Paperclip returned HTTP ' + response.status + '. Check login and permissions.');
    const length = Number(response.headers.get('content-length') || '0');
    if (length > 10000000) throw Error('Response exceeds the 10 MB safety limit.');
    const text = await response.text();
    if (text.length > 10000000) throw Error('Response exceeds the safety limit.');
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || rows.length > cap) throw Error('Unexpected Paperclip response.');
    return rows;
  };
  if (mode === 'companies') {
    const rows = await read('/api/companies', 1000);
    const seen = new Set();
    return rows.map(row => {
      if (!checkedId(row?.id) || seen.has(row.id.toLowerCase()) || typeof row.name !== 'string')
        throw Error('Unexpected or duplicate company record.');
      seen.add(row.id.toLowerCase());
      return { id: row.id, name: row.name.slice(0, 300) };
    });
  }
  if (mode !== 'goals' || !checkedId(companyId)) throw Error('Select a valid company.');
  const rows = await read('/api/companies/' + companyId + '/goals', 10000);
  const seen = new Set();
  return rows.map(row => {
    if (!checkedId(row?.id) || seen.has(row.id.toLowerCase()) ||
        typeof row.companyId !== 'string' || row.companyId.toLowerCase() !== companyId.toLowerCase() ||
        typeof row.title !== 'string' || typeof row.status !== 'string' ||
        (row.parentId != null && !checkedId(row.parentId)))
      throw Error('Unexpected, duplicate or cross-company goal record. Nothing exported.');
    seen.add(row.id.toLowerCase());
    // Descriptions, agent details and all other fields deliberately excluded.
    return { id: row.id, title: row.title.slice(0, 1000),
      status: row.status.slice(0, 80), parentId: row.parentId ?? null };
  });
}
