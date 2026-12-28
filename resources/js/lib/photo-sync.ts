import { router } from '@inertiajs/react';
import { createElement } from 'react';
import { toast } from 'sonner';
import { ToastPill } from '@/components/ui/toaster';
import { enqueue, flush, list } from '@/lib/photo-queue';
import type { FlushOutcome, Rejection } from '@/lib/photo-queue';
import { index as importIndex } from '@/routes/import';
import { login } from '@/routes';

/**
 * Envoi des photos gardées sur l'appareil, par la page (design D7, spec
 * `scorecard-import`). `startPhotoSync` lance l'envoi à l'ouverture de
 * l'application, au retour du réseau (`online`), au retour au premier plan
 * (`visibilitychange`) et après la saisie du code (première page affichée
 * après `/login`). Chaque envoi passe par `sendPendingPhotos`, qui tire les
 * conséquences de la réponse : `/login` sur un `401`, message « N photos
 * envoyées. » et rechargement de la liste des imports sur l'écran Importer,
 * refus du serveur gardés pour l'écran Importer.
 */

export const QUEUED_MESSAGE =
    "Lecture en file d'attente. Tu peux envoyer la photo suivante.";
export const KEPT_MESSAGE =
    'Photo gardée sur le téléphone. Elle partira au retour du réseau.';
export const UNSAVED_MESSAGE = 'Photo non gardée sur le téléphone. Réessaie.';
export const UNREADABLE_MESSAGE =
    'Photos en attente illisibles sur ce téléphone. Recharge la page.';
export const NOT_REMOVED_MESSAGE = 'Photo non retirée. Réessaie.';

/** « 1 photo envoyée. », « 2 photos envoyées. » */
export function sentMessage(count: number): string {
    return count === 1 ? '1 photo envoyée.' : `${count} photos envoyées.`;
}

/**
 * Sort d'une photo choisie sur l'écran Importer : `login` quand un `401` a
 * arrêté l'envoi (la photo reste gardée, `/login` s'ouvre), `unsaved` quand
 * l'appareil n'a pas pu la garder (rien n'est parti).
 */
export type UploadFate = 'sent' | 'kept' | 'rejected' | 'login' | 'unsaved';

export type SyncState = {
    /** Photo que l'écran Importer est en train d'envoyer lui-même. */
    uploading: string | null;
    /** Photos refusées par le serveur, à montrer avec « Saisie manuelle ». */
    refusals: Rejection[];
};

const listeners = new Set<() => void>();
let state: SyncState = { uploading: null, refusals: [] };
/**
 * Photos choisies dont `uploadPhoto` attend le sort, et elles seules : il les
 * inscrit sans sort (`null`), tout envoi de cet onglet y note le leur, puis il
 * le lit et les retire, même après un `401` ou une erreur. Plusieurs à la fois
 * quand l'écran Importer est quitté puis rouvert pendant un envoi.
 */
const settled = new Map<string, 'sent' | 'rejected' | null>();

/** Note le sort d'une photo dont `uploadPhoto` l'attend ; ignore les autres. */
function settle(key: string, fate: 'sent' | 'rejected'): void {
    if (settled.has(key)) {
        settled.set(key, fate);
    }
}

function update(next: Partial<SyncState>): void {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
}

export function subscribeSync(listener: () => void): () => void {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

/** État courant, stable entre deux changements (pour `useSyncExternalStore`). */
export function syncSnapshot(): SyncState {
    return state;
}

/** Oublie les refus montrés : l'écran Importer les efface en se fermant. */
export function clearRefusals(): void {
    if (state.refusals.length > 0) {
        update({ refusals: [] });
    }
}

function showSuccess(message: string): void {
    toast.custom((id) =>
        createElement(ToastPill, { id, type: 'success', message }),
    );
}

export function showError(message: string): void {
    toast.custom(
        (id) => createElement(ToastPill, { id, type: 'error', message }),
        { id: message },
    );
}

const onImportScreen = () => window.location.pathname === importIndex.url();

/**
 * Envoie les photos en attente, sauf hors ligne (rien ne partirait). `ownKey`
 * est la photo que l'écran Importer vient de choisir : envoyée seule, elle
 * garde le message « Lecture en file d'attente… » d'avant ce changement.
 */
export async function sendPendingPhotos(
    ownKey?: string,
): Promise<FlushOutcome | null> {
    if (!navigator.onLine) {
        return null;
    }

    const outcome = await flush();

    outcome.sentKeys.forEach((key) => settle(key, 'sent'));
    outcome.rejected.forEach(({ key }) => settle(key, 'rejected'));

    if (outcome.rejected.length > 0) {
        update({ refusals: [...state.refusals, ...outcome.rejected] });
    }

    if (outcome.sent > 0) {
        showSuccess(
            outcome.sent === 1 && outcome.sentKeys[0] === ownKey
                ? QUEUED_MESSAGE
                : sentMessage(outcome.sent),
        );
    }

    if (outcome.sent > 0 && onImportScreen()) {
        router.reload({ only: ['imports', 'pendingImports'] });
    }

    if (outcome.login) {
        router.visit(login.url());
    }

    return outcome;
}

/**
 * Photo préparée sur l'écran Importer : gardée sur l'appareil, puis envoyée
 * aussitôt avec du réseau (`onSending` juste avant). Le sort est `login` si un
 * `401` a arrêté son envoi, sinon celui qu'un envoi de cet onglet a noté : une
 * photo reçue que l'appareil n'a pas effacée est `sent`, même encore dans la
 * file. Sans sort noté, la file répond : une photo partie par un autre onglet
 * est `sent`, une photo encore gardée ou une file illisible donne `kept`. Si
 * l'appareil ne peut pas la garder (IndexedDB absente, quota atteint), le
 * toast d'erreur « Photo non gardée sur le téléphone. Réessaie. » et rien
 * n'est envoyé.
 */
export async function uploadPhoto(
    blob: Blob,
    onSending: () => void,
): Promise<UploadFate> {
    update({ refusals: [] });
    let key: string;

    try {
        ({ key } = await enqueue(blob));
    } catch {
        showError(UNSAVED_MESSAGE);

        return 'unsaved';
    }

    if (!navigator.onLine) {
        return 'kept';
    }

    settled.set(key, null);
    update({ uploading: key });
    onSending();

    let outcome: FlushOutcome | null;
    let fate: 'sent' | 'rejected' | null;

    try {
        outcome = await sendPendingPhotos(key);
    } finally {
        fate = settled.get(key) ?? null;
        settled.delete(key);
        update({ uploading: null });
    }

    if (outcome?.login) {
        return 'login';
    }

    if (fate !== null) {
        return fate;
    }

    try {
        const photos = await list();

        return photos.some((photo) => photo.key === key) ? 'kept' : 'sent';
    } catch {
        return 'kept';
    }
}

/** Envoi lancé par un déclencheur : une erreur d'IndexedDB n'arrête pas l'application. */
function sendInBackground(): void {
    if (window.location.pathname === login.url()) {
        return;
    }

    sendPendingPhotos().catch(() => undefined);
}

/** Branche les déclencheurs d'envoi et envoie tout de suite ; rend la fonction qui les retire. */
export function startPhotoSync(): () => void {
    let previousPath = window.location.pathname;
    const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
            sendInBackground();
        }
    };

    window.addEventListener('online', sendInBackground);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const stopNavigate = router.on('navigate', (event) => {
        const path = new URL(event.detail.page.url, window.location.href)
            .pathname;

        if (previousPath === login.url() && path !== login.url()) {
            sendInBackground();
        }

        previousPath = path;
    });

    sendInBackground();

    return () => {
        window.removeEventListener('online', sendInBackground);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        stopNavigate();
    };
}
