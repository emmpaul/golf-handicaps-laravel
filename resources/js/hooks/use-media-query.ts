import { useCallback, useSyncExternalStore } from 'react';

function mediaQuery(query: string): MediaQueryList | null {
    return typeof window.matchMedia === 'function'
        ? window.matchMedia(query)
        : null;
}

/** Vrai si la requête média `query` correspond maintenant ; faux sans `matchMedia`. */
export function matchesMedia(query: string): boolean {
    return mediaQuery(query)?.matches ?? false;
}

/** Vrai tant que la requête média `query` correspond ; faux sans `matchMedia`. */
export function useMediaQuery(query: string): boolean {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const list = mediaQuery(query);
            list?.addEventListener('change', onChange);

            return () => list?.removeEventListener('change', onChange);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () => matchesMedia(query),
        () => false,
    );
}
