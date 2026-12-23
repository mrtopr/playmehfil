const { contextBridge, ipcRenderer } = require('electron');

// Bridge for the main (player) window: window.mehfilElectron
contextBridge.exposeInMainWorld('mehfilElectron', {
    detachFloating: () => ipcRenderer.send('player:detach'),
    restoreMain: () => ipcRenderer.send('player:restore-main'),
    sendPlayerState: (state) => ipcRenderer.send('player:state', state),
    onCommand: (callback) => {
        const listener = (_event, command, payload) => callback(command, payload);
        ipcRenderer.on('mehfil:command', listener);
        return () => ipcRenderer.removeListener('mehfil:command', listener);
    },
});
