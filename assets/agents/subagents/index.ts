import { AllowedToolId } from '../../../src/constants/allowed-tools.js';
import type { SubagentManifest } from '../../types.js';

export const SUBAGENTS: SubagentManifest[] = [
    {
        id: 'terminal-runner',
        version: '0.0.1',
        description: 'Isolated terminal execution, CLI feature test, and ANSI-stripped log isolation agent.',
        sourceFile: 'terminal-runner.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: ['run_command'],
    },
    {
        id: 'browser-tester',
        version: '0.0.2',
        description: 'Isolated Playwright browser testing, UI visual screenshot, and DevTools monitoring agent.',
        sourceFile: 'browser-tester.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: [
            'browser_navigate',
            'browser_click',
            'browser_type',
            'browser_fill_form',
            'browser_take_screenshot',
            'browser_console_messages',
            'browser_network_requests',
        ],
    },
    {
        id: 'api-tester',
        version: '0.0.2',
        description: 'Isolated backend API validation, concurrency race condition testing, and latency audit agent.',
        sourceFile: 'api-tester.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: ['run_command'],
    },
    {
        id: 'codebase-scout',
        version: '0.0.2',
        description: 'Isolated read-only codebase explorer with Iterative Retrieval (<= 3 cycles) and AST-grep reconnaissance.',
        sourceFile: 'codebase-scout.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: ['read_file', 'run_command'],
        disallowedTools: ['write_file', 'edit_file'],
    },
    {
        id: 'security-reviewer',
        version: '0.0.1',
        description: 'Isolated read-only security reviewer auditing unified diffs for OWASP, auth, SQL, secrets, and path traversal.',
        sourceFile: 'security-reviewer.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: ['read_file', 'run_command'],
        disallowedTools: ['write_file', 'edit_file'],
    },
    {
        id: 'skeptic-verifier',
        version: '0.0.1',
        description: 'Isolated read-only adversarial verifier checking CRITICAL/HIGH findings against diff with fail-closed rules.',
        sourceFile: 'skeptic-verifier.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        tools: ['read_file'],
        disallowedTools: ['write_file', 'edit_file'],
    },
];
