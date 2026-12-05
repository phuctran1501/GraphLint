import { join } from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { app, BrowserWindow, session } from 'electron';
import { parseAppEnv } from './env';
import { createMainWindowOptions } from './window';

// Nạp biến môi trường từ tệp cục bộ nếu tồn tại
loadDotenv();

const appEnv = parseAppEnv(process.env);
let mainWindow: BrowserWindow | null = null;

// Kiểm tra URL dev server chỉ được phép trỏ tới localhost cục bộ
function isAllowedDevRendererUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

// Khởi tạo cửa sổ ứng dụng chính với cơ chế chặn mở cửa sổ và điều hướng ngoài ý muốn
function createWindow(): void {
  const preloadPath = join(__dirname, '../preload/index.js');
  mainWindow = new BrowserWindow(createMainWindowOptions(preloadPath));

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Chặn mọi yêu cầu mở cửa sổ mới từ bên trong giao diện web
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  const useDevServer =
    appEnv.appEnv === 'development' &&
    typeof rendererUrl === 'string' &&
    isAllowedDevRendererUrl(rendererUrl);
  const allowedDevOrigin = useDevServer ? new URL(rendererUrl).origin : null;

  // Chặn điều hướng sang địa chỉ bên ngoài phạm vi ứng dụng
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (allowedDevOrigin && targetUrl.startsWith(allowedDevOrigin)) {
      return;
    }
    if (targetUrl.startsWith('file://')) {
      return;
    }
    event.preventDefault();
  });

  if (useDevServer && rendererUrl) {
    void mainWindow.loadURL(rendererUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Từ chối toàn bộ yêu cầu quyền thiết bị trình duyệt không cần thiết
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
