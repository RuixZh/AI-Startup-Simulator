const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;
let tray = null;
let alwaysOnTop = true;

function getSavePath() {
  return path.join(app.getPath('userData'), 'save.json');
}

// 一个简单的托盘图标（16x16 圆角方块，紫色），用 base64 PNG 内嵌，避免额外二进制文件。
const TRAY_ICON_DATA =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAhUlEQVR4nO3SsQ2AMAxE0Z+IDdiCkrEYgImYgC0YgYINaCjSpEiBhJDPlVfYsk52FQ3DMAzD8K8AWAEX0ANb1nsBVsAB7MAEnFnvCRiBC9iAOev9BPTABRzAmPV+Anpgz3o/AT1wAnvWewd6YM96PwE9cAJ71nsHemDPej8BPXAyDMMwfO4GZ7QY9b0v0aIAAAAASUVORK5CYII=';

function createWindow() {
  win = new BrowserWindow({
    width: 400,
    height: 660,
    minWidth: 360,
    minHeight: 520,
    resizable: true,
    alwaysOnTop: alwaysOnTop,
    fullscreenable: false,
    title: 'AI 创业模拟器',
    backgroundColor: '#0e0f17',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('close', (e) => {
    // 点关闭按钮时隐藏到托盘，保持后台挂机运行
    if (!app.isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });
}

function createTray() {
  const icon = nativeImage.createFromDataURL(TRAY_ICON_DATA);
  tray = new Tray(icon);
  tray.setToolTip('AI 创业模拟器');
  rebuildTrayMenu();
  tray.on('click', () => toggleWindow());
}

function rebuildTrayMenu() {
  const menu = Menu.buildFromTemplate([
    {
      label: '显示 / 隐藏窗口',
      click: () => toggleWindow()
    },
    {
      label: '窗口置顶',
      type: 'checkbox',
      checked: alwaysOnTop,
      click: (item) => {
        alwaysOnTop = item.checked;
        if (win) win.setAlwaysOnTop(alwaysOnTop);
      }
    },
    {
      label: '切换托管(自动玩)',
      click: () => {
        if (win) win.webContents.send('toggle-autopilot');
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function toggleWindow() {
  if (!win) return;
  if (win.isVisible() && win.isFocused()) {
    win.hide();
  } else {
    win.show();
    win.focus();
  }
}

ipcMain.handle('save-game', (_e, data) => {
  try {
    fs.writeFileSync(getSavePath(), JSON.stringify(data), 'utf-8');
    return true;
  } catch (err) {
    return false;
  }
});

ipcMain.handle('load-game', () => {
  try {
    const savePath = getSavePath();
    if (fs.existsSync(savePath)) {
      return JSON.parse(fs.readFileSync(savePath, 'utf-8'));
    }
  } catch (err) {
    /* ignore corrupt save */
  }
  return null;
});

ipcMain.handle('clear-save', () => {
  try {
    const savePath = getSavePath();
    if (fs.existsSync(savePath)) fs.unlinkSync(savePath);
    return true;
  } catch (err) {
    return false;
  }
});

ipcMain.on('set-always-on-top', (_e, value) => {
  alwaysOnTop = !!value;
  if (win) win.setAlwaysOnTop(alwaysOnTop);
  rebuildTrayMenu();
});

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (win) win.show();
  });
});

// 保持后台运行用于挂机，不在窗口全部关闭时退出
app.on('window-all-closed', (e) => {
  // 不退出，留在托盘
});
