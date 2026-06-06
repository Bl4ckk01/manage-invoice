const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('db', {
    invoices: {
        getAll:       ()             => ipcRenderer.invoke('invoices:getAll'),
        getById:      (id)           => ipcRenderer.invoke('invoices:getById', id),
        create:       (data)         => ipcRenderer.invoke('invoices:create', data),
        updateStatus: (id, status)   => ipcRenderer.invoke('invoices:updateStatus', id, status),
        delete:       (id)           => ipcRenderer.invoke('invoices:delete', id),
        count:        ()             => ipcRenderer.invoke('invoices:count'),
        total:        ()             => ipcRenderer.invoke('invoices:total'),
        monthTotal:   ()             => ipcRenderer.invoke('invoices:monthTotal'),
        update:       (id, data)     => ipcRenderer.invoke('invoices:update', id, data),
        byMonth:      ()             => ipcRenderer.invoke('invoices:byMonth'),
    }
})