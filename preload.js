const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  saveGame:        (data)  => ipcRenderer.invoke('save-game', data),
  loadGame:        ()      => ipcRenderer.invoke('load-game'),
  clearSave:       ()      => ipcRenderer.invoke('clear-save'),
  setAlwaysOnTop:  (value) => ipcRenderer.send('set-always-on-top', value),
  onToggleAutopilot: (cb)  => ipcRenderer.on('toggle-autopilot', (_e) => cb())
});
