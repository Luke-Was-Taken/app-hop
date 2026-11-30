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
            selectedApp.textContent = appPath;
        } else {
            selectedApp.textContent = 'No application selected'
        }
    } catch (error) {
      console.error(error);
      selectedApp.textContent = 'Error: ' + error.message;
    }
});