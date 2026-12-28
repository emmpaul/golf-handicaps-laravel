import { http, router } from '@inertiajs/react';
import { createElement } from 'react';
import { toast } from 'sonner';
import { ToastPill } from '@/components/ui/toaster';

/**
 * L'application sans réseau, côté page (spec `offline-mode`, design D4, D5) :
 *
 * - une visite vers une page sans copie reçoit du service worker un `503`
 *   `X-Offline: miss` ; la page courante reste et le message « Page
 *   indisponible hors ligne. » s'affiche, à la place de la fenêtre d'erreur
 *   d'Inertia ;
 * - une écriture (requête qui n'est pas un `GET`) qui finit en erreur réseau
 *   affiche « Hors ligne : rien n'a été envoyé. ». Inertia ne touche pas au
 *   formulaire : la saisie reste à l'écran. L'événement `networkError` ne
 *   porte que l'erreur, sans la méthode, et une lecture partage parfois
 *   l'adresse d'une écriture : le client HTTP d'Inertia est donc enveloppé
 *   pour retenir l'erreur de chaque écriture ratée. Une lecture ratée ne dit
 *   rien, même pendant qu'une écriture attend sa réponse (design D6 de
 *   surface-silent-failures) ;
 * - l'état lu par le bandeau « Hors ligne » : `navigator.onLine` et les copies
 *   que le service worker a servies (message `served-from-cache`), une par
 *   page. Le client Inertia ne donne pas les en-têtes d'une réponse réussie :
 *   le message du service worker est la seule trace d'une copie. La page
 *   affichée précharge les onglets, chacun depuis sa copie, et une page
 *   préchargée s'ouvre sans nouveau message : une demande n'oublie donc que la
 *   copie de sa page (la réponse dira si elle en vient). Le retour du réseau
 *   les oublie toutes.
 */

export const PAGE_UNAVAILABLE = 'Page indisponible hors ligne.';
export const NOTHING_SENT = "Hors ligne : rien n'a été envoyé.";

/** Instant de la copie servie, par page : chemin et requête, comme `page.url` d'Inertia. */
export type StoredCopies = Readonly<Record<string, string | null>>;

export type OfflineState = { online: boolean; copies: StoredCopies };

type ServiceWorkerMessage = {
    type?: unknown;
    url?: unknown;
    storedAt?: unknown;
};

const listeners = new Set<() => void>();
const NO_COPY: StoredCopies = {};
let state: OfflineState = { online: true, copies: NO_COPY };

function update(next: OfflineState): void {
    if (next.online === state.online && next.copies === state.copies) {
        return;
    }

    state = next;
    listeners.forEach((listener) => listener());
}

/** Message éphémère d'erreur, une seule fois s'il revient avant de disparaître. */
function showError(message: string): void {
    toast.custom(
        (id) => createElement(ToastPill, { id, type: 'error', message }),
        { id: message },
    );
}

const pageKey = ({ pathname, search }: URL) => `${pathname}${search}`;

function forgetCopy(url: URL): void {
    const { [pageKey(url)]: forgotten, ...copies } = state.copies;

    if (forgotten !== undefined) {
        update({ online: state.online, copies });
    }
}

const isWrite = (method: string) => method.toLowerCase() !== 'get';

/**
 * Enveloppe le client HTTP d'Inertia : l'erreur d'une écriture entre dans
 * `failedWrites`, puis repart telle quelle, et `networkError` reçoit ce même
 * objet. Rend la fonction qui remet le client d'origine.
 */
function markFailedWrites(failedWrites: WeakSet<Error>): () => void {
    const client = http.getClient();

    http.setClient({
        request: async (config) => {
            try {
                return await client.request(config);
            } catch (error) {
                if (isWrite(config.method) && error instanceof Error) {
                    failedWrites.add(error);
                }

                throw error;
            }
        },
    });

    return () => http.setClient(client);
}

/**
 * Branche les écouteurs et le client HTTP (à l'ouverture, avant le premier
 * rendu, pour ne pas manquer le message d'une ouverture à froid servie depuis
 * la copie). Rend la fonction qui les retire.
 */
export function installOfflineHandling(): () => void {
    state = { online: navigator.onLine, copies: NO_COPY };
    const failedWrites = new WeakSet<Error>();

    const goOnline = () => update({ online: true, copies: NO_COPY });
    const goOffline = () => update({ online: false, copies: state.copies });
    const onWorkerMessage = (event: Event) => {
        const data = (event as MessageEvent<ServiceWorkerMessage>).data;

        if (
            data?.type !== 'served-from-cache' ||
            typeof data.url !== 'string'
        ) {
            return;
        }

        update({
            online: state.online,
            copies: {
                ...state.copies,
                [pageKey(new URL(data.url))]:
                    typeof data.storedAt === 'string' ? data.storedAt : null,
            },
        });
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    navigator.serviceWorker?.addEventListener('message', onWorkerMessage);

    const stops = [
        markFailedWrites(failedWrites),
        router.on('start', (event) => {
            forgetCopy(event.detail.visit.url);
        }),
        router.on('httpException', (event) => {
            const { status, headers } = event.detail.response;

            if (status !== 503 || headers['x-offline'] !== 'miss') {
                return;
            }

            showError(PAGE_UNAVAILABLE);

            return false;
        }),
        router.on('networkError', (event) => {
            if (!failedWrites.has(event.detail.error)) {
                return;
            }

            showError(NOTHING_SENT);

            return false;
        }),
    ];

    return () => {
        window.removeEventListener('online', goOnline);
        window.removeEventListener('offline', goOffline);
        navigator.serviceWorker?.removeEventListener(
            'message',
            onWorkerMessage,
        );
        stops.forEach((stop) => stop());
    };
}

/** Appelle `listener` à chaque changement de l'état hors ligne ; rend la fonction qui désabonne. */
export function subscribeOffline(listener: () => void): () => void {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

/** État courant, stable entre deux changements (pour `useSyncExternalStore`). */
export function offlineSnapshot(): OfflineState {
    return state;
}
