import { describe, expect, it } from 'vitest';
import { createStructuredLogger, type StructuredLogEntry } from '../../src/main/logger';

// Bộ kiểm thử đơn vị cho bộ ghi nhật ký có cấu trúc JSON và che thông tin nhạy cảm
describe('Structured JSON Logger', () => {
  it('should_emit_valid_json_entry_with_timestamp_when_logging_info', () => {
    // Chuẩn bị
    const entries: StructuredLogEntry[] = [];
    const logger = createStructuredLogger({
      minLevel: 'debug',
      sink: (entry) => entries.push(entry)
    });

    // Hành động
    logger.info('Khởi động dịch vụ thành công', { workspaceCount: 2 });

    // Khẳng định
    expect(entries).toHaveLength(1);
    expect(entries[0]?.level).toBe('info');
    expect(entries[0]?.message).toBe('Khởi động dịch vụ thành công');
    expect(entries[0]?.context).toEqual({ workspaceCount: 2 });
    expect(Number.isNaN(Date.parse(entries[0]?.timestamp ?? ''))).toBe(false);
  });

  it('should_filter_lower_levels_when_min_level_is_warn', () => {
    // Chuẩn bị
    const entries: StructuredLogEntry[] = [];
    const logger = createStructuredLogger({
      minLevel: 'warn',
      sink: (entry) => entries.push(entry)
    });

    // Hành động
    logger.debug('Thông điệp debug');
    logger.info('Thông điệp info');
    logger.warn('Cảnh báo cần ghi nhận');
    logger.error('Lỗi nghiêm trọng');

    // Khẳng định
    expect(entries.map((item) => item.level)).toEqual(['warn', 'error']);
  });

  it('should_redact_mongo_credentials_when_logging_message_context_and_error', () => {
    // Chuẩn bị
    const entries: StructuredLogEntry[] = [];
    const logger = createStructuredLogger({
      minLevel: 'debug',
      sink: (entry) => entries.push(entry)
    });
    const secretUri = 'mongodb://admin:topSecret123@localhost:27017/graphlint';

    // Hành động
    logger.error(
      `Lỗi kết nối tới ${secretUri}`,
      { target: secretUri },
      new Error(`Socket closed for ${secretUri}`)
    );

    // Khẳng định
    expect(entries).toHaveLength(1);
    const serialized = JSON.stringify(entries[0]);
    expect(serialized).not.toContain('topSecret123');
    expect(entries[0]?.context?.target).toBe('mongodb://***:***@localhost:27017/graphlint');
    expect(entries[0]?.error?.message).toBe(
      'Socket closed for mongodb://***:***@localhost:27017/graphlint'
    );
  });
});
