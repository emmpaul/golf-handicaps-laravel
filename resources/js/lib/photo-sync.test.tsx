import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { Toaster } from '@/components/ui/toaster';
import { resetIndexedDb } from '@/tests/indexeddb';

// Spec scorecard-import « Envoi au retour du réseau », « Reprise de l'envoi
// après la saisie du code », « Photo refusée à l'envoi »; design D7: the
// application sends the photos waiting on the device when it opens, when the
// network comes back, when it comes back to the foreground and after a login;
// a 401 shows /login and keeps the photo. The queue is the real one over
// fake-indexeddb; `fetch` and the Inertia router are the collaborators
// replaced. Each test loads fresh modules, as a page load would.
// Mutations:
// - the `online` listener removed → the « network comes back » test goes red;
// - `visibilitychange` not listened → the foreground test goes red;
// - no send at opening → the opening test goes red;
// - `router.visit('/login')` not called on a 401 → the 401 test goes red;
// - the send made on /login too → the « on /login » test goes red;
// - « N photos envoyées. » always singular → the two-photo test goes red;
// - the list of imports not reloaded on /import → the two-photo test goes red;
// - refusals not kept → the 422 test goes red;
// - the prefetched pages forgotten on /import only → the « sent from the home
//   page » test goes red (spec app-shell « Photo gardée partie depuis
//   l'accueil »);
// - the prefetched pages forgotten before the status is read → the « server
//   fails to take the photo » test goes red.
// Mutations of the fate of a chosen photo (« Photo reçue mais pas effacée du
// téléphone », design D3 of surface-silent-failures):
// - only the pass of `uploadPhoto` notes a fate → the « refused by a pass
//   already under way » test and the two « deletes nothing » tests go red;
// - a single photo followed at a time, the second `uploadPhoto` taking the
//   place of the first → the « another one is chosen » test goes red;
// - `kept` returned as soon as the pass stops, without reading the queue again
//   → the « other tab » test goes red;
// - the fate read only by reading the queue again → the « deletes nothing »
//   tests and the « fails to delete » test go red;
// - the failed read of the queue not caught → the « fails to read » test goes
//   red.

const inertia = vi.hoisted(() => ({
    visit: vi.fn(),
    reload: vi.fn(),
    flushAll: vi.fn(),
    handlers: new Map<string, (event: unknown) => unknown>(),
}));

vi.mock('@inertiajs/react', () => ({
    router: {
        visit: inertia.visit,
        reload: inertia.reload,
        flushAll: inertia.flushAll,
        on: (type: string, handler: (event: unknown) => unknown) => {
            inertia.handlers.set(type, handler);

            return () => inertia.handlers.delete(type);
        },
    },
}));

type Sync = typeof import('@/lib/photo-sync');
type Queue = typeof import('@/lib/photo-queue');

const K1 = '7f3c1a52-0d4e-4b8a-9c61-2e5f8a9b0c11';
const K2 = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const K3 = '0b9e8d7c-6b5a-4f3e-9d2c-1b0a9f8e7d6c';
const T1 = '2026-10-31T01:04:00.000Z';
const T2 = '2026-10-31T01:06:00.000Z';
const T3 = '2026-10-31T01:09:00.000Z';
const DISABLED =
    'Lecture des photos désactivée : aucune clé d’IA n’est configurée.';

const fetchMock = vi.fn<typeof fetch>();
let online = true;
let visibility: DocumentVisibilityState = 'visible';
let stop: () => void = () => {};

async function load(): Promise<{ sync: Sync; queue: Queue }> {
    vi.resetModules();

    return {
        sync: await import('@/lib/photo-sync'),
        queue: await import('@/lib/photo-queue'),
    };
}

async function enqueueAt(queue: Queue, at: string) {
    vi.setSystemTime(new Date(at));

    return queue.enqueue(new Blob([at], { type: 'image/jpeg' }));
}

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

async function keys(queue: Queue) {
    return (await queue.list()).map((photo) => photo.key);
}

/** Lets the queue reach IndexedDB and fetch until nothing is left to do. */
async function settle() {
    await act(async () => {
        for (let turn = 0; turn < 20; turn += 1) {
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
    });
}

/** The next request waits for its answer until the returned function is called. */
function holdNextFetch(): (response: Response) => void {
    let respond!: (response: Response) => void;
    const response = new Promise<Response>((resolve) => {
        respond = resolve;
    });
    fetchMock.mockImplementationOnce(() => response);

    return respond;
}

function diskFailure(): never {
    throw new DOMException('Disk failure', 'UnknownError');
}

/** The device deletes no photo any more. */
function failEveryDelete() {
    vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(
        diskFailure,
    );
}

const toasts = () =>
    screen.queryAllByRole('status').map((pill) => pill.textContent);

beforeEach(() => {
    resetIndexedDb();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.spyOn(crypto, 'randomUUID')
        .mockReturnValueOnce(K1)
        .mockReturnValueOnce(K2)
        .mockReturnValueOnce(K3);
    online = true;
    visibility = 'visible';
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
        () => visibility,
    );
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    inertia.visit.mockReset();
    inertia.reload.mockReset();
    inertia.flushAll.mockReset();
    inertia.handlers.clear();
    window.history.replaceState({}, '', '/');
    render(<Toaster />);
});

afterEach(() => {
    stop();
    stop = () => {};
    act(() => {
        toast.dismiss();
    });
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('when the photos leave', () => {
    it('sends the waiting photos when the application opens with network', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));

        stop = sync.startPhotoSync();
        await settle();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][0]).toBe('/imports');
        expect(await keys(queue)).toEqual([]);
    });

    it('sends nothing while the device is offline, then sends when the network comes back', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        online = false;

        stop = sync.startPhotoSync();
        await settle();
        expect(fetchMock).not.toHaveBeenCalled();

        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));
        online = true;
        window.dispatchEvent(new Event('online'));
        await settle();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(await keys(queue)).toEqual([]);
    });

    it('sends when the application comes back to the foreground', async () => {
        const { sync, queue } = await load();
        stop = sync.startPhotoSync();
        await settle();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));

        visibility = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
        await settle();
        expect(fetchMock).not.toHaveBeenCalled();

        visibility = 'visible';
        document.dispatchEvent(new Event('visibilitychange'));
        await settle();

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('sends nothing on /login, then sends once the page after the login shows', async () => {
        window.history.replaceState({}, '', '/login');
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);

        stop = sync.startPhotoSync();
        await settle();
        expect(fetchMock).not.toHaveBeenCalled();

        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));
        window.history.replaceState({}, '', '/');
        inertia.handlers.get('navigate')?.({
            detail: { page: { url: '/' } },
        });
        await settle();

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe('outcome of a send', () => {
    it('shows /login on a 401 and keeps the photo', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(
            json(401, { error: 'Session requise' }),
        );

        stop = sync.startPhotoSync();
        await settle();

        expect(inertia.visit).toHaveBeenCalledTimes(1);
        expect(inertia.visit.mock.calls[0][0]).toBe('/login');
        expect(await keys(queue)).toEqual([K1]);
    });

    it('says « 2 photos envoyées. » and reloads the imports on /import', async () => {
        window.history.replaceState({}, '', '/import');
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        await enqueueAt(queue, T2);
        fetchMock
            .mockResolvedValueOnce(json(201, { id: 'a' }))
            .mockResolvedValueOnce(json(201, { id: 'b' }));

        await act(async () => {
            await sync.sendPendingPhotos();
        });

        expect(
            await screen.findByText('2 photos envoyées.'),
        ).toBeInTheDocument();
        expect(inertia.reload).toHaveBeenCalledTimes(1);
        expect(inertia.reload.mock.calls[0][0]).toEqual({
            only: ['imports', 'pendingImports'],
        });
    });

    it('says « 1 photo envoyée. » and does not reload elsewhere than /import', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));

        await act(async () => {
            await sync.sendPendingPhotos();
        });

        expect(await screen.findByText('1 photo envoyée.')).toBeInTheDocument();
        expect(inertia.reload).not.toHaveBeenCalled();
    });

    it('forgets the prefetched pages once after a photo sent from the home page', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));

        await act(async () => {
            await sync.sendPendingPhotos();
        });

        expect(inertia.flushAll).toHaveBeenCalledTimes(1);
        expect(inertia.reload).not.toHaveBeenCalled();
    });

    it('keeps the prefetched pages when the server fails to take the photo', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        fetchMock.mockResolvedValueOnce(json(500, { message: 'Server Error' }));

        await act(async () => {
            await sync.sendPendingPhotos();
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(inertia.flushAll).not.toHaveBeenCalled();
    });

    it('keeps the refusal of a 422 to show it, and sends the next photo', async () => {
        const { sync, queue } = await load();
        await enqueueAt(queue, T1);
        await enqueueAt(queue, T2);
        fetchMock
            .mockResolvedValueOnce(json(422, { error: DISABLED }))
            .mockResolvedValueOnce(json(201, { id: 'b' }));

        await act(async () => {
            await sync.sendPendingPhotos();
        });

        expect(sync.syncSnapshot().refusals).toEqual([
            { key: K1, takenAt: T1, message: DISABLED },
        ]);
        expect(await keys(queue)).toEqual([]);
        expect(await screen.findByText('1 photo envoyée.')).toBeInTheDocument();
        expect(toasts()).toEqual(['1 photo envoyée.']);
    });
});

describe('a photo chosen on the import screen', () => {
    it('is sent at once online, with « Lecture en file d’attente. Tu peux envoyer la photo suivante. »', async () => {
        window.history.replaceState({}, '', '/import');
        const { sync, queue } = await load();
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));
        const onSending = vi.fn();

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                onSending,
            );
        });

        expect(fate).toBe('sent');
        expect(onSending).toHaveBeenCalledTimes(1);
        expect(
            await screen.findByText(
                "Lecture en file d'attente. Tu peux envoyer la photo suivante.",
            ),
        ).toBeInTheDocument();
        expect(await keys(queue)).toEqual([]);
        expect(sync.syncSnapshot().uploading).toBeNull();
    });

    it('is kept offline without trying to send it', async () => {
        const { sync, queue } = await load();
        online = false;
        const onSending = vi.fn();

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                onSending,
            );
        });

        expect(fate).toBe('kept');
        expect(onSending).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
        expect(await keys(queue)).toEqual([K1]);
    });

    it('is kept when the send fails on the way', async () => {
        const { sync, queue } = await load();
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                () => {},
            );
        });

        expect(fate).toBe('kept');
        expect(await keys(queue)).toEqual([K1]);
        await settle();
        expect(toasts()).toEqual([]);
    });

    it('is refused with the message of the server', async () => {
        const { sync } = await load();
        vi.setSystemTime(new Date(T1));
        fetchMock.mockResolvedValueOnce(
            json(422, { error: 'Photo illisible' }),
        );

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                () => {},
            );
        });

        expect(fate).toBe('rejected');
        expect(sync.syncSnapshot().refusals).toEqual([
            { key: K1, takenAt: T1, message: 'Photo illisible' },
        ]);
    });
});

// Spec « Photo reçue mais pas effacée du téléphone », « Photos en attente
// illisibles ».
describe('a photo chosen while the storage of the device fails', () => {
    it('is sent as usual when the device fails to delete it', async () => {
        window.history.replaceState({}, '', '/import');
        const { sync, queue } = await load();
        failEveryDelete();
        fetchMock.mockResolvedValueOnce(json(201, { id: 'a' }));

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                () => {},
            );
        });

        expect(fate).toBe('sent');
        expect(
            await screen.findByText(
                "Lecture en file d'attente. Tu peux envoyer la photo suivante.",
            ),
        ).toBeInTheDocument();
        expect(inertia.reload.mock.calls).toEqual([
            [{ only: ['imports', 'pendingImports'] }],
        ]);
        expect(await keys(queue)).toEqual([K1]);
    });

    it('is kept, without a request, when the device fails to read the queue', async () => {
        const { sync, queue } = await load();
        const read = vi
            .spyOn(IDBIndex.prototype, 'getAll')
            .mockImplementation(diskFailure);

        let fate: string | undefined;
        await act(async () => {
            fate = await sync.uploadPhoto(
                new Blob(['jpeg'], { type: 'image/jpeg' }),
                () => {},
            );
        });

        expect(fate).toBe('kept');
        expect(fetchMock).not.toHaveBeenCalled();
        expect(sync.syncSnapshot().uploading).toBeNull();
        read.mockRestore();
        expect(await keys(queue)).toEqual([K1]);
    });
});

// Spec « Photo reçue mais pas effacée du téléphone », « Photo choisie pendant
// un autre envoi »; design D3.
describe('a photo chosen while another one is being sent', () => {
    function choose(sync: Sync, at: string) {
        vi.setSystemTime(new Date(at));

        return sync.uploadPhoto(
            new Blob([at], { type: 'image/jpeg' }),
            () => {},
        );
    }

    /** `pass` sends K1 (21:04) and waits for its answer; K2 (21:06) is chosen meanwhile. */
    async function chooseDuring(
        sync: Sync,
        queue: Queue,
        pass: () => Promise<unknown>,
    ) {
        await enqueueAt(queue, T1);
        const answerFirst = holdNextFetch();
        const underWay = pass();
        await settle();
        const fate = choose(sync, T2);
        await settle();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(await keys(queue)).toEqual([K1, K2]);

        return { answerFirst, underWay, fate };
    }

    it('is sent by a pass already under way', async () => {
        const { sync, queue } = await load();
        const { answerFirst, fate } = await chooseDuring(sync, queue, () =>
            sync.sendPendingPhotos(),
        );
        fetchMock.mockResolvedValueOnce(json(201, { id: 'b' }));

        answerFirst(json(201, { id: 'a' }));
        await settle();

        expect(await fate).toBe('sent');
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(await keys(queue)).toEqual([]);
    });

    it('is refused by a pass already under way', async () => {
        const { sync, queue } = await load();
        const { answerFirst, fate } = await chooseDuring(sync, queue, () =>
            sync.sendPendingPhotos(),
        );
        fetchMock.mockResolvedValueOnce(
            json(422, { error: 'Photo illisible' }),
        );

        answerFirst(json(201, { id: 'a' }));
        await settle();

        expect(await fate).toBe('rejected');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('is sent when the device deletes nothing and the resend of the first photo fails', async () => {
        const { sync, queue } = await load();
        failEveryDelete();
        const { answerFirst, fate } = await chooseDuring(sync, queue, () =>
            sync.sendPendingPhotos(),
        );
        fetchMock
            .mockResolvedValueOnce(json(201, { id: 'b' }))
            .mockResolvedValueOnce(json(500, { message: 'Server Error' }));

        answerFirst(json(201, { id: 'a' }));
        await settle();

        expect(await fate).toBe('sent');
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(toasts()).toEqual(['2 photos envoyées.']);
        expect(await keys(queue)).toEqual([K1, K2]);
    });

    it('is sent, and another one is chosen before the answer and kept, when the device deletes nothing', async () => {
        const { sync, queue } = await load();
        failEveryDelete();
        const { answerFirst, fate } = await chooseDuring(sync, queue, () =>
            sync.sendPendingPhotos(),
        );
        const lastFate = choose(sync, T3);
        await settle();
        fetchMock
            .mockResolvedValueOnce(json(201, { id: 'b' }))
            .mockImplementation(() =>
                Promise.resolve(json(500, { message: 'Server Error' })),
            );

        answerFirst(json(201, { id: 'a' }));
        await settle();

        expect(await fate).toBe('sent');
        expect(await lastFate).toBe('kept');
        expect(await keys(queue)).toEqual([K1, K2, K3]);
    });

    // A `flush()` called directly stands for the pass of another tab:
    // `photo-sync.ts` does not see its outcome.
    it('is sent when another tab sent it and the next photo fails', async () => {
        const { sync, queue } = await load();
        const { answerFirst, underWay, fate } = await chooseDuring(
            sync,
            queue,
            () => queue.flush(),
        );
        await enqueueAt(queue, T3);
        fetchMock
            .mockResolvedValueOnce(json(201, { id: 'b' }))
            .mockImplementation(() =>
                Promise.resolve(json(500, { message: 'Server Error' })),
            );

        answerFirst(json(201, { id: 'a' }));
        await settle();

        expect(await underWay).toMatchObject({ sentKeys: [K1, K2] });
        expect(await fate).toBe('sent');
        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(await keys(queue)).toEqual([K3]);
    });
});
