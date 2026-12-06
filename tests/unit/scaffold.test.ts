import { describe, expect, it } from 'vitest';
import { parseAppEnv } from '../../src/main/env';
import { createMainWindowOptions } from '../../src/main/window';
import { IPC_CHANNELS, err, ok } from '../../src/shared';

// Bộ kiểm thử xác minh cấu hình bảo mật khung Electron và hợp đồng IPC dùng chung
describe('GraphLint Scaffold', () => {
  it('should_enforce_strict_sandbox_options_when_creating_main_window', () => {
    // Chuẩn bị
    const preloadPath = '/tmp/preload/index.js';

    // Hành động
    const options = createMainWindowOptions(preloadPath);

    // Khẳng định
    expect(options.backgroundColor).toBe('#0B0F17');
    expect(options.webPreferences?.preload).toBe(preloadPath);
    expect(options.webPreferences?.contextIsolation).toBe(true);
    expect(options.webPreferences?.nodeIntegration).toBe(false);
    expect(options.webPreferences?.sandbox).toBe(true);
    expect(options.webPreferences?.webSecurity).toBe(true);
  });

  it('should_parse_app_env_with_safe_defaults_when_env_is_missing_or_custom', () => {
    // Chuẩn bị
    const emptyEnv = {};
    const customEnv = {
      APP_NAME: 'graphlint-dev',
      APP_ENV: 'production',
      LOG_LEVEL: 'warn',
      MONGODB_URI: 'mongodb://127.0.0.1:27018/custom_db'
    };

    // Hành động
    const defaults = parseAppEnv(emptyEnv);
    const custom = parseAppEnv(customEnv);

    // Khẳng định
    expect(defaults).toEqual({
      appName: 'graphlint',
      appEnv: 'development',
      logLevel: 'info',
      mongodbUri: 'mongodb://localhost:27017/graphlint'
    });
    expect(custom).toEqual({
      appName: 'graphlint-dev',
      appEnv: 'production',
      logLevel: 'warn',
      mongodbUri: 'mongodb://127.0.0.1:27018/custom_db'
    });
  });

  it('should_build_standard_ipc_result_envelopes_when_calling_ok_and_err', () => {
    // Chuẩn bị
    const payload = { ready: true };
    const details = { path: '/bad' };

    // Hành động
    const successResult = ok(payload);
    const errorResult = err('ERR_INVALID_PATH', 'Đường dẫn không hợp lệ', details);

    // Khẳng định
    expect(successResult).toEqual({ ok: true, data: { ready: true } });
    expect(errorResult).toEqual({
      ok: false,
      error: {
        code: 'ERR_INVALID_PATH',
        message: 'Đường dẫn không hợp lệ',
        details: { path: '/bad' }
      }
    });
  });

  it('should_expose_sixteen_unique_ipc_channels_when_reading_contract', () => {
    // Chuẩn bị & Hành động
    const channelValues = Object.values(IPC_CHANNELS);

    // Khẳng định
    expect(channelValues).toHaveLength(16);
    expect(new Set(channelValues).size).toBe(16);
  });
});
