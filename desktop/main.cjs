const { app, BrowserWindow, dialog, ipcMain, nativeTheme, nativeImage } = require('electron');
const crypto = require('crypto');
const { fork } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const desktopServerPort = 43101;
const desktopServerUrl = `http://127.0.0.1:${desktopServerPort}`;
let serverProcess;
let mainWindow;
let splashWindow;
const stagedMidiFiles = new Map();

function getMidiTempDirectory() {
  return path.join(app.getPath('temp'), 'beat-loop-midi');
}

function sanitizeMidiFileName(fileName) {
  const fallback = 'beat-loop.mid';
  const baseName = path.basename(String(fileName || fallback))
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .slice(0, 120) || fallback;
  return baseName.toLowerCase().endsWith('.mid') ? baseName : `${baseName}.mid`;
}

function requestMidiBuffer(requestPath, method = 'GET', body) {
  return new Promise((resolve, reject) => {
    const payload = body ? Buffer.from(JSON.stringify(body)) : undefined;
    const request = http.request({
      hostname: '127.0.0.1',
      port: desktopServerPort,
      path: requestPath,
      method,
      headers: payload ? {
        'Content-Type': 'application/json',
        'Content-Length': payload.length,
      } : undefined,
    }, response => {
      const chunks = [];
      let byteLength = 0;
      response.on('data', chunk => {
        byteLength += chunk.length;
        if (byteLength > 16 * 1024 * 1024) {
          request.destroy(new Error('MIDI 文件过大'));
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () => {
        if (response.statusCode !== 200) {
          reject(new Error(`MIDI 暂存失败（${response.statusCode || '未知错误'}）`));
          return;
        }
        resolve(Buffer.concat(chunks));
      });
    });
    request.on('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}

async function stageMidiForDrag(payload) {
  const hasMidiBytes = Array.isArray(payload?.midiBytes) && payload.midiBytes.length > 0;
  const hasResultId = typeof payload?.id === 'string' && payload.id.length > 0;
  const hasPlan = payload?.compositionPlan && typeof payload.compositionPlan === 'object';
  if (!hasMidiBytes && !hasResultId && !hasPlan) throw new Error('没有可拖拽的 MIDI 数据');

  const midiBuffer = hasMidiBytes
    ? Buffer.from(payload.midiBytes)
    : hasResultId
    ? await requestMidiBuffer(`/api/generate/${encodeURIComponent(payload.id)}/download`)
    : await requestMidiBuffer('/api/generate/download-from-json', 'POST', { compositionPlan: payload.compositionPlan });
  const token = crypto.randomUUID();
  const fileName = sanitizeMidiFileName(payload.fileName);
  const tokenDirectory = path.join(getMidiTempDirectory(), token);
  const filePath = path.join(tokenDirectory, fileName);

  fs.mkdirSync(tokenDirectory, { recursive: true });
  fs.writeFileSync(filePath, midiBuffer);
  stagedMidiFiles.set(token, filePath);
  return { token, fileName };
}

function releaseStagedMidi(token) {
  const filePath = stagedMidiFiles.get(token);
  if (!filePath) return;
  stagedMidiFiles.delete(token);
  try { fs.rmSync(path.dirname(filePath), { recursive: true, force: true }); } catch { /* 临时文件会在系统清理时移除 */ }
}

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
      // 桌面版所有配置、数据库和上传素材都放在当前用户的 Electron 数据目录。
      BEAT_LOOP_DATA_DIR: app.getPath('userData'),
      SQLITE_PATH: path.join(app.getPath('userData'), 'beat-loop.sqlite'),
      LOAD_ENV_FILES: 'false',
      DEBUG_SAVE_PROMPTS: 'false',
      OBJECT_STORAGE_PROVIDER: 'local',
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
ipcMain.handle('midi:stage', (_event, payload) => stageMidiForDrag(payload));
ipcMain.on('midi:start-drag', (event, token) => {
  const filePath = stagedMidiFiles.get(token);
  if (!filePath || !fs.existsSync(filePath)) return;
  event.sender.startDrag({
    file: filePath,
    // Windows 会忽略空白 NativeImage；使用 16px 中性音符图标保证原生拖拽可启动，
    // 同时避免此前尺寸过大的绿色应用 Logo 拖影。
    icon: nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAADYSURBVDhP1ZI9DsIwDEZ7A07AyIDisPjDTsWGOAQLYmTjCHAP7sDOwsINWJlhQPwMnAClqEBNpVIx8aQMlvz8RYmT5C9oq7Z8N4wJsiCWHSGsO0jJ9pXigKZnWRL0StCTg26I5eagQ9tbiuPQI8iFEOavOhtUZ8BLsHUlVrB1JVawdSXvQvwNh3RUe4BnPTvINorE8UH14BEGtveDPNFDb/HrsgH56erU9j9h5gZBV2+Jx4IMPXVE+tZ78ti6okCQGbFMYnK8mXUKxDUlyP7rxDLiCn+d+At3anBndEhwU98AAAAASUVORK5CYII='),
  });
});
ipcMain.on('midi:release', (_event, token) => releaseStagedMidi(token));
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
  for (const token of stagedMidiFiles.keys()) releaseStagedMidi(token);
});
