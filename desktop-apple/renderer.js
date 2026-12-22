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

async function loadSavedShortcuts() {
    try {
        shortcuts = await window.appHop.getShortcuts();

        const shortcutList = document.getElementById('shortcutList');

        shortcutList.innerHTML ='';

        shortcuts.forEach(shortcut => {
            renderShortcut(shortcut);
        });

        renderSettingsShortcuts();
        updateDashboard();

    } catch (error) {
    }
}

document.getElementById('deleteAllShortcutsBtn').addEventListener('click', async () => {
    if (shortcuts.length === 0) {
        alert('There are no shortcuts to delete.');
        return;
    }

    const confirmed = confirm(
        'Are you sure you want to delete ALL shortcuts? This cannot be undone.'
    );

    if (!confirmed) return;

    const deleted = await window.appHop.deleteAllShortcuts();

    if (deleted) {
        shortcuts = [];

        document.getElementById('shortcutList').innerHTML = '';
        document.getElementById('settingsShortcutList').innerHTML = '';

        updateDashboard();

        alert('All shortcuts have been deleted.');
    }
});

loadSavedShortcuts();

function renderSettingsShortcuts() {
    const settingsShortcutList = document.getElementById('settingsShortcutList');

    settingsShortcutList.innerHTML = '';

    shortcuts.forEach(shortcut => {
        const shortcutItem = document.createElement('div');

        const shortcutName = document.createElement('span');
        shortcutName.textContent = `${shortcut.name} (${shortcut.displayKeys})`;

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Delete';

        deleteButton.addEventListener('click', async () => {
            const confirmed = confirm(
                `Are you sure you want to delete "${shortcut.name}"?`
            );

            if (!confirmed) return;

            const deleted = await window.appHop.deleteShortcut(shortcut.keys);

            if (deleted) {
                shortcuts = shortcuts.filter(
                    item => item.keys !== shortcut.keys
                );

                document.getElementById('shortcutList').innerHTML = '';

                shortcuts.forEach(item => {
                    renderShortcut(item);
                });

                renderSettingsShortcuts();
                updateDashboard();
            }
        });

        shortcutItem.appendChild(shortcutName);
        shortcutItem.appendChild(deleteButton);

        settingsShortcutList.appendChild(shortcutItem);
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
function renderShortcut(shortcut) {
    const shortcutList = document.getElementById('shortcutList');

    const shortcutItem = document.createElement('div');

    const button = document.createElement('button');
    button.textContent = `${shortcut.name} (${shortcut.displayKeys})`;

    const toggleButton = document.createElement('button');
    toggleButton.textContent = shortcut.enabled ? 'On' : 'Off';

    toggleButton.addEventListener('click', async () => {
        const previousState = shortcut.enabled;
        shortcut.enabled = !shortcut.enabled;

        toggleButton.textContent = shortcut.enabled ? 'On' : 'Off';
        updateDashboard();

        const updated = await window.appHop.setShortcutEnabled(
            shortcut.keys,
            shortcut.enabled
        );

        if (!updated) {
            shortcut.enabled = previousState;
            toggleButton.textContent = shortcut.enabled ? 'On' : 'Off';
            updateDashboard();
        }
    });

    shortcutItem.appendChild(button);
    shortcutItem.appendChild(toggleButton);
    shortcutList.appendChild(shortcutItem);
}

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

    renderShortcut(shortcut);
    renderSettingsShortcuts();

    recordedKeys = null;
    document.getElementById('shortcutKeys').textContent = 'No keyboard shortcut assigned';
    actions = [];
    document.getElementById('actionList').innerHTML = '';
    document.getElementById('shortcutName').value = '';
    selectedAppPath = null;
    document.getElementById('selectedApp').textContent = 'No App Selected';
});

document.getElementById('recordShortcutBtn').addEventListener('click', () => {
    pressedShortcutKeys.clear();

    recordedKeys = null;
    recordedKeysDisplay = null;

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

const pressedShortcutKeys = new Set();

document.addEventListener('keydown', (event) => {
    if (!isRecordingShortcut) return;

    event.preventDefault();
    event.stopPropagation();

    const modifierMap = {
        Control: 'Control',
        Alt: 'Option',
        Shift: 'Shift',
        Meta: 'Command'
    };

    const key = modifierMap[event.key] || (
        event.key === ' ' ? 'Space' : event.key
    );

    pressedShortcutKeys.add(key);

    const order = ['Control', 'Option', 'Shift', 'Command'];

    const modifiers = order.filter(key => pressedShortcutKeys.has(key));

    const normalKeys = [...pressedShortcutKeys].filter(
        key => !order.includes(key)
    );

    const displayKeys = [...modifiers, ...normalKeys];

    recordedKeys = displayKeys.join(' + ');
    recordedKeysDisplay = recordedKeys;

    document.getElementById('shortcutKeys').textContent =
    recordedKeysDisplay;
});

document.addEventListener('keyup', (event) => {
    if (!isRecordingShortcut) return;

    event.preventDefault();
    event.stopPropagation();

    const modifierKeys = ['Control', 'Alt', 'Shift', 'Meta'];

    if (modifierKeys.includes(event.key)) return;

    isRecordingShortcut = false;
});

const keyboardRows = [
  ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Touch ID'],
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Delete'],
  ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  ['Caps Lock', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Return'],
  ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift'],
  ['Fn', 'Control', 'Option', 'Command', 'Space', 'Command', 'Option'],
  ['←', '↓', '↑', '→']
];

function renderKeyboard() {
    const keyboardDisplay = document.getElementById('keyboardDisplay');

    keyboardRows.forEach((row, rowIndex) => {
        const rowElement = document.createElement('div');
        rowElement.classList.add('keyboard-row');
        rowElement.classList.add(`keyboard-row-${rowIndex}`);

        row.forEach(key => {
            const button = document.createElement('button');
            const functionIcons = {
                F1: '☼−',
                F2: '☼+',
                F3: '▦',
                F4: '⌕',
                F5: '🎙',
                F6: '☾',
                F7: '◀◀',
                F8: '▶Ⅱ',
                F9: '▶▶',
                F10: '◖',
                F11: '−',
                F12: '+',
            };

            button.classList.add('keyboard-key');
            button.dataset.key = key;
            button.textContent = key;

            if (rowIndex === 0) {
                button.classList.add('function-key');
            }

            if (key === 'Touch ID') {
                button.classList.add('touch-id');
            }

            if (['Delete', 'Tab', 'Caps Lock', 'Return'].includes(key)) {
                button.classList.add('wide');
            }

            if (key === 'Shift') {
                button.classList.add('shift-key');
            }

            if (key === 'Esc') {
                button.classList.add('escape-key');
            }

            if (['←', '↓', '↑', '→'].includes(key)) {
                button.classList.add('arrow-key');
            }

            if (['Fn', 'Control', 'Option', 'Command'].includes(key)) {
                button.classList.add('modifier-key');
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

        if (rowIndex === 6) {
            rowElement.classList.add('arrow-cluster');

            const bottomRow = keyboardDisplay.querySelector('.keyboard-row-5');
            bottomRow.appendChild(rowElement);
        } else {
            keyboardDisplay.appendChild(rowElement);
        }
    });
}

renderKeyboard();

function updatePhysicalKey(keyName, isPressed) {
    const aliases = {
        Escape: 'Esc',
        Backspace: 'Delete',
        CapsLock: 'Caps Lock',
        Enter: 'Return',
        Space: 'Space',
        Tab: 'Tab',

        ShiftLeft: 'Shift',
        ShiftRight: 'Shift',
        ControlLeft: 'Control',
        ControlRight: 'Control',
        AltLeft: 'Option',
        AltRight: 'Option',
        MetaLeft: 'Command',
        MetaRight: 'Command',
        Fn: 'Fn',

        ArrowLeft: '←',
        ArrowRight: '→',
        ArrowUp: '↑',
        ArrowDown: '↓',

        Backquote: '`',
        Minus: '-',
        Equal: '=',
        BracketLeft: '[',
        BracketRight: ']',
        Backslash: '\\',
        Semicolon: ';',
        Quote: "'",
        Comma: ',',
        Period: '.',
        Slash: '/',
    };

    let key = aliases[keyName];

    if (!key) {
        if (keyName.startsWith('Key')) {
            key = keyName.slice(3);
        } else if (keyName.startsWith('Digit')) {
            key = keyName.slice(5);
        } else {
            key = keyName;
        }
    }

const buttons = [...document.querySelectorAll('.keyboard-key')]
.filter(button => button.dataset.key === key);

if (buttons.length > 0) {
    buttons.forEach(button => {
        if (keyName === 'CapsLock') {
            button.classList.add('pressed');

            clearTimeout(button.capsLockFlashTimer);
            button.capsLockFlashTimer = setTimeout(() => {
                button.classList.remove('pressed');
            }, 180);

            return;
        }

        button.classList.toggle('pressed', isPressed);
    });
} else {
    console.log('KEYBOARD BUTTON NOT FOUND:', key);
}
}

let totalKeyPresses = 0;
let keyboardAnalyticsEnabled = true;
let analyticsLoaded = false;

const keyCounts = {};

const modifierCounts = {
    Ctrl: 0,
    Shift: 0,
    Option: 0,
    Command: 0,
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

async function loadAnalytics() {
    try {
        const savedAnalytics = await window.appHop.getAnalytics();

        totalKeyPresses = savedAnalytics.totalKeyPresses || 0;

        Object.assign(keyCounts, savedAnalytics.keyCounts || {});
        Object.assign(
            modifierCounts,
            savedAnalytics.modifierCounts || {}
        );

        analyticsLoaded = true;

        updateKeyboardAnalytics();
        updateDashboard();
    } catch (error) {
        console.error('Could not load analytics:', error);
    }
}

async function saveAnalytics() {
    await window.appHop.setAnalytics({
        totalKeyPresses,
        keyCounts,
        modifierCounts
    });
}

loadAnalytics();

const resetAnalyticsBtn = document.getElementById('resetAnalyticsBtn');

resetAnalyticsBtn.addEventListener('click', async () => {
    const confirmed = confirm(
        'Are you sure you want to reset all keyboard analytics? This cannot be undone.'
    );

    if (!confirmed) return;

    totalKeyPresses = 0;

    Object.keys(keyCounts).forEach(key => {
        delete keyCounts[key];
    });

    modifierCounts.Ctrl = 0;
    modifierCounts.Shift = 0;
    modifierCounts.Option = 0;
    modifierCounts.Command = 0;

    heldAnalyticsKeys.clear();

    updateKeyboardAnalytics();
    updateDashboard();

    await saveAnalytics();

    alert('Keyboard analytics have been reset!');
});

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

window.appHop.onPhysicalKeyDown(keyData => {
const keyName = keyData.code;

    if (analyticsLoaded && keyboardAnalyticsEnabled && !heldAnalyticsKeys.has(keyName)) {
        heldAnalyticsKeys.add(keyName);
        totalKeyPresses++;

        keyCounts[keyName] = (keyCounts[keyName] || 0) + 1;

        const modifierMap ={
            ControlLeft: 'Ctrl',
            ControlRight: 'Ctrl',
            ShiftLeft: 'Shift',
            ShiftRight: 'Shift',
            AltLeft: 'Option',
            AltRight: 'Option',
            MetaLeft: 'Command',
            MetaRight: 'Command'
        };

        const modifier = modifierMap[keyName];

        if (modifier) {
            modifierCounts[modifier]++;
        }

        updateKeyboardAnalytics();
        updateDashboard();
        saveAnalytics();
    }

    updatePhysicalKey(keyName, true);
});

window.appHop.onPhysicalKeyUp(keyData => {
const keyName = keyData.code;

    heldAnalyticsKeys.delete(keyName);
    updatePhysicalKey(keyName, false);
});

const settingsTabs = document.querySelectorAll('.settingsTab');
const settingsPanels = document.querySelectorAll('.settingsPanel');

settingsTabs.forEach(tab => {
    tab.addEventListener('click', () => {

        settingsTabs.forEach(button => {
            button.classList.remove('active');
        });

        settingsPanels.forEach(panel => {
            panel.hidden = true;
        });

        tab.classList.add('active');

        const selectedPanel = document.getElementById(
            tab.dataset.tab
        );

        selectedPanel.hidden = false;
    });
});

const themeSelect = document.getElementById('themeSelect');

function applyTheme(theme) {
    if (theme === 'system') {
        const prefersDark = window.matchMedia(
            '(prefers-color-scheme: dark)'
        ).matches;

        document.body.dataset.theme = prefersDark ? 'dark' : 'light';
    } else {
        document.body.dataset.theme = theme;
    }
}

async function loadTheme() {
    const savedTheme = await window.appHop.getTheme();

    themeSelect.value = savedTheme;
    applyTheme(savedTheme);
}

loadTheme();

themeSelect.addEventListener('change', async () => {
    const selectedTheme = themeSelect.value;

    applyTheme(selectedTheme);

    await window.appHop.setTheme(selectedTheme);
});

const accentSelect = document.getElementById('accentSelect');

async function loadAccent() {
    const savedAccent = await window.appHop.getAccent();

    accentSelect.value = savedAccent;
    document.body.dataset.accent = savedAccent;
}

loadAccent();

accentSelect.addEventListener('change', async () => {
    const selectedAccent = accentSelect.value;

    document.body.dataset.accent = selectedAccent;

    await window.appHop.setAccent(selectedAccent);
});

const startWithWindows = document.getElementById('startWithWindows');

window.appHop.getStartWithWindows().then(enabled => {
    startWithWindows.checked = enabled;
});

startWithWindows.addEventListener('change', async () => {
    const enabled = await window.appHop.setStartWithWindows(
        startWithWindows.checked
    );

    startWithWindows.checked = enabled;
});

const minimiseToTray = document.getElementById('minimiseToTray');

async function loadMinimiseToTray() {
    const enabled = await window.appHop.getMinimiseToTray();
    minimiseToTray.checked = enabled;
}

loadMinimiseToTray();

minimiseToTray.addEventListener('change', async () => {
    const previousState = !minimiseToTray.checked;

    const saved = await window.appHop.setMinimiseToTray(
        minimiseToTray.checked
    );

    if (!saved) {
        minimiseToTray.checked = previousState;
    }
});

const showKeyboardAnalytics = document.getElementById('showKeyboardAnalytics');

async function loadKeyboardAnalytics() {
    const savedSetting = await window.appHop.getKeyboardAnalytics();

    showKeyboardAnalytics.checked = savedSetting;
    keyboardAnalyticsEnabled = savedSetting;

    const analyticsPanel = document.getElementById('keyboardAnalytics');

    analyticsPanel.hidden = !savedSetting;
    analyticsPanel.style.display = savedSetting ? '' : 'none';
}

loadKeyboardAnalytics();

showKeyboardAnalytics.addEventListener('change', async () => {
    const enabled = showKeyboardAnalytics.checked;

    const saved = await window.appHop.setKeyboardAnalytics(enabled);

    if (!saved) {
        showKeyboardAnalytics.checked = !enabled;
        return;
    }

    keyboardAnalyticsEnabled = enabled;

    const analyticsPanel = document.getElementById('keyboardAnalytics');

    analyticsPanel.hidden = !enabled;
    analyticsPanel.style.display = enabled ? '' : 'none';
});

const showIsland = document.getElementById('showIsland');
const islandStyle = document.getElementById('islandStyle');

const islandAdvancedToggle = document.getElementById('islandAdvancedToggle');
const islandAdvancedSettings = document.getElementById('islandAdvancedSettings');

islandAdvancedToggle.addEventListener('click', () => {
    const isOpening = islandAdvancedSettings.hidden;

    islandAdvancedSettings.hidden = !isOpening;
    islandAdvancedToggle.textContent = isOpening
    ? 'Advanced ↓'
    : 'Advanced ↑';
});

async function loadIslandSettings() {
    const enabled = await window.appHop.getShowIsland();
    const savedStyle = await window.appHop.getIslandStyle();

    showIsland.checked = enabled;

    islandStyle.value = ['default', 'medium', 'large'].includes(savedStyle)
    ? savedStyle
    : 'default';
}

loadIslandSettings();

showIsland.addEventListener('change', async () => {
    await window.appHop.setShowIsland(showIsland.checked);
});

islandStyle.addEventListener('change', async () => {
    await window.appHop.setIslandStyle(islandStyle.value);
});

const islandAppearanceControls = {
    logoStyle: document.getElementById('islandLogoStyle'),
    textStyle: document.getElementById('islandTextStyle'),
    widthStyle: document.getElementById('islandWidthStyle'),
    heightStyle: document.getElementById('islandHeightStyle'),
    cornerStyle: document.getElementById('islandCornerStyle'),
    islandSize: document.getElementById('islandSize'),
    outlineThickness: document.getElementById('islandOutlineThickness'),
    islandShape: document.getElementById('islandShape')
};

async function loadIslandAppearance() {
    const appearance = await window.appHop.getIslandAppearance();

    for (const [setting, control] of Object.entries(islandAppearanceControls)) {
        if (control && appearance[setting] !== undefined) {
            control.value = appearance[setting];
        }
    }
}

for (const [setting, control] of Object.entries(islandAppearanceControls)) {

    control.addEventListener('change', async () => {
        const value = control.type === 'range'
        ? Number(control.value)
        : control.value;

        await window.appHop.setIslandAppearance({
            [setting]: value
        });
    });
}

const islandPresets = {
    default: {
        widthStyle: 'slightlyWide',
        heightStyle: 'normal',
        islandSize: 'extraBig',
        outlineThickness: 'off',
        logoStyle: 'both',
        textStyle: 'on',
        cornerStyle: 'default',
        islandShape: 'notch'
    },
    medium: {
        widthStyle: 'slightlyWide',
        heightStyle: 'slightlyTall',
        islandSize: 'extraBig',
        outlineThickness: 'off',
        logoStyle: 'both',
        textStyle: 'on',
        cornerStyle: 'default',
        islandShape: 'notch'
    },
    large: {
        widthStyle: 'wide',
        heightStyle: 'tall',
        islandSize: 'extraBig',
        outlineThickness: 'off',
        logoStyle: 'both',
        textStyle: 'on',
        cornerStyle: 'default',
        islandShape: 'notch'
    }
};

islandStyle.addEventListener('change', async () => {
    const preset = islandPresets[islandStyle.value];

    if (!preset) return;

    for (const [setting, value] of Object.entries(preset)) {
        islandAppearanceControls[setting].value = value;
    }

    await window.appHop.setIslandAppearance(preset);
});

loadIslandAppearance();