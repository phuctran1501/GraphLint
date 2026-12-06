import { MongoClient, type Db } from 'mongodb';
import { appLogger } from '../logger';
import { DatabaseConnectionError, sanitizeMongoUri } from './errors';
import { ensureIndexes } from './indexes';

// Tham số cấu hình cho lớp quản lý kết nối MongoDB
export interface MongoDatabaseOptions {
  mongodbUri: string;
  dbName?: string;
  serverSelectionTimeoutMS?: number;
  connectTimeoutMS?: number;
}

const DEFAULT_DB_NAME = 'graphlint';
const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 3000;
const DEFAULT_CONNECT_TIMEOUT_MS = 3000;

// Trích xuất tên cơ sở dữ liệu từ chuỗi kết nối hoặc giá trị cấu hình ưu tiên
export function resolveDatabaseName(mongodbUri: string, explicitDbName?: string): string {
  const trimmedExplicit = explicitDbName?.trim();
  if (trimmedExplicit && trimmedExplicit.length > 0) {
    return trimmedExplicit;
  }

  const sanitized = sanitizeMongoUri(mongodbUri);
  const schemeIndex = sanitized.indexOf('://');
  if (schemeIndex !== -1) {
    const afterScheme = sanitized.slice(schemeIndex + 3);
    const slashIndex = afterScheme.indexOf('/');
    if (slashIndex !== -1) {
      const pathAndQuery = afterScheme.slice(slashIndex + 1);
      const queryIndex = pathAndQuery.indexOf('?');
      const rawDbPath = (
        queryIndex === -1 ? pathAndQuery : pathAndQuery.slice(0, queryIndex)
      ).trim();
      if (rawDbPath.length > 0) {
        return rawDbPath;
      }
    }
  }

  return DEFAULT_DB_NAME;
}

// Lớp quản lý vòng đời kết nối MongoDB dạng singleton và khởi tạo chỉ mục an toàn
export class MongoDatabaseManager {
  private readonly options: MongoDatabaseOptions;
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private connectingPromise: Promise<Db> | null = null;

  constructor(options: MongoDatabaseOptions) {
    this.options = options;
  }

  // Trả về chuỗi kết nối đã che thông tin nhạy cảm để phục vụ chẩn đoán an toàn
  public getSanitizedTarget(): string {
    return sanitizeMongoUri(this.options.mongodbUri);
  }

  // Kết nối tới MongoDB, kiểm tra ping và đảm bảo bốn collection cùng sáu chỉ mục
  public async connect(): Promise<Db> {
    if (this.db) {
      return this.db;
    }

    if (this.connectingPromise) {
      return this.connectingPromise;
    }

    this.connectingPromise = this.performConnect();
    try {
      return await this.connectingPromise;
    } finally {
      this.connectingPromise = null;
    }
  }

  // Lấy thực thể Db đã sẵn sàng sử dụng hoặc tự động kết nối khi chưa khởi tạo
  public async getDb(): Promise<Db> {
    return this.connect();
  }

  // Kiểm tra nhanh tình trạng phản hồi của máy chủ MongoDB
  public async ping(): Promise<boolean> {
    const db = await this.getDb();
    const result = await db.command({ ping: 1 });
    return result.ok === 1;
  }

  // Đóng kết nối MongoDB an toàn khi ứng dụng thoát hoặc kết thúc kiểm thử
  public async close(): Promise<void> {
    const activeClient = this.client;
    this.client = null;
    this.db = null;
    this.connectingPromise = null;

    if (activeClient) {
      await activeClient.close();
    }
  }

  private async performConnect(): Promise<Db> {
    const uri = this.options.mongodbUri.trim();
    if (uri.length === 0) {
      throw new DatabaseConnectionError('Biến môi trường MONGODB_URI đang bị bỏ trống');
    }

    let client: MongoClient | null = null;

    try {
      client = new MongoClient(uri, {
        serverSelectionTimeoutMS:
          this.options.serverSelectionTimeoutMS ?? DEFAULT_SERVER_SELECTION_TIMEOUT_MS,
        connectTimeoutMS: this.options.connectTimeoutMS ?? DEFAULT_CONNECT_TIMEOUT_MS
      });

      await client.connect();
      const dbName = resolveDatabaseName(uri, this.options.dbName);
      const db = client.db(dbName);
      await db.command({ ping: 1 });
      await ensureIndexes(db);
      this.client = client;
      this.db = db;
      return db;
    } catch (error: unknown) {
      if (client) {
        await this.closeFailedClient(client);
      }
      this.client = null;
      this.db = null;
      appLogger.warn(
        'Kết nối cơ sở dữ liệu MongoDB thất bại',
        { target: sanitizeMongoUri(uri) },
        error
      );
      throw new DatabaseConnectionError(
        `Không thể kết nối MongoDB tại ${sanitizeMongoUri(uri)}`,
        error
      );
    }
  }

  private async closeFailedClient(client: MongoClient): Promise<void> {
    try {
      await client.close();
    } catch (closeError: unknown) {
      appLogger.warn('Không thể đóng MongoClient tạm sau lỗi kết nối', undefined, closeError);
    }
  }
}
