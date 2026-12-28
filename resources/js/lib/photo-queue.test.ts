import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { resetIndexedDb } from '@/tests/indexeddb';

// Spec scorecard-import « Photo gardée hors ligne », « Envoi au retour du
// réseau », « Envoi interrompu », « Envoi sans doublon », « Reprise de l'envoi
// après la saisie du code », « Photo refusée à l'envoi », « Photo reçue mais
// pas effacée du téléphone », « Onglet fermé pendant un envoi », and design D7: the photos wait in IndexedDB
// (`golf-offline`, store `photos`) and leave one at a time, oldest first; a
// photo leaves the device only once the server created or refused it.
// `fetch` is the only collaborator replaced; IndexedDB is fake-indexeddb,
// BroadcastChannel is Node's. Each test loads a fresh module, as a page
// load would. The headers, the token and its renewal after a 419 are tested
// on `fetchWrite`, in `fetch-write.test.ts`. Mutations:
// - list read in key order instead of `takenAt` order → the order test and the
//   flush order test go red (the keys below sort the other way round);
// - photo deleted before the response → the 401, 500, network error and
//   timeout tests go red;
// - 422 keeps the photo, or the `error` field ignored → the refusal test goes
//   red;
// - timeout constant other than 60 s → the timeout test goes red;
// - second flush of the tab not chained → the « two flushes » test goes red;
//   lock not requested → the « two tabs » test goes red;
// - persistence asked on every enqueue → the persistence test goes red;
// - channel message dropped, or sent without the key being sent → the
//   « other tab » test goes red;
// - rejected opening of the database kept → the « fails to open once » test
//   goes red;
// - closed database not opened again → the « closes the database » test goes
//   red;
// - `transaction.onerror` rejecting with `transaction.error`, still `null` at
//   that point → the « cause » test goes red;
// - key of a photo the device failed to delete not held during the pass → it
//   is sent again and the three « fails to delete » tests go red;
// - pass stopped at the first failed delete → the same three tests go red;
// - failed read of the queue not caught → the « fails to read » test goes red;
// - lock not requested by the tab that hears of a send → the two « closed »
//   tests go red;
// - lock requested for the first send only → the first « closed » test goes
//   red;
// - photo sent elsewhere forgotten as soon as the message arrives → the four
//   « several tabs » tests go red;
// - `ask` not published when the channel opens → the « opened during the
//   send » test goes red;
// - `enqueue()` and `remove()` publishing the photo being sent → the « third
//   tab » test goes red.

type Queue = typeof import('@/lib/photo-queue');

// Keys are drawn in this order and sort the other way round (K3 < K2 < K1):
// a list read in key order would not follow the times of the photos.
const K1 = '7f3c1a52-0d4e-4b8a-9c61-2e5f8a9b0c11';
const K2 = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const K3 = '0b9e8d7c-6b5a-4f3e-9d2c-1b0a9f8e7d6c';
// 21:04, 21:06 and 21:09 in Montréal.
const T1 = '2026-10-31T01:04:00.000Z';
const T2 = '2026-10-31T01:06:00.000Z';
const T3 = '2026-10-31T01:09:00.000Z';

const DISABLED =
    'Lecture des photos désactivée : aucune clé d’IA n’est configurée.';

const fetchMock = vi.fn<typeof fetch>();

/** Channels opened during a test, by every tab it loads. */
let channels: BroadcastChannel[] = [];

async function loadQueue(): Promise<Queue> {
    vi.resetModules();

    return import('@/lib/photo-queue');
}

async function enqueueAt(queue: Queue, at: string, content: string) {
    vi.setSystemTime(new Date(at));

    return queue.enqueue(new Blob([content], { type: 'image/jpeg' }));
}

/** Two photos: K1 at 21:04 (« first »), then K2 at 21:06 (« second »). */
async function twoPhotos(queue: Queue) {
    await enqueueAt(queue, T1, 'first');
    await enqueueAt(queue, T2, 'second');
}

async function keys(queue: Queue) {
    return (await queue.list()).map((photo) => photo.key);
}

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
        resolve = done;
    });

    return { promise, resolve };
}

/** Next `fetch` call stays open until `respond` is called; `called` settles when it starts. */
function holdNextFetch() {
    const called = deferred<RequestInit | undefined>();
    const response = deferred<Response>();

    fetchMock.mockImplementationOnce((_input, init) => {
        called.resolve(init);

        return response.promise;
    });

    return { called: called.promise, respond: response.resolve };
}

function call(index: number) {
    const [url, init] = fetchMock.mock.calls[index];

    return { url, init: init as RequestInit };
}

async function sentPhoto(index: number) {
    const body = call(index).init.body as FormData;
    const photo = body.get('photo') as File;

    return {
        uploadKey: body.get('upload_key'),
        name: photo.name,
        content: await photo.text(),
    };
}

/**
 * Same-origin lock manager: one holder per name, the others wait in turn.
 * `closeHolder` frees the lock of its current holder, as the browser does when
 * the tab closes.
 */
function fakeLocks() {
    const tails = new Map<string, Promise<unknown>>();
    let closeHolder = () => {};

    return {
        closeHolder: () => closeHolder(),
        request: vi.fn(
            (name: string, callback: (lock: unknown) => Promise<unknown>) => {
                const previous = tails.get(name) ?? Promise.resolve();
                const run = previous.then(() => {
                    const closed = deferred<void>();
                    closeHolder = () => closed.resolve();

                    return Promise.race([
                        callback({ name, mode: 'exclusive' }),
                        closed.promise,
                    ]);
                });

                tails.set(
                    name,
                    run.catch(() => undefined),
                );

                return run;
            },
        ),
    };
}

function installLocks() {
    const locks = fakeLocks();
    Object.defineProperty(navigator, 'locks', {
        value: locks,
        configurable: true,
    });

    return locks;
}

/** Leaves the messages between tabs the time to arrive. */
function settle() {
    return new Promise((resolve) => setTimeout(resolve, 50));
}

function diskFailure(): never {
    throw new DOMException('Disk failure', 'UnknownError');
}

/** The device fails to delete the next photo, and only that one. */
function failNextDelete() {
    vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementationOnce(
        diskFailure,
    );
}

const NOTHING_SENT = {
    sent: 0,
    sentKeys: [],
    rejected: [],
    login: false,
    stopped: false,
};

beforeEach(() => {
    resetIndexedDb();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.spyOn(crypto, 'randomUUID')
        .mockReturnValueOnce(K1)
        .mockReturnValueOnce(K2)
        .mockReturnValueOnce(K3);
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal(
        'BroadcastChannel',
        class extends BroadcastChannel {
            constructor(name: string) {
                super(name);
                channels.push(this);
            }
        },
    );
    document.cookie = 'XSRF-TOKEN=tok%3Den; path=/';
});

afterEach(() => {
    // The tabs of a test would otherwise hear the next ones, and ask for their lock.
    channels.forEach((channel) => channel.close());
    channels = [];
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.cookie =
        'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    Reflect.deleteProperty(navigator, 'locks');
    Reflect.deleteProperty(navigator, 'storage');
});

describe('photo queue on the device', () => {
    it('lists the photos from the oldest to the newest with their key and time', async () => {
        const queue = await loadQueue();

        expect(await enqueueAt(queue, T2, 'middle')).toEqual({
            key: K1,
            takenAt: T2,
        });
        await enqueueAt(queue, T3, 'newest');
        await enqueueAt(queue, T1, 'oldest');

        const photos = await queue.list();

        expect(
            await Promise.all(
                photos.map(async (photo) => ({
                    key: photo.key,
                    takenAt: photo.takenAt,
                    content: await photo.blob.text(),
                })),
            ),
        ).toEqual([
            { key: K3, takenAt: T1, content: 'oldest' },
            { key: K1, takenAt: T2, content: 'middle' },
            { key: K2, takenAt: T3, content: 'newest' },
        ]);
    });

    it('keeps the photos for the next page load', async () => {
        await twoPhotos(await loadQueue());

        expect(await keys(await loadQueue())).toEqual([K1, K2]);
    });

    it('remove forgets one photo and keeps the others', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);

        await queue.remove(K1);

        expect(await keys(queue)).toEqual([K2]);
    });

    // Spec scorecard-import « Base locale rouverte ».
    it('keeps the next photo after the database fails to open once', async () => {
        const queue = await loadQueue();
        vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
            const request = {
                error: new DOMException('Disk failure', 'UnknownError'),
            } as IDBOpenDBRequest;
            queueMicrotask(() => request.onerror?.(new Event('error')));

            return request;
        });

        await expect(enqueueAt(queue, T1, 'first')).rejects.toThrow(
            'Disk failure',
        );
        await enqueueAt(queue, T2, 'second');

        expect((await queue.list()).map((photo) => photo.takenAt)).toEqual([
            T2,
        ]);
    });

    it('keeps the photos when the browser closes the database between two of them', async () => {
        const queue = await loadQueue();
        const open = vi.spyOn(indexedDB, 'open');
        await enqueueAt(queue, T1, 'first');

        (open.mock.results[0].value as IDBOpenDBRequest).result.close();
        await enqueueAt(queue, T2, 'second');

        expect(await keys(queue)).toEqual([K1, K2]);
    });

    it('rejects with the cause when the device refuses a photo', async () => {
        vi.spyOn(crypto, 'randomUUID').mockReset().mockReturnValue(K1);
        const queue = await loadQueue();
        await enqueueAt(queue, T1, 'first');

        await expect(enqueueAt(queue, T2, 'second')).rejects.toMatchObject({
            name: 'ConstraintError',
        });
    });

    it('asks the browser once to keep its storage', async () => {
        const persist = vi.fn(() => Promise.resolve(true));
        Object.defineProperty(navigator, 'storage', {
            value: { persist },
            configurable: true,
        });
        const queue = await loadQueue();

        await twoPhotos(queue);

        expect(persist).toHaveBeenCalledTimes(1);
    });
});

describe('flush', () => {
    it('sends the photos one at a time, oldest first, as JSON form posts', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        const first = holdNextFetch();
        fetchMock.mockResolvedValueOnce(json(200, { id: 8 }));

        const outcome = queue.flush();
        await first.called;

        expect(fetchMock).toHaveBeenCalledTimes(1);

        first.respond(json(201, { id: 7 }));

        expect(await outcome).toEqual({
            sent: 2,
            sentKeys: [K1, K2],
            rejected: [],
            login: false,
            stopped: false,
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(call(0).url).toBe('/imports');
        expect(call(0).init.method).toBe('POST');
        expect(await sentPhoto(0)).toEqual({
            uploadKey: K1,
            name: 'carte.jpg',
            content: 'first',
        });
        expect(call(1).url).toBe('/imports');
        expect(await sentPhoto(1)).toEqual({
            uploadKey: K2,
            name: 'carte.jpg',
            content: 'second',
        });
        expect(await queue.list()).toEqual([]);
    });

    it('removes a photo refused with 422, returns the refusal and sends the next ones', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        await enqueueAt(queue, T3, 'third');
        fetchMock
            .mockResolvedValueOnce(json(422, { error: DISABLED }))
            .mockResolvedValueOnce(
                json(422, {
                    message: 'La photo dépasse 20 Mo (and 1 more error)',
                    errors: {
                        photo: ['La photo dépasse 20 Mo'],
                        upload_key: ['Clé d’envoi invalide'],
                    },
                }),
            )
            .mockResolvedValueOnce(json(201, { id: 9 }));

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K3],
            rejected: [
                { key: K1, takenAt: T1, message: DISABLED },
                { key: K2, takenAt: T2, message: 'La photo dépasse 20 Mo' },
            ],
            login: false,
            stopped: false,
        });
        expect(await queue.list()).toEqual([]);
    });

    // A photo over the body limit of the proxy gets 413 before Laravel reads
    // it: it would fail again on every send, so it is refused like a 422.
    // Mutation: 413 left to the default branch (stop, keep) → red.
    it('removes a photo answered 413 as « La photo dépasse 20 Mo » and sends the next one', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        fetchMock
            .mockResolvedValueOnce(
                new Response('<html>413 Request Entity Too Large</html>', {
                    status: 413,
                }),
            )
            .mockResolvedValueOnce(json(201, { id: 9 }));

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K2],
            rejected: [
                { key: K1, takenAt: T1, message: 'La photo dépasse 20 Mo' },
            ],
            login: false,
            stopped: false,
        });
        expect(await queue.list()).toEqual([]);
    });

    it('stops on 401, keeps every photo and asks for the login', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        fetchMock.mockResolvedValueOnce(
            json(401, { error: 'Session requise' }),
        );

        expect(await queue.flush()).toEqual({
            ...NOTHING_SENT,
            login: true,
            stopped: true,
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(await keys(queue)).toEqual([K1, K2]);
    });

    it.each([
        [
            'a 500',
            () => Promise.resolve(json(500, { message: 'Server Error' })),
        ],
        [
            'a network error',
            () => Promise.reject(new TypeError('Failed to fetch')),
        ],
    ])(
        'stops on %s and keeps every photo',
        async (_case, respond: () => Promise<Response>) => {
            const queue = await loadQueue();
            await twoPhotos(queue);
            fetchMock.mockImplementationOnce(respond);

            expect(await queue.flush()).toEqual({
                ...NOTHING_SENT,
                stopped: true,
            });
            expect(fetchMock).toHaveBeenCalledTimes(1);
            expect(await keys(queue)).toEqual([K1, K2]);
        },
    );

    it('gives up a send after 60 s and keeps every photo', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
        const queue = await loadQueue();
        await twoPhotos(queue);
        const called = deferred<AbortSignal>();
        fetchMock.mockImplementationOnce((_input, init) => {
            const signal = init?.signal as AbortSignal;
            called.resolve(signal);

            return new Promise((_resolve, reject) => {
                signal.addEventListener('abort', () =>
                    reject(new DOMException('aborted', 'AbortError')),
                );
            });
        });

        const outcome = queue.flush();
        const signal = await called.promise;

        await vi.advanceTimersByTimeAsync(59_999);
        expect(signal.aborted).toBe(false);

        await vi.advanceTimersByTimeAsync(1);
        expect(signal.aborted).toBe(true);
        expect(await outcome).toEqual({ ...NOTHING_SENT, stopped: true });
        expect(await keys(queue)).toEqual([K1, K2]);
    });

    it('sends each photo once when the device fails to delete the first, then sends it again on the next flush', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        failNextDelete();
        fetchMock
            .mockResolvedValueOnce(json(201, { id: 7 }))
            .mockResolvedValueOnce(json(201, { id: 8 }));

        expect(await queue.flush()).toEqual({
            sent: 2,
            sentKeys: [K1, K2],
            rejected: [],
            login: false,
            stopped: false,
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(await keys(queue)).toEqual([K1]);

        fetchMock.mockResolvedValueOnce(json(200, { id: 7 }));

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K1],
            rejected: [],
            login: false,
            stopped: false,
        });
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(await sentPhoto(2)).toMatchObject({ uploadKey: K1 });
        expect(await queue.list()).toEqual([]);
    });

    it('returns the refusal of a photo refused with 413 that the device fails to delete, and sends the next one', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        failNextDelete();
        fetchMock
            .mockResolvedValueOnce(new Response('', { status: 413 }))
            .mockResolvedValueOnce(json(201, { id: 8 }));

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K2],
            rejected: [
                { key: K1, takenAt: T1, message: 'La photo dépasse 20 Mo' },
            ],
            login: false,
            stopped: false,
        });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(await keys(queue)).toEqual([K1]);
    });

    it('returns what it sent when the device fails to read the queue after the first send', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        fetchMock.mockImplementationOnce(() => {
            vi.spyOn(IDBIndex.prototype, 'getAll').mockImplementationOnce(
                diskFailure,
            );

            return Promise.resolve(json(201, { id: 7 }));
        });

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K1],
            rejected: [],
            login: false,
            stopped: true,
        });
        expect(await keys(queue)).toEqual([K2]);
    });

    it('two flushes at the same time send each photo once', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        fetchMock.mockImplementation(() =>
            Promise.resolve(json(201, { id: 7 })),
        );

        const outcomes = await Promise.all([queue.flush(), queue.flush()]);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(outcomes).toEqual([
            {
                sent: 2,
                sentKeys: [K1, K2],
                rejected: [],
                login: false,
                stopped: false,
            },
            NOTHING_SENT,
        ]);
    });

    it('two tabs flushing at the same time send each photo once', async () => {
        const locks = installLocks();
        const tab = await loadQueue();
        const otherTab = await loadQueue();
        await twoPhotos(tab);
        fetchMock.mockImplementation(() =>
            Promise.resolve(json(201, { id: 7 })),
        );

        await Promise.all([tab.flush(), otherTab.flush()]);

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(await sentPhoto(0)).toMatchObject({ uploadKey: K1 });
        expect(await sentPhoto(1)).toMatchObject({ uploadKey: K2 });
        expect(locks.request.mock.calls.map(([name]) => name)).toEqual([
            'golf-offline-photos',
            'golf-offline-photos',
        ]);
    });
});

describe('changes', () => {
    it('tells the listeners which photo is being sent', async () => {
        const queue = await loadQueue();
        await twoPhotos(queue);
        const seen: (string | null)[] = [];
        const stop = queue.subscribe(() => seen.push(queue.sendingKey()));
        const first = holdNextFetch();
        fetchMock.mockResolvedValueOnce(json(201, { id: 8 }));

        const outcome = queue.flush();
        await first.called;

        expect(queue.sendingKey()).toBe(K1);

        first.respond(json(201, { id: 7 }));
        await outcome;
        stop();

        expect(seen).toEqual([K1, null, K2, null]);
        expect(queue.sendingKey()).toBeNull();
    });

    it('tells the listeners of another tab', async () => {
        const tab = await loadQueue();
        const otherTab = await loadQueue();
        const seen: (string | null)[] = [];
        const stop = otherTab.subscribe(() => seen.push(otherTab.sendingKey()));
        fetchMock.mockResolvedValueOnce(json(201, { id: 7 }));

        await enqueueAt(tab, T1, 'first');
        await vi.waitFor(() => expect(seen).toEqual([null]));

        await tab.flush();
        await vi.waitFor(() => expect(seen).toEqual([null, K1, null]));
        stop();
    });

    // Mutation: `sending` reset after the delete instead of in a `finally` →
    // the key stays « being sent » after the failed delete (« Retirer »
    // disabled for good): the test goes red.
    it('forgets the photo being sent when the device fails to delete it after the send', async () => {
        const queue = await loadQueue();
        await enqueueAt(queue, T1, 'first');
        const seen: (string | null)[] = [];
        const stop = queue.subscribe(() => seen.push(queue.sendingKey()));
        fetchMock.mockResolvedValueOnce(json(201, { id: 7 }));
        vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(
            diskFailure,
        );

        expect(await queue.flush()).toEqual({
            sent: 1,
            sentKeys: [K1],
            rejected: [],
            login: false,
            stopped: false,
        });
        stop();

        expect(queue.sendingKey()).toBeNull();
        expect(seen).toEqual([K1, null]);
    });

    it('stops telling a listener once it unsubscribes', async () => {
        const queue = await loadQueue();
        const listener = vi.fn();
        const stop = queue.subscribe(listener);

        await enqueueAt(queue, T1, 'first');
        stop();
        await enqueueAt(queue, T2, 'second');

        expect(listener).toHaveBeenCalledTimes(1);
    });
});

// Spec scorecard-import « Onglet fermé pendant un envoi » (design D5 of
// surface-silent-failures): every tab knows which photo leaves, and when the
// send is over, even if the tab that sends it closes.
describe('several tabs', () => {
    /** Key being sent, as the tab sees it at each change it is told of. */
    function watch(queue: Queue) {
        const seen: (string | null)[] = [];
        queue.subscribe(() => seen.push(queue.sendingKey()));

        return seen;
    }

    /** K1 waits in the queue, and the second tab watches it. */
    async function twoTabs() {
        const locks = installLocks();
        const tab = await loadQueue();
        const otherTab = await loadQueue();
        await enqueueAt(tab, T1, 'first');

        return { locks, tab, otherTab, seen: watch(otherTab) };
    }

    it('forgets the photo sent by a tab once that tab is closed', async () => {
        const { locks, tab, otherTab, seen } = await twoTabs();
        const unanswered = holdNextFetch();

        void tab.flush();
        await unanswered.called;
        await vi.waitFor(() => expect(otherTab.sendingKey()).toBe(K1));
        await settle();
        expect(otherTab.sendingKey()).toBe(K1);

        locks.closeHolder();

        await vi.waitFor(() => expect(otherTab.sendingKey()).toBeNull());
        expect(seen.at(-1)).toBeNull();

        // The next tab that sends it and closes is forgotten too.
        const nextTab = await loadQueue();
        const unansweredAgain = holdNextFetch();
        void nextTab.flush();
        await unansweredAgain.called;
        await vi.waitFor(() => expect(otherTab.sendingKey()).toBe(K1));

        locks.closeHolder();

        await vi.waitFor(() => expect(otherTab.sendingKey()).toBeNull());
    });

    it('keeps the photo of a closed tab, no longer being sent, when the next tab gets a 500', async () => {
        const { locks, tab, otherTab, seen } = await twoTabs();
        const unanswered = holdNextFetch();
        fetchMock.mockResolvedValueOnce(json(500, { message: 'Server Error' }));

        void tab.flush();
        const outcome = otherTab.flush();
        await unanswered.called;
        await vi.waitFor(() => expect(otherTab.sendingKey()).toBe(K1));

        locks.closeHolder();

        expect(await outcome).toEqual({ ...NOTHING_SENT, stopped: true });
        await vi.waitFor(() => expect(otherTab.sendingKey()).toBeNull());
        expect(seen.at(-1)).toBeNull();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(await keys(otherTab)).toEqual([K1]);
    });

    it('tells a tab opened during the send which photo is leaving, then that it left', async () => {
        installLocks();
        const tab = await loadQueue();
        await enqueueAt(tab, T1, 'first');
        const first = holdNextFetch();
        const outcome = tab.flush();
        await first.called;

        const otherTab = await loadQueue();
        const seen = watch(otherTab);

        await vi.waitFor(() => expect(otherTab.sendingKey()).toBe(K1));
        expect(seen.at(-1)).toBe(K1);

        first.respond(json(201, { id: 7 }));
        await outcome;

        await vi.waitFor(() => expect(otherTab.sendingKey()).toBeNull());
        expect(seen.at(-1)).toBeNull();
    });

    it('still knows the photo being sent after a third tab keeps then removes another one', async () => {
        installLocks();
        const tab = await loadQueue();
        const otherTab = await loadQueue();
        const thirdTab = await loadQueue();
        await enqueueAt(tab, T1, 'first');
        const listener = vi.fn();
        otherTab.subscribe(listener);
        thirdTab.subscribe(() => {});
        const unanswered = holdNextFetch();

        void tab.flush();
        await unanswered.called;
        await settle();
        listener.mockClear();

        await enqueueAt(thirdTab, T2, 'second');
        await settle();
        expect(otherTab.sendingKey()).toBe(K1);
        expect(listener).toHaveBeenCalledTimes(1);

        await thirdTab.remove(K2);
        await settle();
        expect(otherTab.sendingKey()).toBe(K1);
        expect(listener).toHaveBeenCalledTimes(2);
    });
});
