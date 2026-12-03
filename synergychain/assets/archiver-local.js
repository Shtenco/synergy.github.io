import { compressFile, decompressArchive } from './archiver-core.mjs';

const get = id => document.getElementById(id);
const tr = (key, source, params = {}) => {
  const fullKey = `archiver.runtime.${key}`;
  const value = window.SynergyPortalLanguage?.t?.(fullKey, params);
  return value && value !== fullKey ? value : source;
};
const MAX_BYTES = 100 * 1024 * 1024;
const status = get('archiver-server-status');
const fileCompress = get('file-compress');
const fileDecompress = get('file-decompress');
const btnCompress = get('btn-compress');
const btnDecompress = get('btn-decompress');
let compressSelection = null;
let decompressSelection = null;
let stats = { processed: 0, ratio: 0, saved: 0 };
const lastDownloads = { compress: null, decompress: null };

window.addEventListener('scroll', () => get('header')?.classList.toggle('scrolled', window.scrollY > 50), { passive: true });

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} ${tr('units.bytes', 'Б')}`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ${tr('units.kilobytes', 'КБ')}`;
  return `${(bytes / 1024 / 1024).toFixed(2)} ${tr('units.megabytes', 'МБ')}`;
}

function showStatus(title, message) {
  if (!status) return;
  const heading = document.createElement('strong');
  const text = document.createElement('span');
  heading.textContent = title;
  text.textContent = message;
  status.replaceChildren(heading, text);
}

function log(type, message, kind = '') {
  const logs = get(`logs-${type}`);
  if (!logs) return;
  const entry = document.createElement('div');
  entry.className = `log-entry ${kind}`;
  entry.textContent = message;
  logs.replaceChildren(entry);
}

function beginProgress(type) {
  get(`progress-${type}`)?.classList.add('show');
  get(`download-${type}`)?.classList.remove('show');
  const fill = get(`fill-${type}`);
  const percent = get(`percent-${type}`);
  if (fill) fill.style.width = '8%';
  if (percent) percent.textContent = tr('progress.running', 'В работе');
  log(type, tr('progress.preparing', 'Подготовка файла на этом устройстве…'), 'info');
}

function endProgress(type) {
  const fill = get(`fill-${type}`);
  const percent = get(`percent-${type}`);
  if (fill) fill.style.width = '100%';
  if (percent) percent.textContent = '100%';
  get(`download-${type}`)?.classList.add('show');
}

function download(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function offerDownload(type, blob, fileName) {
  lastDownloads[type] = { blob, fileName };
  const button = get(`btn-download-${type}`);
  if (button) {
    button.onclick = () => download(lastDownloads[type].blob, lastDownloads[type].fileName);
  }
}

function saveStats(file, archive) {
  stats.processed += 1;
  stats.ratio = Math.max(stats.ratio, archive.ratio || 0);
  stats.saved += Math.max(0, archive.originalBytes - archive.archiveBytes);
  get('stat-files').textContent = String(stats.processed);
  get('stat-ratio').textContent = `${stats.ratio.toFixed(1)}x`;
  get('stat-saved').textContent = formatSize(stats.saved);
  if (archive.archiveBytes >= file.size) log('compress', tr('compress.notSmaller', 'Этот формат не уменьшил файл: архив получился больше оригинала.'), 'info');
}

function selected(file, type) {
  if (!file) return;
  const prefix = type === 'compress' ? 'compress' : 'decompress';
  get(`name-${prefix}`).textContent = file.name;
  get(`size-${prefix}`).textContent = formatSize(file.size);
  get(`info-${prefix}`).classList.add('show');
  if (type === 'compress') {
    compressSelection = file;
    btnCompress.disabled = false;
  } else {
    decompressSelection = file;
    btnDecompress.disabled = false;
  }
}

function setupUpload(zoneId, input, type) {
  const zone = get(zoneId);
  zone.addEventListener('click', event => {
    if (event.target !== input) input.click();
  });
  zone.addEventListener('dragover', event => {
    event.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', event => {
    event.preventDefault();
    zone.classList.remove('dragover');
    selected(event.dataTransfer.files?.[0], type);
  });
  input.addEventListener('change', () => selected(input.files?.[0], type));
}

if (typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') {
  showStatus(tr('status.ready', 'Архиватор готов'), tr('status.readyDetail', 'Файлы обрабатываются в браузере и не отправляются на сервер. Поддерживается GZIP до 100 МБ.'));
  setupUpload('zone-compress', fileCompress, 'compress');
  setupUpload('zone-decompress', fileDecompress, 'decompress');

  btnCompress.addEventListener('click', async () => {
    if (!compressSelection) return;
    btnCompress.disabled = true;
    beginProgress('compress');
    try {
      const archive = await compressFile(compressSelection, { maxBytes: MAX_BYTES });
      offerDownload('compress', archive.blob, archive.fileName);
      download(archive.blob, archive.fileName);
      saveStats(compressSelection, archive);
      endProgress('compress');
      log('compress', tr('compress.done', `Готово: ${archive.fileName} · ${formatSize(archive.archiveBytes)} · SHA-256 сохранён в архиве.`, {fileName: archive.fileName, size: formatSize(archive.archiveBytes)}), 'success');
    } catch (error) {
      log('compress', error.message || tr('compress.failed', 'Не удалось сжать файл.'), 'error');
    } finally {
      btnCompress.disabled = false;
    }
  });

  btnDecompress.addEventListener('click', async () => {
    if (!decompressSelection) return;
    btnDecompress.disabled = true;
    beginProgress('decompress');
    try {
      const result = await decompressArchive(decompressSelection, { maxBytes: MAX_BYTES });
      offerDownload('decompress', result.blob, result.fileName);
      download(result.blob, result.fileName);
      endProgress('decompress');
      log('decompress', tr('decompress.done', `Файл восстановлен: ${result.fileName}. Проверка SHA-256 пройдена.`, {fileName: result.fileName}), 'success');
    } catch (error) {
      log('decompress', error.message || tr('decompress.failed', 'Не удалось восстановить файл.'), 'error');
    } finally {
      btnDecompress.disabled = false;
    }
  });
} else {
  showStatus(tr('status.unsupportedBrowser', 'Обновите браузер'), tr('status.unsupportedBrowserDetail', 'Для сжатия и восстановления нужен современный браузер с поддержкой GZIP.'));
  btnCompress.disabled = true;
  btnDecompress.disabled = true;
  fileCompress.disabled = true;
  fileDecompress.disabled = true;
}
