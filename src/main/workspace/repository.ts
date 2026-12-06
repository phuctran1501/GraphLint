import { ObjectId, type UpdateFilter } from 'mongodb';
import type { SnapshotListItem, WorkspaceDoc } from '@shared/types';
import {
  COLLECTION_NAMES,
  MongoDatabaseManager,
  SCHEMA_VERSION,
  toSnapshotListItem,
  toWorkspaceDoc,
  type SnapshotMongoDoc,
  type WorkspaceMongoDoc
} from '../db';
import { workspacePersistSchema } from './schemas';

// Dữ liệu đầu vào đã chuẩn hóa để tạo mới hoặc cập nhật bản ghi workspace
export interface WorkspaceUpsertInput {
  name: string;
  rootPath: string;
  ignorePatterns: string[];
  tsconfigPath: string | null;
  overwriteIgnorePatterns: boolean;
}

// Cổng giao tiếp lưu trữ dữ liệu workspace tách biệt khỏi chi tiết MongoDB driver
export interface WorkspaceRepositoryPort {
  upsertByRootPath(input: WorkspaceUpsertInput): Promise<WorkspaceDoc>;
  findById(workspaceId: string): Promise<WorkspaceDoc | null>;
  findAllSortedByUpdated(): Promise<WorkspaceDoc[]>;
  updateIgnorePatterns(workspaceId: string, ignorePatterns: string[]): Promise<WorkspaceDoc | null>;
  findLatestSnapshotSummary(workspaceId: string): Promise<SnapshotListItem | undefined>;
}

// Xây dựng câu lệnh cập nhật MongoDB tách riêng phần chèn mới và cập nhật định kỳ
function buildWorkspaceUpsertUpdate(
  validated: {
    schemaVersion: number;
    name: string;
    rootPath: string;
    ignorePatterns: string[];
    tsconfigPath: string | null;
  },
  overwriteIgnorePatterns: boolean,
  now: Date
): UpdateFilter<WorkspaceMongoDoc> {
  const setFields: Partial<WorkspaceMongoDoc> = {
    schemaVersion: validated.schemaVersion,
    name: validated.name,
    tsconfigPath: validated.tsconfigPath,
    updatedAt: now
  };

  const setOnInsertFields: Partial<WorkspaceMongoDoc> = {
    rootPath: validated.rootPath,
    lastScannedAt: null,
    createdAt: now
  };

  if (overwriteIgnorePatterns) {
    setFields.ignorePatterns = validated.ignorePatterns;
  } else {
    setOnInsertFields.ignorePatterns = validated.ignorePatterns;
  }

  return {
    $set: setFields,
    $setOnInsert: setOnInsertFields
  };
}

// Hiện thực lưu trữ workspace trên MongoDB sử dụng các collection và chỉ mục chuẩn
export class MongoWorkspaceRepository implements WorkspaceRepositoryPort {
  private readonly dbManager: MongoDatabaseManager;

  constructor(dbManager: MongoDatabaseManager) {
    this.dbManager = dbManager;
  }

  // Tạo mới hoặc cập nhật thông tin workspace dựa theo đường dẫn gốc duy nhất
  public async upsertByRootPath(input: WorkspaceUpsertInput): Promise<WorkspaceDoc> {
    const validated = workspacePersistSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      name: input.name,
      rootPath: input.rootPath,
      ignorePatterns: input.ignorePatterns,
      tsconfigPath: input.tsconfigPath
    });

    const db = await this.dbManager.getDb();
    const collection = db.collection<WorkspaceMongoDoc>(COLLECTION_NAMES.WORKSPACES);
    const update = buildWorkspaceUpsertUpdate(validated, input.overwriteIgnorePatterns, new Date());

    const updated = await collection.findOneAndUpdate(
      { rootPath: validated.rootPath },
      update,
      {
        upsert: true,
        returnDocument: 'after'
      }
    );

    if (!updated) {
      throw new Error('Không thể đọc lại bản ghi workspace sau khi lưu vào MongoDB');
    }

    return toWorkspaceDoc(updated);
  }

  // Tìm một workspace theo mã định danh ObjectId dạng chuỗi hex
  public async findById(workspaceId: string): Promise<WorkspaceDoc | null> {
    if (!ObjectId.isValid(workspaceId)) {
      return null;
    }

    const db = await this.dbManager.getDb();
    const collection = db.collection<WorkspaceMongoDoc>(COLLECTION_NAMES.WORKSPACES);
    const found = await collection.findOne({ _id: new ObjectId(workspaceId) });
    return found ? toWorkspaceDoc(found) : null;
  }

  // Lấy toàn bộ danh sách workspace sắp xếp theo thời điểm cập nhật mới nhất trước
  public async findAllSortedByUpdated(): Promise<WorkspaceDoc[]> {
    const db = await this.dbManager.getDb();
    const collection = db.collection<WorkspaceMongoDoc>(COLLECTION_NAMES.WORKSPACES);
    const docs = await collection.find({}).sort({ updatedAt: -1 }).toArray();
    return docs.map(toWorkspaceDoc);
  }

  // Cập nhật danh sách mẫu thư mục bỏ qua của một workspace đang tồn tại
  public async updateIgnorePatterns(
    workspaceId: string,
    ignorePatterns: string[]
  ): Promise<WorkspaceDoc | null> {
    if (!ObjectId.isValid(workspaceId)) {
      return null;
    }

    const db = await this.dbManager.getDb();
    const collection = db.collection<WorkspaceMongoDoc>(COLLECTION_NAMES.WORKSPACES);
    const updated = await collection.findOneAndUpdate(
      { _id: new ObjectId(workspaceId) },
      {
        $set: {
          ignorePatterns: [...ignorePatterns],
          updatedAt: new Date()
        }
      },
      { returnDocument: 'after' }
    );

    return updated ? toWorkspaceDoc(updated) : null;
  }

  // Truy xuất bản tóm tắt snapshot mới nhất của workspace nếu có
  public async findLatestSnapshotSummary(
    workspaceId: string
  ): Promise<SnapshotListItem | undefined> {
    if (!ObjectId.isValid(workspaceId)) {
      return undefined;
    }

    const db = await this.dbManager.getDb();
    const collection = db.collection<SnapshotMongoDoc>(COLLECTION_NAMES.SNAPSHOTS);
    const docs = await collection
      .find({ workspaceId: new ObjectId(workspaceId) })
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray();

    return docs.length > 0 ? toSnapshotListItem(docs[0]) : undefined;
  }
}
