if (typeof browser === "undefined") {
  var browser = chrome;
}

function saveSettings() {
  const debugMode = document.getElementById('debugMode').checked;

  browser.storage.local.set({
    debugMode: debugMode
  }).then(() => {
    const status = document.getElementById('status');
    status.textContent = 'Settings saved!';
    setTimeout(() => { status.textContent = ''; }, 2000);
  });
}

function loadSettings() {
  browser.storage.local.get('debugMode').then((res) => {
    document.getElementById('debugMode').checked = res.debugMode || false;
  });
}

document.addEventListener('DOMContentLoaded', loadSettings);
document.getElementById('save').addEventListener('click', saveSettings);
