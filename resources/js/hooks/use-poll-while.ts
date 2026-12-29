import { usePoll } from '@inertiajs/react';
import { useEffect } from 'react';

const POLL_INTERVAL_MS = 2000;

/** Recharge les props `only` de la page toutes les 2 s tant que `active` est vrai. */
export function usePollWhile(active: boolean, only: string[]): void {
    const { start, stop } = usePoll(
        POLL_INTERVAL_MS,
        { only },
        { autoStart: false },
    );

    useEffect(() => {
        if (active) {
            start();
        } else {
            stop();
        }
    }, [active, start, stop]);
}
