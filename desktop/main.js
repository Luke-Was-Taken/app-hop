const { app, BrowserWindow, ipcMain, dialog, globalShortcut, shell } = require('electron');
const { execFile } = require('child_process');
const { uIOhook, UiohookKey } = require('uiohook-napi');

function createWindow() {
    const window = new BrowserWindow({
width: 1100,
height: 700,
title: 'App Hop',
webPreferences: {
    preload: require('path').join(__dirname, 'preload.js'),
    nodeIntegration: false,
    contextIsolation: true
}
});
window.loadFile('index.html')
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
    const accelerator = shortcut.keys.split(' + ').join('+');

    try {
        console.log('Trying to register:', accelerator);
        const success = globalShortcut.register(accelerator, () => {
            console.log(`Shortcut triggered: ${shortcut.name}`);

            shortcut.actions.forEach(action => {
                console.log('Action received:', action);

                if (action.type === 'launch') {
                    shell.openPath(action.path).then(error => {
                        if(error) console.error('Launch failed:', error);
                    });
                }
            });
        });
        console.log('Registration succesful:', success);
        return success;
    } catch (error) {
        console.error('Shortcut creation error:', error);
        return false;
    }
});

app.whenReady().then(() => {
    createWindow();

    console.log('Keyboard key map:', UiohookKey);
    
    uIOhook.on('keydown', event => {
        console.log(
            'Key pressed:',
            event.keycode,
            UiohookKey[event.keycode]
        );
});

    uIOhook.start();
});
app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});
app.on('window-all-closed', () => {
    app.quit();
});