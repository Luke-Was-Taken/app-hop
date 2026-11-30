const { contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('appHop', {
    selectApp: () => ipcRenderer.invoke('select-app')
});