import { IPC_CHANNELS, type AsitDesktopBridge } from '@asit/contracts';
import { contextBridge, ipcRenderer } from 'electron';

/** Liste fermée de méthodes exposées au renderer ; jamais `ipcRenderer` brut. */
const bridge: AsitDesktopBridge = {
  getVersion: () =>
    ipcRenderer.invoke(IPC_CHANNELS.appGetVersion) as ReturnType<AsitDesktopBridge['getVersion']>,
};

contextBridge.exposeInMainWorld('asitDesktop', bridge);
