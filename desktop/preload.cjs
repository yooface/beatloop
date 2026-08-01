const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('beatLoopDesktop', {
  theme: {
    set: theme => ipcRenderer.invoke('theme:set', theme),
  },
  windowControls: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    onStateChange: (callback) => {
      const listener = (_event, state) => callback(state);
      ipcRenderer.on('window:state', listener);
      return () => ipcRenderer.removeListener('window:state', listener);
    },
  },
  midi: {
    stage: payload => ipcRenderer.invoke('midi:stage', payload),
    startDrag: token => ipcRenderer.send('midi:start-drag', token),
    release: token => ipcRenderer.send('midi:release', token),
  },
});
