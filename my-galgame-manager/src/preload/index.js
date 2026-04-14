import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// 自定义我们要暴露给 React 的 API
const api = {
  launchGame: (exePath) => ipcRenderer.send('launch-game', exePath),
  selectExe: () => ipcRenderer.invoke('dialog:selectExe'),
  loadGames: () => ipcRenderer.invoke('data:load'),
  saveGames: (gamesData) => ipcRenderer.send('data:save', gamesData),
  selectImage: () => ipcRenderer.invoke('dialog:selectImage')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api) // 暴露我们的自定义 API
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}