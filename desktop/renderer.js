let shortcuts = [];
let selectedAppPath = null;
let actions = [];
let recordedKeys = null;
let recordedKeysDisplay = null;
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

        function updateDashboard() {
            document.getElementById('totalShortcuts').textContent = shortcuts.length;

            document.getElementById('activeShortcuts').textContent =
            shortcuts.filter(shortcut => shortcut.enabled).length;

            document.getElementById('dashboardKeyPresses').textContent =
            totalKeyPresses;

            const uniqueApps = new Set(
                shortcuts.flatMap(shortcut =>
                    shortcut.actions.map(action => action.path)
                )
            );

            document.getElementById('appsConfigured').textContent =
            uniqueApps.size;
        }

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
        displayKeys: recordedKeysDisplay,
        actions: [...actions],
        enabled: true
    };

    const registered = await window.appHop.registerShortcut(shortcut);

    if(!registered) {
        alert('Could not register this keyboard shortcut. It might already be in use.')
        return;
    }

    shortcuts.push(shortcut);
    updateDashboard();

    const shortcutList = document.getElementById('shortcutList');

    const shortcutItem = document.createElement('div');

    const button = document.createElement('button');
    button.textContent = `${shortcut.name} (${shortcut.displayKeys})`;

    button.addEventListener('click', () => {
        alert('Launching will be connected soon!');
    });

    const toggleButton = document.createElement('button');
    toggleButton.textContent = 'On';

    toggleButton.addEventListener('click', async () => {
        const previousState = shortcut.enabled;
        shortcut.enabled = !shortcut.enabled;

        toggleButton.textContent = shortcut.enabled ? 'On' : 'Off';
        updateDashboard();

        const updated = await window.appHop.setShortcutEnabled(
        shortcut.keys,
        shortcut.enabled
    );

    if (!update) {
        shortcut.enabled = previousState;
        toggleButton.textContent = shortcut.enabled ? 'On' : 'Off';
        updateDashboard();
    }
    });

    shortcutItem.appendChild(button);
    shortcutItem.appendChild(toggleButton);
    shortcutList.appendChild(shortcutItem);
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

const shiftedSymbols = {
    '1': '!',
    '2': '@',
    '3': '#',
    '4': '$',
    '5': '%',
    '6': '^',
    '7': '&',
    '8': '*',
    '9': '(',
    '0': ')',
    '-': '_',
    '=': '+',
    '[': '{',
    ']': '}',
    '\\': '|',
    ';': ':',
    "'": '"',
    ',': '<',
    '.': '>',
    '/': '?',
    '`': '~',
};

const shiftedSymbolToBase = {
    '!': '1',
    '@': '2',
    '#': '3',
    '$': '4',
    '%': '5',
    '^': '6',
    '&': '7',
    '*': '8',
    '(': '9',
    ')': '0',
    '_': '-',
    '+': '=',
    '{': '[',
    '}': ']',
    '|': '\\',
    ':': ';',
    '"': "'",
    '<': ',',
    '>': '.',
    '?': '/',
    '~': '`',
};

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

    const baseKey = shiftedSymbolToBase[event.key] || event.key;

    const key = baseKey === ' '
    ? 'Space'
    : baseKey.length === 1
    ? baseKey.toUpperCase()
    : baseKey;

    keys.push(key);
    recordedKeys = keys.join(' + ');

    const displayKey = event.shiftKey && shiftedSymbols[baseKey]
    ? shiftedSymbols[baseKey]
    : baseKey === ' '
    ? 'Space'
    : baseKey.length === 1
    ? (event.shiftKey ? baseKey.toUpperCase() : baseKey.toLowerCase())
    : baseKey;

    const displayKeys = [...keys.slice(0, -1), displayKey];
    recordedKeysDisplay = displayKeys.join(' + ');

    document.getElementById('shortcutKeys').textContent = recordedKeysDisplay;
    isRecordingShortcut = false;
});

document.addEventListener('keyup', (event) => {
    if (!isRecordingShortcut) return;

    const modifierNames = {
        Control: 'Ctrl',
        Alt: 'Alt',
        Shift: 'Shift',
        Meta: 'Win'
    };

    if (!modifierNames[event.key]) return;

    recordedKeys = modifierNames[event.key];
    recordedKeysDisplay = recordedKeys;

    document.getElementById('shortcutKeys').textContent = recordedKeysDisplay
    isRecordingShortcut = false;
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
        'Control': 'Ctrl',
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
let totalKeyPresses = 0;

const keyCounts = {};

const modifierCounts = {
    Ctrl: 0,
    Shift: 0,
    Alt: 0,
    Win: 0,
};

const heldAnalyticsKeys = new Set();

function updateKeyboardAnalytics() {
    document.getElementById('totalKeyPresses').textContent = totalKeyPresses;
    const mostPressed = Object.entries(keyCounts)
    .sort((a, b) => b[1] - a[1])[0];

    document.getElementById('mostPressedKey').textContent =
    mostPressed ? `${mostPressed[0]} (${mostPressed[1]} times)` : 'None';

    const mostUsed = Object.entries(modifierCounts)
    .sort((a,b) => b[1] - a[1])[0];

    document.getElementById('mostUsedModifier').textContent =
    mostUsed && mostUsed[1] > 0
    ? `${mostUsed[0]} (${mostUsed[1]} times)`
    : 'None';
}

function updateDashboard() {
    document.getElementById('totalShortcuts').textContent =
    shortcuts.length;

    document.getElementById('activeShortcuts').textContent =
    shortcuts.filter(shortcut => shortcut.enabled).length;

    document.getElementById('dashboardKeyPresses').textContent =
    totalKeyPresses;

    const uniqueApps = new Set(
        shortcuts.flatMap(shortcut =>
            shortcut.actions.map(action => action.path)
        )
    );

    document.getElementById('appsConfigured').textContent =
    uniqueApps.size;
}

window.appHop.onPhysicalKeyDown(keyName => {

    if (!heldAnalyticsKeys.has(keyName)) {

        heldAnalyticsKeys.add(keyName);
        totalKeyPresses++;

        keyCounts[keyName] = (keyCounts[keyName] || 0) + 1;

        if (['Ctrl', 'Shift', 'Alt', 'Win'].includes(keyName)) {
            modifierCounts[keyName]++;
        }

        updateKeyboardAnalytics();
        updateDashboard();
    }

    updatePhysicalKey(keyName, true);
});

window.appHop.onPhysicalKeyUp(keyName => {

    updateDashboard();

    heldAnalyticsKeys.delete(keyName);

    updatePhysicalKey(keyName, false);
});