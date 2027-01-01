import { readFromPaperclip } from './api.js';
import { buildSnapshot } from './snapshot.js';

const $ = id => document.getElementById(id);
const load = $('load'), select = $('company'), exportButton = $('export'), status = $('status');
let tabId, origin, companies = [], busy = false;
const show = message => { status.textContent = message; };
function refreshControls() {
  load.disabled = busy;
  select.disabled = busy || !companies.length;
  exportButton.disabled = busy || !companies.some(c => c.id === select.value);
}
async function operation(fn) {
  if (busy) return;
  busy = true; refreshControls();
  try { await fn(); }
  catch (error) { show('Stopped: ' + (error?.message || 'Unknown error')); }
  finally { busy = false; refreshControls(); }
}
async function query(mode, companyId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId }, func: readFromPaperclip, args: [{ origin, mode, companyId }]
  });
  if (!Array.isArray(results?.[0]?.result)) throw Error('No data returned. Open Paperclip, log in, and retry.');
  return results[0].result;
}
load.onclick = () => operation(async () => {
  companies = []; select.replaceChildren(new Option('Choose a company', ''));
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url || tab.id == null) throw Error('No active Paperclip tab.');
  const url = new URL(tab.url);
  if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname) ||
      !['http:', 'https:'].includes(url.protocol)) throw Error('Open a local Paperclip tab first.');
  tabId = tab.id; origin = url.origin;
  show('Reading available companies...');
  companies = await query('companies');
  for (const c of companies) select.add(new Option(c.name + ' · ' + c.id.slice(0, 8), c.id));
  show(companies.length ? 'Choose the company you want to export.' : 'No companies returned.');
});
select.onchange = refreshControls;
exportButton.onclick = () => operation(async () => {
  const company = companies.find(c => c.id === select.value);
  if (!company) throw Error('Choose a company.');
  show('Reading goals...');
  const goals = await query('goals', company.id);
  const { markdown, filename } = buildSnapshot(company, goals);
  const url = URL.createObjectURL(new Blob([markdown], {type:'text/markdown;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
  show('Export requested: ' + goals.length + ' goals. Find the note in Downloads and move it to your private Obsidian vault.');
});
refreshControls();
