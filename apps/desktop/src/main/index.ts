import { appVersionSchema, IPC_CHANNELS } from '@asit/contracts';
import { app, BrowserWindow, ipcMain, net, protocol, session } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  APP_CONTENT_SECURITY_POLICY,
  APP_ORIGIN,
  APP_SCHEME,
  resolveAppFile,
} from './app-protocol';
import { resolveDownloadPath } from './downloads';

const rendererRoot = join(__dirname, '../renderer');
const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
// Surcharges des tests e2e : profil isolé (localStorage) et exports écrits sans boîte de dialogue.
const userDataDir = process.env['ASIT_USER_DATA_DIR'];
const downloadDir = process.env['ASIT_DOWNLOAD_DIR'];

if (userDataDir) app.setPath('userData', userDataDir);

protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const createWindow = (): BrowserWindow => {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    // Permet aux tests e2e de tourner sans bureau interactif (service Windows, session 0).
    show: process.env['ASIT_HIDE_WINDOW'] !== '1',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(APP_ORIGIN) && !(devServerUrl && url.startsWith(devServerUrl)))
      event.preventDefault();
  });
  void window.loadURL(devServerUrl ?? `${APP_ORIGIN}/`);
  return window;
};

void app.whenReady().then(() => {
  protocol.handle(APP_SCHEME, (request) => {
    const file = resolveAppFile(request.url, rendererRoot);
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  if (!devServerUrl) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [APP_CONTENT_SECURITY_POLICY],
        },
      });
    });
  }

  // Exports SVG/PNG (ancre `download` du renderer) : boîte « Enregistrer sous », ou dossier imposé en test.
  session.defaultSession.on('will-download', (_event, item) => {
    if (downloadDir) {
      item.setSavePath(resolveDownloadPath(downloadDir, item.getFilename()));
      return;
    }
    item.setSaveDialogOptions({
      title: 'Enregistrer sous',
      defaultPath: join(app.getPath('downloads'), item.getFilename()),
    });
  });

  ipcMain.handle(IPC_CHANNELS.appGetVersion, () =>
    appVersionSchema.parse({ version: app.getVersion() }),
  );

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
