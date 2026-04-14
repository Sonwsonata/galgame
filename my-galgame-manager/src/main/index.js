import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join,dirname } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { spawn } from 'child_process'
import fs from 'fs'




function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1024,
    height: 768,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      webSecurity: false, // 允许加载本地资源 

    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  const dataPath = join(app.getPath('userData'), 'games.json');

  // 1. 新增：读取数据的接口 (等待前端调用)
  ipcMain.handle('data:load', () => {
    try {
      // 检查文件是否存在，如果存在就读取并解析为对象
      if (fs.existsSync(dataPath)) {
        const data = fs.readFileSync(dataPath, 'utf-8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('读取数据失败:', error);
    }
    // 如果文件不存在或读取失败，返回一个空数组
    return [];
  });

  // 👇 新增：呼出选择图片的弹窗
  ipcMain.handle('dialog:selectImage', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: '选择游戏封面',
      filters: [{ name: '图片文件', extensions: ['jpg', 'png', 'jpeg', 'webp'] }],
      properties: ['openFile']
    });
    if (canceled) return null;
    return filePaths[0]; 
  });
  // 2. 新增：保存数据的接口 (接收前端发来的数据)
  ipcMain.on('data:save', (event, gamesData) => {
    try {
      // 将前端传来的数组转换成 JSON 格式的字符串，并写入文件
      // null, 2 是为了让生成的 JSON 文件有缩进，方便人类阅读
      fs.writeFileSync(dataPath, JSON.stringify(gamesData, null, 2));
      console.log('数据保存成功，路径:', dataPath);
    } catch (error) {
      console.error('保存数据失败:', error);
    }
  });

  // 核心逻辑：监听前端发来的 'launch-game' 事件
  ipcMain.on('launch-game', (event, exePath) => {
    console.log('准备启动游戏:', exePath);

    const gameDir = dirname(exePath);

    try {
      // 2. 使用 spawn，并传入特定的配置对象
      const gameProcess = spawn(exePath, [], {
        cwd: gameDir,
        detached: true,     // 核心：让游戏作为独立进程运行，脱离 Electron 管理器的父子关系
        stdio: 'ignore'     // 核心：完全忽略标准输入输出管道，防止游戏引擎底层 C++ 报错
      });

      // 3. 切断 Node.js 对这个子进程的引用追踪
      // 这样哪怕你把 Galgame 管理器关了，《白色相簿2》也会继续正常运行
      gameProcess.unref(); 

    } catch (error) {
      console.error('游戏启动失败:', error);
    }
  })
  ipcMain.handle('dialog:selectExe', async () => {
    // 打开系统原生文件选择框
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: '选择 Galgame 执行文件',
      filters: [
        { name: '可执行文件', extensions: ['exe'] } // 限制只能选 exe 文件
      ],
      properties: ['openFile']
    });

    if (canceled) {
      return null; // 用户点击了取消
    } else {
      return filePaths[0]; // 返回选中的文件路径
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
