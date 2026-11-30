const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { execFile } = require('child_process');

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

app.whenReady().then(() => {
    createWindow();
});

app.on('window-all-closed', () => {
    app.quit();
});