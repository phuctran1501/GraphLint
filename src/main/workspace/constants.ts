// Danh sách thư mục hệ thống mặc định bị loại trừ khi quét mã nguồn theo BR-001
export const DEFAULT_IGNORE_PATTERNS = [
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next'
] as const;
