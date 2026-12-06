import { constants } from 'node:fs';
import { access, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { err, ok, type IpcResult } from '@shared/types';
import { appLogger } from '../logger';
import { DEFAULT_IGNORE_PATTERNS } from './constants';

// Kết quả sau khi xác thực thư mục dự án cục bộ ở chế độ chỉ đọc
export interface ValidatedWorkspaceDirectory {
  rootPath: string;
  name: string;
  tsconfigPath: string | null;
}

// Kiểm tra chuỗi có chứa ký tự null gây sai lệch đường dẫn hệ thống hay không
export function containsNullByte(value: string): boolean {
  return value.includes('\0');
}

// Chuẩn hóa danh sách mẫu thư mục bỏ qua và áp dụng bộ mặc định khi không truyền giá trị tùy chỉnh
export function normalizeIgnorePatterns(patterns?: readonly string[]): IpcResult<string[]> {
  if (patterns === undefined) {
    return ok([...DEFAULT_IGNORE_PATTERNS]);
  }

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawItem of patterns) {
    if (containsNullByte(rawItem)) {
      return err('ERR_INVALID_PATH', 'Mẫu thư mục bỏ qua không được chứa ký tự null');
    }

    const trimmed = rawItem.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);
    normalized.push(trimmed);
  }

  return ok(normalized);
}

// Kiểm tra một đường dẫn đích sau chuẩn hóa có nằm hoàn toàn bên trong rootPath hay không
export function resolvePathInsideWorkspace(rootPath: string, targetPath: string): IpcResult<string> {
  if (containsNullByte(rootPath) || containsNullByte(targetPath)) {
    return err('ERR_INVALID_PATH', 'Đường dẫn chứa ký tự không hợp lệ');
  }

  const trimmedRoot = rootPath.trim();
  const trimmedTarget = targetPath.trim();
  if (trimmedRoot.length === 0 || trimmedTarget.length === 0) {
    return err('ERR_INVALID_PATH', 'Đường dẫn không được để trống');
  }

  const normalizedRoot = path.resolve(trimmedRoot);
  const resolvedTarget = path.resolve(normalizedRoot, trimmedTarget);
  const relative = path.relative(normalizedRoot, resolvedTarget);

  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    appLogger.warn('Chặn truy cập đường dẫn vượt phạm vi workspace', {
      rootPath: normalizedRoot,
      targetPath: trimmedTarget
    });
    return err(
      'ERR_PATH_TRAVERSAL',
      'Từ chối truy cập đường dẫn nằm ngoài phạm vi thư mục gốc của workspace'
    );
  }

  return ok(resolvedTarget);
}

// Xác thực đường dẫn thực tế trên đĩa và chặn thoát phạm vi workspace thông qua liên kết tượng trưng
export async function resolveExistingPathInsideWorkspace(
  rootPath: string,
  targetPath: string
): Promise<IpcResult<string>> {
  const lexicalCheck = resolvePathInsideWorkspace(rootPath, targetPath);
  if (!lexicalCheck.ok) {
    return lexicalCheck;
  }

  let realRoot: string;
  try {
    realRoot = await realpath(path.resolve(rootPath.trim()));
  } catch (error: unknown) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return err('ERR_WORKSPACE_NOT_FOUND', 'Thư mục gốc của workspace không còn tồn tại');
    }
    return err('ERR_INVALID_PATH', 'Không thể truy cập thư mục gốc của workspace');
  }

  let realTarget: string;
  try {
    realTarget = await realpath(lexicalCheck.data);
  } catch (error: unknown) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return err('ERR_INVALID_PATH', 'Tệp hoặc thư mục mục tiêu không tồn tại trong workspace');
    }
    return err('ERR_INVALID_PATH', 'Không thể đọc đường dẫn mục tiêu trong workspace');
  }

  const realRelative = path.relative(realRoot, realTarget);
  if (
    realRelative === '..' ||
    realRelative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(realRelative)
  ) {
    appLogger.warn('Chặn liên kết tượng trưng trỏ ra ngoài phạm vi workspace', {
      realRoot,
      realTarget
    });
    return err(
      'ERR_PATH_TRAVERSAL',
      'Phát hiện liên kết trỏ ra ngoài phạm vi thư mục gốc của workspace'
    );
  }

  return ok(realTarget);
}

// Xác minh thư mục tồn tại, đúng kiểu thư mục và có quyền đọc hợp lệ
async function verifyReadableDirectory(resolvedPath: string): Promise<IpcResult<string>> {
  let dirStats;
  try {
    dirStats = await stat(resolvedPath);
  } catch (error: unknown) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return err('ERR_WORKSPACE_NOT_FOUND', `Không tìm thấy thư mục dự án tại ${resolvedPath}`);
    }
    return err('ERR_INVALID_PATH', `Không thể kiểm tra đường dẫn thư mục tại ${resolvedPath}`);
  }

  if (!dirStats.isDirectory()) {
    return err('ERR_INVALID_PATH', `Đường dẫn ${resolvedPath} không phải là thư mục hợp lệ`);
  }

  try {
    await access(resolvedPath, constants.R_OK);
  } catch {
    return err('ERR_INVALID_PATH', `Không có quyền đọc thư mục dự án tại ${resolvedPath}`);
  }

  try {
    return ok(await realpath(resolvedPath));
  } catch {
    return err('ERR_INVALID_PATH', `Không thể chuẩn hóa đường dẫn thực tế cho ${resolvedPath}`);
  }
}

// Kiểm tra đường dẫn thư mục dự án cục bộ ở chế độ chỉ đọc và phát hiện tệp tsconfig.json nếu có
export async function validateWorkspaceDirectory(
  rawPath: string
): Promise<IpcResult<ValidatedWorkspaceDirectory>> {
  if (containsNullByte(rawPath)) {
    return err('ERR_INVALID_PATH', 'Đường dẫn thư mục không được chứa ký tự null');
  }

  const trimmed = rawPath.trim();
  if (trimmed.length === 0) {
    return err('ERR_INVALID_PATH', 'Vui lòng cung cấp đường dẫn thư mục dự án hợp lệ');
  }

  const dirResult = await verifyReadableDirectory(path.resolve(trimmed));
  if (!dirResult.ok) {
    return dirResult;
  }

  const canonicalRootPath = dirResult.data;
  const name = path.basename(canonicalRootPath) || canonicalRootPath;
  const tsconfigPath = await detectTsconfigRelativePath(canonicalRootPath);

  return ok({
    rootPath: canonicalRootPath,
    name,
    tsconfigPath
  });
}

// Tìm kiếm tệp tsconfig.json ở thư mục gốc workspace bằng thao tác chỉ đọc
async function detectTsconfigRelativePath(rootPath: string): Promise<string | null> {
  const checkedPath = await resolveExistingPathInsideWorkspace(rootPath, 'tsconfig.json');
  if (!checkedPath.ok) {
    return null;
  }

  try {
    const fileStats = await stat(checkedPath.data);
    if (!fileStats.isFile()) {
      return null;
    }
    await access(checkedPath.data, constants.R_OK);
    return 'tsconfig.json';
  } catch {
    return null;
  }
}
