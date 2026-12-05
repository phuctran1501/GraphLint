// Cấu hình môi trường cục bộ đã chuẩn hóa cho tiến trình Main
export interface AppEnv {
  appName: string;
  appEnv: 'development' | 'staging' | 'production';
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  mongodbUri: string;
}

const VALID_ENVS = new Set<AppEnv['appEnv']>(['development', 'staging', 'production']);
const VALID_LOG_LEVELS = new Set<AppEnv['logLevel']>(['debug', 'info', 'warn', 'error']);

// Đọc và chuẩn hóa biến môi trường ứng dụng với giá trị mặc định an toàn
export function parseAppEnv(rawEnv: NodeJS.ProcessEnv): AppEnv {
  const rawAppName = rawEnv.APP_NAME?.trim();
  const rawAppEnv = rawEnv.APP_ENV?.trim() as AppEnv['appEnv'] | undefined;
  const rawLogLevel = rawEnv.LOG_LEVEL?.trim() as AppEnv['logLevel'] | undefined;
  const rawMongoUri = rawEnv.MONGODB_URI?.trim();

  return {
    appName: rawAppName && rawAppName.length > 0 ? rawAppName : 'graphlint',
    appEnv: rawAppEnv && VALID_ENVS.has(rawAppEnv) ? rawAppEnv : 'development',
    logLevel: rawLogLevel && VALID_LOG_LEVELS.has(rawLogLevel) ? rawLogLevel : 'info',
    mongodbUri:
      rawMongoUri && rawMongoUri.length > 0 ? rawMongoUri : 'mongodb://localhost:27017/graphlint'
  };
}
