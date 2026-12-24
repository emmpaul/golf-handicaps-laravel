import { router } from '@inertiajs/react';

/**
 * L'issue d'une écriture envoyée par `fetch`, hors des visites Inertia
 * (design D1, ADR 0020) :
 *
 * - `accepted` : le serveur l'a faite, les pages préchargées sont oubliées ;
 * - `login` : la session manque (`401`) ;
 * - `refused` : tout autre refus, avec le corps JSON, `null` s'il est illisible ;
 * - `failed` : `5xx`, réseau coupé, délai dépassé ou jeton encore périmé après
 *   son renouvellement. Le serveur a pu la recevoir.
 */
export type FetchWriteOutcome =
    | { kind: 'accepted' }
    | { kind: 'login' }
    | { kind: 'refused'; status: number; reply: unknown }
    | { kind: 'failed' };

type FetchWriteAction = { url: string; method: 'post' | 'put' };

type FetchWriteOptions = {
    /** Lu à chaque envoi. Un texte part en `application/json`. */
    body: () => string | FormData;
    keepalive?: boolean;
    /** Limite de chaque requête ; sans elle, aucune. */
    timeoutMs?: number;
};

/**
 * Envoie une écriture et rend son issue, sans jamais rejeter. La requête part
 * dans l'appel même : sur `pagehide`, un envoi différé serait perdu. Un `419`
 * renouvelle le jeton par un `GET` de la page courante, puis renvoie l'écriture
 * une seule fois, avec le corps relu : une modification faite entre-temps ne
 * doit pas être effacée par un renvoi plus ancien (design D3).
 */
export async function fetchWrite(
    action: FetchWriteAction,
    options: FetchWriteOptions,
): Promise<FetchWriteOutcome> {
    try {
        const first = await send(action, options);

        if (first !== 'expired') {
            return first;
        }

        await renewToken(options.timeoutMs);
        const second = await send(action, options);

        return second === 'expired' ? { kind: 'failed' } : second;
    } catch {
        return { kind: 'failed' };
    }
}

/** Un seul envoi ; `expired` : jeton périmé (`419`). Rejette sans réponse. */
function send(
    { url, method }: FetchWriteAction,
    { body, keepalive = false, timeoutMs }: FetchWriteOptions,
): Promise<FetchWriteOutcome | 'expired'> {
    return within(timeoutMs, async (signal) => {
        const content = body();
        const response = await fetch(url, {
            method: method.toUpperCase(),
            headers: headers(content),
            body: content,
            keepalive,
            signal,
        });

        if (response.ok) {
            // La page suivante doit refléter l'écriture, même si l'écran d'où
            // elle part est déjà quitté (design D2).
            router.flushAll();

            return { kind: 'accepted' };
        }

        if (response.status === 401) {
            return { kind: 'login' };
        }

        if (response.status === 419) {
            return 'expired';
        }

        if (response.status >= 500) {
            return { kind: 'failed' };
        }

        return {
            kind: 'refused',
            status: response.status,
            reply: await response.json().catch(() => null),
        };
    });
}

/** `GET` de la page courante : le serveur y repose le témoin `XSRF-TOKEN`. */
async function renewToken(timeoutMs: number | undefined): Promise<void> {
    await within(timeoutMs, (signal) =>
        fetch(window.location.href, { method: 'GET', signal }),
    );
}

/** Lance `work` avec un signal qui l'interrompt après `ms` millisecondes, s'il y en a. */
async function within<T>(
    ms: number | undefined,
    work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
    const controller = new AbortController();
    const timer =
        ms === undefined ? undefined : setTimeout(() => controller.abort(), ms);

    try {
        return await work(controller.signal);
    } finally {
        clearTimeout(timer);
    }
}

function headers(content: string | FormData): Record<string, string> {
    const token = xsrfToken();

    return {
        Accept: 'application/json',
        // Le navigateur écrit lui-même le type d'un formulaire, avec sa limite.
        ...(typeof content === 'string'
            ? { 'Content-Type': 'application/json' }
            : {}),
        'X-Requested-With': 'XMLHttpRequest',
        ...(token === null ? {} : { 'X-XSRF-TOKEN': token }),
    };
}

/** Jeton du témoin `XSRF-TOKEN` posé par Laravel, attendu dans `X-XSRF-TOKEN`. */
function xsrfToken(): string | null {
    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith('XSRF-TOKEN='));

    return cookie === undefined
        ? null
        : decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
}
