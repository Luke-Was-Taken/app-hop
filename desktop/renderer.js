let shortcuts = [];
let selectedAppPath = null;
let actions = [];
let recordedKeys = null;
let isRecordingShortcut = false;
function renderActions() {
    const actionList = document.getElementById('actionList');
    actionList.innerHTML = '';

    actions.forEach((action, index) => {
        const item = document.createElement('p');
        item.textContent = `${index + 1}. ${action.type} - ${action.path}`;

        const upButton = document.createElement('button');
        upButton.textContent = '↑';

        upButton.addEventListener('click', () => {
            if (index === 0) return;

            [actions[index - 1], actions[index]] =
            [actions[index], actions[index - 1]];

            renderActions();
        });

        const downButton = document.createElement('button');
        downButton.textContent = '↓';

        downButton.addEventListener('click', () => {
            if (index === actions.length -1) return;

            [actions[index + 1], actions[index]] =
            [actions[index], actions[index + 1]];

            renderActions();
        });
        
        const removeButton = document.createElement('button');
        removeButton.textContent = 'Remove';

        removeButton.addEventListener('click', () => {
            actions.splice(index, 1);
            renderActions();
        });

        item.appendChild(upButton);
        item.appendChild(downButton);
        item.appendChild(removeButton);
        actionList.appendChild(item);
    });
}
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
document.getElementById('addActionBtn').addEventListener('click', () => {
    const actionType = document.getElementById('actionType').value;

    if(!selectedAppPath) {
        alert('Please select an app first.');
        return;
    }

    const action = {
        type: actionType,
        path: selectedAppPath
    };

    actions.push(action);

    renderActions();
});

document.getElementById('addShortcutBtn').addEventListener('click', async () => {
    const name = document.getElementById('shortcutName').value.trim();

    if (!name) {
        alert('Please enter a shortcut name.');
        return;
    }

    if (actions.length === 0) {
        alert('Please add at least one action');
        return;
    }
    if (!recordedKeys) {
        alert('Please add a keyboard shortcut first.');
        return;
    }
    const shortcut = {
        name: name,
        keys: recordedKeys,
        actions: [...actions]
    };

    const registered = await window.appHop.registerShortcut(shortcut);

    if(!registered) {
        alert('Could not register this keyboard shortcut. It might already be in use.')
        return;
    }

    shortcuts.push(shortcut);

    const shortcutList = document.getElementById('shortcutList');

    const button = document.createElement('button');
    button.textContent = `${shortcut.name} (${shortcut.keys || 'No key assigned'})`;

    button.addEventListener('click', () => {
        alert('Launching will be connected soon!');
    });

    shortcutList.appendChild(button);
    recordedKeys = null;
    document.getElementById('shortcutKeys').textContent = 'No keyboard shortcut assigned';
    actions = [];
    document.getElementById('actionList').innerHTML = '';
    document.getElementById('shortcutName').value = '';
    selectedAppPath = null;
    document.getElementById('selectedApp').textContent = 'No App Selected';
});

document.getElementById('recordShortcutBtn').addEventListener('click', () => {
    isRecordingShortcut = true;
    document.getElementById('shortcutKeys').textContent = 'Press your shortcut keys'
});

document.addEventListener('keydown', (event) => {
    if (!isRecordingShortcut) return;

    event.preventDefault();

    if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) {
        return;
    }

    const keys = [];

    if (event.ctrlKey) keys.push('Ctrl');
    if (event.altKey) keys.push('Alt');
    if (event.shiftKey) keys.push('Shift');

    keys.push(event.key.length === 1 ? event.key.toUpperCase() : event.key);

    recordedKeys = keys.join (' + ');

    document.getElementById('shortcutKeys').textContent = recordedKeys;
    isRecordingShortcut = false;
});

document.addEventListener('keyup', (event) => {
    if (!isRecordingShortcut) return;

    if (['Control', 'Alt', 'Shift'].includes(event.key)) {
        recordedKeys = event.key;
        document.getElementById('shortcutKeys').textContent = recordedKeys;
        isRecordingShortcut = false;
    }
});