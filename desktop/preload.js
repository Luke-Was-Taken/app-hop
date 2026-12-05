const { contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('appHop', {
    selectApp: () => ipcRenderer.invoke('select-app'),
    getRunningApps: () => ipcRenderer.invoke('get-running-apps'),
    registerShortcut: (shortcut) => ipcRenderer.invoke('register-shortcut', shortcut),
    setShortcutEnabled: (keys, enabled) =>
        ipcRenderer.invoke('set-shortcut-enabled', keys, enabled),
    onPhysicalKeyDown: (callback) => {
        ipcRenderer.on('physical-keydown', (event, keyName) => callback(keyName));
    },
    onPhysicalKeyUp: (callback) => {
        ipcRenderer.on('physical-keyup', (event, keyName) => callback(keyName));
    }
});