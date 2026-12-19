import type { Command } from 'commander';

import type { ProgramDeps } from '@/cli/deps.js';
import { executeInitCommand, printInitResult } from '@/core/init/init-command.js';

export interface InitSubcommandPayload {
    path?: string;
    step?: string;
    combo?: string;
    skills?: string;
    target?: string;
    configs?: string;
    ignore?: boolean;
    packages?: string;
}

export const executeInitSubcommandStep = async (deps: ProgramDeps, payload: InitSubcommandPayload, command: Command): Promise<void> => {
    const isJson = Boolean(command.parent?.parent?.opts()?.json);
    const noIgnore = payload.ignore === false || command.parent?.opts()?.ignore === false;

    const result = await executeInitCommand(deps, {
        command,
        json: isJson,
        path: payload.path,
        options: {
            noIgnore,
            step: payload.step,
            combo: payload.combo,
            skills: payload.skills,
            target: payload.target,
            configs: payload.configs,
            packages: payload.packages,
        },
    });
    if (!result) return;

    printInitResult(deps, isJson, result);
};
