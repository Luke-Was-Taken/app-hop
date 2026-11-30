const { app, BrowserWindow } = require('electron');

function createWindow() {
    const window = new BrowserWindow({
width: 1100,
height: 700,
title: 'App Hop',
webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
}
});
window.loadFile('index.html')
}

app.whenReady().then(() => {
    createWindow();
});

app.on('window-all-closed', () => {
    app.quit();
});