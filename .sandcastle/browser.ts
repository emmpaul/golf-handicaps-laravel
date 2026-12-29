import type { CommandResult } from './checks.ts';

type BrowserPorts = {
    make: (target: string) => Promise<CommandResult>;
    /** Le PID écrit par `make browser`, ou null si le fichier manque ou ne se lit pas. */
    readPid: () => string | null;
};

/**
 * Dit si un navigateur est disponible et ferme celui qu'une vérification ou une session a ouvert.
 * Le PID lu à la création désigne le Chrome du mainteneur, qui reste ouvert (design D1 de
 * harden-agent-tooling).
 */
export function createBrowserProbe({ make, readPid }: BrowserPorts) {
    const initialPid = readPid();

    const closeLeftover = async (): Promise<void> => {
        const pid = readPid();

        if (pid !== null && pid !== initialPid) {
            await make('browser-stop');
        }
    };

    const isAvailable = async (): Promise<boolean> => {
        const { ok } = await make('browser');
        await closeLeftover();

        return ok;
    };

    return { isAvailable, closeLeftover };
}
