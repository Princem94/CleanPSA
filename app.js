const editor = document.getElementById('editor');
const lineNumbers = document.getElementById('lineNumbers');
const fileNameInput = document.getElementById('fileName');
const pasteInfoEl = document.getElementById('pasteInfo');
const toast = document.getElementById('toast');

let history = [''], historyStep = 0, isWrapped = false;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1100);
}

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
  const visibleLines = Math.min(lines, 2000);
  lineNumbers.innerHTML = Array.from({ length: visibleLines }, (_, i) => i + 1).join('<br>');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById('lineCount').textContent = `Ln: ${lines}`;
  document.getElementById('wordCount').textContent = `W: ${words}`;
  document.getElementById('charCount').textContent = `Ch: ${text.length}`;
  if (text.length < 1500000) {
    try {
      localStorage.setItem('cleanpsa_draft', text);
      localStorage.setItem('cleanpsa_name', fileNameInput.value);
    } catch {}
  }
  if (record && text.length < 500000 && history[historyStep] !== text) {
    history = history.slice(0, historyStep + 1);
    history.push(text);
    if (history.length > 30) history.shift(); else historyStep++;
  }
}

editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });
editor.addEventListener('input', () => updateMetrics(true));

async function bundleFileObjects(fileList, appendMode = false) {
  const files = Array.from(fileList);
  if (!files.length) return;
  if (files.length === 1 && !appendMode) {
    editor.value = await files[0].text();
    fileNameInput.value = files[0].name;
    pasteInfoEl.textContent = `Opened ${files[0].name}`;
    updateMetrics(true);
    return showToast(`Loaded ${files[0].name}`);
  }
  const chunks = [];
  for (const f of files) {
    const content = await f.text();
    chunks.push(`=== FILE: ${f.name} ===\n\n${content}`);
  }
  const combined = chunks.join('\n\n');
  editor.value = (appendMode && editor.value) ? `${editor.value}\n\n${combined}` : combined;
  fileNameInput.value = 'project_bundle.txt';
  pasteInfoEl.textContent = `Bundled ${files.length} files`;
  updateMetrics(true);
  showToast(`Bundled ${files.length} files into project_bundle.txt`);
}

async function downloadFile(name, content) {
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'Text File', accept: { 'text/plain': ['.txt', '.html', '.css', '.js', '.json'] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      showToast(`Saved ${handle.name}`);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
  if (content.length < 500000) {
    let list = JSON.parse(localStorage.getItem('cleanpsa_recent') || '[]');
    list = [{ name, content }, ...list.filter(x => x.name !== name)].slice(0, 5);
    try { localStorage.setItem('cleanpsa_recent', JSON.stringify(list)); } catch {}
  }
  showToast(`Saved ${name}`);
}

const fileInput = document.getElementById('fileInput');
let appendNextPick = false;

document.getElementById('openBtn').addEventListener('click', () => {
  appendNextPick = false;
  fileInput.click();
});

document.getElementById('appendTxtBtn').addEventListener('click', async () => {
  const pickFiles = confirm('OK = Pick multiple files from storage to bundle\nCancel = Append text from clipboard');
  if (pickFiles) {
    appendNextPick = Boolean(editor.value.trim());
    fileInput.click();
    return;
  }
  try {
    const clip = await navigator.clipboard.readText();
    if (!clip) return showToast('Clipboard empty');
    const nextFile = prompt('Filename being bundled (e.g. style.css):', 'next_file.js');
    if (!nextFile) return;
    const block = `=== FILE: ${nextFile} ===\n\n${clip}`;
    editor.value = editor.value ? `${editor.value}\n\n${block}` : block;
    fileNameInput.value = 'project_bundle.txt';
    updateMetrics(true);
    showToast(`Bundled ${nextFile}`);
  } catch { showToast('Allow clipboard permission'); }
});

fileInput.addEventListener('change', async (e) => {
  if (e.target.files.length) await bundleFileObjects(e.target.files, appendNextPick);
  fileInput.value = '';
});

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
  editor.value = ''; fileNameInput.value = 'index.html'; pasteInfoEl.textContent = 'Ready'; updateMetrics(true);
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

if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async (launchParams) => {
    if (!launchParams.files || !launchParams.files.length) return;
    const files = await Promise.all(launchParams.files.map(h => h.getFile()));
    await bundleFileObjects(files, Boolean(editor.value.trim()));
  });
}

window.addEventListener('DOMContentLoaded', () => {
  const draft = localStorage.getItem('cleanpsa_draft'), name = localStorage.getItem('cleanpsa_name');
  if (draft) { editor.value = draft; history = [draft]; }
  if (name) fileNameInput.value = name;
  updateMetrics(false);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});

// 1-Tap Native File Share (sends .txt directly to AI apps without saving to disk)
document.getElementById('shareFileBtn').addEventListener('click', async () => {
  const rawName = fileNameInput.value.trim() || 'project_bundle.txt';
  const txtName = rawName.endsWith('.txt') ? rawName : rawName.replace(/\./g, '_') + '.txt';
  const content = editor.value.startsWith('=== FILE:')
    ? editor.value
    : `=== FILE: ${rawName} ===\n\n${editor.value}`;

  const file = new File([content], txtName, { type: 'text/plain' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: txtName
      });
      showToast(`Shared ${txtName}`);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  // Fallback if device blocks file sharing
  downloadFile(txtName, content);
});

// 1-Tap Native File Share (sends .txt directly to AI apps without saving to disk)
document.getElementById('shareFileBtn').addEventListener('click', async () => {
  const rawName = fileNameInput.value.trim() || 'project_bundle.txt';
  const txtName = rawName.endsWith('.txt') ? rawName : rawName.replace(/\./g, '_') + '.txt';
  const content = editor.value.startsWith('=== FILE:')
    ? editor.value
    : `=== FILE: ${rawName} ===\n\n${editor.value}`;

  const file = new File([content], txtName, { type: 'text/plain' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: txtName
      });
      showToast(`Shared ${txtName}`);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  // Fallback if device blocks file sharing
  downloadFile(txtName, content);
});

// Desktop & External Keyboard Shortcuts (Ctrl / Cmd)
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return;

  const key = e.key.toLowerCase();
  if (key === 's' && e.shiftKey) {
    e.preventDefault();
    document.getElementById('saveTxtBtn').click();
  } else if (key === 's') {
    e.preventDefault();
    document.getElementById('saveBtn').click();
  } else if (key === 'f') {
    e.preventDefault();
    const bar = document.getElementById('searchBar');
    bar.classList.remove('hidden');
    document.getElementById('findInput').focus();
  } else if (key === 'o') {
    e.preventDefault();
    document.getElementById('openBtn').click();
  } else if (key === 'z' && e.shiftKey) {
    e.preventDefault();
    document.getElementById('redoBtn').click();
  } else if (key === 'z' && document.activeElement !== editor) {
    e.preventDefault();
    document.getElementById('undoBtn').click();
  } else if (key === 'y') {
    e.preventDefault();
    document.getElementById('redoBtn').click();
  }
});

// Insert 2 spaces when pressing Tab inside the editor
editor.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const s = editor.selectionStart, end = editor.selectionEnd;
    editor.value = editor.value.substring(0, s) + '  ' + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = s + 2;
    updateMetrics(true);
  }
});
