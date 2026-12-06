import { mkdtemp, mkdir, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BrowserWindow, Dialog, IpcMain } from 'electron';
import { MongoServerError } from 'mongodb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IPC_CHANNELS } from '../../../src/shared/ipc';
import type { SnapshotListItem, WorkspaceDoc } from '../../../src/shared/types';
import {
  DatabaseConnectionError,
  isMongoConnectionError,
  redactMongoCredentialsInText,
  resolveDatabaseName,
  sanitizeMongoUri
} from '../../../src/main/db';
import {
  registerWorkspaceIpcHandlers,
  unregisterWorkspaceIpcHandlers
} from '../../../src/main/ipc/workspaceHandlers';
import {
  DEFAULT_IGNORE_PATTERNS,
  WorkspaceManager,
  type WorkspaceRepositoryPort,
  type WorkspaceUpsertInput
} from '../../../src/main/workspace';

// Kho lưu trữ workspace giả lập trên RAM phục vụ kiểm thử đơn vị độc lập với cơ sở dữ liệu
class InMemoryWorkspaceRepository implements WorkspaceRepositoryPort {
  public readonly records = new Map<string, WorkspaceDoc>();
  public readonly latestSnapshots = new Map<string, SnapshotListItem>();
  public upsertCalls = 0;
  public shouldFailConnection = false;
  private sequence = 1;

  public async upsertByRootPath(input: WorkspaceUpsertInput): Promise<WorkspaceDoc> {
    if (this.shouldFailConnection) {
      throw new DatabaseConnectionError('Mất kết nối cơ sở dữ liệu giả lập');
    }

    this.upsertCalls += 1;
    const now = new Date(Date.now() + this.upsertCalls * 1000).toISOString();

    for (const existing of this.records.values()) {
      if (existing.rootPath === input.rootPath) {
        const updated: WorkspaceDoc = {
          ...existing,
          name: input.name,
          tsconfigPath: input.tsconfigPath,
          ignorePatterns: input.overwriteIgnorePatterns
            ? [...input.ignorePatterns]
            : [...existing.ignorePatterns],
          updatedAt: now
        };
        this.records.set(updated.id, updated);
        return updated;
      }
    }

    const created: WorkspaceDoc = {
      id: `ws-${this.sequence++}`,
      schemaVersion: 1,
      name: input.name,
      rootPath: input.rootPath,
      ignorePatterns: [...input.ignorePatterns],
      tsconfigPath: input.tsconfigPath,
      lastScannedAt: null,
      createdAt: now,
      updatedAt: now
    };
    this.records.set(created.id, created);
    return created;
  }

  public async findById(workspaceId: string): Promise<WorkspaceDoc | null> {
    if (this.shouldFailConnection) {
      throw new DatabaseConnectionError('Mất kết nối cơ sở dữ liệu giả lập');
    }
    return this.records.get(workspaceId) ?? null;
  }

  public async findAllSortedByUpdated(): Promise<WorkspaceDoc[]> {
    if (this.shouldFailConnection) {
      throw new DatabaseConnectionError('Mất kết nối cơ sở dữ liệu giả lập');
    }
    return Array.from(this.records.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  public async updateIgnorePatterns(
    workspaceId: string,
    ignorePatterns: string[]
  ): Promise<WorkspaceDoc | null> {
    if (this.shouldFailConnection) {
      throw new DatabaseConnectionError('Mất kết nối cơ sở dữ liệu giả lập');
    }
    const existing = this.records.get(workspaceId);
    if (!existing) {
      return null;
    }

    const updated: WorkspaceDoc = {
      ...existing,
      ignorePatterns: [...ignorePatterns],
      updatedAt: new Date(Date.now() + 5000).toISOString()
    };
    this.records.set(workspaceId, updated);
    return updated;
  }

  public async findLatestSnapshotSummary(
    workspaceId: string
  ): Promise<SnapshotListItem | undefined> {
    if (this.shouldFailConnection) {
      throw new DatabaseConnectionError('Mất kết nối cơ sở dữ liệu giả lập');
    }
    return this.latestSnapshots.get(workspaceId);
  }
}

// Bộ kiểm thử đơn vị cho WorkspaceManager và các kênh IPC workspace
describe('WorkspaceManager & Workspace IPC', () => {
  let tempRoot: string;
  let repository: InMemoryWorkspaceRepository;
  let manager: WorkspaceManager;

  beforeEach(async () => {
    tempRoot = await mkdtemp(path.join(tmpdir(), 'graphlint-ws-mgr-'));
    repository = new InMemoryWorkspaceRepository();
    manager = new WorkspaceManager(repository);
  });

  afterEach(async () => {
    await rm(tempRoot, { recursive: true, force: true });
  });

  it('should_open_workspace_read_only_with_defaults_when_directory_is_valid', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'sample-ts');
    await mkdir(projectDir);
    await writeFile(path.join(projectDir, 'tsconfig.json'), '{}', 'utf8');
    await writeFile(path.join(projectDir, 'index.ts'), 'export const x = 1;\n', 'utf8');
    const beforeEntries = (await readdir(projectDir)).sort();

    // Hành động
    const result = await manager.openWorkspace({ rootPath: projectDir });
    const afterEntries = (await readdir(projectDir)).sort();

    // Khẳng định
    expect(afterEntries).toEqual(beforeEntries);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.workspace.name).toBe('sample-ts');
      expect(result.data.workspace.ignorePatterns).toEqual([...DEFAULT_IGNORE_PATTERNS]);
      expect(result.data.workspace.tsconfigPath).toBe('tsconfig.json');
      expect(result.data.latestSnapshot).toBeUndefined();
    }
  });

  it('should_preserve_custom_ignore_patterns_and_return_latest_snapshot_when_reopening_workspace', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'reopen-app');
    await mkdir(projectDir);
    const firstOpen = await manager.openWorkspace({ rootPath: projectDir });
    expect(firstOpen.ok).toBe(true);
    if (!firstOpen.ok) {
      return;
    }

    const wsId = firstOpen.data.workspace.id;
    await manager.updateWorkspaceConfig({
      workspaceId: wsId,
      ignorePatterns: ['node_modules', 'generated']
    });
    repository.latestSnapshots.set(wsId, {
      id: 'snap-1',
      workspaceId: wsId,
      durationMs: 120,
      summary: {
        nodeCount: 10,
        edgeCount: 14,
        cycleCount: 1,
        violationCount: 0,
        parseErrorCount: 0
      },
      createdAt: new Date().toISOString()
    });

    // Hành động
    const secondOpen = await manager.openWorkspace({ rootPath: projectDir });

    // Khẳng định
    expect(secondOpen.ok).toBe(true);
    if (secondOpen.ok) {
      expect(secondOpen.data.workspace.ignorePatterns).toEqual(['node_modules', 'generated']);
      expect(secondOpen.data.latestSnapshot?.id).toBe('snap-1');
    }
  });

  it('should_reject_missing_directory_without_persisting_when_opening_workspace', async () => {
    // Chuẩn bị
    const missingDir = path.join(tempRoot, 'missing-project');

    // Hành động
    const result = await manager.openWorkspace({ rootPath: missingDir });

    // Khẳng định
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('ERR_WORKSPACE_NOT_FOUND');
    }
    expect(repository.upsertCalls).toBe(0);
    expect(repository.records.size).toBe(0);
  });

  it('should_return_error_when_updating_missing_workspace_or_invalid_payload', async () => {
    // Chuẩn bị & Hành động
    const missingUpdate = await manager.updateWorkspaceConfig({
      workspaceId: 'unknown-id',
      ignorePatterns: ['dist']
    });
    const invalidPayload = await manager.updateWorkspaceConfig({ workspaceId: '' });

    // Khẳng định
    expect(missingUpdate.ok).toBe(false);
    if (!missingUpdate.ok) {
      expect(missingUpdate.error.code).toBe('ERR_WORKSPACE_NOT_FOUND');
    }

    expect(invalidPayload.ok).toBe(false);
    if (!invalidPayload.ok) {
      expect(invalidPayload.error.code).toBe('ERR_INVALID_PATH');
    }
  });

  it('should_return_err_db_connection_and_mask_credentials_when_database_fails', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'offline-check');
    await mkdir(projectDir);
    repository.shouldFailConnection = true;

    // Hành động
    const openResult = await manager.openWorkspace({ rootPath: projectDir });
    const listResult = await manager.listWorkspaces();

    // Khẳng định
    expect(openResult.ok).toBe(false);
    if (!openResult.ok) {
      expect(openResult.error.code).toBe('ERR_DB_CONNECTION');
      expect(openResult.error.message).toContain('MONGODB_URI');
      expect(openResult.error.message).toContain('docker compose up -d');
    }

    expect(listResult.ok).toBe(false);
    if (!listResult.ok) {
      expect(listResult.error.code).toBe('ERR_DB_CONNECTION');
    }

    expect(sanitizeMongoUri('mongodb://user:superSecret@localhost:27017/graphlint')).toBe(
      'mongodb://***:***@localhost:27017/graphlint'
    );
    expect(sanitizeMongoUri('mongodb://user:pa/ss?x@localhost:27017/graphlint?w=majority')).toBe(
      'mongodb://***:***@localhost:27017/graphlint?w=majority'
    );
    expect(
      sanitizeMongoUri(
        'mongodb://user:pass@localhost:27017/custom?tlsCertificateKeyFilePassword=keySecret&proxyPassword=proxySecret&appName=dev@local'
      )
    ).toBe(
      'mongodb://***:***@localhost:27017/custom?tlsCertificateKeyFilePassword=***&proxyPassword=***&appName=dev@local'
    );
    expect(sanitizeMongoUri('mongodb://alice:topSecretPass')).toBe('mongodb://***');
    expect(
      redactMongoCredentialsInText('Kết nối thất bại tới mongodb://admin:p@ss/1@127.0.0.1:27017/db')
    ).toBe('Kết nối thất bại tới mongodb://***:***@127.0.0.1:27017/db');
    expect(isMongoConnectionError(new MongoServerError({ message: 'shutdown', code: 11600 }))).toBe(
      true
    );
    expect(isMongoConnectionError(new MongoServerError({ message: 'shutdown', code: 91 }))).toBe(
      true
    );
    expect(
      resolveDatabaseName('mongodb://user:pass@localhost:27017/custom?appName=dev@local')
    ).toBe('custom');
    expect(resolveDatabaseName('mongodb://localhost:27017/graph%6cint')).toBe('graphlint');
    expect(() => resolveDatabaseName('mongodb://localhost:27017/bad%ZZname')).toThrow();
  });

  it('should_return_fixed_fallback_message_when_ipc_handler_catches_unexpected_error', async () => {
    // Chuẩn bị
    const handlers = new Map<string, (event: unknown, ...args: unknown[]) => Promise<unknown>>();
    const mockIpcMain: Pick<IpcMain, 'handle'> = {
      handle: (channel, listener) => {
        handlers.set(channel, listener as (event: unknown, ...args: unknown[]) => Promise<unknown>);
      }
    };
    const fakeMainFrame = { id: 1 };
    const fakeWebContents = { mainFrame: fakeMainFrame };
    const fakeWindow = {
      isDestroyed: () => false,
      webContents: fakeWebContents
    } as unknown as BrowserWindow;
    const authorizedEvent = { sender: fakeWebContents, senderFrame: fakeMainFrame };
    const failingRepo: WorkspaceRepositoryPort = {
      upsertByRootPath: (input) => repository.upsertByRootPath(input),
      findById: (id) => repository.findById(id),
      findAllSortedByUpdated: async () => {
        throw new Error('Internal host 10.0.0.5:27017 leaked detail');
      },
      updateIgnorePatterns: (id, patterns) => repository.updateIgnorePatterns(id, patterns),
      findLatestSnapshotSummary: (id) => repository.findLatestSnapshotSummary(id)
    };
    const failingManager = new WorkspaceManager(failingRepo);

    // Hành động
    registerWorkspaceIpcHandlers({
      ipcMain: mockIpcMain,
      dialog: { showOpenDialog: (async () => ({ canceled: true, filePaths: [] })) as Dialog['showOpenDialog'] },
      getWindow: () => fakeWindow,
      workspaceManager: failingManager
    });
    const listHandler = handlers.get(IPC_CHANNELS.WORKSPACE_LIST);
    const result = (await listHandler?.(authorizedEvent, undefined)) as {
      ok: boolean;
      error?: { code: string; message: string };
    };

    // Khẳng định
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('ERR_INVALID_PATH');
    expect(result.error?.message).toBe('Không thể tải danh sách workspace');
    expect(result.error?.message).not.toContain('10.0.0.5');
  });

  it('should_handle_four_workspace_ipc_channels_and_reject_unauthorized_sender_when_registered', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'ipc-project');
    await mkdir(projectDir);

    const handlers = new Map<string, (event: unknown, ...args: unknown[]) => Promise<unknown>>();
    const mockIpcMain: Pick<IpcMain, 'handle' | 'removeHandler'> = {
      handle: (channel, listener) => {
        handlers.set(channel, listener as (event: unknown, ...args: unknown[]) => Promise<unknown>);
      },
      removeHandler: (channel) => {
        handlers.delete(channel);
      }
    };

    const fakeMainFrame = { id: 1 };
    const fakeWebContents = { mainFrame: fakeMainFrame };
    const fakeWindow = {
      isDestroyed: () => false,
      webContents: fakeWebContents
    } as unknown as BrowserWindow;
    const authorizedEvent = { sender: fakeWebContents, senderFrame: fakeMainFrame };
    const unauthorizedEvent = { sender: { mainFrame: { id: 2 } }, senderFrame: { id: 2 } };

    let dialogCanceled = true;
    const mockDialog: Pick<Dialog, 'showOpenDialog'> = {
      showOpenDialog: (async () => ({
        canceled: dialogCanceled,
        filePaths: dialogCanceled ? [] : [projectDir]
      })) as Dialog['showOpenDialog']
    };

    // Hành động
    registerWorkspaceIpcHandlers({
      ipcMain: mockIpcMain,
      dialog: mockDialog,
      getWindow: () => fakeWindow,
      workspaceManager: manager
    });

    const selectHandler = handlers.get(IPC_CHANNELS.WORKSPACE_SELECT_DIR);
    const openHandler = handlers.get(IPC_CHANNELS.WORKSPACE_OPEN);
    const listHandler = handlers.get(IPC_CHANNELS.WORKSPACE_LIST);
    const updateHandler = handlers.get(IPC_CHANNELS.WORKSPACE_UPDATE_CONFIG);

    const rejectedResp = (await listHandler?.(unauthorizedEvent, undefined)) as {
      ok: boolean;
      error?: { code: string };
    };
    const canceledResp = await selectHandler?.(authorizedEvent, undefined);
    dialogCanceled = false;
    const selectedResp = await selectHandler?.(authorizedEvent, undefined);
    const openedResp = (await openHandler?.(authorizedEvent, { rootPath: projectDir })) as {
      ok: boolean;
      data?: { workspace: WorkspaceDoc };
    };
    const wsId = openedResp.data?.workspace.id ?? '';
    const listedResp = (await listHandler?.(authorizedEvent, undefined)) as {
      ok: boolean;
      data?: { workspaces: WorkspaceDoc[] };
    };
    const updatedResp = (await updateHandler?.(authorizedEvent, {
      workspaceId: wsId,
      ignorePatterns: ['dist', 'tmp']
    })) as {
      ok: boolean;
      data?: { workspace: WorkspaceDoc };
    };
    unregisterWorkspaceIpcHandlers(mockIpcMain);

    // Khẳng định
    expect(rejectedResp.ok).toBe(false);
    expect(rejectedResp.error?.code).toBe('ERR_INVALID_PATH');
    expect(canceledResp).toEqual({ ok: true, data: { canceled: true } });
    expect(selectedResp).toEqual({
      ok: true,
      data: { canceled: false, rootPath: await realpath(projectDir) }
    });
    expect(openedResp.ok).toBe(true);
    expect(listedResp.ok).toBe(true);
    expect(listedResp.data?.workspaces).toHaveLength(1);
    expect(updatedResp.ok).toBe(true);
    expect(updatedResp.data?.workspace.ignorePatterns).toEqual(['dist', 'tmp']);
    expect(handlers.size).toBe(0);
  });
});
