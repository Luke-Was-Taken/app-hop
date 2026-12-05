const { app, BrowserWindow, ipcMain, dialog, globalShortcut, shell } = require('electron');
const { execFile } = require('child_process');
const { uIOhook, UiohookKey } = require('uiohook-napi');
const { windowManager } = require('node-window-manager');
const koffi = require('koffi');
const user32 = koffi.load('user32.dll');
const postMessage = user32.func('bool __stdcall PostMessageW(uintptr_t hWnd, uint32_t Msg, uintptr_t wParam, intptr_t lParam)');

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

function setTaskbarButton(action, windowHandle) {
    const script = `
    Add-Type @'
    using System;
    using System.Runtime.InteropServices;
    
    [ComImport]
    [Guid("56FDF344-FD6D-11d0-958A-006097C9A090")]
    class TaskbarList {}
    
    [ComImport]
    [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    [Guid("56FDF342-FD6D-11d0-958A-006097C9A090")]
    interface ITaskbarList {
    void HrInit();
    void AddTab(IntPtr hwnd);
    void DeleteTab(IntPtr hwnd);
    void ActivateTab(IntPtr hwnd);
    void SetActiveAlt(IntPtr hwnd);
    }
    
    public class TaskbarControl {
    public static void SetButton(IntPtr hwnd, bool show) {
    ITaskbarList taskbar = (ITaskbarList)new TaskbarList();
    taskbar.HrInit();
    
    if (show) {
    taskbar.AddTab(hwnd);
   } else {
        taskbar.DeleteTab(hwnd);
    }
    }
}
'@

[TaskbarControl]::SetButton([IntPtr]${windowHandle}, ${action === 'show' ? '$true' : '$false'})
`;

execFile(
    'powershell.exe',
    ['-NoProfile', '-Command', script],
    { windowsHide: true },
    error => {
        if (error) console.error('Taskbar control failed', error);
    }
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

function createWindow() {

    mainWindow = new BrowserWindow({
width: 1100,
height: 700,
title: 'App Hop',
webPreferences: {
    preload: require('path').join(__dirname, 'preload.js'),
    nodeIntegration: false,
    contextIsolation: true
}
});
mainWindow.loadFile('index.html')
}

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
ipcMain.handle('register-shortcut', (event, shortcut) => {
    try {
        const keys = shortcut.keys
        .split(' + ')
        .map(key => normalizeKeyName(key))
        .sort()
        .join(' + ');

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
    return true;
})

app.whenReady().then(() => {
    createWindow();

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
app.on('window-all-closed', () => {
    app.quit();
});