import { MongoParseError } from 'mongodb';
import { redactMongoCredentialsInText } from './db/errors';

// Cấp độ nhật ký có cấu trúc theo biến môi trường LOG_LEVEL
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// Thông tin lỗi đã làm sạch trước khi ghi vào nhật ký JSON
export interface StructuredLogError {
  name: string;
  message: string;
  stack?: string;
}

// Bản ghi nhật ký có cấu trúc chuẩn JSON của tiến trình Main
export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  error?: StructuredLogError;
}

// Giao diện ghi nhật ký cho phép thay thế và điều chỉnh mức lọc khi chạy ứng dụng
export interface StructuredLogger {
  setMinLevel(level: LogLevel): void;
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>, error?: unknown): void;
  error(message: string, context?: Record<string, unknown>, error?: unknown): void;
}

// Tùy chọn khởi tạo bộ ghi nhật ký có cấu trúc
export interface CreateStructuredLoggerOptions {
  minLevel?: LogLevel;
  sink?: (entry: StructuredLogEntry) => void;
}

const LOG_LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

// Che toàn bộ thông tin nhạy cảm bên trong đối tượng ngữ cảnh nhật ký
function sanitizeContext(context?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!context) {
    return undefined;
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    cleaned[key] = typeof value === 'string' ? redactMongoCredentialsInText(value) : value;
  }
  return cleaned;
}

// Chuẩn hóa lỗi sang cấu trúc an toàn không chứa chuỗi kết nối có mật khẩu
function serializeLogError(error: unknown): StructuredLogError | undefined {
  if (error === undefined) {
    return undefined;
  }

  if (error instanceof MongoParseError) {
    return {
      name: error.name,
      message: 'Chuỗi kết nối MongoDB không đúng định dạng'
    };
  }

  if (error instanceof Error) {
    return {
      name: error.name,
      message: redactMongoCredentialsInText(error.message),
      stack: error.stack ? redactMongoCredentialsInText(error.stack) : undefined
    };
  }

  return {
    name: 'UnknownError',
    message: redactMongoCredentialsInText(String(error))
  };
}

// Xuất bản ghi nhật ký JSON ra kênh chuẩn tương ứng mức độ cảnh báo
function writeEntryToConsole(entry: StructuredLogEntry): void {
  if (process.env.VITEST === 'true') {
    return;
  }

  const line = JSON.stringify(entry);
  if (entry.level === 'error') {
    console.error(line);
    return;
  }
  if (entry.level === 'warn') {
    console.warn(line);
    return;
  }
  console.log(line);
}

// Khởi tạo bộ ghi nhật ký JSON có cấu trúc không lộ thông tin nhạy cảm
export function createStructuredLogger(
  options: CreateStructuredLoggerOptions = {}
): StructuredLogger {
  let minWeight = LOG_LEVEL_WEIGHT[options.minLevel ?? 'info'];
  const sink = options.sink ?? writeEntryToConsole;

  const emit = (
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: unknown
  ): void => {
    if (LOG_LEVEL_WEIGHT[level] < minWeight) {
      return;
    }

    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: redactMongoCredentialsInText(message)
    };

    const safeContext = sanitizeContext(context);
    if (safeContext && Object.keys(safeContext).length > 0) {
      entry.context = safeContext;
    }

    const safeError = serializeLogError(error);
    if (safeError) {
      entry.error = safeError;
    }

    sink(entry);
  };

  return {
    setMinLevel: (level) => {
      minWeight = LOG_LEVEL_WEIGHT[level];
    },
    debug: (message, context) => emit('debug', message, context),
    info: (message, context) => emit('info', message, context),
    warn: (message, context, error) => emit('warn', message, context, error),
    error: (message, context, error) => emit('error', message, context, error)
  };
}

// Thực thể nhật ký mặc định dùng chung trong tiến trình Main
export const appLogger = createStructuredLogger({ minLevel: 'info' });
