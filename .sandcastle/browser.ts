import type { CommandResult } from './checks.ts';

type BrowserPorts = {
    make: (target: string) => Promise<CommandResult>;
    /** Le PID écrit par `make browser`, ou null si le fichier manque ou ne se lit pas. */
    readPid: () => string | null;
};

/**
 * Dit si un navigateur est disponible et ferme tout Chrome lancé par `make browser` depuis la
 * création de la sonde, même lancé par le mainteneur ou sur un autre port. Seul celui dont le PID
 * est lu à la création reste ouvert (design D1 de harden-agent-tooling).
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
