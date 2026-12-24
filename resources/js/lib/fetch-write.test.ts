import { router } from '@inertiajs/react';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { fetchWrite } from '@/lib/fetch-write';

// Design D1, D2 and D3 of `single-fetch-write` (ADR 0020), spec app-shell
// « Données à jour après une écriture », spec scorecard-import « Correction
// renvoyée après un jeton périmé » and « Jeton encore périmé au second
// envoi »: one module sends the writes made with `fetch`, renews an expired
// token once, turns the answer into one of four outcomes and forgets the
// prefetched pages. `fetch` and `router.flushAll` are the only collaborators
// replaced. Mutations:
// - no GET before the second send → the renewal test goes red;
// - the token read once per write → the renewal test goes red;
// - sends again without limit → the second 419 test goes red;
// - the body read once per write → the renewal test goes red;
// - the pages forgotten before the status is read → the « keeps the
//   prefetched pages » tests go red;
// - 401 handled as a 419 → the 401 test goes red.

const CORRECTION = {
    url: '/imports/i-1/correction',
    method: 'put',
} as const;
const UPLOAD = { url: '/imports', method: 'post' } as const;

const fetchMock = vi.fn<typeof fetch>();
let flushAll: ReturnType<typeof vi.spyOn>;

function json(status: number, body: unknown): Response {
    return Response.json(body, { status });
}

const expired = () => json(419, { message: 'Page Expired' });
const page = () => new Response('<html></html>');
const offline = () => new TypeError('Failed to fetch');

function call(index: number) {
    const [url, init] = fetchMock.mock.calls[index];

    return { url, init: init as RequestInit };
}

const write = () => fetchWrite(CORRECTION, { body: () => '{"hole1":6}' });

beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    flushAll = vi.spyOn(router, 'flushAll').mockImplementation(() => {});
    document.cookie = 'XSRF-TOKEN=tok%3Den; path=/';
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.cookie =
        'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('request of a write', () => {
    it('sends a text as JSON with the token of the cookie', async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

        await write();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(call(0).url).toBe('/imports/i-1/correction');
        expect(call(0).init.method).toBe('PUT');
        expect(call(0).init.body).toBe('{"hole1":6}');
        expect(call(0).init.headers).toEqual({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': 'tok=en',
        });
    });

    it('leaves the content type of a form to the browser', async () => {
        const form = new FormData();
        form.append('upload_key', 'k-1');
        fetchMock.mockResolvedValueOnce(json(201, { id: 7 }));

        await fetchWrite(UPLOAD, { body: () => form });

        expect(call(0).url).toBe('/imports');
        expect(call(0).init.method).toBe('POST');
        expect(call(0).init.body).toBe(form);
        expect(call(0).init.headers).toEqual({
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': 'tok=en',
        });
    });

    it('sends no token header without the cookie', async () => {
        document.cookie =
            'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

        await write();

        expect(call(0).init.headers).toEqual({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        });
    });

    // On `pagehide`, a request started after a wait would be lost. Mutation:
    // an `await` before the first `fetch` → red.
    it('starts the request before it returns', async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

        const outcome = write();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        await outcome;
    });
});

describe('outcome of a write', () => {
    it.each([200, 201, 204])(
        'is accepted on a %i and forgets the prefetched pages once',
        async (status) => {
            fetchMock.mockResolvedValueOnce(new Response(null, { status }));

            expect(await write()).toEqual({ kind: 'accepted' });
            expect(flushAll).toHaveBeenCalledTimes(1);
        },
    );

    it('is login on a 401, without a second request', async () => {
        fetchMock.mockResolvedValue(json(401, { error: 'Session requise' }));

        expect(await write()).toEqual({ kind: 'login' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([
        [
            'a 409 with its message',
            () => json(409, { error: 'Cette carte est déjà enregistrée' }),
            {
                kind: 'refused',
                status: 409,
                reply: { error: 'Cette carte est déjà enregistrée' },
            },
        ],
        [
            'a 413 in HTML without a reply',
            () =>
                new Response('<html>413 Request Entity Too Large</html>', {
                    status: 413,
                }),
            { kind: 'refused', status: 413, reply: null },
        ],
        [
            'a 422 with its errors',
            () => json(422, { errors: { photo: ['La photo dépasse 20 Mo'] } }),
            {
                kind: 'refused',
                status: 422,
                reply: { errors: { photo: ['La photo dépasse 20 Mo'] } },
            },
        ],
    ])('is refused on %s', async (_case, respond, outcome) => {
        fetchMock.mockResolvedValueOnce(respond());

        expect(await write()).toEqual(outcome);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([500, 503])('is failed on a %i', async (status) => {
        fetchMock.mockResolvedValueOnce(
            json(status, { message: 'Server Error' }),
        );

        expect(await write()).toEqual({ kind: 'failed' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('is failed on a network error', async () => {
        fetchMock.mockRejectedValueOnce(offline());

        expect(await write()).toEqual({ kind: 'failed' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([401, 409, 413, 422, 500, 503])(
        'keeps the prefetched pages after a %i',
        async (status) => {
            fetchMock.mockResolvedValueOnce(json(status, { error: 'Refus' }));

            await write();

            expect(flushAll).not.toHaveBeenCalled();
        },
    );

    it('keeps the prefetched pages after a network error', async () => {
        fetchMock.mockRejectedValueOnce(offline());

        await write();

        expect(flushAll).not.toHaveBeenCalled();
    });

    it('is failed once the request has waited 60 s', async () => {
        vi.useFakeTimers();
        fetchMock.mockImplementationOnce(
            (_input, init) =>
                new Promise((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () =>
                        reject(new DOMException('aborted', 'AbortError')),
                    );
                }),
        );

        const outcome = fetchWrite(UPLOAD, {
            body: () => new FormData(),
            timeoutMs: 60_000,
        });
        const signal = call(0).init.signal as AbortSignal;

        await vi.advanceTimersByTimeAsync(59_999);
        expect(signal.aborted).toBe(false);

        await vi.advanceTimersByTimeAsync(1);
        expect(signal.aborted).toBe(true);
        expect(await outcome).toEqual({ kind: 'failed' });
        expect(flushAll).not.toHaveBeenCalled();
    });
});

describe('write refused for an expired token', () => {
    it('is sent again once, with the token renewed by a GET of the page and the latest body', async () => {
        let latest = '{"hole1":6}';
        fetchMock
            .mockResolvedValueOnce(expired())
            .mockImplementationOnce(() => {
                document.cookie = 'XSRF-TOKEN=fresh%3Dtoken; path=/';
                latest = '{"hole1":5}';

                return Promise.resolve(page());
            })
            .mockResolvedValueOnce(new Response(null, { status: 204 }));

        expect(
            await fetchWrite(CORRECTION, {
                body: () => latest,
                keepalive: true,
            }),
        ).toEqual({ kind: 'accepted' });

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(call(0).init.body).toBe('{"hole1":6}');
        expect(call(0).init.keepalive).toBe(true);
        expect(call(1).url).toBe('http://localhost:3000/');
        expect(call(1).init.method).toBe('GET');
        expect(call(2).url).toBe('/imports/i-1/correction');
        expect(call(2).init.method).toBe('PUT');
        expect(call(2).init.body).toBe('{"hole1":5}');
        expect(call(2).init.keepalive).toBe(true);
        expect(call(2).init.headers).toEqual({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': 'fresh=token',
        });
        expect(flushAll).toHaveBeenCalledTimes(1);
    });

    it('is failed after three requests when the second send gets a 419 too', async () => {
        // Two 419, then a 204 that only a third send would reach.
        fetchMock
            .mockResolvedValueOnce(expired())
            .mockResolvedValueOnce(page())
            .mockResolvedValueOnce(expired())
            .mockResolvedValueOnce(page())
            .mockResolvedValueOnce(new Response(null, { status: 204 }));

        expect(await write()).toEqual({ kind: 'failed' });
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(flushAll).not.toHaveBeenCalled();
    });

    it('is failed after two requests when the token cannot be renewed', async () => {
        fetchMock
            .mockResolvedValueOnce(expired())
            .mockRejectedValueOnce(offline())
            .mockResolvedValueOnce(new Response(null, { status: 204 }));

        expect(await write()).toEqual({ kind: 'failed' });
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(flushAll).not.toHaveBeenCalled();
    });

    it('is refused when the second send gets a 409', async () => {
        fetchMock
            .mockResolvedValueOnce(expired())
            .mockResolvedValueOnce(page())
            .mockResolvedValueOnce(
                json(409, { error: 'Cette carte est déjà enregistrée' }),
            );

        expect(await write()).toEqual({
            kind: 'refused',
            status: 409,
            reply: { error: 'Cette carte est déjà enregistrée' },
        });
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(flushAll).not.toHaveBeenCalled();
    });
});
