import type {
  BrowserWindow,
  Dialog,
  IpcMain,
  IpcMainInvokeEvent,
  OpenDialogOptions
} from 'electron';
import { IPC_CHANNELS } from '@shared/ipc';
import { err, ok, type IpcResult } from '@shared/types';
import { redactMongoCredentialsInText } from '../db';
import { appLogger } from '../logger';
import { validateWorkspaceDirectory, type WorkspaceManager } from '../workspace';

// Tập phụ thuộc tối thiểu để đăng ký các kênh IPC quản lý workspace
export interface WorkspaceIpcHandlerDeps {
  ipcMain: Pick<IpcMain, 'handle'>;
  dialog: Pick<Dialog, 'showOpenDialog'>;
  getWindow: () => BrowserWindow | null;
  workspaceManager: WorkspaceManager;
}

const WORKSPACE_CHANNEL_LIST = [
  IPC_CHANNELS.WORKSPACE_SELECT_DIR,
  IPC_CHANNELS.WORKSPACE_OPEN,
  IPC_CHANNELS.WORKSPACE_LIST,
  IPC_CHANNELS.WORKSPACE_UPDATE_CONFIG
] as const;

// Xác minh yêu cầu IPC xuất phát từ đúng khung giao diện chính của ứng dụng
function isAuthorizedIpcSender(
  event: IpcMainInvokeEvent,
  getWindow: () => BrowserWindow | null
): boolean {
  const ownerWindow = getWindow();
  if (!ownerWindow || ownerWindow.isDestroyed()) {
    return false;
  }

  if (event.sender !== ownerWindow.webContents) {
    return false;
  }

  if (event.senderFrame && event.senderFrame !== ownerWindow.webContents.mainFrame) {
    return false;
  }

  return true;
}

// Tạo phản hồi lỗi an toàn khi phát sinh ngoại lệ không mong muốn ở tầng IPC
function toSafeUnexpectedIpcError(
  channel: string,
  error: unknown,
  fallbackMessage: string
): IpcResult<never> {
  appLogger.error('Phát sinh ngoại lệ ngoài dự kiến khi xử lý kênh IPC', { channel }, error);
  const rawMessage = error instanceof Error ? error.message : fallbackMessage;
  return err('ERR_INVALID_PATH', redactMongoCredentialsInText(rawMessage));
}

// Mở hộp thoại hệ điều hành chọn thư mục dự án và xác thực quyền đọc
async function handleSelectDirectory(
  deps: WorkspaceIpcHandlerDeps
): Promise<IpcResult<{ canceled: boolean; rootPath?: string }>> {
  const ownerWindow = deps.getWindow();
  const dialogOptions: OpenDialogOptions = {
    title: 'Chọn thư mục dự án TypeScript hoặc JavaScript',
    properties: ['openDirectory']
  };

  const selection = ownerWindow
    ? await deps.dialog.showOpenDialog(ownerWindow, dialogOptions)
    : await deps.dialog.showOpenDialog(dialogOptions);

  if (selection.canceled || selection.filePaths.length === 0) {
    return ok({ canceled: true });
  }

  const validated = await validateWorkspaceDirectory(selection.filePaths[0]);
  if (!validated.ok) {
    return validated;
  }

  return ok({
    canceled: false,
    rootPath: validated.data.rootPath
  });
}

// Bọc trình xử lý kênh IPC bằng bước xác thực nguồn gọi và bắt lỗi an toàn
function registerAuthorizedHandler<T>(
  deps: WorkspaceIpcHandlerDeps,
  channel: string,
  fallbackMessage: string,
  handler: (input: unknown) => Promise<IpcResult<T>>
): void {
  deps.ipcMain.handle(channel, async (event, input: unknown) => {
    if (!isAuthorizedIpcSender(event, deps.getWindow)) {
      appLogger.warn('Từ chối yêu cầu IPC từ khung hoặc webContents không hợp lệ', { channel });
      return err('ERR_INVALID_PATH', 'Từ chối yêu cầu IPC từ nguồn không hợp lệ');
    }

    try {
      return await handler(input);
    } catch (error: unknown) {
      return toSafeUnexpectedIpcError(channel, error, fallbackMessage);
    }
  });
}

// Đăng ký bốn kênh IPC chuẩn phục vụ chọn thư mục, mở, liệt kê và cấu hình workspace
export function registerWorkspaceIpcHandlers(deps: WorkspaceIpcHandlerDeps): void {
  registerAuthorizedHandler(
    deps,
    IPC_CHANNELS.WORKSPACE_SELECT_DIR,
    'Không thể mở hộp thoại chọn thư mục',
    () => handleSelectDirectory(deps)
  );

  registerAuthorizedHandler(deps, IPC_CHANNELS.WORKSPACE_OPEN, 'Không thể mở workspace', (input) =>
    deps.workspaceManager.openWorkspace(input)
  );

  registerAuthorizedHandler(
    deps,
    IPC_CHANNELS.WORKSPACE_LIST,
    'Không thể tải danh sách workspace',
    () => deps.workspaceManager.listWorkspaces()
  );

  registerAuthorizedHandler(
    deps,
    IPC_CHANNELS.WORKSPACE_UPDATE_CONFIG,
    'Không thể cập nhật cấu hình workspace',
    (input) => deps.workspaceManager.updateWorkspaceConfig(input)
  );
}

// Hủy đăng ký bốn kênh IPC workspace khi cần dọn dẹp vòng đời ứng dụng
export function unregisterWorkspaceIpcHandlers(ipcMain: Pick<IpcMain, 'removeHandler'>): void {
  for (const channel of WORKSPACE_CHANNEL_LIST) {
    ipcMain.removeHandler(channel);
  }
}
