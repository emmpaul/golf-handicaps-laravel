import { act, render, screen } from '@testing-library/react';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { OfflinePill, OfflineStatus } from '@/components/offline-banner';
import { installOfflineHandling } from '@/lib/offline';

// Spec offline-mode « Bandeau hors ligne » (scenarios « Copie affichée »,
// « Retour du réseau », « En ligne »); design D5 of offline-pwa and of
// polish-mobile-feel: the announcement (`OfflineStatus`) and the drawing
// (`OfflinePill`) are two elements with one text. The real offline state of
// `lib/offline.ts` runs; the browser events and the message of the service
// worker are fired by hand. usePage gives the current page. Tests run under
// TZ=America/Montreal.
// Mutations:
// - the hour of the copy in UTC → « page du 31 oct. à 01:04 », the copy test
//   goes red;
// - the copy shown whatever its page (url not compared) → the « other page »
//   test goes red;
// - the last copy served kept alone → the « prefetched » test goes red;
// - the text given while online without copy → the « online » test goes red;
// - the status region mounted only once offline → the « online » and « same
//   region » tests go red;
// - `aria-hidden`, `pointer-events-none` or `shadow-float` removed from the
//   pill → the drawing test goes red;
// - `fixed` in the editor → the anchor test goes red.

const page = vi.hoisted(() => ({ url: '/rounds' }));

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    usePage: () => ({ url: page.url, props: {} }),
}));

let uninstall: () => void = () => {};
let worker: EventTarget;
let online = true;

function browser(event: 'online' | 'offline') {
    online = event === 'online';
    act(() => {
        window.dispatchEvent(new Event(event));
    });
}

function servedFromCache(url: string, storedAt = '2026-10-31T01:04:00.000Z') {
    act(() => {
        worker.dispatchEvent(
            new MessageEvent('message', {
                data: {
                    type: 'served-from-cache',
                    url,
                    storedAt,
                },
            }),
        );
    });
}

const pill = () =>
    document.querySelector<HTMLElement>('[data-slot="offline-pill"]');

/** The two elements, as the layout mounts them on a page with the tab bar. */
function renderBoth() {
    render(
        <>
            <OfflineStatus />
            <OfflinePill chrome="nav" />
        </>,
    );

    return screen.getByRole('status');
}

beforeEach(() => {
    page.url = '/rounds';
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    worker = new EventTarget();
    Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: worker,
    });
    uninstall = installOfflineHandling();
});

afterEach(() => {
    uninstall();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('OfflineStatus and OfflinePill', () => {
    it('show nothing online: an empty status region mounted beforehand, no pill', () => {
        const status = renderBoth();

        expect(status).toBeEmptyDOMElement();
        expect(status).toHaveClass('sr-only');
        expect(pill()).toBeNull();
    });

    it('say « Hors ligne » on the offline event, in the same region', () => {
        const status = renderBoth();

        browser('offline');

        expect(screen.getByRole('status')).toBe(status);
        expect(status.textContent).toBe('Hors ligne');
        expect(status).toHaveClass('sr-only');
        expect(pill()?.textContent).toBe('Hors ligne');
    });

    it('say « Hors ligne · page du 30 oct. à 21:04 » for the copy of the current page', () => {
        const status = renderBoth();

        browser('offline');
        servedFromCache('http://localhost/rounds');

        expect(status.textContent).toBe('Hors ligne · page du 30 oct. à 21:04');
        expect(pill()?.textContent).toBe(
            'Hors ligne · page du 30 oct. à 21:04',
        );
    });

    it('show the copy even when the device believes it is online', () => {
        page.url = '/rounds?player=2';
        const status = renderBoth();

        servedFromCache('http://localhost/rounds?player=2');

        expect(status.textContent).toBe('Hors ligne · page du 30 oct. à 21:04');
        expect(pill()?.textContent).toBe(
            'Hors ligne · page du 30 oct. à 21:04',
        );
    });

    it('keep the copy of the current page while the tabs are prefetched from theirs, then say the one of the tab opened', () => {
        const { rerender } = render(<OfflinePill chrome="nav" />);
        browser('offline');
        servedFromCache('http://localhost/rounds');
        servedFromCache(
            'http://localhost/handicaps',
            '2026-10-30T14:30:00.000Z',
        );
        servedFromCache('http://localhost/import', '2026-10-29T16:00:00.000Z');

        expect(pill()?.textContent).toBe(
            'Hors ligne · page du 30 oct. à 21:04',
        );

        page.url = '/handicaps';
        rerender(<OfflinePill chrome="nav" />);

        expect(pill()?.textContent).toBe(
            'Hors ligne · page du 30 oct. à 10:30',
        );
    });

    it('ignore the copy of another page', () => {
        const status = renderBoth();

        servedFromCache('http://localhost/handicaps');

        expect(status).toBeEmptyDOMElement();
        expect(pill()).toBeNull();
    });

    it('go away when the network comes back', () => {
        const status = renderBoth();
        browser('offline');
        servedFromCache('http://localhost/rounds');

        browser('online');

        expect(status).toBeEmptyDOMElement();
        expect(pill()).toBeNull();
    });
});

describe('OfflinePill, drawing', () => {
    it('is a decoration that lets the touches through, with the shadow of what floats', () => {
        render(<OfflinePill chrome="nav" />);
        browser('offline');

        expect(pill()).toHaveAttribute('aria-hidden', 'true');
        expect(pill()).not.toHaveAttribute('role');
        expect(pill()).toHaveClass(
            'pointer-events-none',
            'shadow-float',
            'rounded-pill',
        );
    });

    it.each([
        {
            chrome: 'nav' as const,
            anchor: ['fixed', 'bottom-[calc(100px+var(--safe-bottom))]'],
            other: ['absolute', 'bottom-full'],
        },
        {
            chrome: 'editor' as const,
            anchor: ['absolute', 'bottom-full'],
            other: ['fixed'],
        },
    ])(
        'is anchored for the chrome « $chrome »',
        ({ chrome, anchor, other }) => {
            render(<OfflinePill chrome={chrome} />);
            browser('offline');

            expect(pill()).toHaveClass(...anchor);

            for (const name of other) {
                expect(pill()).not.toHaveClass(name);
            }
        },
    );
});
