import { err, ok, type IpcResult, type SnapshotListItem, type WorkspaceDoc } from '@shared/types';
import { isMongoConnectionError, toDbConnectionIpcError } from '../db';
import {
  normalizeIgnorePatterns,
  resolveExistingPathInsideWorkspace,
  validateWorkspaceDirectory
} from './pathSecurity';
import type { WorkspaceRepositoryPort } from './repository';
import { workspaceOpenInputSchema, workspaceUpdateConfigInputSchema } from './schemas';

// Bộ điều phối nghiệp vụ mở, liệt kê, cấu hình và xác thực an toàn đường dẫn workspace
export class WorkspaceManager {
  private readonly repository: WorkspaceRepositoryPort;

  constructor(repository: WorkspaceRepositoryPort) {
    this.repository = repository;
  }

  // Mở thư mục dự án cục bộ, lưu vào MongoDB và trả về snapshot gần nhất nếu có
  public async openWorkspace(
    rawInput: unknown
  ): Promise<IpcResult<{ workspace: WorkspaceDoc; latestSnapshot?: SnapshotListItem }>> {
    const parsedInput = workspaceOpenInputSchema.safeParse(rawInput);
    if (!parsedInput.success) {
      return err('ERR_INVALID_PATH', 'Dữ liệu đầu vào khi mở workspace không hợp lệ', {
        issues: parsedInput.error.issues
      });
    }

    const dirResult = await validateWorkspaceDirectory(parsedInput.data.rootPath);
    if (!dirResult.ok) {
      return dirResult;
    }

    const hasCustomPatterns = parsedInput.data.ignorePatterns !== undefined;
    const patternsResult = normalizeIgnorePatterns(parsedInput.data.ignorePatterns);
    if (!patternsResult.ok) {
      return patternsResult;
    }

    try {
      const workspace = await this.repository.upsertByRootPath({
        name: dirResult.data.name,
        rootPath: dirResult.data.rootPath,
        ignorePatterns: patternsResult.data,
        tsconfigPath: dirResult.data.tsconfigPath,
        overwriteIgnorePatterns: hasCustomPatterns
      });
      const latestSnapshot = await this.repository.findLatestSnapshotSummary(workspace.id);

      return ok(latestSnapshot ? { workspace, latestSnapshot } : { workspace });
    } catch (error: unknown) {
      if (isMongoConnectionError(error)) {
        return toDbConnectionIpcError(error);
      }
      throw error;
    }
  }

  // Lấy danh sách tất cả workspace đã lưu theo thứ tự mở gần đây nhất
  public async listWorkspaces(): Promise<IpcResult<{ workspaces: WorkspaceDoc[] }>> {
    try {
      const workspaces = await this.repository.findAllSortedByUpdated();
      return ok({ workspaces });
    } catch (error: unknown) {
      if (isMongoConnectionError(error)) {
        return toDbConnectionIpcError(error);
      }
      throw error;
    }
  }

  // Cập nhật danh sách mẫu thư mục bỏ qua của một workspace
  public async updateWorkspaceConfig(
    rawInput: unknown
  ): Promise<IpcResult<{ workspace: WorkspaceDoc }>> {
    const parsedInput = workspaceUpdateConfigInputSchema.safeParse(rawInput);
    if (!parsedInput.success) {
      return err('ERR_INVALID_PATH', 'Dữ liệu cấu hình workspace không hợp lệ', {
        issues: parsedInput.error.issues
      });
    }

    const patternsResult = normalizeIgnorePatterns(parsedInput.data.ignorePatterns);
    if (!patternsResult.ok) {
      return patternsResult;
    }

    try {
      const updated = await this.repository.updateIgnorePatterns(
        parsedInput.data.workspaceId,
        patternsResult.data
      );

      if (!updated) {
        return err('ERR_WORKSPACE_NOT_FOUND', 'Không tìm thấy workspace được yêu cầu');
      }

      return ok({ workspace: updated });
    } catch (error: unknown) {
      if (isMongoConnectionError(error)) {
        return toDbConnectionIpcError(error);
      }
      throw error;
    }
  }

  // Xác thực một đường dẫn tệp nằm an toàn bên trong thư mục gốc của workspace
  public async resolveSafeFilePath(
    rootPath: string,
    targetPath: string
  ): Promise<IpcResult<string>> {
    return resolveExistingPathInsideWorkspace(rootPath, targetPath);
  }
}
