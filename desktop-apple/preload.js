const { contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('appHop', {
    getStartWithWindows: () => ipcRenderer.invoke('get-start-with-windows'),

    setStartWithWindows: (enabled) =>
        ipcRenderer.invoke('set-start-with-windows', enabled),
    getMinimiseToTray: () => ipcRenderer.invoke('get-minimise-to-tray'),

    setMinimiseToTray: (enabled) =>
        ipcRenderer.invoke('set-minimise-to-tray', enabled),
    selectApp: () => ipcRenderer.invoke('select-app'),
    getRunningApps: () => ipcRenderer.invoke('get-running-apps'),
    getShortcuts: () => ipcRenderer.invoke('get-shortcuts'),
    getTheme: () => ipcRenderer.invoke('get-theme'),
    setTheme: (theme) => ipcRenderer.invoke('set-theme', theme),
    getAccent: () => ipcRenderer.invoke('get-accent'),
    getShowIsland: () => ipcRenderer.invoke('get-show-island'),

    setShowIsland: (enabled) =>
        ipcRenderer.invoke('set-show-island', enabled),

    getIslandStyle: () => ipcRenderer.invoke('get-island-style'),
    getIslandAppearance: () =>
        ipcRenderer.invoke('get-island-appearance'),

    setIslandAppearance: (settings) =>
        ipcRenderer.invoke('set-island-appearance', settings),

    setIslandStyle: (style) =>
        ipcRenderer.invoke('set-island-style', style),
    setAccent: (accent) => ipcRenderer.invoke('set-accent', accent),
    getKeyboardAnalytics: () => ipcRenderer.invoke('get-keyboard-analytics'),
    setKeyboardAnalytics: (enabled) =>
        ipcRenderer.invoke('set-keyboard-analytics', enabled),
    getAnalytics: () => ipcRenderer.invoke('get-analytics'),
    setAnalytics: (analytics) => ipcRenderer.invoke('set-analytics', analytics),
    registerShortcut: (shortcut) => ipcRenderer.invoke('register-shortcut', shortcut),
    setShortcutEnabled: (keys, enabled) =>
        ipcRenderer.invoke('set-shortcut-enabled', keys, enabled),
    
    deleteShortcut: (keys) =>
        ipcRenderer.invoke('delete-shortcut', keys),
    
    deleteAllShortcuts: () =>
        ipcRenderer.invoke('delete-all-shortcuts'),
    onRestoredFromTray: (callback) => {
        ipcRenderer.on('restored-from-tray', () => callback());
    },

    onPhysicalKeyDown: (callback) => {
        ipcRenderer.on('physical-keydown', (event, keyData) => {
            callback(keyData);
        });
    },
    
    onPhysicalKeyUp: (callback) => {
        ipcRenderer.on('physical-keyup', (event, keyData) =>
            callback(keyData));
    }
});