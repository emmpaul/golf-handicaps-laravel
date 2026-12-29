import { store } from '@/actions/App/Http/Controllers/ImportController';
import { fetchWrite } from '@/lib/fetch-write';

/**
 * File des photos sur l'appareil (design D7) : toute photo préparée y entre,
 * puis part par `flush()`, une à une, de la plus ancienne à la plus récente.
 * Une photo ne quitte l'appareil qu'après une réponse du serveur qui la crée
 * (`201`, ou `200` pour une clé déjà reçue) ou la refuse pour elle-même
 * (`422`, ou `413` du serveur web pour une photo trop lourde), ou par
 * `remove()`. `401`, erreur réseau, `5xx`, toute autre réponse
 * et 60 s sans réponse arrêtent l'envoi et gardent les photos. Une photo
 * reçue ou refusée que l'appareil ne réussit pas à effacer compte quand même,
 * et repart au prochain passage : le serveur reconnaît sa clé. Chaque envoi
 * passe par `fetchWrite` (ADR 0020), qui porte le jeton de sécurité, refait un
 * seul essai après un `419` et oublie les pages préchargées après un succès.
 */

const DB_NAME = 'golf-offline';
const DB_VERSION = 1;
const STORE = 'photos';
const BY_TAKEN_AT = 'takenAt';
const CHANNEL = 'golf-offline-photos';
const LOCK = 'golf-offline-photos';
const TIMEOUT_MS = 60_000;
const FILE_NAME = 'carte.jpg';
/** Refus d'un `422` dont le corps ne donne aucun message. */
const UNKNOWN_REFUSAL = 'Photo refusée par le serveur.';
/** `413` du serveur web, avant Laravel : le message de la règle `max` de la photo. */
const TOO_LARGE = 'La photo dépasse 20 Mo';

export type QueuedPhoto = {
    /** UUID tiré sur l'appareil, envoyé comme `upload_key`. */
    key: string;
    /** JPEG préparé par `decodePhoto`. */
    blob: Blob;
    /** Instant ISO 8601 de la mise en file. */
    takenAt: string;
};

export type Rejection = {
    key: string;
    takenAt: string;
    /** Refus du serveur : `error`, sinon la première erreur de validation. */
    message: string;
};

export type FlushOutcome = {
    /** Photos créées par le serveur pendant ce passage. */
    sent: number;
    sentKeys: string[];
    /** Photos refusées (`422`, `413`), effacées ou non de l'appareil, dans l'ordre d'envoi. */
    rejected: Rejection[];
    /** `401` : la session manque, l'application doit afficher `/login`. */
    login: boolean;
    /** Envoi arrêté avant la fin de la file (`401`, réseau, `5xx`, délai, file illisible). */
    stopped: boolean;
};

type Result =
    | { kind: 'sent' }
    | { kind: 'rejected'; message: string }
    | { kind: 'login' }
    | { kind: 'stop' };

/**
 * Messages entre onglets. `ask` : l'onglet qui s'ouvre demande quelle photo
 * part. `changed` : la file a changé ; `sending` n'y est que si l'onglet qui
 * envoie parle de son envoi.
 */
type Message = { type: 'ask' } | { type: 'changed'; sending?: string | null };

const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;
let database: Promise<IDBDatabase> | null = null;
let persistenceAsked = false;
/** Photo en cours d'envoi dans cet onglet. */
let sending: string | null = null;
/** Photo en cours d'envoi dans un autre onglet, d'après son dernier message. */
let sendingElsewhere: string | null = null;
/** Une demande du verrou attend la fin de l'envoi d'un autre onglet. */
let awaitingSendEnd = false;
/** Sans `navigator.locks`, les passages de cet onglet se suivent. */
let tail: Promise<unknown> = Promise.resolve();

function open(): Promise<IDBDatabase> {
    database ??= new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            request.result
                .createObjectStore(STORE, { keyPath: 'key' })
                .createIndex(BY_TAKEN_AT, 'takenAt');
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
            // Une ouverture ratée n'est pas gardée : le prochain appel rouvre la base.
            database = null;
            reject(request.error);
        };
    });

    return database;
}

/**
 * Lance `work` dans une transaction et rend son résultat une fois la transaction
 * terminée. Le navigateur peut fermer la base en arrière-plan : `transaction()`
 * lève alors avant d'avoir commencé, et la base est rouverte une fois.
 */
async function transact<T>(
    mode: IDBTransactionMode,
    work: (photos: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
    const opened = await open();
    let transaction: IDBTransaction;

    try {
        transaction = opened.transaction(STORE, mode);
    } catch {
        database = null;
        transaction = (await open()).transaction(STORE, mode);
    }

    const request = work(transaction.objectStore(STORE));

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error);
    });
}

function connect(): BroadcastChannel | null {
    if (channel === null && typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(CHANNEL);
        channel.onmessage = (event: MessageEvent<Message>) => {
            receive(event.data);
        };
        post({ type: 'ask' });
    }

    return channel;
}

function post(message: Message): void {
    connect()?.postMessage(message);
}

function receive(message: Message): void {
    if (message.type === 'ask') {
        if (sending !== null) {
            post({ type: 'changed', sending });
        }

        return;
    }

    if (message.sending !== undefined) {
        sendingElsewhere = message.sending;
    }

    if (message.sending) {
        awaitSendEnd();
    }

    tell();
}

/**
 * Un onglet fermé pendant son envoi ne prévient personne, mais le navigateur
 * rend son verrou : l'obtenir dit que plus aucun onglet n'envoie.
 */
function awaitSendEnd(): void {
    if (awaitingSendEnd || !navigator.locks) {
        return;
    }

    awaitingSendEnd = true;
    navigator.locks
        .request(LOCK, () => {
            awaitingSendEnd = false;
            sendingElsewhere = null;
            tell();
        })
        .catch(() => {
            awaitingSendEnd = false;
        });
}

function tell(): void {
    listeners.forEach((listener) => listener());
}

/** Prévient les abonnés de cet onglet et des autres que la file a changé. */
function changed(): void {
    post({ type: 'changed' });
    tell();
}

/** Note la photo que cet onglet envoie, et prévient tous les abonnés. */
function setSending(key: string | null): void {
    sending = key;
    post({ type: 'changed', sending });
    tell();
}

function askPersistence(): void {
    if (persistenceAsked) {
        return;
    }

    persistenceAsked = true;
    void navigator.storage?.persist?.().catch(() => false);
}

/** Garde la photo sur l'appareil et rend sa clé et l'instant de la mise en file. */
export async function enqueue(
    blob: Blob,
): Promise<{ key: string; takenAt: string }> {
    const photo: QueuedPhoto = {
        key: crypto.randomUUID(),
        blob,
        takenAt: new Date().toISOString(),
    };

    await transact('readwrite', (photos) => photos.add(photo));
    askPersistence();
    changed();

    return { key: photo.key, takenAt: photo.takenAt };
}

/** Photos gardées, de la plus ancienne à la plus récente. */
export function list(): Promise<QueuedPhoto[]> {
    return transact('readonly', (photos) => photos.index(BY_TAKEN_AT).getAll());
}

/** Efface la photo de l'appareil sans rien envoyer. */
export async function remove(key: string): Promise<void> {
    await transact('readwrite', (photos) => photos.delete(key));
    changed();
}

/**
 * Appelle `listener` à chaque changement de la file ou de la photo en cours
 * d'envoi, dans cet onglet ou un autre. Rend la fonction qui désabonne.
 */
export function subscribe(listener: () => void): () => void {
    connect();
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

/** Clé de la photo en cours d'envoi, dans cet onglet ou un autre ; `null` sinon. */
export function sendingKey(): string | null {
    return sending ?? sendingElsewhere;
}

/**
 * Envoie les photos gardées, une à une, de la plus ancienne à la plus récente.
 * Un seul passage à la fois entre onglets (`navigator.locks`, sinon un passage
 * après l'autre dans l'onglet) ; un passage qui attend son tour n'envoie que ce
 * qui reste. Le résultat ne compte que ce passage. Une erreur d'IndexedDB ne
 * le fait pas rejeter : un effacement raté laisse partir les photos suivantes,
 * une lecture ratée arrête le passage.
 */
export async function flush(): Promise<FlushOutcome> {
    if (navigator.locks) {
        return navigator.locks.request(LOCK, drain);
    }

    const run = tail.then(drain);
    tail = run.catch(() => undefined);

    return run;
}

async function drain(): Promise<FlushOutcome> {
    const outcome: FlushOutcome = {
        sent: 0,
        sentKeys: [],
        rejected: [],
        login: false,
        stopped: false,
    };
    /** Photos réglées que l'appareil n'a pas effacées : pas deux envois dans un passage. */
    const notErased = new Set<string>();

    for (;;) {
        let photo: QueuedPhoto | undefined;

        try {
            photo = (await list()).find(({ key }) => !notErased.has(key));
        } catch {
            outcome.stopped = true;

            return outcome;
        }

        if (photo === undefined) {
            return outcome;
        }

        const { key, takenAt } = photo;
        setSending(key);
        let result: Result;

        // Une erreur ne doit pas laisser la photo « en cours d'envoi » :
        // « Retirer » resterait désactivé dans chaque onglet.
        try {
            result = await send(photo);

            if (result.kind === 'sent' || result.kind === 'rejected') {
                await transact('readwrite', (photos) =>
                    photos.delete(key),
                ).catch(() => notErased.add(key));
            }
        } finally {
            setSending(null);
        }

        if (result.kind === 'sent') {
            outcome.sent += 1;
            outcome.sentKeys.push(key);
        } else if (result.kind === 'rejected') {
            outcome.rejected.push({
                key,
                takenAt,
                message: result.message,
            });
        } else {
            outcome.login = result.kind === 'login';
            outcome.stopped = true;

            return outcome;
        }
    }
}

async function send(photo: QueuedPhoto): Promise<Result> {
    const body = new FormData();
    body.append('photo', photo.blob, FILE_NAME);
    body.append('upload_key', photo.key);

    const outcome = await fetchWrite(store(), {
        body: () => body,
        timeoutMs: TIMEOUT_MS,
    });

    switch (outcome.kind) {
        case 'accepted':
            return { kind: 'sent' };
        case 'login':
            return { kind: 'login' };
        case 'failed':
            return { kind: 'stop' };
        case 'refused':
            switch (outcome.status) {
                case 422:
                    return {
                        kind: 'rejected',
                        message: refusal(outcome.reply),
                    };
                case 413:
                    return { kind: 'rejected', message: TOO_LARGE };
                default:
                    return { kind: 'stop' };
            }
    }
}

/** `{ "error": … }` (lecture désactivée), sinon la première erreur de validation. */
function refusal(reply: unknown): string {
    const body = (reply ?? {}) as {
        error?: unknown;
        errors?: Record<string, unknown[]>;
        message?: unknown;
    };
    const first = Object.values(body.errors ?? {}).flat()[0];

    for (const candidate of [body.error, first, body.message]) {
        if (typeof candidate === 'string') {
            return candidate;
        }
    }

    return UNKNOWN_REFUSAL;
}
