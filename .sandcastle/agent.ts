import { claudeCode, Output, run } from '@ai-hero/sandcastle';
import { noSandbox } from '@ai-hero/sandcastle/sandboxes/no-sandbox';
import { join } from 'node:path';
import type { Profile } from './config.ts';
import {
    EFFORT,
    IDLE_TIMEOUT_SECONDS,
    MODEL,
    OUTPUT_RETRIES,
    OUTPUT_TAG,
    STEPS,
} from './config.ts';
import type { Agent } from './pipeline.ts';

/** Les réglages personnels ne sont pas chargés, ce qui écarte aussi AGENTS.md : il est remis ici. */
const COMMON_FLAGS = [
    '--setting-sources',
    'project,local',
    '--append-system-prompt-file',
    'AGENTS.md',
    '--strict-mcp-config',
];

const PROFILE_FLAGS: Record<Profile, string[]> = {
    write: ['--mcp-config', '.mcp.json'],
    read: [
        '--disable-slash-commands',
        '--disallowedTools',
        'Edit,Write,NotebookEdit',
    ],
};

/** Des sessions Claude Code neuves, sur l'hôte et la branche courante (design D1 et D4). */
export function createAgent(root: string): Agent {
    return {
        async run({ step, label, args, schema, log, signal }) {
            const { output } = await run({
                name: label,
                cwd: root,
                agent: claudeCode(MODEL, {
                    effort: EFFORT,
                    permissionMode: 'auto',
                    config: { includeCoAuthoredBy: false },
                    extraArgs: [
                        ...COMMON_FLAGS,
                        ...PROFILE_FLAGS[STEPS[step].profile],
                    ],
                }),
                sandbox: noSandbox(),
                branchStrategy: { type: 'head' },
                promptFile: join(root, '.sandcastle/prompts', `${step}.md`),
                promptArgs: args,
                output: Output.object({
                    tag: OUTPUT_TAG,
                    schema,
                    maxRetries: OUTPUT_RETRIES,
                }),
                logging: { type: 'file', path: join(root, log), verbose: true },
                idleTimeoutSeconds: IDLE_TIMEOUT_SECONDS,
                signal,
            });

            return output;
        },
    };
}
