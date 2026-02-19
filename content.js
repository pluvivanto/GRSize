const GITHUB_API_URL = 'https://api.github.com/repos';

// --- UTILS ---

async function logDebug(...args) {
  const { debugMode } = await browser.storage.local.get('debugMode');
  if (debugMode) console.log('GRSize: [DEBUG]', ...args);
}

function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// --- STORAGE ---

async function getCachedData(key) {
  const data = await browser.storage.local.get(key);
  const entry = data[key];
  if (!entry) return null;

  var duration = 60 * 60 * 1000;
  if (entry.isPrivate) { duration *= 24 };
  const isExpired = Date.now() - entry.timestamp >= duration;
  const hasData = entry.isPrivate || (
    entry.historyBytes !== undefined &&
    entry.sourceBytes !== undefined &&
    entry.fileCount !== undefined
  );

  if (!isExpired && hasData) {
    logDebug(`Cache hit for ${key}`);
    return entry;
  }
  return null;
}

async function setCachedData(key, payload) {
  await browser.storage.local.set({
    [key]: { ...payload, timestamp: Date.now() }
  });
}

// --- API ---

async function fetchSourceData(owner, repo, branch) {
  try {
    logDebug(`Fetching recursive tree for ${branch}...`);
    const res = await fetch(`${GITHUB_API_URL}/${owner}/${repo}/git/trees/${branch}?recursive=1`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.truncated) return null;

    const blobs = data.tree.filter(i => i.type === 'blob');
    return {
      totalBytes: blobs.reduce((s, i) => s + (i.size || 0), 0),
      fileCount: blobs.length
    };
  } catch { return null; }
}

async function fetchAllSizes(owner, repo) {
  const cacheKey = `data_${owner}_${repo}`;
  const cached = await getCachedData(cacheKey);
  if (cached) return cached;

  try {
    logDebug(`Fetching repo info: ${owner}/${repo}`);
    const res = await fetch(`${GITHUB_API_URL}/${owner}/${repo}`);

    if (res.status === 403) {
      const reset = res.headers.get('X-RateLimit-Reset');
      console.error(`GRSize: [ERROR] Rate Limit exceeded. Resets at ${new Date(reset * 1000).toLocaleTimeString()}.`);
      return null;
    }

    if (res.status === 404) {
      await setCachedData(cacheKey, { isPrivate: true });
      return null;
    }

    if (!res.ok) throw new Error(`API failure: ${res.status}`);

    const repoData = await res.json();
    const historyBytes = repoData.size * 1024;
    const sourceData = await fetchSourceData(owner, repo, repoData.default_branch);

    const payload = {
      historyBytes,
      sourceBytes: sourceData?.totalBytes ?? null,
      fileCount: sourceData?.fileCount ?? null,
      isPrivate: false
    };

    await setCachedData(cacheKey, payload);
    return payload;
  } catch (err) {
    console.error('GRSize: [ERROR]', err.message);
    return null;
  }
}

// --- DOM ---

function generateHTML(data) {
  const totalBytes = data.historyBytes + (data.sourceBytes || 0);
  const iconUrl = browser.runtime.getURL('icon_32.png');

  return `
    <div class="mt-3 d-flex flex-items-center color-fg-default">
      <img src="${iconUrl}" width="16" height="16" class="mr-2" alt="">
      <span class="text-bold mr-1">${formatSize(totalBytes)}</span>
      <span title="Calculated as (History + Source). Expect a 10-20% increase on disk.">est. total size</span>
    </div>
    <div class="color-fg-muted" style="margin-left: 24px; font-size: 12px; line-height: 1.4;">
      <div class="mt-2" title="Compressed repository history (i.e. .git folder)">
        <span class="text-bold">${formatSize(data.historyBytes)}</span> history
      </div>
      ${data.sourceBytes ? `
        <div class="mt-1" title="Uncompressed size of the current source code files">
          <span class="text-bold">${formatSize(data.sourceBytes)}</span> source
        </div>
        <div class="mt-1">
          <span class="text-bold">${data.fileCount.toLocaleString()}</span> files
        </div>
      ` : ''}
    </div>
  `;
}

function injectSize(data) {
  if (document.getElementById('github-repo-size-info')) return;

  const sidebar = document.querySelector('.Layout-sidebar');
  const aboutSection = Array.from(sidebar?.querySelectorAll('.BorderGrid-row') || [])
    .find(row => row.querySelector('h2')?.textContent.trim() === 'About');

  if (!aboutSection) return;

  const container = aboutSection.querySelector('.BorderGrid-cell');
  const sizeDiv = document.createElement('div');
  sizeDiv.id = 'github-repo-size-info';

  const html = generateHTML(data);
  const nodes = new DOMParser().parseFromString(html, 'text/html').body.childNodes;

  container.appendChild(sizeDiv);
  Array.from(nodes).forEach(node => sizeDiv.appendChild(node));
}

// --- MAIN ---

let lastPath = '';

async function run() {
  const path = window.location.pathname;
  if (path === lastPath) return;

  const parts = path.split('/').filter(p => p);
  if (parts.length !== 2) return;

  const [owner, repo] = parts;
  const reserved = ['settings', 'pulls', 'issues', 'marketplace', 'explore', 'notifications', 'orgs', 'search'];
  if (reserved.includes(owner)) return;

  lastPath = path;
  const data = await fetchAllSizes(owner, repo);
  if (data && !data.isPrivate) injectSize(data);
}

document.addEventListener('turbo:load', run);
new MutationObserver(() => {
  if (document.querySelector('.Layout-sidebar') && !document.getElementById('github-repo-size-info')) run();
}).observe(document.documentElement, { childList: true, subtree: true });

run();
