const { app, BrowserWindow, ipcMain, protocol, net, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// Serve the Vite build over mehfil://app/ so BrowserRouter + absolute asset
// paths work exactly as they do on the web (file:// would break both).
protocol.registerSchemesAsPrivileged([{ scheme: 'mehfil', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const DIST_DIR = path.join(__dirname, '..', 'dist');
const DEV_URL = process.env.MEHFIL_DEV_URL || '';

let mainWindow = null;
let floatWindow = null;
let lastPlayerState = null;

const floatBoundsFile = () => path.join(app.getPath('userData'), 'float-bounds.json');

function defaultFloatBounds() {
    try {
        const saved = JSON.parse(fs.readFileSync(floatBoundsFile(), 'utf8'));
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
    } catch { }
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    return { x: Math.max(8, width - 356), y: Math.max(8, height - 200), width: 348, height: 190 };
}

function handleAppProtocol() {
    protocol.handle('mehfil', async (request) => {
        const url = new URL(request.url);
        const pathname = decodeURIComponent(url.pathname).replace(/^\/+/, '');
        let filePath = path.join(DIST_DIR, pathname);
        // SPA fallback: extension-less paths (routes) serve index.html.
        const hasExt = path.extname(pathname) !== '';
        if (!hasExt || !fs.existsSync(filePath)) filePath = path.join(DIST_DIR, 'index.html');
        return net.fetch(pathToFileURL(filePath).href);
    });
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1320,
        height: 860,
        minWidth: 900,
        minHeight: 600,
        title: 'Mehfil',
        autoHideMenuBar: true,
        icon: path.join(__dirname, '..', 'public', 'mehfil-logo.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });

    if (DEV_URL) mainWindow.loadURL(DEV_URL);
    else mainWindow.loadURL('mehfil://app/');

    mainWindow.on('closed', () => { mainWindow = null; });
    return mainWindow;
}

function createFloatWindow() {
    if (floatWindow && !floatWindow.isDestroyed()) {
        floatWindow.show();
        floatWindow.focus();
        return floatWindow;
    }

    floatWindow = new BrowserWindow({
        ...defaultFloatBounds(),
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: true,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        show: false,
        title: 'Mehfil — Floating Player',
        webPreferences: {
            preload: path.join(__dirname, 'float-preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });

    floatWindow.setAlwaysOnTop(true, 'floating');
    floatWindow.loadFile(path.join(__dirname, 'float.html'));
    floatWindow.once('ready-to-show', () => {
        floatWindow.show();
        if (lastPlayerState) floatWindow.webContents.send('float:state', lastPlayerState);
    });

    const saveBounds = () => {
        try { fs.writeFileSync(floatBoundsFile(), JSON.stringify(floatWindow.getBounds())); } catch { }
    };
    floatWindow.on('moved', saveBounds);
    floatWindow.on('resized', saveBounds);

    floatWindow.on('closed', () => {
        floatWindow = null;
        // Closing/detaching the float always brings the main app back.
        if (mainWindow && !mainWindow.isDestroyed() && app.isReady()) restoreMainWindow();
    });

    return floatWindow;
}

function restoreMainWindow() {
    if (floatWindow && !floatWindow.isDestroyed()) floatWindow.close();
    if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
    }
}

function registerIpc() {
    // Main renderer (the real player) -> shell
    ipcMain.on('player:detach', () => {
        createFloatWindow();
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
    });
    ipcMain.on('player:restore-main', () => restoreMainWindow());
    ipcMain.on('player:state', (_event, state) => {
        lastPlayerState = state;
        if (floatWindow && !floatWindow.isDestroyed()) {
            floatWindow.webContents.send('float:state', state);
        }
    });

    // Float window buttons -> main renderer store actions
    ipcMain.on('float:command', (_event, command, payload) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('mehfil:command', command, payload);
        }
    });
}

app.whenReady().then(() => {
    handleAppProtocol();
    registerIpc();
    createMainWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
