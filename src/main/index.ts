import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { MongoDatabaseManager } from './db';
import { parseAppEnv } from './env';
import { registerWorkspaceIpcHandlers, unregisterWorkspaceIpcHandlers } from './ipc/workspaceHandlers';
import { appLogger } from './logger';
import { createMainWindowOptions } from './window';
import { MongoWorkspaceRepository, WorkspaceManager } from './workspace';

// Nạp biến môi trường từ tệp cục bộ nếu tồn tại
loadDotenv();

const appEnv = parseAppEnv(process.env);
const explicitDbName = process.env.MONGO_DB?.trim();
const dbManager = new MongoDatabaseManager({
  mongodbUri: appEnv.mongodbUri,
  dbName: explicitDbName && explicitDbName.length > 0 ? explicitDbName : undefined
});
const workspaceRepository = new MongoWorkspaceRepository(dbManager);
const workspaceManager = new WorkspaceManager(workspaceRepository);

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

// Kiểm tra URL điều hướng hoặc chuyển hướng có khớp chính xác nguồn giao diện được phép hay không
function isAllowedRendererNavigation(
  targetUrl: string,
  allowedDevOrigin: string | null,
  allowedProdFileUrl: string
): boolean {
  try {
    const parsed = new URL(targetUrl);
    if (allowedDevOrigin !== null) {
      return parsed.origin === allowedDevOrigin;
    }
    if (parsed.protocol !== 'file:') {
      return false;
    }
    const urlWithoutHashOrQuery = `${parsed.origin}${parsed.pathname}`;
    const expectedWithoutHashOrQuery = allowedProdFileUrl.split('#')[0]?.split('?')[0] ?? '';
    return urlWithoutHashOrQuery === expectedWithoutHashOrQuery;
  } catch {
    return false;
  }
}

// Gắn các lớp bảo vệ chặn mở cửa sổ mới, điều hướng và chuyển hướng trái phép
function attachNavigationGuards(
  window: BrowserWindow,
  allowedDevOrigin: string | null,
  allowedProdFileUrl: string
): void {
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedRendererNavigation(targetUrl, allowedDevOrigin, allowedProdFileUrl)) {
      appLogger.warn('Chặn điều hướng ngoài phạm vi ứng dụng', { targetUrl });
      event.preventDefault();
    }
  });

  window.webContents.on('will-redirect', (event, targetUrl) => {
    if (!isAllowedRendererNavigation(targetUrl, allowedDevOrigin, allowedProdFileUrl)) {
      appLogger.warn('Chặn chuyển hướng ngoài phạm vi ứng dụng', { targetUrl });
      event.preventDefault();
    }
  });
}

// Khởi tạo cửa sổ ứng dụng chính với cơ chế chặn mở cửa sổ và điều hướng ngoài ý muốn
function createWindow(): void {
  const preloadPath = join(__dirname, '../preload/index.js');
  const prodHtmlPath = join(__dirname, '../renderer/index.html');
  const allowedProdFileUrl = pathToFileURL(prodHtmlPath).href;
  mainWindow = new BrowserWindow(createMainWindowOptions(preloadPath));

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  const useDevServer =
    appEnv.appEnv === 'development' &&
    typeof rendererUrl === 'string' &&
    isAllowedDevRendererUrl(rendererUrl);
  const allowedDevOrigin = useDevServer ? new URL(rendererUrl).origin : null;

  attachNavigationGuards(mainWindow, allowedDevOrigin, allowedProdFileUrl);

  if (useDevServer && rendererUrl) {
    void mainWindow.loadURL(rendererUrl);
  } else {
    void mainWindow.loadFile(prodHtmlPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Từ chối toàn bộ kiểm tra và yêu cầu quyền thiết bị trình duyệt không cần thiết
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  // Đăng ký các kênh IPC quản lý workspace trước khi mở cửa sổ giao diện
  registerWorkspaceIpcHandlers({
    ipcMain,
    dialog,
    getWindow: () => mainWindow,
    workspaceManager
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  unregisterWorkspaceIpcHandlers(ipcMain);
  dbManager.close().catch((error: unknown) => {
    appLogger.error('Không thể đóng kết nối MongoDB khi thoát ứng dụng', undefined, error);
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
