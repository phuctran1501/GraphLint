import { z } from 'zod';

// Giới hạn kích thước đầu vào hợp lệ cho các thao tác quản lý workspace
export const MAX_ROOT_PATH_LENGTH = 4096;
export const MAX_IGNORE_PATTERN_LENGTH = 256;
export const MAX_IGNORE_PATTERNS_COUNT = 200;
export const MAX_WORKSPACE_ID_LENGTH = 64;

// Lược đồ kiểm tra dữ liệu đầu vào khi mở một workspace cục bộ
export const workspaceOpenInputSchema = z.object({
  rootPath: z
    .string()
    .min(1)
    .max(MAX_ROOT_PATH_LENGTH)
    .refine((value) => value.trim().length > 0, {
      message: 'Đường dẫn thư mục không được chỉ chứa khoảng trắng'
    }),
  ignorePatterns: z
    .array(z.string().max(MAX_IGNORE_PATTERN_LENGTH))
    .max(MAX_IGNORE_PATTERNS_COUNT)
    .optional()
});

// Lược đồ kiểm tra dữ liệu đầu vào khi cập nhật danh sách bỏ qua của workspace
export const workspaceUpdateConfigInputSchema = z.object({
  workspaceId: z
    .string()
    .trim()
    .min(1)
    .max(MAX_WORKSPACE_ID_LENGTH)
    .regex(/^[a-zA-Z0-9_-]+$/),
  ignorePatterns: z.array(z.string().max(MAX_IGNORE_PATTERN_LENGTH)).max(MAX_IGNORE_PATTERNS_COUNT)
});

// Lược đồ kiểm tra dữ liệu workspace trước khi ghi xuống cơ sở dữ liệu
export const workspacePersistSchema = z.object({
  schemaVersion: z.number().int().positive(),
  name: z.string().min(1),
  rootPath: z.string().min(1),
  ignorePatterns: z.array(z.string()),
  tsconfigPath: z.string().min(1).nullable()
});
