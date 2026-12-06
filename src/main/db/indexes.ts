import type { Db, IndexDirection } from 'mongodb';
import { COLLECTION_NAMES, COLLECTION_VALIDATORS, type CollectionName } from './collections';

// Danh sách sáu tên chỉ mục chuẩn theo tài liệu thiết kế cơ sở dữ liệu
export const REQUIRED_INDEX_NAMES = [
  'ux_workspaces_root_path',
  'idx_workspaces_updated',
  'idx_lint_rules_workspace_enabled',
  'idx_snapshots_workspace_created',
  'ux_snapshot_graphs_snapshot',
  'idx_snapshot_graphs_workspace'
] as const;

interface IndexDefinition {
  collection: CollectionName;
  name: (typeof REQUIRED_INDEX_NAMES)[number];
  keys: Record<string, IndexDirection>;
  unique?: boolean;
}

const INDEX_DEFINITIONS: readonly IndexDefinition[] = [
  {
    collection: COLLECTION_NAMES.WORKSPACES,
    name: 'ux_workspaces_root_path',
    keys: { rootPath: 1 },
    unique: true
  },
  {
    collection: COLLECTION_NAMES.WORKSPACES,
    name: 'idx_workspaces_updated',
    keys: { updatedAt: -1 }
  },
  {
    collection: COLLECTION_NAMES.LINT_RULES,
    name: 'idx_lint_rules_workspace_enabled',
    keys: { workspaceId: 1, enabled: 1 }
  },
  {
    collection: COLLECTION_NAMES.SNAPSHOTS,
    name: 'idx_snapshots_workspace_created',
    keys: { workspaceId: 1, createdAt: -1 }
  },
  {
    collection: COLLECTION_NAMES.SNAPSHOT_GRAPHS,
    name: 'ux_snapshot_graphs_snapshot',
    keys: { snapshotId: 1 },
    unique: true
  },
  {
    collection: COLLECTION_NAMES.SNAPSHOT_GRAPHS,
    name: 'idx_snapshot_graphs_workspace',
    keys: { workspaceId: 1 }
  }
];

const MONGO_NAMESPACE_EXISTS_CODE = 48;

// Kiểm tra lỗi đã tồn tại namespace khi tạo collection song song
function isNamespaceExistsError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const mongoErr = error as Error & { code?: number; codeName?: string };
  return mongoErr.code === MONGO_NAMESPACE_EXISTS_CODE || mongoErr.codeName === 'NamespaceExists';
}

// Tạo collection mới hoặc cập nhật JSON Schema validator cho collection đã tồn tại
async function ensureCollectionValidator(
  db: Db,
  collectionName: CollectionName,
  existingNames: Set<string>
): Promise<void> {
  const validator = COLLECTION_VALIDATORS[collectionName];
  const validationOptions = {
    validator,
    validationLevel: 'moderate',
    validationAction: 'error'
  };

  if (!existingNames.has(collectionName)) {
    try {
      await db.createCollection(collectionName, validationOptions);
      return;
    } catch (error: unknown) {
      if (!isNamespaceExistsError(error)) {
        throw error;
      }
    }
  }

  await db.command({
    collMod: collectionName,
    ...validationOptions
  });
}

// Đảm bảo bốn collection cùng bộ kiểm tra JSON Schema và sáu chỉ mục chuẩn đã tồn tại
export async function ensureIndexes(db: Db): Promise<void> {
  const existingCollections = await db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = new Set(existingCollections.map((item) => item.name));

  for (const collectionName of Object.values(COLLECTION_NAMES)) {
    await ensureCollectionValidator(db, collectionName, existingNames);
  }

  for (const definition of INDEX_DEFINITIONS) {
    await db.collection(definition.collection).createIndex(definition.keys, {
      name: definition.name,
      unique: definition.unique ?? false
    });
  }
}
