const { app, BrowserWindow, dialog, ipcMain, nativeTheme } = require('electron');
const { fork } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const desktopServerPort = 43101;
const desktopServerUrl = `http://127.0.0.1:${desktopServerPort}`;
let serverProcess;
let mainWindow;
let splashWindow;

function delay(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function normalizeTheme(theme) {
  return theme === 'dark' || theme === 'light' ? theme : undefined;
}

function getPreferencesFile() {
  return path.join(app.getPath('userData'), 'desktop-preferences.json');
}

function readDesktopTheme() {
  try {
    const preferences = JSON.parse(fs.readFileSync(getPreferencesFile(), 'utf8'));
    return normalizeTheme(preferences.theme) || (nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
  } catch {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  }
}

function writeDesktopTheme(theme) {
  const normalizedTheme = normalizeTheme(theme);
  if (!normalizedTheme) return false;

  const preferencesFile = getPreferencesFile();
  fs.mkdirSync(path.dirname(preferencesFile), { recursive: true });
  fs.writeFileSync(preferencesFile, `${JSON.stringify({ theme: normalizedTheme }, null, 2)}\n`);
  return true;
}

function waitForServer(retries = 80) {
  return new Promise((resolve, reject) => {
    const check = () => {
      http.get(`${desktopServerUrl}/api/health`, response => {
        response.resume();
        if (response.statusCode === 200) resolve(); else retry();
      }).on('error', retry);
    };
    const retry = () => {
      if (retries-- <= 0) reject(new Error('本地服务启动超时'));
      else setTimeout(check, 250);
    };
    check();
  });
}

function startServer() {
  if (!app.isPackaged && process.env.SERVE_CLIENT !== 'true') return Promise.resolve(process.env.DESKTOP_DEV_URL || 'http://127.0.0.1:5273');
  const appRoot = app.isPackaged ? app.getAppPath() : path.join(__dirname, '..');
  const serverEntry = path.join(appRoot, 'server', 'dist', 'index.js');
  serverProcess = fork(serverEntry, [], {
    env: {
      ...process.env,
      PORT: String(desktopServerPort),
      SERVE_CLIENT: 'true',
      NODE_ENV: 'production',
      USE_MELODY_DSL_REFERENCES: 'true',
      NODE_PATH: path.join(appRoot, 'node_modules'),
    },
    silent: false,
  });
  return waitForServer().then(() => desktopServerUrl);
}

async function createWindow() {
  try {
    const appRoot = app.isPackaged ? app.getAppPath() : path.join(__dirname, '..');
    let currentTheme = readDesktopTheme();
    mainWindow = new BrowserWindow({
      width: 1500,
      height: 940,
      minWidth: 1100,
      minHeight: 700,
      center: true,
      show: false,
      frame: false,
      autoHideMenuBar: true,
      backgroundColor: currentTheme === 'dark' ? '#121212' : '#fafbf8',
      icon: path.join(appRoot, 'desktop', 'icon.png'),
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, 'preload.cjs'),
      },
    });
    const mainBounds = mainWindow.getBounds();
    splashWindow = new BrowserWindow({
      ...mainBounds,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      resizable: false,
      movable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      icon: path.join(appRoot, 'desktop', 'icon.png'),
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    splashWindow.on('closed', () => { splashWindow = undefined; });

    const sendWindowState = () => mainWindow?.webContents.send('window:state', { maximized: mainWindow.isMaximized() });
    mainWindow.on('maximize', sendWindowState);
    mainWindow.on('unmaximize', sendWindowState);
    mainWindow.on('closed', () => {
      mainWindow = undefined;
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    });

    const splashStartedAt = Date.now();
    const serverUrlPromise = startServer();
    await splashWindow.loadFile(path.join(__dirname, 'splash.html'), {
      query: { theme: currentTheme },
    });
    splashWindow.show();

    const url = await serverUrlPromise;
    await mainWindow.loadURL(url);
    const savedPageTheme = normalizeTheme(await mainWindow.webContents.executeJavaScript(
      "localStorage.getItem('beat-inspiration-theme')",
    ));
    if (savedPageTheme && savedPageTheme !== currentTheme) {
      currentTheme = savedPageTheme;
      writeDesktopTheme(currentTheme);
      mainWindow.setBackgroundColor(currentTheme === 'dark' ? '#121212' : '#fafbf8');
      if (splashWindow && !splashWindow.isDestroyed()) {
        await splashWindow.webContents.executeJavaScript(`window.setSplashTheme?.(${JSON.stringify(currentTheme)})`);
      }
    }
    sendWindowState();

    const minimumSplashDuration = 1900;
    const remainingDuration = minimumSplashDuration - (Date.now() - splashStartedAt);
    if (remainingDuration > 0) await delay(remainingDuration);

    mainWindow.showInactive();
    if (splashWindow && !splashWindow.isDestroyed()) {
      await splashWindow.webContents.executeJavaScript('window.finishSplash?.()');
      await delay(760);
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    }
    mainWindow.show();
    mainWindow.focus();
  } catch (error) {
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    dialog.showErrorBox('Beat Loop 启动失败', error instanceof Error ? error.message : String(error));
    app.quit();
  }
}

app.whenReady().then(createWindow);
ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:toggle-maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle('window:close', () => mainWindow?.close());
ipcMain.handle('theme:set', (_event, theme) => writeDesktopTheme(theme));
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { if (serverProcess && !serverProcess.killed) serverProcess.kill(); });
