import fs from 'fs';
import path from 'path';

/**
 * Default base temporary directory path within server module.
 */
const DEFAULT_BASE_TEMP_DIR = path.resolve(__dirname, '../../../temp/uploads');

/**
 * Recursively creates target directory if it does not exist (cross-platform async).
 */
export async function ensureDirectoryExists(dirPath: string): Promise<string> {
  if (!fs.existsSync(dirPath)) {
    await fs.promises.mkdir(dirPath, { recursive: true });
  }
  return dirPath;
}

/**
 * Recursively creates target directory if it does not exist (cross-platform sync).
 */
export function ensureDirectoryExistsSync(dirPath: string): string {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  return dirPath;
}

/**
 * Safely resolves relative path against base directory, preventing path traversal outside base folder.
 */
export function resolveSafePath(baseDir: string, ...subPaths: string[]): string {
  const normalizedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(normalizedBase, ...subPaths);

  if (!resolvedTarget.startsWith(normalizedBase)) {
    throw new Error('Security Error: Path traversal attempt detected outside allowed directory scope');
  }

  return resolvedTarget;
}

/**
 * Generates temporary upload path with automatic directory creation.
 */
export function getTempUploadPath(subFolder?: string): string {
  const targetDir = subFolder
    ? resolveSafePath(DEFAULT_BASE_TEMP_DIR, subFolder)
    : DEFAULT_BASE_TEMP_DIR;

  ensureDirectoryExistsSync(targetDir);
  return targetDir;
}
