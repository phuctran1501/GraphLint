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

// Trích xuất phần đường dẫn tên cơ sở dữ liệu trực tiếp từ chuỗi URI gốc
function extractRawDbPath(mongodbUri: string): string {
  try {
    const parsed = new URL(mongodbUri);
    return parsed.pathname.replace(/^\/+/, '').trim();
  } catch {
    const schemeIndex = mongodbUri.indexOf('://');
    if (schemeIndex === -1) {
      return '';
    }
    const withoutQuery = mongodbUri.slice(schemeIndex + 3).split('?')[0] ?? '';
    const atIndex = withoutQuery.lastIndexOf('@');
    const hostAndPath = atIndex === -1 ? withoutQuery : withoutQuery.slice(atIndex + 1);
    const slashIndex = hostAndPath.indexOf('/');
    return slashIndex === -1 ? '' : hostAndPath.slice(slashIndex + 1).trim();
  }
}

// Trích xuất tên cơ sở dữ liệu từ chuỗi kết nối gốc hoặc giá trị cấu hình ưu tiên
export function resolveDatabaseName(mongodbUri: string, explicitDbName?: string): string {
  const trimmedExplicit = explicitDbName?.trim();
  if (trimmedExplicit && trimmedExplicit.length > 0) {
    return trimmedExplicit;
  }

  const rawDbPath = extractRawDbPath(mongodbUri.trim());
  if (rawDbPath.length > 0) {
    return decodeURIComponent(rawDbPath);
  }

  return DEFAULT_DB_NAME;
}

// Lớp quản lý vòng đời kết nối MongoDB dạng singleton và khởi tạo chỉ mục an toàn
export class MongoDatabaseManager {
  private readonly options: MongoDatabaseOptions;
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private connectingPromise: Promise<Db> | null = null;
  private connectionEpoch = 0;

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

    const epoch = this.connectionEpoch;
    const attempt = this.performConnect(epoch);
    this.connectingPromise = attempt;
    try {
      return await attempt;
    } finally {
      if (this.connectingPromise === attempt) {
        this.connectingPromise = null;
      }
    }
  }

  // Kiểm tra trình quản lý hiện có đang giữ kết nối mở hay không
  public isConnected(): boolean {
    return this.client !== null && this.db !== null;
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

  // Đóng kết nối MongoDB an toàn và chờ lượt kết nối đang dở kết thúc nếu có
  public async close(): Promise<void> {
    this.connectionEpoch += 1;
    const pending = this.connectingPromise;
    const activeClient = this.client;
    this.client = null;
    this.db = null;
    this.connectingPromise = null;

    if (activeClient) {
      await activeClient.close();
    }

    if (pending) {
      await this.awaitPendingClose(pending);
    }
  }

  private async awaitPendingClose(pending: Promise<Db>): Promise<void> {
    try {
      await pending;
    } catch (error: unknown) {
      appLogger.debug('Lượt kết nối đang chờ đã dừng sau lệnh đóng', {
        reason: error instanceof Error ? error.message : 'unknown'
      });
    }
  }

  private async performConnect(epoch: number): Promise<Db> {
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
      const db = client.db(resolveDatabaseName(uri, this.options.dbName));
      await db.command({ ping: 1 });
      await ensureIndexes(db);

      if (epoch !== this.connectionEpoch) {
        const staleClient = client;
        client = null;
        await this.closeClientSafely(staleClient);
        throw new DatabaseConnectionError('Kết nối MongoDB đã bị đóng trong quá trình khởi tạo');
      }

      this.client = client;
      this.db = db;
      return db;
    } catch (error: unknown) {
      if (client) {
        await this.closeClientSafely(client);
      }
      if (epoch === this.connectionEpoch) {
        this.client = null;
        this.db = null;
      }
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

  private async closeClientSafely(client: MongoClient): Promise<void> {
    try {
      await client.close();
    } catch (closeError: unknown) {
      appLogger.warn('Không thể đóng MongoClient tạm sau lỗi kết nối', undefined, closeError);
    }
  }
}
