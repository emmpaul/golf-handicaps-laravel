import { useCallback, useEffect, useRef, useState } from 'react';
import ImportCorrectionController from '@/actions/App/Http/Controllers/ImportCorrectionController';
import { fetchWrite } from '@/lib/fetch-write';
import type { FetchWriteOutcome } from '@/lib/fetch-write';
import { toRoundCard } from './form-state';
import type { EditorState } from './form-state';

/** Délai après la dernière modification, puis entre deux essais après un échec. */
const DEBOUNCE_MS = 1000;
const RETRY_MS = 5000;

const NOT_SAVED = 'Modifications non enregistrées';
/** Envoi en cours : seul état accompagné de l'orbe. */
export const SAVING = 'Enregistrement…';

/** Texte de l'indicateur d'enregistrement ; `error` : à afficher en couleur d'erreur. */
export type AutosaveStatus = { message: string; error: boolean };

const IDLE: AutosaveStatus = { message: '', error: false };

type AutosaveOptions = {
    importId: string;
    /** État d'ouverture : tant que l'écran n'en diffère pas, rien ne part. */
    initial: EditorState;
    window: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
    document: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> & {
        visibilityState: DocumentVisibilityState;
    };
    onStatus: (status: AutosaveStatus) => void;
};

/** La correction enregistrée (design D7) : `{ version: 1, card }`, la carte sans les `key`. */
const serialize = (state: EditorState) =>
    JSON.stringify({ version: 1, card: toRoundCard(state) });

/** Texte affiché quand la sauvegarde s'arrête : celui du serveur pour un 409. */
function refusal(
    outcome: Extract<FetchWriteOutcome, { kind: 'login' | 'refused' }>,
): string {
    if (outcome.kind === 'login' || outcome.status !== 409) {
        return NOT_SAVED;
    }

    const { reply } = outcome;
    const error =
        typeof reply === 'object' && reply !== null && 'error' in reply
            ? reply.error
            : null;

    return typeof error === 'string' ? error : NOT_SAVED;
}

/**
 * Sauvegarde différée de la correction d'un import (design D7) : un `PUT` 1 s
 * après la dernière modification, un seul envoi à la fois, et un envoi
 * immédiat avec `keepalive` quand la page se cache ou se ferme. Une erreur
 * réseau ou une 5xx réessaie 5 s plus tard ; l'envoi qui suit un échec porte
 * aussi `keepalive`, pour se poursuivre après la fermeture sans être doublé.
 * Une 409 (message du serveur), une 401, une 404 ou une 422 arrêtent la
 * sauvegarde. Sur un 419, `fetchWrite` renouvelle le jeton et renvoie la
 * dernière carte une fois, même écran quitté ; un second 419 se traite comme
 * une 5xx (ADR 0020).
 */
export function createCorrectionAutosave(options: AutosaveOptions) {
    const action = ImportCorrectionController(options.importId);
    let latest = serialize(options.initial);
    // Dernière carte acceptée ; `null` après un échec, où le serveur a pu la recevoir ou non.
    let saved: string | null = latest;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let inFlight = false;
    // Une modification attend la fin de l'envoi en cours.
    let queued = false;
    // Arrêt définitif (refus du serveur, démontage) ; la pause, elle, se lève avec `resume`.
    let stopped = false;
    let paused = false;

    function clearTimer() {
        if (timer !== null) {
            clearTimeout(timer);
        }

        timer = null;
    }

    function schedule(delay: number) {
        clearTimer();
        timer = setTimeout(() => {
            timer = null;
            send(false);
        }, delay);
    }

    function stop(message: string) {
        stopped = true;
        options.onStatus({ message, error: true });
    }

    function settle(body: string, outcome: FetchWriteOutcome) {
        inFlight = false;

        if (stopped) {
            return;
        }

        if (outcome.kind === 'failed') {
            saved = null;
            // Le renvoi porte déjà la modification qui attendait.
            queued = false;
            options.onStatus({ message: NOT_SAVED, error: true });
            schedule(RETRY_MS);

            return;
        }

        if (outcome.kind !== 'accepted') {
            stop(refusal(outcome));

            return;
        }

        saved = body;
        options.onStatus({ message: 'Enregistré', error: false });

        if (queued) {
            queued = false;
            send(false);
        }
    }

    /** `leaving` : la page se cache ou se ferme, l'envoi n'attend pas la fin de celui en cours. */
    function send(leaving: boolean) {
        if (stopped || paused) {
            return;
        }

        // Avant la comparaison : l'envoi en cours va changer ce que garde le serveur.
        if (inFlight && !leaving) {
            queued = true;

            return;
        }

        if (latest === saved && !inFlight) {
            return;
        }

        // Le texte du dernier envoi : après un 419, le renvoi relit `latest`.
        let sent = latest;
        inFlight = true;
        options.onStatus({ message: SAVING, error: false });
        void fetchWrite(action, {
            body: () => (sent = latest),
            // Après un échec, l'envoi doit survivre à la fermeture : rien ne le double.
            keepalive: leaving || saved === null,
        }).then((outcome) => settle(sent, outcome));
    }

    /** Sortie de page : l'envoi en attente part tout de suite, sans attendre le délai. */
    function flush() {
        if (timer === null && !queued) {
            return;
        }

        clearTimer();
        queued = false;
        send(true);
    }

    const onVisibility = () => {
        if (options.document.visibilityState === 'hidden') {
            flush();
        }
    };
    options.window.addEventListener('pagehide', flush);
    options.document.addEventListener('visibilitychange', onVisibility);

    return {
        change(state: EditorState) {
            const next = serialize(state);

            // Comparée par valeur : un rendu sans modification ne relance pas le délai.
            if (stopped || next === latest) {
                return;
            }

            latest = next;

            if (paused) {
                return;
            }

            if (latest === saved && !inFlight) {
                clearTimer();

                return;
            }

            schedule(DEBOUNCE_MS);
        },
        /** Enregistrement du round en cours : rien ne part, les modifications sont retenues. */
        pause() {
            paused = true;
            queued = false;
            clearTimer();
        },
        /** Round non enregistré : la sauvegarde reprend, l'état non envoyé part tout de suite. */
        resume() {
            if (!paused) {
                return;
            }

            paused = false;
            send(false);
        },
        /** Démontage (navigation dans l'app) : envoie l'attente, puis cesse d'écouter la page. */
        dispose() {
            flush();
            stopped = true;
            queued = false;
            clearTimer();
            options.window.removeEventListener('pagehide', flush);
            options.document.removeEventListener(
                'visibilitychange',
                onVisibility,
            );
        },
    };
}

/**
 * Branche la sauvegarde différée sur l'état de l'éditeur. `importId` à `null` :
 * désactivée (saisie manuelle, correction d'un round). `pause` : avant
 * d'enregistrer le round ; `resume` : si le round n'a pas été enregistré.
 */
export function useCorrectionAutosave(
    importId: string | null,
    state: EditorState,
) {
    const [status, setStatus] = useState(IDLE);
    const opening = useRef(state);
    const controller = useRef<ReturnType<
        typeof createCorrectionAutosave
    > | null>(null);

    useEffect(() => {
        if (importId === null) {
            return;
        }

        const autosave = createCorrectionAutosave({
            importId,
            initial: opening.current,
            window,
            document,
            onStatus: setStatus,
        });
        controller.current = autosave;

        return () => {
            autosave.dispose();
            controller.current = null;
        };
    }, [importId]);

    useEffect(() => {
        controller.current?.change(state);
    }, [state]);

    const pause = useCallback(() => controller.current?.pause(), []);
    const resume = useCallback(() => controller.current?.resume(), []);

    return { status, pause, resume };
}
