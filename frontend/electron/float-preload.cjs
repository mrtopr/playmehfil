const { contextBridge, ipcRenderer } = require('electron');

// Bridge for the floating window UI: window.floatBridge
contextBridge.exposeInMainWorld('floatBridge', {
    sendCommand: (command, payload) => ipcRenderer.send('float:command', command, payload),
    onState: (callback) => {
        const listener = (_event, state) => callback(state);
        ipcRenderer.on('float:state', listener);
        return () => ipcRenderer.removeListener('float:state', listener);
    },
});
