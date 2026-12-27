'use strict';

/**
 * Chronicle desktop shell (Electron main process).
 *
 * Loads the byte-identical single-file build (Chronicle.html, produced by
 * scripts/build-standalone.mjs and copied to resources/Chronicle.html by
 * scripts/prepare-desktop.mjs). The page is rendered sandboxed with no Node
 * access, no preload script and no network privileges; its own CSP already
 * forbids every network request. External links open in the system browser.
 *
 * This file is CommonJS on purpose: package.json declares "type": "module"
 * for the web build, so the Electron entry uses the .cjs extension.
 */

const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_ID = 'io.github.purysho.chronicle';
const APP_NAME = 'Chronicle';
const LIVE_URL = 'https://purysho.github.io/Chronicle/';
const REPO_URL = 'https://github.com/purysho/Chronicle';

// Only explicit https links may be handed to the system browser; everything
// else (custom schemes, file paths, javascript:) is refused.
function allowedExternalUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function openExternal(rawUrl) {
  const external = allowedExternalUrl(rawUrl);
  if (external) void shell.openExternal(external);
}

function resolveAppFile() {
  const candidates = [];
  if (app.isPackaged) candidates.push(path.join(process.resourcesPath, 'Chronicle.html'));
  candidates.push(path.join(__dirname, 'app', 'Chronicle.html'));
  candidates.push(path.join(__dirname, '..', 'release-artifacts', 'Chronicle.html'));
  return candidates.find((file) => fs.existsSync(file)) ?? null;
}

function lockDownSession() {
  // The app needs no camera, microphone, geolocation, notifications or other
  // device permissions. The only thing allowed is writing to the clipboard
  // (Help → Copy git clone command).
  const allowed = new Set(['clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowed.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => allowed.has(permission));
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    ...(isMac ? [{ role: 'windowMenu' }] : []),
    {
      role: 'help',
      submenu: [
        { label: 'Open live web app', click: () => openExternal(LIVE_URL) },
        { label: 'Source on GitHub', click: () => openExternal(REPO_URL) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(appFile) {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: APP_NAME,
    backgroundColor: '#FAF8F3',
    autoHideMenuBar: process.platform !== 'darwin',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => win.show());

  // Links with target=_blank (live app, GitHub, releases) open in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });

  // The window only ever shows the bundled file; any other navigation is refused.
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) {
      event.preventDefault();
      openExternal(url);
    }
  });

  win.webContents.on('will-attach-webview', (event) => event.preventDefault());

  void win.loadFile(appFile);
  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    const appFile = resolveAppFile();
    if (!appFile) {
      dialog.showErrorBox(
        `${APP_NAME} cannot start`,
        'The bundled application file (Chronicle.html) is missing from this installation. Reinstall Chronicle or download Chronicle.html from the GitHub Release.',
      );
      app.quit();
      return;
    }

    lockDownSession();
    buildMenu();
    createWindow(appFile);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(appFile);
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
