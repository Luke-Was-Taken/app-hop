const { app, BrowserWindow, ipcMain, dialog, shell, globalShortcut  } = require('electron');
let mainWindow;
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const hook = require('domkeys');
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
            Win: 0
        }
    }
};

function loadData() {
    try {
        if (fs.existsSync(dataPath)) {
            const savedData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

            appData = {
                ...appData,
                ...savedData,
                settings: {
                    ...appData.settings,
                    ...(savedData.settings || {})
                },
                analytics: {
                    ...appData.analytics,
                    ...(savedData.analytics || {})
                }
            };
        }
    } catch (error) {
        console.error('Could not load App Hop data:', error);
    }
}

function saveData() {
    try {
        fs.writeFileSync(dataPath, JSON.stringify(appData, null, 4), 'utf8');
    } catch (error) {
        console.error('Could not save App Hop data:', error);
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 850,
        title: 'App Hop',
        backgroundColor: '#1e1e1e',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
}

function registerGlobalShortcut(shortcut) {
    const accelerator = shortcut.keys
    .replace(/\s*\+\s*/g, '+')
    .replace(/\bOption\b/g, 'Alt');

return globalShortcut.register(accelerator, () => {
    shortcut.actions.forEach(action => {
        if (action.type === 'launch') {
            execFile('open', ['-a', action.path], error => {
                if (error) {
                    console.error('Could not launch app:', error);
                }
            });
        }

        if (action.type === 'minimise') {
            const appName = path.basename(path.resolve(action.path), '.app');

            execFile('osascript', [
                '-e',
                `tell application "System Events" to tell process "${appName}" to set value of attribute "AXMinimized" of every window to true`
            ], error => {
                if (error) {
                    console.error('Could not minimise app:', error);
                }
            });
        }

        if (action.type === 'close') {
            const appName = path.basename(path.resolve(action.path), '.app');

            execFile('/usr/bin/osascript', [
                '-e',
                `tell application "${appName}" to quit`
            ], error => {
                if (error) {
                    console.error('Could not close app:', error);
                }
            });
        }
    });
});
}

ipcMain.handle('register-shortcut', (event, shortcut) => {
    if (!shortcut || typeof shortcut.keys !== 'string' || !Array.isArray(shortcut.actions)) {
        return false;
    }

    const alreadyExists = appData.shortcuts.some(
        saved => saved.keys === shortcut.keys
    );

    if (alreadyExists) return false;

    if (shortcut.enabled !== false) {
        const registered = registerGlobalShortcut(shortcut);

        if (!registered) {
            console.error('Could not register shortcut:', shortcut.keys);
            return false;
        }
    }

    appData.shortcuts.push(shortcut);
    saveData();

    return true;
});

ipcMain.handle('set-shortcut-enabled', (event, shortcutKeys, enabled) => {
    const shortcut = appData.shortcuts.find(
        saved => saved.keys === shortcutKeys
    );

    if (!shortcut || typeof enabled !== 'boolean') return false;
    
    const accelerator = shortcut.keys
    .replace(/\s*\+\s*/g, '+')
    .replace(/\bOption\b/g, 'Alt');

if (enabled) {
    const registered = registerGlobalShortcut(shortcut);

    if (!registered) {
        console.error('Could not enable shortcut:', shortcut.keys);
        return false;
    }
} else {
    globalShortcut.unregister(accelerator);
}

shortcut.enabled = enabled;
saveData();

return true;
});

ipcMain.handle('select-app', async () => {
    const result = await dialog.showOpenDialog({
        title: 'Choose an Application',
        properties: ['openFile'],
        filters: [
            {
                name: 'Application',
                extensions: ['app']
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
    tell application "System Events"
    set appList to {}
    repeat with p in (every application process whose background only is false)
        try
            set appName to name of p
            set appPath to POSIX path of (file of p)
            set end of appList to appName & "|" & appPath
        end try
    end repeat
    return appList
end tell
`;

return new Promise((resolve) => {
    execFile('/usr/bin/osascript', ['-e', script], (error, stdout) => {
        if (error || !stdout.trim()) {
            resolve([]);
            return;
        }

        const apps = stdout.trim().split(', ').map(item => {
            const [name, appPath] = item.split('|');

            return {
                name,
                windowTitle: name,
                path: appPath
            };
        });

        resolve(apps.filter(app => app.name && app.path));
    });
});
});

ipcMain.handle('get-shortcuts', () => {
    return appData.shortcuts;
});

ipcMain.handle('delete-shortcut', (event, shortcutKeys) => {
    const shortcut = appData.shortcuts.find(
        saved => saved.keys === shortcutKeys
    );

    if (shortcut) {
        const accelerator = shortcut.keys
        .replace(/\s*\+\s*/g, '+')
        .replace(/\bOption\b/g, 'Alt');

    globalShortcut.unregister(accelerator);
    }
    const originalLength = appData.shortcuts.length;

    appData.shortcuts = appData.shortcuts.filter(
        shortcut => shortcut.keys !== shortcutKeys
    );

    if (appData.shortcuts.length === originalLength) {
        return false;
    }

    saveData();
    return true;
});

ipcMain.handle('delete-all-shortcuts', () => {
    globalShortcut.unregisterAll();
    appData.shortcuts = [];
    saveData();
    return true;
});

ipcMain.handle('get-start-with-windows', () => {
    return app.getLoginItemSettings().openAtLOgin;
});

ipcMain.handle('set-start-with-windows', (event, enabled) => {
    if (typeof enabled !== 'boolean') return false;

    app.setLoginItemSettings({
        openAtLogin: enabled
    });

    return app.getLoginItemSettings().openAtLogin;
});

ipcMain.handle('get-minimise-to-tray', () => {
    return appData.settings.minimiseToTray ?? false;
});

ipcMain.handle('set-minimise-to-tray', (event, enabled) => {
    if (typeof enabled !== 'boolean') return false;

    appData.settings.minimiseToTray = enabled;
    saveData();
    

    return true;
});

ipcMain.handle('get-theme', () => {
    return appData.settings.theme;
});

ipcMain.handle('set-theme', (event, theme) => {
    if (!['dark', 'light', 'system'].includes(theme)) return false;

    appData.settings.theme = theme;
    saveData();
    return true;
});

ipcMain.handle('get-accent', () => {
    return appData.settings.accent;
});

ipcMain.handle('set-accent', (event, accent) => {
    if (!['black', 'blue', 'purple', 'green', 'red'].includes(accent)) return false;

    appData.settings.accent = accent;
    saveData();
    return true;
});

ipcMain.handle('get-keyboard-analytics', () => {
    return appData.settings.keyboardAnalytics;
});

ipcMain.handle('set-keyboard-analytics', (event, enabled) => {
    if (typeof enabled !== 'boolean') return false;

    appData.settings.keyboardAnalytics = enabled;
    saveData();
    return true;
});

ipcMain.handle('get-analytics', () => {
    return appData.analytics;
});

ipcMain.handle('set-analytics', (event, analytics) => {
    if (!analytics || typeof analytics !== 'object') return false;

    appData.analytics = {
        ...appData.analytics,
        ...analytics
    };

    saveData();
    return true;
});

app.whenReady().then(() => {
    loadData();

    appData.shortcuts.forEach(shortcut => {
        if (shortcut.enabled !== false) {
            const registered = registerGlobalShortcut(shortcut);

            if (!registered) {
                console.error('Could not restore shortcut:', shortcut.keys);
            }
        }
    });

    createWindow();

hook.on('keydown', (event) => {
    const keyName = event.code;
    if (mainWindow && keyName) {
        mainWindow.webContents.send('physical-keydown', keyName);
    }
});

hook.on('keyup', (event) => {
    const keyName = event.code;

    if (mainWindow && keyName) {
        mainWindow.webContents.send('physical-keyup', keyName);
    }
});

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
});
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});