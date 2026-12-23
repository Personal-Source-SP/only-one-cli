import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('Hooks Architecture Integrity', () => {
    const hooksDir = join(process.cwd(), 'assets', 'agents', 'hooks');

    it('contains cross-platform Node.js dispatchers and removes legacy .sh hooks', () => {
        expect(existsSync(join(hooksDir, 'lib', 'hook-core.mjs'))).toBe(true);
        expect(existsSync(join(hooksDir, 'lib', 'session-memory.mjs'))).toBe(true);
        expect(existsSync(join(hooksDir, 'pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(hooksDir, 'post-stop-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(hooksDir, 'block-heavy-scripts.sh'))).toBe(false);
        expect(existsSync(join(hooksDir, 'no-secrets.sh'))).toBe(false);
        expect(existsSync(join(hooksDir, 'protect-configs.sh'))).toBe(false);
        expect(existsSync(join(hooksDir, 'format-on-edit.sh'))).toBe(false);
    });

    it('declares all 16 canonical hook IDs in hooks.metadata.json', () => {
        const metaPath = join(hooksDir, 'hooks.metadata.json');
        expect(existsSync(metaPath)).toBe(true);
        const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
        expect(meta.hooks).toHaveLength(16);
        const ids = meta.hooks.map((h: { id: string }) => h.id);
        expect(ids).toContain('pre:ide-buffer-shield');
        expect(ids).toContain('pre:no-secrets');
        expect(ids).toContain('pre:gateguard-read-before-edit');
        expect(ids).toContain('pre:pre-commit-quality');
        expect(ids).toContain('stop:batch-format-typecheck');
        expect(ids).toContain('pre:strategic-compact');
        expect(ids).toContain('precompact:save-checkpoint');
        expect(ids).toContain('session:start-hydrate');
    });

    it.each(['PreToolUse', 'PostToolUse'])('bọc handler Antigravity %s trong mảng hooks theo đúng schema', (eventName) => {
        const config = JSON.parse(readFileSync(join(hooksDir, 'hooks.json'), 'utf8'));
        for (const group of config.hooks[eventName]) {
            expect(group.command).toBeUndefined();
            expect(group.hooks).toEqual([{ type: 'command', command: expect.stringContaining('-dispatcher.mjs') }]);
        }
    });
});
