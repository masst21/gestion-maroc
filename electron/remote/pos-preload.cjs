const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('storePeripherals',Object.freeze({
 read:()=>ipcRenderer.invoke('peripherals:read'),
 save:config=>ipcRenderer.invoke('peripherals:save',config),
 test:()=>ipcRenderer.invoke('peripherals:test'),
 receipt:id=>ipcRenderer.invoke('peripherals:receipt',id)
}));
