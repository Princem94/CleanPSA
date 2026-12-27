const editor = document.getElementById('editor');
const lineNumbers = document.getElementById('lineNumbers');
const fileNameInput = document.getElementById('fileName');
const lineCountEl = document.getElementById('lineCount');
const wordCountEl = document.getElementById('wordCount');
const charCountEl = document.getElementById('charCount');
const pasteInfoEl = document.getElementById('pasteInfo');
const toast = document.getElementById('toast');
let currentFontSize = 14, isWrapped = false;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

function updateMetrics() {
  const text = editor.value;
  const totalLines = text.split('\n').length;
  lineNumbers.innerHTML = Array.from({ length: totalLines }, (_, i) => i + 1).join('<br>');
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  lineCountEl.textContent = `Lines: ${totalLines}`;
  wordCountEl.textContent = `Words: ${words}`;
  charCountEl.textContent = `Chars: ${text.length}`;
  localStorage.setItem('cleanpad_draft', text);
  localStorage.setItem('cleanpad_filename', fileNameInput.value);
}

editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });
editor.addEventListener('input', updateMetrics);

editor.addEventListener('paste', (e) => {
  const pasted = (e.clipboardData || window.clipboardData).getData('text');
  if (pasted) {
    const count = pasted.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Pasted: ${count} line${count === 1 ? '' : 's'}`;
    showToast(`Pasted ${count} line${count === 1 ? '' : 's'}`);
  }
});

editor.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.value = editor.value.substring(0, s) + '  ' + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = s + 2;
    updateMetrics();
  }
});
document.getElementById('newBtn').addEventListener('click', () => {
  if (editor.value && !confirm('Clear current text?')) return;
  editor.value = ''; fileNameInput.value = 'Untitled.txt';
  pasteInfoEl.textContent = 'New file'; updateMetrics();
});

const fileInput = document.getElementById('fileInput');
document.getElementById('openBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    editor.value = ev.target.result; fileNameInput.value = file.name;
    pasteInfoEl.textContent = `Opened ${file.name}`; updateMetrics();
  };
  reader.readAsText(file); fileInput.value = '';
});

document.getElementById('saveBtn').addEventListener('click', () => {
  const filename = fileNameInput.value.trim() || 'Untitled.txt';
  const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  URL.revokeObjectURL(a.href); showToast(`Saved ${filename}`);
});

document.getElementById('pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.value = editor.value.substring(0, s) + text + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = s + text.length;
    const count = text.split(/\r\n|\r|\n/).length;
    pasteInfoEl.textContent = `Pasted: ${count} line${count === 1 ? '' : 's'}`;
    showToast(`Pasted ${count} line${count === 1 ? '' : 's'}`); updateMetrics();
  } catch { showToast('Use keyboard paste'); }
});

document.getElementById('copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(editor.value); }
  catch { editor.select(); document.execCommand('copy'); }
  showToast('Copied all text');
});

const wrapBtn = document.getElementById('wrapBtn');
wrapBtn.addEventListener('click', () => {
  isWrapped = !isWrapped; editor.classList.toggle('wrap-text', isWrapped);
  wrapBtn.textContent = `↩️ Wrap: ${isWrapped ? 'On' : 'Off'}`;
});

document.getElementById('zoomInBtn').addEventListener('click', () => {
  if (currentFontSize < 26) {
    currentFontSize += 2;
    editor.style.fontSize = lineNumbers.style.fontSize = `${currentFontSize}px`;
  }
});

document.getElementById('zoomOutBtn').addEventListener('click', () => {
  if (currentFontSize > 10) {
    currentFontSize -= 2;
    editor.style.fontSize = lineNumbers.style.fontSize = `${currentFontSize}px`;
  }
});

document.getElementById('themeBtn').addEventListener('click', () => {
  const isLight = document.body.getAttribute('data-theme') === 'light';
  document.body.setAttribute('data-theme', isLight ? 'dark' : 'light');
});

window.addEventListener('DOMContentLoaded', () => {
  const draft = localStorage.getItem('cleanpad_draft');
  const name = localStorage.getItem('cleanpad_filename');
  if (draft) editor.value = draft;
  if (name) fileNameInput.value = name;
  updateMetrics();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
