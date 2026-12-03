const { contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('appHop', {
    selectApp: () => ipcRenderer.invoke('select-app'),
    getRunningApps: () => ipcRenderer.invoke('get-running-apps'),
    registerShortcut: (shortcut) => ipcRenderer.invoke('register-shortcut', shortcut),
    onPhysicalKeyDown: (callback) => {
        ipcRenderer.on('physical-keydown', (event, keyName) => callback(keyName));
    },
    onPhysicalKeyUp: (callback) => {
        ipcRenderer.on('physical-keyup', (event, keyName) => callback(keyName));
    }
});