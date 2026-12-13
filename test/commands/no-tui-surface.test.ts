import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createProgram } from '@src/index.js';
import { describe, expect, it } from 'vitest';

describe('Go TUI removal regression guard', () => {
    it('does not register the removed tui command in createProgram', () => {
        const program = createProgram({ cwd: process.cwd(), stdout: () => {} });
        const commandNames = program.commands.map((c) => c.name());
        expect(commandNames).not.toContain('tui');
    });

    it('removes build:go script, bin package entry, and src/tui directory', () => {
        const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')) as {
            files?: string[];
            scripts?: Record<string, string>;
        };

        expect(pkg.scripts?.['build:go']).toBeUndefined();
        expect(pkg.files ?? []).not.toContain('bin');
        expect(existsSync(resolve(process.cwd(), 'src/tui'))).toBe(false);
    });
});
