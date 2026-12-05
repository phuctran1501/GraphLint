import { describe, expect, it } from 'vitest';
import { parseAppEnv } from '../../src/main/env';
import { createMainWindowOptions } from '../../src/main/window';
import { IPC_CHANNELS, err, ok } from '../../src/shared';

// Bộ kiểm thử xác minh cấu hình bảo mật khung Electron và hợp đồng IPC dùng chung
describe('GraphLint Scaffold', () => {
  it('áp dụng cấu hình sandbox nghiêm ngặt cho BrowserWindow', () => {
    const options = createMainWindowOptions('/tmp/preload/index.js');

    expect(options.backgroundColor).toBe('#0B0F17');
    expect(options.webPreferences?.preload).toBe('/tmp/preload/index.js');
    expect(options.webPreferences?.contextIsolation).toBe(true);
    expect(options.webPreferences?.nodeIntegration).toBe(false);
    expect(options.webPreferences?.sandbox).toBe(true);
    expect(options.webPreferences?.webSecurity).toBe(true);
  });

  it('chuẩn hóa biến môi trường với giá trị mặc định an toàn', () => {
    const defaults = parseAppEnv({});
    expect(defaults).toEqual({
      appName: 'graphlint',
      appEnv: 'development',
      logLevel: 'info',
      mongodbUri: 'mongodb://localhost:27017/graphlint'
    });

    const custom = parseAppEnv({
      APP_NAME: 'graphlint-dev',
      APP_ENV: 'production',
      LOG_LEVEL: 'warn',
      MONGODB_URI: 'mongodb://127.0.0.1:27018/custom_db'
    });
    expect(custom).toEqual({
      appName: 'graphlint-dev',
      appEnv: 'production',
      logLevel: 'warn',
      mongodbUri: 'mongodb://127.0.0.1:27018/custom_db'
    });
  });

  it('tạo phong bì IpcResult đúng chuẩn thành công và thất bại', () => {
    const successResult = ok({ ready: true });
    expect(successResult).toEqual({ ok: true, data: { ready: true } });

    const errorResult = err('ERR_INVALID_PATH', 'Đường dẫn không hợp lệ', { path: '/bad' });
    expect(errorResult).toEqual({
      ok: false,
      error: {
        code: 'ERR_INVALID_PATH',
        message: 'Đường dẫn không hợp lệ',
        details: { path: '/bad' }
      }
    });
  });

  it('khai báo đầy đủ 16 kênh IPC chuẩn của GraphLint', () => {
    const channelValues = Object.values(IPC_CHANNELS);
    expect(channelValues).toHaveLength(16);
    expect(new Set(channelValues).size).toBe(16);
  });
});
