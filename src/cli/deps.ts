import type { Fetcher } from '@/core/client/index.js';

export interface PromptDeps {
    input: (config: { message: string; default?: string }) => Promise<string>;
    confirm: (config: { message: string; default?: boolean }) => Promise<boolean>;
    select?: <T>(config: { message: string; choices: Array<{ value: T; name: string }>; default?: T }) => Promise<T>;
    checkbox?: <T>(config: {
        message: string;
        choices: Array<{ value: T; name: string; checked?: boolean; detected?: boolean; configured?: boolean; preSelected?: boolean }>;
        default?: T[];
    }) => Promise<T[]>;
}

export interface ProgramDeps {
    cwd: string;
    fetcher: Fetcher;
    env: Record<string, string | undefined>;
    /** When set, overrides TTY detection for rich search output. */
    prompts?: PromptDeps;
    isInteractive?: boolean;
    stdout: (line: string) => void;
    stderr?: (line: string) => void;
}
