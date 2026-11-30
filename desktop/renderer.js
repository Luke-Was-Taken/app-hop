let shortcuts = [];
let selectedAppPath = null;
function showPage(pageid) {
    const pages = document.querySelectorAll('main section');

    pages.forEach(page => {
        page.hidden = true;
    });

    document.getElementById(pageid).hidden = false;
}

document.getElementById('dashboardBtn').addEventListener('click', () => {
    showPage('dashboard');
});

document.getElementById('keyboardBtn').addEventListener('click', () => {
    showPage('keyboard');
});

document.getElementById('shortcutsBtn').addEventListener('click', () => {
    showPage('shortcuts');
});

document.getElementById('settingsBtn').addEventListener('click', () => {
    showPage('settings');
});

const selectAppBtn = document.getElementById('selectAppBtn');

selectAppBtn.addEventListener('click', async () => {
    
    const selectedApp = document.getElementById('selectedApp');

    try{
        selectedApp.textContent = 'Opening file picker...';

        const appPath = await window.appHop.selectApp();

        if (appPath) {
            selectedAppPath = appPath;
            selectedApp.textContent = appPath;
        } else {
            selectedApp.textContent = 'No application selected'
        }
    } catch (error) {
      console.error(error);
      selectedApp.textContent = 'Error: ' + error.message;
    }
});

const showRunningAppsBtn = document.getElementById('showRunningAppsBtn');
const runningAppsList = document.getElementById('runningAppsList')

showRunningAppsBtn.addEventListener('click', async () => {
    runningAppsList.textContent = 'Loading applications...';

    try{
        const apps = await window.appHop.getRunningApps();
        runningAppsList.innerHTML = '';

        if (apps.length === 0) {
            runningAppsList.textContent = 'No running apps found.';
            return;
        }
    
        apps.forEach(app => {
            const button = document.createElement('button');

            button.textContent = `${app.name} - ${app.windowTitle}`;

            button.addEventListener('click', () => {
                selectedAppPath = app.path;
                document.getElementById('selectedApp').textContent = app.path;
                runningAppsList.innerHTML = '';
            });
            runningAppsList.appendChild(button);
        });
        } catch (error) {
            console.error(error);
            runningAppsList.textContent = 'Error: ' + error.message;
        }
    });

document.getElementById('addShortcutBtn').addEventListener('click', () => {
    const name = document.getElementById('shortcutName').ariaValueMax.trim();

    if (!name) {
        alert('Please enter a shortcut name.');
        return;
    }

    if (!selectedAppPath) {
        alert('Please Select An Application First');
        return;
    }

    const shortcut = {
        name: name,
        path: selectedAppPath
    };

    shortcuts.push(shortcut);

    const shortcutList = document.getElementById('shortcuList');

    const button = document.createElement('button');
    button.textContent = shortcut.name;

    button.addEventListener('click', () => {
        alert('Launching will be connected soon!');
    });

    shortcutList.appendChild(button);

    document.getElementById('shortcutName').value = '';
    selectedAppPath = null;
    document.getElementById('selectedApp').textContent = 'No App Selected';
});