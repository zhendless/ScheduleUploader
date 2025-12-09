// DOM Elements
const settingsForm = document.getElementById('settings-form');
const watchFolderInput = document.getElementById('watch-folder');
const uploadUrlInput = document.getElementById('upload-url');
const selectFolderBtn = document.getElementById('select-folder-btn');
const selectFileBtn = document.getElementById('select-file-btn');
const uploadSelectedBtn = document.getElementById('upload-selected-btn');
const selectedFileInfo = document.getElementById('selected-file-info');
const selectedFilename = document.getElementById('selected-filename');
const selectedFilepath = document.getElementById('selected-filepath');
const logsContainer = document.getElementById('logs-container');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');

let selectedFile = null;

// Load settings on startup
async function loadSettings() {
    const settings = await window.electronAPI.getSettings();
    watchFolderInput.value = settings.watchFolder || '';
    uploadUrlInput.value = settings.uploadUrl || '';
    updateStatus(settings);
}

// Update status indicator
function updateStatus(settings) {
    if (settings.watchFolder && settings.uploadUrl) {
        statusDot.className = 'w-2 h-2 rounded-full bg-green-500 animate-pulse';
        statusText.textContent = '监听中';
    } else {
        statusDot.className = 'w-2 h-2 rounded-full bg-gray-500';
        statusText.textContent = '未配置';
    }
}

// Save settings
settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const settings = {
        watchFolder: watchFolderInput.value,
        uploadUrl: uploadUrlInput.value,
    };

    const result = await window.electronAPI.saveSettings(settings);

    if (result.success) {
        updateStatus(settings);
        showNotification('设置已保存', 'success');
    }
});

// Select folder
selectFolderBtn.addEventListener('click', async () => {
    const folderPath = await window.electronAPI.selectFolder();
    if (folderPath) {
        watchFolderInput.value = folderPath;
    }
});

// Select file for manual upload
selectFileBtn.addEventListener('click', async () => {
    const filePath = await window.electronAPI.selectFile();
    if (filePath) {
        selectedFile = filePath;
        const filename = filePath.split(/[\\/]/).pop();
        selectedFilename.textContent = filename;
        selectedFilepath.textContent = filePath;
        selectedFileInfo.classList.remove('hidden');
    }
});

// Upload selected file
uploadSelectedBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    uploadSelectedBtn.disabled = true;
    uploadSelectedBtn.textContent = '上传中...';

    const result = await window.electronAPI.uploadFile(selectedFile);

    uploadSelectedBtn.disabled = false;
    uploadSelectedBtn.textContent = '上传';

    if (result.success) {
        selectedFileInfo.classList.add('hidden');
        selectedFile = null;
        showNotification('文件上传成功', 'success');
    } else {
        showNotification(`上传失败: ${result.error}`, 'error');
    }
});

// Load logs
async function loadLogs() {
    const logs = await window.electronAPI.getLogs();
    renderLogs(logs);
}

// Render logs
function renderLogs(logs) {
    if (logs.length === 0) {
        logsContainer.innerHTML = `
      <div class="text-center text-gray-500 py-12">
        <svg class="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>
        <p>暂无日志记录</p>
      </div>
    `;
        return;
    }

    // Show most recent logs first
    const reversedLogs = [...logs].reverse();

    logsContainer.innerHTML = reversedLogs.map(log => {
        const statusClass = log.type === 'success' ? 'status-success' :
            log.type === 'error' ? 'status-error' : 'status-info';

        const icon = log.type === 'success' ?
            '<svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>' :
            log.type === 'error' ?
                '<svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>' :
                '<svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';

        return `
      <div class="log-item">
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-start gap-3 flex-1">
            ${icon}
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-200 break-words">${escapeHtml(log.message)}</p>
              ${log.filename ? `<p class="text-xs text-gray-400 mt-1">${escapeHtml(log.filename)}</p>` : ''}
            </div>
          </div>
          <div class="flex flex-col items-end gap-2 flex-shrink-0">
            <span class="${statusClass}">${log.type === 'success' ? '成功' : log.type === 'error' ? '失败' : '信息'}</span>
            <span class="text-xs text-gray-500 whitespace-nowrap">${log.timestamp}</span>
          </div>
        </div>
      </div>
    `;
    }).join('');
}

// Add new log entry
function addLogEntry(log) {
    const logs = Array.from(logsContainer.children);

    // Remove empty state if present
    if (logs.length === 1 && logs[0].querySelector('.text-center')) {
        logsContainer.innerHTML = '';
    }

    const statusClass = log.type === 'success' ? 'status-success' :
        log.type === 'error' ? 'status-error' : 'status-info';

    const icon = log.type === 'success' ?
        '<svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>' :
        log.type === 'error' ?
            '<svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>' :
            '<svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';

    const logElement = document.createElement('div');
    logElement.className = 'log-item';
    logElement.innerHTML = `
    <div class="flex items-start justify-between gap-4">
      <div class="flex items-start gap-3 flex-1">
        ${icon}
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium text-gray-200 break-words">${escapeHtml(log.message)}</p>
          ${log.filename ? `<p class="text-xs text-gray-400 mt-1">${escapeHtml(log.filename)}</p>` : ''}
        </div>
      </div>
      <div class="flex flex-col items-end gap-2 flex-shrink-0">
        <span class="${statusClass}">${log.type === 'success' ? '成功' : log.type === 'error' ? '失败' : '信息'}</span>
        <span class="text-xs text-gray-500 whitespace-nowrap">${log.timestamp}</span>
      </div>
    </div>
  `;

    // Add to top
    logsContainer.insertBefore(logElement, logsContainer.firstChild);

    // Keep only last 100 logs in DOM
    while (logsContainer.children.length > 100) {
        logsContainer.removeChild(logsContainer.lastChild);
    }
}

// Listen for log updates
window.electronAPI.onLogUpdate((log) => {
    addLogEntry(log);
});

// Show notification
function showNotification(message, type = 'info') {
    // You can implement a toast notification here
    console.log(`[${type}] ${message}`);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
loadSettings();
loadLogs();
