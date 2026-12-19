import { describe, expect, it } from 'vitest';

import { AllowedToolId } from '@/constants/allowed-tools.js';
import { mapSubagentToolsForIde, renderSubagentForIde, validateSubagentToolCompatibility } from '@/core/agent/subagent-tool-mapper.js';

describe('Subagent IDE-Aware Tool Mapper & Validator', () => {
    it('ánh xạ tools chuẩn xác cho antigravity, claude và cursor', () => {
        expect(mapSubagentToolsForIde(['read_file', 'run_command'], 'antigravity')).toEqual(['read_file', 'run_command']);
        expect(mapSubagentToolsForIde(['read_file', 'run_command'], 'claude')).toEqual(['Read', 'Bash']);
        expect(mapSubagentToolsForIde(['read_file', 'run_command'], 'cursor')).toEqual(['read_file', 'run_command']);
    });

    it('chặn unknown tool như search_files trên Antigravity', () => {
        const report = validateSubagentToolCompatibility([
            {
                id: 'bad-scout',
                version: '0.0.1',
                sourceFile: 'bad-scout.md',
                description: 'Invalid tool test',
                tools: ['read_file', 'search_files'],
                supportedTargets: [AllowedToolId.Antigravity],
            },
        ]);
        expect(report.valid).toBe(false);
        expect(report.errors.some((e) => e.includes('search_files'))).toBe(true);
    });

    it('renderSubagentForIde dịch frontmatter tools/disallowedTools và giữ nguyên phần thân', () => {
        const sample = `---
name: codebase-scout
description: Read-only scout
tools:
  - read_file
  - run_command
disallowedTools:
  - write_file
  - edit_file
---

# Body Content
Keep untouched.`;
        const claudeRendered = renderSubagentForIde(sample, 'claude');
        expect(claudeRendered).toContain('- Read');
        expect(claudeRendered).toContain('- Bash');
        expect(claudeRendered).toContain('- Write');
        expect(claudeRendered).toContain('- Edit');
        expect(claudeRendered).toContain('# Body Content\nKeep untouched.');
    });
});
