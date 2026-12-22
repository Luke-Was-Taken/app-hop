const { app, BrowserWindow, ipcMain, dialog, shell, globalShortcut, Tray, Menu, nativeImage, screen  } = require('electron');
let mainWindow;
let tray = null;
let islandWindow = null;
let islandProcess = null;
let isQuitting = false;
function createTray() {
    const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');

    const icon = nativeImage.createFromPath(iconPath)
    .resize({ width: 24, height: 24});
    
    icon.setTemplateImage(true);

    tray = new Tray(icon);
    tray.setToolTip('App Hop');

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
            label: 'Hide App Hop',
            click: () => {
                if (mainWindow) {
                    mainWindow.hide();
                }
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
const { execFile, spawn } = require('child_process');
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
        islandStyle: 'default',

        logoStyle: 'both',
        textStyle: 'center',
        widthStyle: 'wide',
        heightStyle: 'slightlyTall',
        cornerStyle: 'default',
        islandSize: 'extraLarge',
        outlineThickness: 'off',
        islandShape: 'notch'
    },
    analytics: {
        totalKeyPresses: 0,
        keyCounts: {},
        pressedKeys: [],
        modifierCounts: {
            Control: 0,
            Shift: 0,
            Option: 0,
            Command: 0
        }
    }
};
const pressedKeys = new Set();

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
            appData.analytics.keyCounts ||= {};
            if (!['default', 'medium', 'large'].includes(appData.settings.islandStyle)) {
                appData.settings.islandStyle = 'default';
            }

            const oldModifiers = appData.analytics.modifierCounts || {};

            appData.analytics.modifierCounts = {
                Control: oldModifiers.COntrol ?? oldModifiers.Ctrl ?? 0,
                Shift: oldModifiers.Shift ?? 0,
                Option: oldModifiers.Option ?? oldModifiers.Alt ?? 0,
                Command: oldModifiers.Command ?? oldModifiers.Win ?? 0
            };
        }
    } catch (error) {
        console.error('Could not load App Hop data:', error);
    }
}

function saveData() {
    try {
        const tempPath = dataPath + '.tmp';

        fs.writeFileSync(
            tempPath,
            JSON.stringify(appData, null, 4),
            'utf8'
    );

        fs.renameSync(tempPath, dataPath);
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
        if (appData.settings.minimiseToTray && !isQuitting) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
}

app.on('before-quit', () => {
    isQuitting = true;
    stopNativeIsland();
    globalShortcut.unregisterAll();
});

function createIslandWindow() {
    const display = screen.getPrimaryDisplay();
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
    islandWindow.loadFile('island.html');

    islandWindow.on('closed', () => {
        islandWindow = null;
    });
}

function startNativeIsland() {
    if (islandProcess) return;

    const islandPath = app.isPackaged
    ? path.join(process.resourcesPath, 'AppHopIsland')
    : path.join(__dirname, 'AppHopIsland');

    islandProcess = spawn(islandPath, [dataPath], {
        stdio: 'inherit'
    });

    islandProcess.on('error', (error) => {
        console.error('Could not start native island:', error);
        islandProcess = null;
    });

    islandProcess.on('exit', () => {
        islandProcess = null;
        console.log('Native island stopper');
    });
}

function stopNativeIsland() {
    if (!islandProcess) return;

    islandProcess.kill();
    islandProcess = null;

    console.log('Native island stopped');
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

ipcMain.handle('get-show-island', () => {
    return appData.settings.showIsland;
});

ipcMain.handle('set-show-island', (event, enabled) => {
    if (typeof enabled !== 'boolean') return false;

    appData.settings.showIsland = enabled;

        if (enabled) {
            startNativeIsland();
        } else {
            stopNativeIsland();
    }

    saveData();
    return true;
});

ipcMain.handle('get-island-style', () => {
    return appData.settings.islandStyle;
});

ipcMain.handle('set-island-style', (event, style) => {
    if (!['default', 'medium', 'large'].includes(style)) return false;

    appData.settings.islandStyle = style;
    saveData();
    return true;
});

ipcMain.handle('get-island-appearance', () => {
    const {
        logoStyle,
        textStyle,
        widthStyle,
        heightStyle,
        cornerStyle,
        islandSize,
        outlineThickness,
        islandShape
    } = appData.settings;

    return {
        logoStyle,
        textStyle,
        widthStyle,
        heightStyle,
        cornerStyle,
        islandSize,
        outlineThickness,
        islandShape
    };
});

ipcMain.handle('set-island-appearance', (event, settings) => {
    if (!settings || typeof settings !== 'object') return false;

    const stringSettings = [
        'logoStyle',
        'textStyle',
        'widthStyle',
        'heightStyle',
        'cornerStyle',
        'islandSize',
        'outlineThickness',
        'islandShape'
    ];

    for (const key of stringSettings) {
        if (settings[key] !== undefined) {
            if (typeof settings[key] !== 'string') return false;
            appData.settings[key] = settings[key];
        }
    }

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
function getModifierName(code) {
    if (code.startsWith('Meta')) return 'Command';
    if (code.startsWith('Alt')) return 'Option';
    if (code.startsWith('Control')) return 'Control';
    if (code.startsWith('Shift')) return 'Shift';

return null;
}

function getAnalyticsKeyName(event) {
const specialKeys = {
    Space: 'Space',
    Enter: 'Return',
    Backspace: 'Delete',
    CapsLock: 'Caps Lock',
    Tab: 'Tab',
    Escape: 'Escape'
};

if (specialKeys[event.code]) {
    return specialKeys[event.code];
}

if (event.key === ' ') return 'Space';

if (event.key && event.key.length === 1) {
    return event.key.toUpperCase();
}

return event.key || event.code;
}

app.whenReady().then(() => {
    loadData();
    pressedKeys.clear();
    appData.analytics.pressedKeys = [];
    saveData();
    if (appData.settings.showIsland) {
        startNativeIsland();
    }

    appData.shortcuts.forEach(shortcut => {
        if (shortcut.enabled !== false) {
            const registered = registerGlobalShortcut(shortcut);

            if (!registered) {
                console.error('Could not restore shortcut:', shortcut.keys);
            }
        }
    });

    if (appData.settings.minimiseToTray) {
        createTray();
    }

    createWindow();
hook.on('keydown', (event) => {
    if (!event.code) return;
    if (event.code === 'CapsLock') console.log('CAPS DOWN');

    const wasPressed = pressedKeys.has(event.code);

    pressedKeys.add(event.code);

    if (!wasPressed) {
        appData.analytics.totalKeyPresses =
        (appData.analytics.totalKeyPresses || 0) + 1;

        const modifier = getModifierName(event.code);

        if (modifier) {
            appData.analytics.modifierCounts[modifier] =
            (appData.analytics.modifierCounts[modifier] || 0) + 1;
        } else {
            const keyName = getAnalyticsKeyName(event);

            appData.analytics.keyCounts[keyName] =
            (appData.analytics.keyCounts[keyName] || 0) + 1;
        }
    }

    appData.analytics.pressedKeys = [...pressedKeys];
    saveData();

    if (mainWindow) {
        mainWindow.webContents.send('physical-keydown', {
            code: event.code,
            key: event.key,
            metaKey: event.metaKey,
            altKey: event.altKey,
            ctrlKey: event.ctrlKey,
            shiftKey: event.shiftKey
        });
    }
});

hook.on('keyup', (event) => {
    if (!event.code) return;
    if (event.code === 'CapsLock') console.log('CAPS UP');
    pressedKeys.delete(event.code);

    appData.analytics.pressedKeys = [...pressedKeys];
    saveData();

    if (mainWindow) {
        mainWindow.webContents.send('physical-keyup', {
            code: event.code,
            key: event.key,
            metaKey: event.metaKey,
            altKey: event.altKey,
            ctrlKey: event.ctrlKey,
            shiftKey: event.shiftKey
        });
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