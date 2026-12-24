import type {
    Errors,
    FlashData,
    Page,
    SharedPageProps,
    VisitCallbacks,
} from '@inertiajs/core';
import { useState } from 'react';

/**
 * L'issue d'une écriture envoyée par une visite Inertia (design D1) :
 *
 * - `accepted` : le serveur l'a faite, et la page reste la même ;
 * - `left` : la réponse ouvre une autre page (round enregistré, session fermée) ;
 * - `refused` : refus sous un champ, ou par un toast, sans erreur de champ ;
 * - `unanswered` : réseau coupé, visite interrompue ou erreur HTTP. Le serveur a
 *   pu la recevoir : rien ne dit si elle est faite.
 */
export type WriteOutcome =
    | { kind: 'accepted'; page: Page<SharedPageProps>; flash: FlashData }
    | { kind: 'left' }
    | { kind: 'refused'; errors: Errors }
    | { kind: 'unanswered' };

/** Ce qu'un écran fait au départ d'une écriture, et à son issue. */
type WriteReactions = {
    onStart?: () => void;
    onSettled?: (outcome: WriteOutcome) => void;
};

type WriteCallbacks = Pick<
    VisitCallbacks,
    'onStart' | 'onFlash' | 'onSuccess' | 'onError' | 'onFinish'
>;

/**
 * Les rappels d'une visite, traduits en une issue, rendue une seule fois à la
 * fin. Sans rappel reconnu, l'issue est `unanswered` : aucune fin ne passe pour
 * une réussite. Les mêmes rappels peuvent servir plusieurs envois, car `<Form>`
 * les reçoit au rendu : tout repart de zéro à `onStart`.
 */
export function writeCallbacks({
    onStart,
    onSettled,
}: WriteReactions): WriteCallbacks {
    /** L'envoi en cours, `null` avant `onStart` et après `onFinish`. */
    let sent: { from: string; flash: FlashData; outcome: WriteOutcome } | null =
        null;

    return {
        onStart: () => {
            sent = {
                from: window.location.pathname,
                flash: {},
                outcome: { kind: 'unanswered' },
            };
            onStart?.();
        },
        onFlash: (flash) => {
            if (sent) {
                sent.flash = flash;
            }
        },
        onSuccess: (page) => {
            if (!sent) {
                return;
            }

            const { from, flash } = sent;
            const { pathname } = new URL(page.url, window.location.href);

            if (pathname !== from) {
                sent.outcome = { kind: 'left' };
            } else if (flash.toast?.type === 'error') {
                sent.outcome = { kind: 'refused', errors: {} };
            } else {
                sent.outcome = { kind: 'accepted', page, flash };
            }
        },
        onError: (errors) => {
            if (sent) {
                sent.outcome = { kind: 'refused', errors };
            }
        },
        onFinish: () => {
            if (!sent) {
                return;
            }

            const { outcome } = sent;
            sent = null;
            onSettled?.(outcome);
        },
    };
}

/**
 * Une écriture à la fois (design D2, ADR 0018). Le composant qui possède tous
 * les boutons d'envoi appelle ce hook une seule fois : `writing !== null` les
 * désactive, et sa valeur dit où afficher l'attente. `track` donne les rappels
 * de la visite ; chaque appel garde ses propres options.
 *
 * `writing` revient à `null` à la fin de la visite, dans le même rendu que
 * `onSettled`. Après `left` il reste, pour qu'aucun bouton ne se réactive avant
 * la page suivante : une réponse qui changerait d'adresse sans démonter le
 * composant laisserait donc ses boutons désactivés.
 */
export function useSingleWrite<Write>(): {
    writing: Write | null;
    track: (write: Write, reactions?: WriteReactions) => WriteCallbacks;
} {
    const [writing, setWriting] = useState<Write | null>(null);

    return {
        writing,
        track: (write, { onStart, onSettled } = {}) =>
            writeCallbacks({
                onStart: () => {
                    // Par fonction : `Write` peut être n'importe quel type.
                    setWriting(() => write);
                    onStart?.();
                },
                onSettled: (outcome) => {
                    if (outcome.kind !== 'left') {
                        setWriting(null);
                    }

                    onSettled?.(outcome);
                },
            }),
    };
}
