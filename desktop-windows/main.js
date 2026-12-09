const { app, BrowserWindow, ipcMain, dialog, globalShortcut, shell, Tray, Menu } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { uIOhook, UiohookKey } = require('uiohook-napi');
const { windowManager } = require('node-window-manager');
const koffi = require('koffi');
const user32 = koffi.load('user32.dll');
const postMessage = user32.func('bool __stdcall PostMessageW(uintptr_t hWnd, uint32_t Msg, uintptr_t wParam, intptr_t lParam)');
const showWindow = user32.func('bool __stdcall ShowWindow(intptr_t hWnd, int nCmdShow)');
const getWindowLongPtr = user32.func('intptr_t __stdcall GetWindowLongPtrW(intptr_t hwn, int nIndex)');
const setWindowLongPtr = user32.func('intptr_t __stdcall SetWindowLongPtrW(intptr_t hwnd, int nIndex, intptr_t dwNewLong)');
const setWindowPos = user32.func('bool __stdcall SetWindowPos(intptr_t hWnd, intptr_t hWndInsertAfter, int X, int Y, int cx, int cy, uint32_t uFlags)');

function getKeyName(keycode) {
    if (keycode === 3653) return 'Pause';

    return Object.keys(UiohookKey).find(
        name => UiohookKey[name] === keycode
    );
}

function normalizeKeyName(keyName) {
    const aliases = {
        'Control': 'Ctrl',
        'ControlRight': 'Ctrl',
        'CtrlRight': 'Ctrl',
        'AltRight': 'Alt',
        'ShiftRight': 'Shift',
        'Meta': 'Win',
        'MetaRight': 'Win'
    };

    return aliases[keyName] || keyName;
}

const pressedKeys = new Set();
const savedShortcuts = new Map();
const triggeredShortcuts = new Set();

const dataPath = path.join(app.getPath('userData'), 'app-hop-data.json');
let appData = {
    shortcuts: [],
    settings: {
        startWithWindows: true,
        theme: 'dark',
        accent: 'black',
        keyboardAnalytics: true
    },
    analytics: {
        totalKeyPresses: 0,
        keyCounts: {},
        modifierCounts: {
            Ctrl: 0,
            Shift: 0,
            Alt: 0,
            Win: 0,
        }
    }
};

function loadData() {
    try {
        if (fs.existsSync(dataPath)) {
            const fileData = fs.readFileSync(dataPath, 'utf8');
            const parsedData = JSON.parse(fileData);

            if (Array.isArray(parsedData.shortcuts)) {
                appData.shortcuts = parsedData.shortcuts;
            }

            if (parsedData.settings && typeof parsedData.settings === 'object') {
                appData.settings = {
                    ...appData.settings,
                    ...parsedData.settings
                };
            }
            if (parsedData.analytics && typeof parsedData.analytics === 'object') {
                appData.analytics = {
                    ...appData.analytics,
                    ...parsedData.analytics,
                    keyCounts: parsedData.analytics.keyCounts || {},
                    modifierCounts: {
                        ...appData.analytics.modifierCounts,
                        ...(parsedData.analytics.modifierCounts || {})
                    }
                };
            }
        }
    } catch (error) {
        console.error('Could not load App Hop data:', error);
    }

    savedShortcuts.clear();

    for (const shortcut of appData.shortcuts) {
        if (shortcut && typeof shortcut.keys === 'string') {
            const keys = shortcut.keys
            .split(' + ')
            .map(key => normalizeKeyName(key))
            .sort()
            .join(' + ');

            savedShortcuts.set(keys, shortcut);
        }
    }
}

function saveData() {
    try {
        appData.shortcuts = Array.from(savedShortcuts.values());

        fs.writeFileSync(
            dataPath,
            JSON.stringify(appData, null, 4),
            'utf8'
        );
    } catch (error) {
        console.error('Could not save App Hop data:', error);
    }
}

function setTaskbarButton(action, windowHandle) {
    const GWL_EXSTYLE = -20;
    const WS_EX_TOOLWINDOW = 0x00000080;
    const WS_EX_APPWINDOW = 0x00040000;

    const SWP_NOSIZE = 0x0001;
    const SWP_NOMOVE = 0x0002;
    const SWP_NOZORDER = 0x0004;
    const SWP_FRAMECHANGED = 0x0020;

    let style = getWindowLongPtr(windowHandle, GWL_EXSTYLE);

    if (action === 'hide') {
        style = (style | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW;
    } else if (action === 'show') {
        style = (style & ~WS_EX_TOOLWINDOW) | WS_EX_APPWINDOW;
    } else {
        return;
    }

    setWindowLongPtr(windowHandle, GWL_EXSTYLE, style);

    setWindowPos(
        windowHandle,
        0,
        0,
        0,
        0,
        0,
        SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_FRAMECHANGED
    );
}

function controlAppWindow(action) {
    if (['minimise', 'hide', 'show'].includes(action.type)) {
        const targetPath = action.path.toLowerCase();

        const matchingWindows = windowManager.getWindows().filter(
            window => 
                window.path &&
                window.path.toLowerCase() === targetPath &&
                window.getTitle().trim() !== '' &&
                !['Default IME', 'MSCTFIME UI'].includes(window.getTitle().trim())
        );

        matchingWindows.forEach(window => {
           if (action.type === 'minimise') {
            window.minimize();
           } else if (action.type === 'hide') {
            setTaskbarButton('hide', window.id);
           } else if (action.type === 'show') {
            setTaskbarButton('show', window.id);
           }
        });

        return;
    }

    if (action.type === 'close') {
        const targetPath = action.path.toLowerCase();

        const matchingWindows = windowManager.getWindows().filter(
            window =>
                window.path &&
            window.path.toLowerCase() === targetPath &&
            window.getTitle().trim() !== '' &&
            !['Default IME', 'MSCTFIME UI'].includes(window.getTitle().trim())
        );

        matchingWindows.forEach(window => {
            postMessage(window.id, 0x0010, 0, 0);
        });

        return;
    }
}

let mainWindow;
let tray = null;
let isQuitting = false;
let minimiseToTray = false;

Menu.setApplicationMenu(null);

function createWindow() {
    
    mainWindow = new BrowserWindow({
        width: 1100,
        height: 700,
        title: 'App Hop',
        icon: require('path').join(__dirname, 'assets', 'icon.ico'),
        webPreferences: {
            preload: require('path').join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
    mainWindow.on('minimize', (event) => {
    if (minimiseToTray) {
        event.preventDefault();
        mainWindow.hide();
    }
});
}

function restoreFromTray() {
    minimiseToTray = false;

    if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();

        mainWindow.webContents.send('restored-from-tray');
    }
}

function createTray() {
    const iconPath = require('path').join(__dirname, 'assets', 'icon.ico');

    tray = new Tray(iconPath);

    tray.setToolTip('App Hop')

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Open App Hop',
            click: () => {
                restoreFromTray();
            }
        },
        {
            type: 'separator'
        },
        {
            label: 'Quit App Hop',
            click: () => {
                isQuitting = true;
                app.quit();
            }
        }
    ]);

    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
        restoreFromTray();
    });
}

ipcMain.handle('get-start-with-windows', () => {
    return app.getLoginItemSettings({
        path: process.execPath,
        args: [app.getAppPath(), '--start-minimized']
    }).openAtLogin;
});

ipcMain.handle('set-start-with-windows', (event , enabled) => {
    console.log('Startup handler called. Enabled:', enabled);

    app.setLoginItemSettings({
        openAtLogin: enabled,
        path: process.execPath,
        args: [app.getAppPath(), '--start-minimized']
    });

    const settings = app.getLoginItemSettings({
        path: process.execPath,
        args: [app.getAppPath(), '--start-minimized']
    });

    console.log('Windows startup settings:', settings);

    return settings.openAtLogin;
});

ipcMain.handle('get-minimise-to-tray', () => {
    return minimiseToTray;
});

ipcMain.handle('set-minimise-to-tray', (event, enabled) => {
    minimiseToTray = enabled;

    if (enabled && mainWindow) {
        setTimeout(() => {
            mainWindow.hide();
        }, 100);
    }

    return minimiseToTray;
});

ipcMain.handle('select-app', async () => {
    const result = await dialog.showOpenDialog({
        title: 'Select an application',
        properties: ['openFile'],
        filters: [
            {
                name: 'windows Applications',
                extensions: ['exe', 'lnk', 'bat', 'cmd']
            },
            {
                name: 'All Files',
                extensions: ['*']
            }
        ]
    });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }

    return result.filePaths[0];
});

ipcMain.handle('get-running-apps', async () => {
    const script = `
    Get-Process | ForEach-Object {
    try {
    if ($_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -and $_.Path) {
    [PSCustomObject]@{
    name = $_.ProcessName
    windowTitle= $_.MainWindowTitle
    path = $_.Path
    }
}
} catch {}
} | ConvertTo-Json -Compress
    `;

return new Promise((resolve, reject) => {
    execFile(
    'powershell.exe',
    ['-NoProfile', '-Command', script],
    {windowsHide: true},
    (error, stdout) => {
        if (error) {
        reject(error);
        return;
}
        if (!stdout.trim()) {
        resolve([]);
        return;
    }
        try {
        const apps = JSON.parse(stdout);
        resolve(Array.isArray(apps) ? apps : [apps]);
        } catch (error) {
         reject(error);
        }
           }
        );
    });
});

ipcMain.handle('get-shortcuts', () => {
    return Array.from(savedShortcuts.values());
});

ipcMain.handle('delete-shortcut', (event, shortcutKeys) => {
    const keys = shortcutKeys
    .split(' + ')
    .map(key => normalizeKeyName(key))
    .sort()
    .join(' + ');

if (!savedShortcuts.has(keys)) {
    return false;
}

savedShortcuts.delete(keys);
saveData();

return true;
});

ipcMain.handle('delete-all-shortcuts', () => {
    savedShortcuts.clear();
    saveData();

    return true;
});

ipcMain.handle('get-theme', () => {
    return appData.settings.theme;
});

ipcMain.handle('set-theme', (event, theme) => {
    if (!['dark', 'light', 'system'].includes(theme)) {
        return false;
    }

    appData.settings.theme = theme;
    saveData();

    return true;
});

ipcMain.handle('get-accent', () => {
    return appData.settings.accent;
});

ipcMain.handle('set-accent', (event, accent) => {
    if (!['black', 'blue', 'purple', 'green', 'red'].includes(accent)) {
        return false;
    }

    appData.settings.accent = accent;
    saveData();

    return true;
});

ipcMain.handle('get-keyboard-analytics', () => {
    return appData.settings.keyboardAnalytics;
});

ipcMain.handle('set-keyboard-analytics', (event, enabled) => {
    if (typeof enabled !== 'boolean') {
        return false;
    }

    appData.settings.keyboardAnalytics = enabled;
    saveData();

    return true;
});

ipcMain.handle('get-analytics', () => {
    return appData.analytics;
});

ipcMain.handle('set-analytics', (event, analytics) => {
    if (!analytics || typeof analytics !== 'object') {
        return false;
    }

    appData.analytics = {
        totalKeyPresses: Math.max(0, Number(analytics.totalKeyPresses) || 0),
        keyCounts: analytics.keyCounts || {},
        modifierCounts: {
            Ctrl: Number(analytics.modifierCounts?.Ctrl) || 0,
            Shift: Number(analytics.modifierCounts?.Shift) || 0,
            Alt: Number(analytics.modifierCounts?.Alt) || 0,
            Win: Number(analytics.modifierCounts?.Win) || 0
        }
    };

    saveData();
    return true;
});

ipcMain.handle('register-shortcut', (event, shortcut) => {
    console.log('Received shortcut:', shortcut);
    try {
        const keys = shortcut.keys
        .split(' + ')
        .map(key => normalizeKeyName(key))
        .sort()
        .join(' + ');

        console.log('Shortcut keys:', keys);
        console.log('Already registered:', savedShortcuts.has(keys));
        console.log('Existing shortcuts:', [...savedShortcuts.keys()]);

        if (savedShortcuts.has(keys)) {
            return false;
        }
        savedShortcuts.set(keys, shortcut);

        return true;
    } catch (error) {
        console.error('Shortcut saving error:', error);
        return false;
    }
});

ipcMain.handle('set-shortcut-enabled', (event, shortcutKeys, enabled) => {
    const keys = shortcutKeys
    .split(' + ')
    .map(key => normalizeKeyName(key))
    .sort()
    .join(' + ');

    const shortcut = savedShortcuts.get(keys);

    if (!shortcut) return false;

    shortcut.enabled = enabled;
    saveData();

    return true;
})

app.whenReady().then(() => {
    loadData();
    createWindow();
    createTray();

    uIOhook.on('keydown', event => {
        
        try {
            const keyName = normalizeKeyName(getKeyName(event.keycode));
            
            if (!keyName) return;

            pressedKeys.add(keyName);
            mainWindow?.webContents.send('physical-keydown', keyName);
            const keys = [...pressedKeys].sort().join(' + ');
            const shortcut = savedShortcuts.get(keys);

            if (shortcut && shortcut.enabled !== false && ! triggeredShortcuts.has(keys)) {
                triggeredShortcuts.add(keys);

                shortcut.actions.forEach(action => {
                    if (action.type === 'launch') {
                        shell.openPath(action.path).then(error => {
                            if (error) console.error('Launch failed:', error);
                        });
                    } else {
                        controlAppWindow(action);
                    }
                });
            }
        } catch (error) {
            console.error('Keyboard error:', error);
        }
    });

    uIOhook.on('keyup', event => {
        try {
            const keyName = normalizeKeyName(getKeyName(event.keycode));

            if (keyName) {
                mainWindow?.webContents.send('physical-keyup', keyName);
                pressedKeys.delete(keyName);

                if (pressedKeys.size === 0) {
                    triggeredShortcuts.clear();
                }
            }
        } catch (error) {
            console.error('Keyboard error:', error);
        }
    });

    uIOhook.start();
});
app.on('before-quit', () => {
    uIOhook.stop();
    globalShortcut.unregisterAll();
});