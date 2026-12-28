import {
    type HttpClient,
    HttpNetworkError,
    type HttpRequestConfig,
} from '@inertiajs/core';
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

// Spec offline-mode « Page jamais visitée hors ligne », « Écritures hors ligne
// refusées », « Bandeau hors ligne »; design D4, D5. The real Inertia router
// listens: each test fires the DOM event the router fires (`inertia:start`,
// `inertia:httpException`, `inertia:networkError`), the browser events
// `online` / `offline`, and the message of the service worker. Each test loads
// a fresh module, as a page load would. The HTTP client of Inertia is a fake
// one whose requests wait until the test cuts them; the error it rejects with
// is the one `inertia:networkError` carries, as in the router (design D6 of
// surface-silent-failures).
// Mutations:
// - every failed request marked as a write (method not looked at) → the GET
//   network error test goes red;
// - the error compared with the writes on their way by its address → the
//   « same address » test goes red;
// - the client of Inertia not put back → the « puts back » test goes red;
// - `X-Offline: miss` not looked at (every 503 taken for a missing copy) → the
//   « other 503 » test goes red;
// - the httpException not cancelled (no `return false`) → the error dialog of
//   Inertia would open: the « stays on the page » test goes red;
// - the copy kept when its page is asked again → the « asked again » test goes
//   red; every copy forgotten then → the same test goes red;
// - `online` not listened → the « back online » test goes red.

type Offline = typeof import('@/lib/offline');
type Method = HttpRequestConfig['method'];
type Http = typeof import('@inertiajs/react').http;

let uninstall: () => void = () => {};
let worker: EventTarget;
let online = true;
let http: Http;
let inertiaClient: HttpClient;
/** Cuts the network of the last request sent. */
let cutLastRequest: () => void = () => {};

const waitingClient: HttpClient = {
    request: ({ url }) =>
        new Promise((_, reject) => {
            cutLastRequest = () =>
                reject(new HttpNetworkError('Network error', url));
        }),
};

async function install(): Promise<Offline> {
    vi.resetModules();
    ({ http } = await import('@inertiajs/react'));
    inertiaClient = http.getClient();
    http.setClient(waitingClient);
    const offline = await import('@/lib/offline');
    uninstall = offline.installOfflineHandling();

    return offline;
}

/** Fires an Inertia global event; returns false when a listener cancelled it. */
function fire(name: string, detail: unknown): boolean {
    let notCancelled = true;

    act(() => {
        notCancelled = document.dispatchEvent(
            new CustomEvent(`inertia:${name}`, { cancelable: true, detail }),
        );
    });

    return notCancelled;
}

function startVisit(method: Method, url = 'http://localhost/x') {
    fire('start', { visit: { method, url: new URL(url) } });
}

/**
 * Sends a request as the router does: `start`, then the client. The function
 * returned cuts its network and returns false when `networkError` was cancelled.
 */
function send(method: Method, path: string): () => Promise<boolean> {
    const url = `http://localhost${path}`;
    startVisit(method, url);
    const failure = http
        .getClient()
        .request({ method, url })
        .catch((error: unknown) => error);
    const cut = cutLastRequest;

    return async () => {
        cut();

        return fire('networkError', { error: await failure });
    };
}

function browser(event: 'online' | 'offline') {
    online = event === 'online';
    act(() => {
        window.dispatchEvent(new Event(event));
    });
}

function servedFromCache(url: string, storedAt: string) {
    act(() => {
        worker.dispatchEvent(
            new MessageEvent('message', {
                data: { type: 'served-from-cache', url, storedAt },
            }),
        );
    });
}

const toasts = () =>
    screen.queryAllByRole('alert').map((toast) => toast.textContent);

/** Leaves a toast the time to appear. */
const settleToasts = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
    });

beforeEach(() => {
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    worker = new EventTarget();
    Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: worker,
    });
    render(<Toaster />);
});

afterEach(() => {
    uninstall();
    http.setClient(inertiaClient);
    act(() => {
        toast.dismiss();
    });
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('page without copy', () => {
    it('stays on the page and shows « Page indisponible hors ligne. » for a 503 X-Offline: miss', async () => {
        await install();
        startVisit('get');

        const notCancelled = fire('httpException', {
            response: {
                status: 503,
                data: '',
                headers: { 'x-offline': 'miss' },
            },
        });

        expect(notCancelled).toBe(false);
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Page indisponible hors ligne.',
        );
    });

    it('leaves any other 503 to Inertia', async () => {
        await install();
        startVisit('get');

        const notCancelled = fire('httpException', {
            response: { status: 503, data: 'Service Unavailable', headers: {} },
        });

        expect(notCancelled).toBe(true);
        expect(toasts()).toEqual([]);
    });
});

describe('write without network', () => {
    it('shows « Hors ligne : rien n’a été envoyé. » when a POST ends in a network error', async () => {
        await install();
        const cutPost = send('post', '/rounds');

        const notCancelled = await cutPost();

        expect(notCancelled).toBe(false);
        expect(await screen.findByRole('alert')).toHaveTextContent(
            "Hors ligne : rien n'a été envoyé.",
        );
    });

    it('does not show it when a GET ends in a network error', async () => {
        await install();
        const cutGet = send('get', '/rounds');

        const notCancelled = await cutGet();

        await settleToasts();
        expect(notCancelled).toBe(true);
        expect(toasts()).toEqual([]);
    });

    it('waits for the POST itself to fail when a GET of the same address fails first', async () => {
        await install();
        const cutPost = send('post', '/players');
        const cutGet = send('get', '/players');

        const getNotCancelled = await cutGet();

        await settleToasts();
        expect(toasts()).toEqual([]);
        expect(getNotCancelled).toBe(true);

        const postNotCancelled = await cutPost();

        await settleToasts();
        expect(toasts()).toEqual(["Hors ligne : rien n'a été envoyé."]);
        expect(postNotCancelled).toBe(false);
    });

    it('puts back the client of Inertia once uninstalled', async () => {
        await install();

        uninstall();

        expect(http.getClient()).toBe(waitingClient);
    });
});

describe('offline state', () => {
    it('is online, without copy, while the device has network', async () => {
        const offline = await install();

        expect(offline.offlineSnapshot()).toEqual({ online: true, copies: {} });
    });

    it('follows the offline and online events', async () => {
        const offline = await install();
        const listener = vi.fn();
        offline.subscribeOffline(listener);

        browser('offline');
        expect(offline.offlineSnapshot()).toEqual({
            online: false,
            copies: {},
        });

        browser('online');
        expect(offline.offlineSnapshot()).toEqual({ online: true, copies: {} });
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('keeps the copy the service worker served, with its instant', async () => {
        const offline = await install();

        servedFromCache(
            'http://localhost/rounds?page=2',
            '2026-10-31T01:04:00.000Z',
        );

        expect(offline.offlineSnapshot()).toEqual({
            online: true,
            copies: { '/rounds?page=2': '2026-10-31T01:04:00.000Z' },
        });
    });

    it('ignores the other messages of the service worker', async () => {
        const offline = await install();

        act(() => {
            worker.dispatchEvent(
                new MessageEvent('message', { data: { type: 'other' } }),
            );
        });

        expect(offline.offlineSnapshot().copies).toEqual({});
    });

    // Inertia fires `start` for a prefetch too: the tabs of the page shown.
    it('forgets the copy of the page asked again, and keeps the others', async () => {
        const offline = await install();
        servedFromCache('http://localhost/rounds', '2026-10-31T01:04:00.000Z');
        servedFromCache(
            'http://localhost/handicaps?joueur=2',
            '2026-10-30T14:30:00.000Z',
        );

        fire('start', {
            visit: { method: 'get', url: new URL('http://localhost/rounds') },
        });

        expect(offline.offlineSnapshot().copies).toEqual({
            '/handicaps?joueur=2': '2026-10-30T14:30:00.000Z',
        });
    });

    it('forgets every copy when the network comes back', async () => {
        const offline = await install();
        browser('offline');
        servedFromCache('http://localhost/rounds', '2026-10-31T01:04:00.000Z');

        browser('online');

        expect(offline.offlineSnapshot()).toEqual({ online: true, copies: {} });
    });

    it('stops listening once uninstalled', async () => {
        const offline = await install();
        uninstall();

        browser('offline');
        servedFromCache('http://localhost/rounds', '2026-10-31T01:04:00.000Z');

        expect(offline.offlineSnapshot()).toEqual({ online: true, copies: {} });
    });
});
