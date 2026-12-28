const editor = document.getElementById('editor');
const lineNumbers = document.getElementById('lineNumbers');
const fileNameInput = document.getElementById('fileName');
const pasteInfoEl = document.getElementById('pasteInfo');
const toast = document.getElementById('toast');

let history = [''], historyStep = 0, isWrapped = false;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

// Theme Toggle
const savedTheme = localStorage.getItem('cleanpsa_theme') || 'dark';
document.body.setAttribute('data-theme', savedTheme);
document.getElementById('themeBtn').addEventListener('click', () => {
  const next = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.body.setAttribute('data-theme', next);
  localStorage.setItem('cleanpsa_theme', next);
  showToast(`${next === 'light' ? 'Light' : 'Dark'} theme`);
});

function updateMetrics(record = true) {
  const text = editor.value;
  const lines = text.split('\n').length;
  lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById('lineCount').textContent = `Ln: ${lines}`;
  document.getElementById('wordCount').textContent = `W: ${words}`;
  document.getElementById('charCount').textContent = `Ch: ${text.length}`;
  localStorage.setItem('cleanpsa_draft', text);
  localStorage.setItem('cleanpsa_name', fileNameInput.value);
  if (record && history[historyStep] !== text) {
    history = history.slice(0, historyStep + 1);
    history.push(text);
    if (history.length > 40) history.shift(); else historyStep++;
  }
}

editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });
editor.addEventListener('input', () => updateMetrics(true));
editor.addEventListener('paste', (e) => {
  const pasted = (e.clipboardData || window.clipboardData).getData('text');
  if (pasted) {
    const count = pasted.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Pasted: ${count} ln`;
    showToast(`Pasted ${count} line${count === 1 ? '' : 's'}`);
  }
});

function downloadFile(name, content) {
  const a = document.createElement('a');
  a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
  a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => document.body.removeChild(a), 150);
  let list = JSON.parse(localStorage.getItem('cleanpsa_recent') || '[]');
  list = [{ name, content }, ...list.filter(x => x.name !== name)].slice(0, 5);
  localStorage.setItem('cleanpsa_recent', JSON.stringify(list));
  showToast(`Saved ${name}`);
}

document.getElementById('saveBtn').addEventListener('click', () => {
  downloadFile(fileNameInput.value.trim() || 'index.html', editor.value);
});

document.getElementById('saveAsBtn').addEventListener('click', () => {
  const next = prompt('Save file as:', fileNameInput.value.trim() || 'index.html');
  if (next) { fileNameInput.value = next.trim(); downloadFile(fileNameInput.value, editor.value); }
});

document.getElementById('saveTxtBtn').addEventListener('click', () => {
  const orig = fileNameInput.value.trim() || 'code.txt';
  const aiName = orig.replace(/\.txt$/i, '').replace(/\./g, '_') + '.txt';
  const out = editor.value.startsWith('=== FILE:') ? editor.value : `=== FILE: ${orig} ===\n\n${editor.value}`;
  downloadFile(aiName, out);
});

document.getElementById('appendTxtBtn').addEventListener('click', async () => {
  try {
    const clip = await navigator.clipboard.readText();
    if (!clip) return showToast('Clipboard empty');
    const nextFile = prompt('Filename being bundled (e.g. style.css):', 'next_file.js');
    if (!nextFile) return;
    const block = `\n\n=== FILE: ${nextFile} ===\n\n${clip}`;
    editor.value = editor.value ? editor.value + block : `=== FILE: ${nextFile} ===\n\n${clip}`;
    fileNameInput.value = 'project_bundle.txt';
    updateMetrics(true);
    showToast(`Bundled ${nextFile}`);
  } catch { showToast('Allow clipboard permission'); }
});

document.getElementById('pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.value = editor.value.substring(0, s) + text + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = s + text.length;
    updateMetrics(true);
    showToast(`Pasted ${text.split(/\r\n|\r|\n/).length} lines`);
  } catch { showToast('Use keyboard paste'); }
});

document.getElementById('copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(editor.value); }
  catch { editor.select(); document.execCommand('copy'); }
  showToast('Copied all');
});

document.getElementById('undoBtn').addEventListener('click', () => {
  if (historyStep > 0) { editor.value = history[--historyStep]; updateMetrics(false); }
});

document.getElementById('redoBtn').addEventListener('click', () => {
  if (historyStep < history.length - 1) { editor.value = history[++historyStep]; updateMetrics(false); }
});

document.getElementById('newBtn').addEventListener('click', () => {
  if (editor.value && !confirm('Clear editor?')) return;
  editor.value = ''; fileNameInput.value = 'index.html'; updateMetrics(true);
});

const fileInput = document.getElementById('fileInput');
document.getElementById('openBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => { editor.value = ev.target.result; fileNameInput.value = file.name; updateMetrics(true); };
  r.readAsText(file); fileInput.value = '';
});

document.getElementById('searchToggleBtn').addEventListener('click', () => {
  document.getElementById('searchBar').classList.toggle('hidden');
});
document.getElementById('replaceOneBtn').addEventListener('click', () => {
  const f = document.getElementById('findInput').value, r = document.getElementById('replaceInput').value;
  if (f && editor.value.includes(f)) { editor.value = editor.value.replace(f, r); updateMetrics(true); showToast('Replaced 1'); }
});
document.getElementById('replaceAllBtn').addEventListener('click', () => {
  const f = document.getElementById('findInput').value, r = document.getElementById('replaceInput').value;
  if (f && editor.value.includes(f)) { editor.value = editor.value.split(f).join(r); updateMetrics(true); showToast('Replaced all'); }
});

const modal = document.getElementById('actionModal');
document.getElementById('menuToggleBtn').addEventListener('click', () => {
  const box = document.getElementById('recentList');
  const list = JSON.parse(localStorage.getItem('cleanpsa_recent') || '[]');
  box.innerHTML = list.length ? '' : '<small style="opacity:0.7">No exports yet</small>';
  list.forEach(item => {
    const b = document.createElement('button');
    b.textContent = `📄 ${item.name}`;
    b.onclick = () => { editor.value = item.content; fileNameInput.value = item.name; updateMetrics(true); modal.classList.add('hidden'); };
    box.appendChild(b);
  });
  modal.classList.remove('hidden');
});
document.getElementById('closeModalBtn').addEventListener('click', () => modal.classList.add('hidden'));
document.getElementById('wrapBtn').addEventListener('click', () => {
  isWrapped = !isWrapped; editor.classList.toggle('wrap-text', isWrapped); modal.classList.add('hidden');
});

window.addEventListener('DOMContentLoaded', () => {
  const draft = localStorage.getItem('cleanpsa_draft'), name = localStorage.getItem('cleanpsa_name');
  if (draft) { editor.value = draft; history = [draft]; }
  if (name) fileNameInput.value = name;
  updateMetrics(false);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});

// Receive shared code from Android Share Sheet (?title=...&text=...)
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const sharedText = params.get('text') || params.get('url');
  const sharedTitle = params.get('title');
  if (sharedText) {
    editor.value = sharedText;
    if (sharedTitle) fileNameInput.value = sharedTitle.trim();
    const lines = sharedText.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Shared: ${lines} ln`;
    updateMetrics(true);
    showToast(`Received ${lines} shared line${lines === 1 ? '' : 's'}`);
    window.history.replaceState({}, document.title, window.location.pathname);
  }
});

// Receive files opened via Android "Open with" menu
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async (launchParams) => {
    if (!launchParams.files || !launchParams.files.length) return;
    const file = await launchParams.files[0].getFile();
    editor.value = await file.text();
    fileNameInput.value = file.name;
    pasteInfoEl.textContent = `Opened ${file.name}`;
    updateMetrics(true);
    showToast(`Loaded ${file.name}`);
  });
}
