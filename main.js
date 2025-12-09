const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const chokidar = require('chokidar');
const axios = require('axios');
const FormData = require('form-data');
const Store = require('electron-store');

const store = new Store();
let mainWindow;
let watcher = null;

// Create main window
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        backgroundColor: '#0f172a',
        titleBarStyle: 'default',
        icon: path.join(__dirname, 'build/icon.png'),
    });

    mainWindow.loadFile('index.html');

    // Open DevTools in development
    // mainWindow.webContents.openDevTools();
}

// App lifecycle
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        if (watcher) {
            watcher.close();
        }
        app.quit();
    }
});

// Utility function to add log entry
function addLog(type, message, filename = '') {
    const timestamp = new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });

    const logEntry = {
        timestamp,
        type, // 'success', 'error', 'info'
        message,
        filename,
    };

    // Send to renderer
    if (mainWindow) {
        mainWindow.webContents.send('log-update', logEntry);
    }

    // Save to log file
    const logFile = path.join(app.getPath('userData'), 'upload-logs.json');
    try {
        let logs = [];
        if (fsSync.existsSync(logFile)) {
            const data = fsSync.readFileSync(logFile, 'utf-8');
            logs = JSON.parse(data);
        }
        logs.push(logEntry);
        // Keep only last 1000 logs
        if (logs.length > 1000) {
            logs = logs.slice(-1000);
        }
        fsSync.writeFileSync(logFile, JSON.stringify(logs, null, 2));
    } catch (error) {
        console.error('Error saving log:', error);
    }
}

// Upload file function
async function uploadFile(filePath) {
    const uploadUrl = store.get('uploadUrl');

    if (!uploadUrl) {
        throw new Error('上传URL未设置');
    }

    const filename = path.basename(filePath);

    try {
        const formData = new FormData();
        const fileStream = fsSync.createReadStream(filePath);
        formData.append('file', fileStream, filename);

        const response = await axios.post(uploadUrl, formData, {
            headers: {
                ...formData.getHeaders(),
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
        });

        if (response.status === 200 || response.status === 201) {
            return { success: true, data: response.data };
        } else {
            throw new Error(`上传失败: HTTP ${response.status}`);
        }
    } catch (error) {
        throw new Error(error.response?.data?.message || error.message || '上传失败');
    }
}

// Move file to uploaded folder
async function moveToUploaded(filePath) {
    const dir = path.dirname(filePath);
    const filename = path.basename(filePath);
    const uploadedDir = path.join(dir, 'uploaded');

    // Create uploaded directory if it doesn't exist
    await fs.mkdir(uploadedDir, { recursive: true });

    const destPath = path.join(uploadedDir, filename);

    // Handle duplicate filenames
    let finalDestPath = destPath;
    let counter = 1;
    while (fsSync.existsSync(finalDestPath)) {
        const ext = path.extname(filename);
        const base = path.basename(filename, ext);
        finalDestPath = path.join(uploadedDir, `${base}_${counter}${ext}`);
        counter++;
    }

    await fs.rename(filePath, finalDestPath);
    return finalDestPath;
}

// Process file (upload and move)
async function processFile(filePath) {
    const filename = path.basename(filePath);

    try {
        addLog('info', `开始上传: ${filename}`, filename);

        // Upload file
        await uploadFile(filePath);

        // Move to uploaded folder
        const movedPath = await moveToUploaded(filePath);

        addLog('success', `上传成功并移动到: ${path.basename(path.dirname(movedPath))}/${path.basename(movedPath)}`, filename);

        return { success: true };
    } catch (error) {
        addLog('error', `上传失败: ${error.message}`, filename);
        return { success: false, error: error.message };
    }
}

// Start watching folder
function startWatching(folderPath) {
    if (watcher) {
        watcher.close();
    }

    if (!folderPath) {
        return;
    }

    watcher = chokidar.watch(folderPath, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true,
        ignoreInitial: true,
        depth: 0, // only watch the specified folder, not subdirectories
        awaitWriteFinish: {
            stabilityThreshold: 2000,
            pollInterval: 100,
        },
    });

    watcher.on('add', async (filePath) => {
        // Ignore files in uploaded folder
        if (filePath.includes(path.sep + 'uploaded' + path.sep)) {
            return;
        }

        const filename = path.basename(filePath);
        addLog('info', `检测到新文件: ${filename}`, filename);

        await processFile(filePath);
    });

    watcher.on('error', (error) => {
        addLog('error', `监听错误: ${error.message}`);
    });

    addLog('info', `开始监听文件夹: ${folderPath}`);
}

// IPC Handlers
ipcMain.handle('get-settings', () => {
    return {
        watchFolder: store.get('watchFolder', ''),
        uploadUrl: store.get('uploadUrl', ''),
    };
});

ipcMain.handle('save-settings', (event, settings) => {
    store.set('watchFolder', settings.watchFolder);
    store.set('uploadUrl', settings.uploadUrl);

    // Restart watcher with new folder
    if (settings.watchFolder) {
        startWatching(settings.watchFolder);
    }

    addLog('info', '设置已保存');
    return { success: true };
});

ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],
    });

    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

ipcMain.handle('select-file', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [
            { name: 'Audio Files', extensions: ['wav', 'mp3', 'ogg', 'flac', 'm4a', 'aac'] },
            { name: 'All Files', extensions: ['*'] },
        ],
    });

    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

ipcMain.handle('upload-file', async (event, filePath) => {
    return await processFile(filePath);
});

ipcMain.handle('get-logs', () => {
    const logFile = path.join(app.getPath('userData'), 'upload-logs.json');
    try {
        if (fsSync.existsSync(logFile)) {
            const data = fsSync.readFileSync(logFile, 'utf-8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error reading logs:', error);
    }
    return [];
});

// Start watching on app start if folder is configured
app.on('ready', () => {
    setTimeout(() => {
        const watchFolder = store.get('watchFolder');
        if (watchFolder && fsSync.existsSync(watchFolder)) {
            startWatching(watchFolder);
        }
    }, 1000);
});
