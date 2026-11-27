import { readFile, rename, writeFile } from 'node:fs/promises';

export const isFileNotFound = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === 'ENOENT';

export async function readFileIfExists(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (isFileNotFound(error)) return null;
    throw error;
  }
}

export async function writeFileAtomically(path: string, data: string): Promise<void> {
  const tempPath = `${path}.tmp`;
  await writeFile(tempPath, data);
  await rename(tempPath, path);
}
