import {
  MongoNetworkError,
  MongoNetworkTimeoutError,
  MongoServerError,
  MongoServerSelectionError,
  MongoTopologyClosedError
} from 'mongodb';
import { err, type IpcResult } from '@shared/types';

const REDACTED_MONGO_URI = 'mongodb://***';
const MONGO_SHUTDOWN_ERROR_CODES = new Set<number>([91, 11600]);

// Ngoại lệ chuẩn hóa cho lỗi kết nối hoặc khởi tạo chỉ mục cơ sở dữ liệu MongoDB
export class DatabaseConnectionError extends Error {
  public readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'DatabaseConnectionError';
    this.cause = cause;
  }
}

// Che giá trị các tham số mật khẩu nhạy cảm trong phần query string của chuỗi kết nối
function redactSensitiveQueryParams(uriText: string): string {
  return uriText.replace(
    /([?&](?:tlsCertificateKeyFilePassword|proxyPassword|password)=)[^&#]*/gi,
    '$1***'
  );
}

// Thử che thông tin xác thực bằng bộ phân tích URL chuẩn khi chuỗi kết nối hợp lệ
function trySanitizeParsedMongoUrl(trimmed: string): string | null {
  try {
    const parsed = new URL(trimmed);
    const hasPathAt = parsed.pathname.includes('@');
    const hasHostInSearch = /@[^&#]*\//.test(parsed.search);
    if ((parsed.username.length > 0 || parsed.password.length > 0) && !hasPathAt && !hasHostInSearch) {
      const sanitized = `${parsed.protocol}//***:***@${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
      return redactSensitiveQueryParams(sanitized);
    }
    const afterScheme = trimmed.slice(trimmed.indexOf('://') + 3);
    const beforePath = afterScheme.split('/')[0] ?? '';
    if (!beforePath.includes('@') && !parsed.search.includes('@')) {
      return redactSensitiveQueryParams(trimmed);
    }
  } catch {
    return null;
  }
  return null;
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

  const urlSanitized = trySanitizeParsedMongoUrl(trimmed);
  if (urlSanitized !== null) {
    return urlSanitized;
  }

  const credMatch = trimmed.match(
    /^(mongodb(?:\+srv)?:\/\/)([^\s]*)@([a-zA-Z0-9._[\]-]+(?::\d+)?(?:,[a-zA-Z0-9._[\]-]+(?::\d+)?)*(?:\/[^\s]*|\?[^\s]*)?)$/i
  );
  if (credMatch) {
    return redactSensitiveQueryParams(`${credMatch[1]}***:***@${credMatch[3]}`);
  }

  const prefix = trimmed.slice(0, schemeIndex + 3);
  const rest = trimmed.slice(schemeIndex + 3);
  const atIndex = rest.lastIndexOf('@');
  if (atIndex !== -1) {
    return redactSensitiveQueryParams(`${prefix}***:***@${rest.slice(atIndex + 1)}`);
  }

  return REDACTED_MONGO_URI;
}

// Che mọi chuỗi kết nối MongoDB có thể xuất hiện trong thông điệp lỗi nội bộ
export function redactMongoCredentialsInText(message: string): string {
  return message.replace(
    /mongodb(?:\+srv)?:\/\/(?:[^\r\n]*?@[^\s"'`]*|[^\s"'`]+)/gi,
    (matched) => (/\s/.test(matched) ? REDACTED_MONGO_URI : sanitizeMongoUri(matched))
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

  if (
    error instanceof MongoServerError &&
    typeof error.code === 'number' &&
    MONGO_SHUTDOWN_ERROR_CODES.has(error.code)
  ) {
    return true;
  }

  if (error instanceof Error) {
    return /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|ECONNRESET|Server selection timed out|Topology is closed/.test(
      error.message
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
