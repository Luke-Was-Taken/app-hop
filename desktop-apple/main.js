const { app, BrowserWindow, ipcMain, dialog, shell, globalShortcut, Tray, Menu, nativeImage, screen  } = require('electron');
let mainWindow;
let tray = null;
let islandWindow = null;
function createTray() {
    const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');

    const icon = nativeImage.createFromPath(iconPath);
    icon.setTemplateImage(true);

    tray = new Tray(icon);
    tray.setToolTip('App Hop');
    console.log('Tray created:', !!tray);
    console.log('Tray bounds:', tray.getBounds());

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Open App Hop',
            click: () => {
                if (!mainWindow) createWindow();

                mainWindow.show();
                mainWindow.focus();
            }
        },
        {
            label: 'Quit App Hop',
            click: () => {
                app.quit();
            }
        }
    ]);

    tray.on('click', () => {
        tray.popUpContextMenu(contextMenu);
    });
}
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
        keyboardAnalytics: true,
        showIsland: true,
        islandStyle: 'auto'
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
        show: true,
        backgroundColor: '#1e1e1e',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
    mainWindow.on('close', (event) => {
        if (appData.settings.minimiseToTray) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
}

function createIslandWindow() {
    const display = screen.getPrimaryDisplay();
    console.log('Display bounds:', display.bounds);
    console.log('Display work area;', display.workArea);
    const { x, y, width } = display.bounds;
    const islandWidth = 240;
    const islandHeight = 42;

    islandWindow = new BrowserWindow({
        width: islandWidth,
        height: islandHeight,
        x: Math.round(x + (width - islandWidth) / 2),
        y: y -10,
        frame:false,
        transparent: true,
        resizable: false,
        movable: false,
        minimizable: false,
        closable: false,
        focusable: false,
        skipTaskbar: true,
        hasShadow: false,
        alwaysOnTop: true,
        fullscreenable: false,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    islandWindow.setVisibleOnAllWorkspaces(true);
    islandWindow.setAlwaysOnTop(true, 'screen-saver');
    console.log('Island position:', islandWindow.getBounds());
    console.log('Display:', screen.getPrimaryDisplay().bounds);
    islandWindow.loadFile('island.html');

    islandWindow.on('closed', () => {
        islandWindow = null;
    });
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
    return app.getLoginItemSettings().openAtLogin;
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

    if (enabled) {
        if (!tray) createTray();
    } else {
        if (tray) {
            tray.destroy();
            tray = null;
        }
    }

    saveData();
    return true;
});

ipcMain.handle('set-show-island', (event, enabled) => {
    if (typeof enabled !== 'boolean') return false;

    appData.settings.showIsland = enabled;

    if (enabled) {
        if (!islandWindow) {
            createIslandWindow();
        }
    } else {
        if (islandWindow) {
            islandWindow.destroy();
            islandWindow = null;
        }
    }

    saveData();
    return true;
});

ipcMain.handle('get-island-style', () => {
    return appData.settings.islandStyle;
});

ipcMain.handle('set-island-style', (event, style) => {
    if (!['auto', 'notch', 'pill'].includes(style)) return false;

    appData.settings.islandStyle = style;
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
    if (appData.settings.showIsland) {
        createIslandWindow();
    }

    appData.shortcuts.forEach(shortcut => {
        if (shortcut.enabled !== false) {
            const registered = registerGlobalShortcut(shortcut);

            if (!registered) {
                console.error('Could not restore shortcut:', shortcut.keys);
            }
        }
    });

    createTray();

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