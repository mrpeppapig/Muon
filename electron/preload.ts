import { contextBridge, ipcRenderer } from 'electron';

export interface MuonDesktopAPI {
  openExternal: (url: string) => Promise<boolean>;
  copyText: (text: string) => Promise<boolean>;
  getInfo: () => Promise<{
    version: string;
    platform: string;
    runtime: 'electron';
  }>;
}

const desktopApi: MuonDesktopAPI = {
  openExternal: (url: string) => ipcRenderer.invoke('muon:open-external', url),
  copyText: (text: string) => ipcRenderer.invoke('muon:copy-text', text),
  getInfo: () => ipcRenderer.invoke('muon:get-info'),
};

contextBridge.exposeInMainWorld('muonDesktop', desktopApi);
