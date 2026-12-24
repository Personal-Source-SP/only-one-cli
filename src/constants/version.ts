import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { resolvePackageRoot } from '@/core/runtime/package-root.js';

const packageJson: { version: string } = JSON.parse(readFileSync(join(resolvePackageRoot(import.meta.url), 'package.json'), 'utf-8'));

export const VERSION = packageJson.version;
