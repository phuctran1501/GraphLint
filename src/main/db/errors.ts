import {
  MongoNetworkError,
  MongoNetworkTimeoutError,
  MongoServerSelectionError,
  MongoTopologyClosedError
} from 'mongodb';
import { err, type IpcResult } from '@shared/types';

// Ngoại lệ chuẩn hóa cho lỗi kết nối hoặc khởi tạo chỉ mục cơ sở dữ liệu MongoDB
export class DatabaseConnectionError extends Error {
  public readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'DatabaseConnectionError';
    this.cause = cause;
  }
}

// Che thông tin tài khoản và mật khẩu trong chuỗi kết nối MongoDB trước khi ghi log hoặc trả về giao diện
export function sanitizeMongoUri(rawUri: string): string {
  const trimmed = rawUri.trim();
  if (trimmed.length === 0) {
    return '';
  }

  const schemeIndex = trimmed.indexOf('://');
  if (schemeIndex === -1) {
    return trimmed;
  }

  // Ưu tiên khớp cụm host sau dấu a còng để xử lý cả mật khẩu chưa mã hóa chứa dấu gạch chéo hoặc hỏi chấm
  const credMatch = trimmed.match(
    /^(mongodb(?:\+srv)?:\/\/)([^\s]*)@([a-zA-Z0-9._[\]-]+(?::\d+)?(?:,[a-zA-Z0-9._[\]-]+(?::\d+)?)*(?:\/.*|\?.*)?)$/i
  );
  if (credMatch) {
    return `${credMatch[1]}***:***@${credMatch[3]}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username.length > 0 || parsed.password.length > 0) {
      return `${parsed.protocol}//***:***@${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    const prefix = trimmed.slice(0, schemeIndex + 3);
    const rest = trimmed.slice(schemeIndex + 3);
    const atIndex = rest.lastIndexOf('@');
    if (atIndex !== -1) {
      return `${prefix}***:***@${rest.slice(atIndex + 1)}`;
    }
  }

  return trimmed;
}

// Che mọi chuỗi kết nối MongoDB có thể xuất hiện trong thông điệp lỗi nội bộ
export function redactMongoCredentialsInText(message: string): string {
  return message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, (matched) =>
    sanitizeMongoUri(matched)
  );
}

// Tạo thông điệp hướng dẫn người dùng khắc phục lỗi kết nối MongoDB cục bộ
export function buildDbConnectionMessage(): string {
  return 'Không thể kết nối tới cơ sở dữ liệu MongoDB. Vui lòng kiểm tra biến môi trường MONGODB_URI, đảm bảo dịch vụ MongoDB cục bộ đang chạy hoặc thực thi lệnh docker compose up -d.';
}

// Nhận diện lỗi liên quan tới kết nối mạng hoặc máy chủ MongoDB không sẵn sàng
export function isMongoConnectionError(error: unknown): boolean {
  if (error instanceof DatabaseConnectionError) {
    return true;
  }

  if (
    error instanceof MongoServerSelectionError ||
    error instanceof MongoNetworkError ||
    error instanceof MongoNetworkTimeoutError ||
    error instanceof MongoTopologyClosedError
  ) {
    return true;
  }

  if (error instanceof Error) {
    const message = error.message;
    return (
      message.includes('ECONNREFUSED') ||
      message.includes('ETIMEDOUT') ||
      message.includes('ENOTFOUND') ||
      message.includes('ECONNRESET') ||
      message.includes('Server selection timed out') ||
      message.includes('Topology is closed')
    );
  }

  return false;
}

// Chuyển đổi lỗi kết nối MongoDB thành phong bì IpcResult chuẩn mã ERR_DB_CONNECTION
export function toDbConnectionIpcError(
  error: unknown,
  sanitizedTarget?: string
): IpcResult<never> {
  const rawCauseMessage =
    error instanceof DatabaseConnectionError
      ? error.cause instanceof Error
        ? error.cause.message
        : error.message
      : error instanceof Error
        ? error.message
        : 'Lỗi không xác định khi kết nối cơ sở dữ liệu';

  const details: Record<string, string> = {
    reason: redactMongoCredentialsInText(rawCauseMessage)
  };
  if (sanitizedTarget) {
    details.target = sanitizeMongoUri(sanitizedTarget);
  }

  return err('ERR_DB_CONNECTION', buildDbConnectionMessage(), details);
}
