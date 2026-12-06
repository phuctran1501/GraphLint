import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_IGNORE_PATTERNS,
  normalizeIgnorePatterns,
  resolveExistingPathInsideWorkspace,
  resolvePathInsideWorkspace,
  validateWorkspaceDirectory
} from '../../../src/main/workspace';
import {
  MAX_IGNORE_PATTERNS_COUNT,
  MAX_ROOT_PATH_LENGTH,
  workspaceOpenInputSchema,
  workspacePersistSchema,
  workspaceUpdateConfigInputSchema
} from '../../../src/main/workspace/schemas';

// Bộ kiểm thử xác thực đường dẫn thư mục dự án và chống thoát phạm vi workspace
describe('Workspace Path Security', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await mkdtemp(path.join(tmpdir(), 'graphlint-path-sec-'));
  });

  afterEach(async () => {
    await rm(tempRoot, { recursive: true, force: true });
  });

  it('should_validate_directory_and_detect_tsconfig_when_valid_project_has_tsconfig', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'demo-app');
    await mkdir(projectDir);
    await writeFile(path.join(projectDir, 'tsconfig.json'), '{}', 'utf8');

    // Hành động
    const result = await validateWorkspaceDirectory(projectDir);

    // Khẳng định
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe('demo-app');
      expect(result.data.tsconfigPath).toBe('tsconfig.json');
      expect(result.data.rootPath).toBe(await realpath(projectDir));
    }
  });

  it('should_return_null_tsconfig_path_when_project_has_no_tsconfig', async () => {
    // Chuẩn bị
    const projectDir = path.join(tempRoot, 'js-app');
    await mkdir(projectDir);

    // Hành động
    const result = await validateWorkspaceDirectory(projectDir);

    // Khẳng định
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.tsconfigPath).toBeNull();
    }
  });

  it('should_return_err_workspace_not_found_when_directory_does_not_exist', async () => {
    // Chuẩn bị
    const missingDir = path.join(tempRoot, 'does-not-exist');

    // Hành động
    const result = await validateWorkspaceDirectory(missingDir);

    // Khẳng định
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('ERR_WORKSPACE_NOT_FOUND');
    }
  });

  it('should_return_err_invalid_path_when_path_is_empty_contains_null_or_points_to_file', async () => {
    // Chuẩn bị
    const filePath = path.join(tempRoot, 'sample.ts');
    await writeFile(filePath, 'export const a = 1;\n', 'utf8');

    // Hành động
    const emptyResult = await validateWorkspaceDirectory('   ');
    const nullByteResult = await validateWorkspaceDirectory(`${tempRoot}\0bad`);
    const fileResult = await validateWorkspaceDirectory(filePath);

    // Khẳng định
    expect(emptyResult.ok).toBe(false);
    if (!emptyResult.ok) {
      expect(emptyResult.error.code).toBe('ERR_INVALID_PATH');
    }

    expect(nullByteResult.ok).toBe(false);
    if (!nullByteResult.ok) {
      expect(nullByteResult.error.code).toBe('ERR_INVALID_PATH');
    }

    expect(fileResult.ok).toBe(false);
    if (!fileResult.ok) {
      expect(fileResult.error.code).toBe('ERR_INVALID_PATH');
    }
  });

  it('should_reject_path_traversal_when_target_escapes_workspace_root', () => {
    // Chuẩn bị
    const workspaceRoot = path.join(tempRoot, 'projA');
    const siblingRoot = path.join(tempRoot, 'projAB');
    const outsideAbsolute = path.join(tempRoot, 'outside.ts');

    // Hành động
    const validResult = resolvePathInsideWorkspace(workspaceRoot, 'src/index.ts');
    const parentEscape = resolvePathInsideWorkspace(workspaceRoot, '../secret.txt');
    const siblingEscape = resolvePathInsideWorkspace(workspaceRoot, siblingRoot);
    const absoluteOutside = resolvePathInsideWorkspace(workspaceRoot, outsideAbsolute);

    // Khẳng định
    expect(validResult.ok).toBe(true);

    expect(parentEscape.ok).toBe(false);
    if (!parentEscape.ok) {
      expect(parentEscape.error.code).toBe('ERR_PATH_TRAVERSAL');
    }

    expect(siblingEscape.ok).toBe(false);
    if (!siblingEscape.ok) {
      expect(siblingEscape.error.code).toBe('ERR_PATH_TRAVERSAL');
    }

    expect(absoluteOutside.ok).toBe(false);
    if (!absoluteOutside.ok) {
      expect(absoluteOutside.error.code).toBe('ERR_PATH_TRAVERSAL');
    }
  });

  it('should_block_symlink_escape_and_missing_target_when_resolving_existing_path', async () => {
    // Chuẩn bị
    const workspaceRoot = path.join(tempRoot, 'ws');
    const outsideFile = path.join(tempRoot, 'outside-secret.txt');
    await mkdir(workspaceRoot);
    await writeFile(outsideFile, 'secret', 'utf8');

    const linkPath = path.join(workspaceRoot, 'escape-link.txt');
    let symlinkCreated = false;
    try {
      await symlink(outsideFile, linkPath);
      symlinkCreated = true;
    } catch {
      symlinkCreated = false;
    }

    // Hành động & Khẳng định
    if (symlinkCreated) {
      const escapeResult = await resolveExistingPathInsideWorkspace(
        workspaceRoot,
        'escape-link.txt'
      );
      expect(escapeResult.ok).toBe(false);
      if (!escapeResult.ok) {
        expect(escapeResult.error.code).toBe('ERR_PATH_TRAVERSAL');
      }
    }

    const missingTarget = await resolveExistingPathInsideWorkspace(workspaceRoot, 'missing.ts');
    expect(missingTarget.ok).toBe(false);
    if (!missingTarget.ok) {
      expect(missingTarget.error.code).toBe('ERR_INVALID_PATH');
    }
  });

  it('should_normalize_ignore_patterns_and_reject_null_bytes_when_parsing_config', () => {
    // Chuẩn bị & Hành động
    const defaultsResult = normalizeIgnorePatterns(undefined);
    const customResult = normalizeIgnorePatterns([' dist ', '', 'dist', 'custom-cache']);
    const invalidResult = normalizeIgnorePatterns(['valid', 'bad\0item']);

    // Khẳng định
    expect(defaultsResult.ok).toBe(true);
    if (defaultsResult.ok) {
      expect(defaultsResult.data).toEqual([...DEFAULT_IGNORE_PATTERNS]);
    }

    expect(customResult.ok).toBe(true);
    if (customResult.ok) {
      expect(customResult.data).toEqual(['dist', 'custom-cache']);
    }

    expect(invalidResult.ok).toBe(false);
    if (!invalidResult.ok) {
      expect(invalidResult.error.code).toBe('ERR_INVALID_PATH');
    }
  });

  it('should_enforce_schema_boundaries_when_validating_open_update_and_persist_inputs', () => {
    // Chuẩn bị
    const exactMaxPatterns = Array.from({ length: MAX_IGNORE_PATTERNS_COUNT }, (_, i) => `dir-${i}`);
    const overMaxPatterns = Array.from(
      { length: MAX_IGNORE_PATTERNS_COUNT + 1 },
      (_, i) => `dir-${i}`
    );
    const oversizedRootPath = 'a'.repeat(MAX_ROOT_PATH_LENGTH + 1);

    // Hành động
    const validUpdate = workspaceUpdateConfigInputSchema.safeParse({
      workspaceId: 'ws-1',
      ignorePatterns: exactMaxPatterns
    });
    const tooManyPatterns = workspaceUpdateConfigInputSchema.safeParse({
      workspaceId: 'ws-1',
      ignorePatterns: overMaxPatterns
    });
    const oversizedPathResult = workspaceOpenInputSchema.safeParse({
      rootPath: oversizedRootPath
    });
    const blankRootPathResult = workspaceOpenInputSchema.safeParse({
      rootPath: '   '
    });
    const spaceNamePersist = workspacePersistSchema.safeParse({
      schemaVersion: 1,
      name: '   ',
      rootPath: '/tmp/   ',
      ignorePatterns: ['dist'],
      tsconfigPath: null
    });

    // Khẳng định
    expect(validUpdate.success).toBe(true);
    expect(tooManyPatterns.success).toBe(false);
    expect(oversizedPathResult.success).toBe(false);
    expect(blankRootPathResult.success).toBe(false);
    expect(spaceNamePersist.success).toBe(true);
  });
});
