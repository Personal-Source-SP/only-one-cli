import { AllowedToolId } from '@/constants/allowed-tools.js';
import type { RuleManifest } from '../../types.js';

export const RULES: RuleManifest[] = [
    {
        id: 'context-and-tools',
        version: '0.0.3',
        description: 'Context Minimization — enforce dependency discovery and minimal file context loading before edits',
        sourceFile: '01-context-and-tools.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        alwaysApply: true,
        trigger: 'always_on',
    },
    {
        id: 'typescript-architecture',
        version: '0.0.2',
        description: 'Strict TypeScript architecture, runtime boundaries, public contracts, and verification guidelines',
        sourceFile: '02-typescript-architecture.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        alwaysApply: false,
        globs: '**/*.{ts,tsx,jsx,js}',
        trigger: 'model_decision',
    },
    {
        id: 'execution-terminal',
        version: '0.0.3',
        description: 'No-Sleep / No Busy-Wait — ban sleep commands and polling loops; enforce approved async alternatives',
        sourceFile: '03-execution-terminal.md',
        supportedTargets: [AllowedToolId.Antigravity, AllowedToolId.Claude, AllowedToolId.Cursor],
        alwaysApply: true,
        trigger: 'always_on',
    },
];
