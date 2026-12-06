import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  COLLECTION_NAMES,
  ensureIndexes,
  MongoDatabaseManager,
  REQUIRED_INDEX_NAMES
} from '../../../src/main/db';
import { MongoWorkspaceRepository, WorkspaceManager } from '../../../src/main/workspace';

// Bộ kiểm thử tích hợp MongoDB cho bốn collection, sáu chỉ mục và WorkspaceManager
describe('MongoDB Integration & Workspace Repository', () => {
  const testDbName = `graphlint_test_${Date.now()}_${process.pid}`;
  const localMongoUri = process.env.MONGODB_URI?.trim() || 'mongodb://localhost:27017/graphlint';

  let mongoAvailable = false;
  let probeClient: MongoClient | null = null;
  let dbManager: MongoDatabaseManager | null = null;
  let testDb: Db | null = null;
  let tempRoot: string | null = null;

  beforeAll(async () => {
    probeClient = new MongoClient(localMongoUri, {
      serverSelectionTimeoutMS: 1500,
      connectTimeoutMS: 1500
    });

    try {
      await probeClient.connect();
      const adminPing = await probeClient.db('admin').command({ ping: 1 });
      mongoAvailable = adminPing.ok === 1;
    } catch {
      mongoAvailable = false;
    }

    if (mongoAvailable) {
      dbManager = new MongoDatabaseManager({
        mongodbUri: localMongoUri,
        dbName: testDbName,
        serverSelectionTimeoutMS: 3000,
        connectTimeoutMS: 3000
      });
      testDb = await dbManager.getDb();
      tempRoot = await mkdtemp(path.join(tmpdir(), 'graphlint-mongo-int-'));
    }
  });

  afterAll(async () => {
    if (testDb) {
      await testDb.dropDatabase().catch(() => undefined);
    }
    if (dbManager) {
      await dbManager.close().catch(() => undefined);
    }
    if (probeClient) {
      await probeClient.close().catch(() => undefined);
    }
    if (tempRoot) {
      await rm(tempRoot, { recursive: true, force: true });
    }
  });

  it('should_return_err_db_connection_when_mongodb_server_is_unreachable', async () => {
    // Chuẩn bị
    const unreachableDbManager = new MongoDatabaseManager({
      mongodbUri: 'mongodb://127.0.0.1:1/graphlint_unreachable',
      serverSelectionTimeoutMS: 400,
      connectTimeoutMS: 400
    });
    const repo = new MongoWorkspaceRepository(unreachableDbManager);
    const manager = new WorkspaceManager(repo);

    // Hành động
    const listResult = await manager.listWorkspaces();
    await unreachableDbManager.close();

    // Khẳng định
    expect(listResult.ok).toBe(false);
    if (!listResult.ok) {
      expect(listResult.error.code).toBe('ERR_DB_CONNECTION');
      expect(listResult.error.message).toContain('MONGODB_URI');
      expect(listResult.error.message).toContain('docker compose up -d');
    }
  });

  it('should_redact_uri_and_return_err_db_connection_when_mongodb_uri_is_malformed', async () => {
    // Chuẩn bị
    const malformedDbManager = new MongoDatabaseManager({
      mongodbUri: 'invalid-scheme://user:topSecretPass@localhost:27017/graphlint',
      serverSelectionTimeoutMS: 400,
      connectTimeoutMS: 400
    });
    const repo = new MongoWorkspaceRepository(malformedDbManager);
    const manager = new WorkspaceManager(repo);

    // Hành động
    const listResult = await manager.listWorkspaces();
    await malformedDbManager.close();

    // Khẳng định
    expect(listResult.ok).toBe(false);
    if (!listResult.ok) {
      expect(listResult.error.code).toBe('ERR_DB_CONNECTION');
      expect(JSON.stringify(listResult)).not.toContain('topSecretPass');
    }
  });

  it('should_create_four_collections_and_six_indexes_when_running_ensure_indexes', async (ctx) => {
    // Chuẩn bị
    if (!mongoAvailable || !testDb) {
      ctx.skip();
      return;
    }

    // Hành động
    await ensureIndexes(testDb);
    await ensureIndexes(testDb);
    const collections = await testDb.listCollections({}, { nameOnly: true }).toArray();
    const collectionNames = new Set(collections.map((item) => item.name));

    const foundIndexNames = new Set<string>();
    const uniqueIndexNames = new Set<string>();
    for (const collectionName of Object.values(COLLECTION_NAMES)) {
      const indexes = await testDb.collection(collectionName).indexes();
      for (const indexInfo of indexes) {
        if (typeof indexInfo.name === 'string') {
          foundIndexNames.add(indexInfo.name);
          if (indexInfo.unique === true) {
            uniqueIndexNames.add(indexInfo.name);
          }
        }
      }
    }

    // Khẳng định
    for (const expectedCollection of Object.values(COLLECTION_NAMES)) {
      expect(collectionNames.has(expectedCollection)).toBe(true);
    }
    for (const requiredName of REQUIRED_INDEX_NAMES) {
      expect(foundIndexNames.has(requiredName)).toBe(true);
    }
    expect(uniqueIndexNames.has('ux_workspaces_root_path')).toBe(true);
    expect(uniqueIndexNames.has('ux_snapshot_graphs_snapshot')).toBe(true);
  });

  it('should_persist_and_query_workspace_records_when_using_real_mongodb_repository', async (ctx) => {
    // Chuẩn bị
    if (!mongoAvailable || !dbManager || !tempRoot) {
      ctx.skip();
      return;
    }

    const projectDir = path.join(tempRoot, 'real-mongo-ws');
    await mkdir(projectDir);
    await writeFile(path.join(projectDir, 'tsconfig.json'), '{}', 'utf8');
    const repo = new MongoWorkspaceRepository(dbManager);
    const manager = new WorkspaceManager(repo);

    // Hành động
    const opened = await manager.openWorkspace({ rootPath: projectDir });
    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }

    const updated = await manager.updateWorkspaceConfig({
      workspaceId: opened.data.workspace.id,
      ignorePatterns: ['node_modules', 'coverage']
    });
    const listed = await manager.listWorkspaces();

    // Khẳng định
    expect(opened.data.workspace.name).toBe('real-mongo-ws');
    expect(opened.data.workspace.tsconfigPath).toBe('tsconfig.json');
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.data.workspace.ignorePatterns).toEqual(['node_modules', 'coverage']);
    }
    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.data.workspaces.some((w) => w.id === opened.data.workspace.id)).toBe(true);
    }
  });

  it('should_remain_closed_without_publishing_client_when_close_is_called_during_connect', async (ctx) => {
    // Chuẩn bị
    if (!mongoAvailable) {
      ctx.skip();
      return;
    }

    const raceManager = new MongoDatabaseManager({
      mongodbUri: localMongoUri,
      dbName: testDbName,
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000
    });

    // Hành động
    const connectPromise = raceManager.connect();
    await raceManager.close();
    const settled = await connectPromise.then(
      () => 'resolved',
      () => 'rejected'
    );

    // Khẳng định
    expect(settled).toBe('rejected');
    expect(raceManager.isConnected()).toBe(false);
  });
});
