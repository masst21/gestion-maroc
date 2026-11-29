const { contextBridge,ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  version: process.versions.electron,
  isDesktop: true,
});
contextBridge.exposeInMainWorld('storePeripherals',{
 read:()=>ipcRenderer.invoke('peripherals:read'),
 save:config=>ipcRenderer.invoke('peripherals:save',config),
 test:()=>ipcRenderer.invoke('peripherals:test'),
 receipt:id=>ipcRenderer.invoke('peripherals:receipt',id)
});
