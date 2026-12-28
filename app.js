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

function saveHistory(val) {
  if (history[historyStep] === val) return;
  history = history.slice(0, historyStep + 1);
  history.push(val);
  if (history.length > 40) history.shift();
  else historyStep++;
}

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
  if (record) saveHistory(text);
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

document.getElementById('undoBtn').addEventListener('click', () => {
  if (historyStep > 0) {
    historyStep--;
    editor.value = history[historyStep];
    updateMetrics(false);
  }
});

document.getElementById('redoBtn').addEventListener('click', () => {
  if (historyStep < history.length - 1) {
    historyStep++;
    editor.value = history[historyStep];
    updateMetrics(false);
  }
});
function toAiTxtName(raw) {
  const clean = (raw.trim() || 'code_file').replace(/\.txt$/i, '');
  return clean.replace(/\./g, '_') + '.txt';
}

function downloadFile(name, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  saveRecent(name, content);
  showToast(`Saved ${name}`);
}

// 1-Tap Save as .txt for Google AI Notebooks (e.g. app.js -> app_js.txt)
document.getElementById('saveTxtBtn').addEventListener('click', () => {
  const origName = fileNameInput.value.trim() || 'code.txt';
  const aiName = toAiTxtName(origName);
  const header = `=== FILE: ${origName} ===\n\n`;
  downloadFile(aiName, editor.value.startsWith('=== FILE:') ? editor.value : header + editor.value);
});

// Bundle multiple Acode files into 1 .txt file for AI context
document.getElementById('appendTxtBtn').addEventListener('click', async () => {
  try {
    const clip = await navigator.clipboard.readText();
    if (!clip) return showToast('Clipboard empty');
    const nextFile = prompt('Name of file being appended (e.g. style.css):', 'next_file.js');
    if (!nextFile) return;
    const block = `\n\n=== FILE: ${nextFile} ===\n\n${clip}`;
    editor.value = (editor.value ? editor.value + block : `=== FILE: ${nextFile} ===\n\n${clip}`);
    fileNameInput.value = 'project_bundle.txt';
    const lines = clip.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Bundled +${lines} ln`;
    showToast(`Added ${nextFile} (${lines} lines)`);
    updateMetrics(true);
  } catch { showToast('Allow clipboard permission'); }
});

document.getElementById('pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.value = editor.value.substring(0, s) + text + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = s + text.length;
    const count = text.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Pasted: ${count} ln`;
    showToast(`Pasted ${count} line${count === 1 ? '' : 's'}`);
    updateMetrics(true);
  } catch { showToast('Use keyboard paste'); }
});

document.getElementById('copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(editor.value); }
  catch { editor.select(); document.execCommand('copy'); }
  showToast('Copied all');
});

// Search & Replace
document.getElementById('searchToggleBtn').addEventListener('click', () => {
  document.getElementById('searchBar').classList.toggle('hidden');
});

document.getElementById('replaceOneBtn').addEventListener('click', () => {
  const f = document.getElementById('findInput').value;
  const r = document.getElementById('replaceInput').value;
  if (f && editor.value.includes(f)) {
    editor.value = editor.value.replace(f, r);
    updateMetrics(true);
    showToast('Replaced 1 match');
  }
});

document.getElementById('replaceAllBtn').addEventListener('click', () => {
  const f = document.getElementById('findInput').value;
  const r = document.getElementById('replaceInput').value;
  if (f && editor.value.includes(f)) {
    editor.value = editor.value.split(f).join(r);
    updateMetrics(true);
    showToast('Replaced all matches');
  }
});
const modal = document.getElementById('actionModal');
document.getElementById('menuToggleBtn').addEventListener('click', () => {
  renderRecent();
  modal.classList.remove('hidden');
});
document.getElementById('closeModalBtn').addEventListener('click', () => modal.classList.add('hidden'));

document.getElementById('newBtn').addEventListener('click', () => {
  if (editor.value && !confirm('Clear editor?')) return;
  editor.value = ''; fileNameInput.value = 'index.html';
  pasteInfoEl.textContent = 'Ready'; updateMetrics(true);
  modal.classList.add('hidden');
});

const fileInput = document.getElementById('fileInput');
document.getElementById('openBtn').addEventListener('click', () => { modal.classList.add('hidden'); fileInput.click(); });
fileInput.addEventListener('change', (e) => {
  const file = e.target.files;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    editor.value = ev.target.result; fileNameInput.value = file.name;
    pasteInfoEl.textContent = `Opened ${file.name}`; updateMetrics(true);
  };
  reader.readAsText(file); fileInput.value = '';
});

document.getElementById('saveExactBtn').addEventListener('click', () => {
  downloadFile(fileNameInput.value.trim() || 'Untitled.txt', editor.value);
  modal.classList.add('hidden');
});

document.getElementById('wrapBtn').addEventListener('click', () => {
  isWrapped = !isWrapped; editor.classList.toggle('wrap-text', isWrapped);
  modal.classList.add('hidden');
});

document.getElementById('themeBtn').addEventListener('click', () => {
  const isLight = document.body.getAttribute('data-theme') === 'light';
  document.body.setAttribute('data-theme', isLight ? 'dark' : 'light');
  modal.classList.add('hidden');
});

function saveRecent(name, content) {
  let list = JSON.parse(localStorage.getItem('cleanpsa_recent') || '[]');
  list = [{ name, content }, ...list.filter(x => x.name !== name)].slice(0, 5);
  localStorage.setItem('cleanpsa_recent', JSON.stringify(list));
}

function renderRecent() {
  const container = document.getElementById('recentList');
  const list = JSON.parse(localStorage.getItem('cleanpsa_recent') || '[]');
  container.innerHTML = list.length ? '' : '<small style="opacity:0.7">No exports yet</small>';
  list.forEach(item => {
    const btn = document.createElement('button');
    btn.textContent = `📄 ${item.name}`;
    btn.onclick = () => {
      editor.value = item.content; fileNameInput.value = item.name;
      updateMetrics(true); modal.classList.add('hidden');
    };
    container.appendChild(btn);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  const draft = localStorage.getItem('cleanpsa_draft');
  const name = localStorage.getItem('cleanpsa_name');
  if (draft) { editor.value = draft; history = [draft]; }
  if (name) fileNameInput.value = name;
  updateMetrics(false);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});

// Save & Save As handlers
document.getElementById('saveBtn').addEventListener('click', () => {
  downloadFile(fileNameInput.value.trim() || 'index.html', editor.value);
});

document.getElementById('saveAsBtn').addEventListener('click', () => {
  const newName = prompt('Save file as:', fileNameInput.value.trim() || 'index.html');
  if (!newName) return;
  fileNameInput.value = newName.trim();
  downloadFile(fileNameInput.value, editor.value);
});

// Auto-reload page when new Service Worker activates
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
}

// Receive files opened via Android "Open with" menu
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async (launchParams) => {
    if (!launchParams.files || !launchParams.files.length) return;
    const handle = launchParams.files[0];
    const file = await handle.getFile();
    editor.value = await file.text();
    fileNameInput.value = file.name;
    pasteInfoEl.textContent = `Opened ${file.name}`;
    updateMetrics(true);
    showToast(`Loaded ${file.name}`);
  });
}

// Restore saved theme & bind header theme button
const savedTheme = localStorage.getItem('cleanpsa_theme') || 'dark';
document.body.setAttribute('data-theme', savedTheme);

document.getElementById('themeBtn').onclick = () => {
  const next = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.body.setAttribute('data-theme', next);
  localStorage.setItem('cleanpsa_theme', next);
  showToast(`${next === 'light' ? 'Light' : 'Dark'} theme`);
};
