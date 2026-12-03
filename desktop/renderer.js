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

const keyboardRows = [
  ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'],
  ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter'],
  ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift'],
  ['Ctrl', 'Win', 'Alt', 'Space', 'Alt', 'Fn', 'Menu', 'Ctrl']
];

function renderKeyboard() {
    const keyboardDisplay = document.getElementById('keyboardDisplay');

    keyboardRows.forEach(row => {
        const rowElement = document.createElement('div');
        rowElement.classList.add('keyboard-row');

        row.forEach(key => {
            const button = document.createElement('button');
            button.textContent = key;
            button.classList.add('keyboard-key');
            button.dataset.key = key;

            if (['Backspace', 'Enter', 'Tab'].includes(key)) {
                button.classList.add('wide');
            }

            if(key === 'Space') {
                button.classList.add('space');
            }

            button.addEventListener('click', () => {
                button.classList.add('pressed');

                setTimeout(() => {
                    button.classList.remove('pressed');
                }, 150);
            });

            rowElement.appendChild(button);
        });

        keyboardDisplay.appendChild(rowElement);
    });
}

renderKeyboard();

function updatePhysicalKey(keyName, isPressed) {
    const aliases = {
        'Escape': 'Esc',
        'Return': 'Enter',
        'Space': 'Space',
        'Control': 'Ctrl;',
        'ControlRight': 'Ctrl',
        'CtrlRight': 'Ctrl',
        'AltRight': 'Alt',
        'ShiftRight': 'Shift',
        'Meta': 'Win',
        'MetaRight': 'Win',
        'Backquote': '`',
        'Minus': '-',
        'Equal': '=',
        'BracketLeft': '[',
        'BracketRight': ']',
        'Backslash': '\\',
        'Comma': ',',
        'Period': '.',
        'Quote': "'",
        'Semicolon': ';',
        'Slash': '/',
        'CapsLock': 'Caps',
        'Tab': 'Tab'
    };

    const key = aliases[keyName] || keyName;

    document.querySelectorAll('.keyboard-key').forEach(button => {
        if (button.dataset.key.toLowerCase() === key.toLowerCase()) {
            button.classList.toggle('pressed', isPressed);
        }
    });
}

window.appHop.onPhysicalKeyDown(keyName => {
    updatePhysicalKey(keyName, true);
});

window.appHop.onPhysicalKeyUp(keyName => {
    updatePhysicalKey(keyName, false);
});