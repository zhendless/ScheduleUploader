const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Settings
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

    // File operations
    selectFolder: () => ipcRenderer.invoke('select-folder'),
    selectFile: () => ipcRenderer.invoke('select-file'),
    uploadFile: (filePath) => ipcRenderer.invoke('upload-file', filePath),

    // Logs
    getLogs: () => ipcRenderer.invoke('get-logs'),
    onLogUpdate: (callback) => {
        ipcRenderer.on('log-update', (event, log) => callback(log));
    },
});
