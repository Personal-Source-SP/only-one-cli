import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { VERSION } from '@/constants/index.js';

describe('CLI version', () => {
    it('matches the version in package.json', () => {
        const packageJson: { version: string } = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8'));

        expect(VERSION).toBe(packageJson.version);
    });
});
