const { contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('appHop', {
    selectApp: () => ipcRenderer.invoke('select-app'),
    getRunningApps: () => ipcRenderer.invoke('get-running-apps'),
    registerShortcut: (shortcut) => ipcRenderer.invoke('register-shortcut', shortcut)
});