import { act } from '@testing-library/react';
import { vi } from 'vite-plus/test';

// The device seen by `lib/offline.ts`: its network and its service worker.
// This module does not import `lib/offline.ts`, which some tests load afresh.

let online = true;
let worker = new EventTarget();

/**
 * Installs a device with network and a service worker that says nothing.
 * Returns the function that removes them.
 */
export function installBrowser(): () => void {
    online = true;
    worker = new EventTarget();
    const onLine = vi
        .spyOn(navigator, 'onLine', 'get')
        .mockImplementation(() => online);
    Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: worker,
    });

    return () => {
        onLine.mockRestore();
        Reflect.deleteProperty(navigator, 'serviceWorker');
    };
}

/** The device gains or loses its network, and the browser says so. */
export function browser(event: 'online' | 'offline'): void {
    online = event === 'online';
    act(() => {
        window.dispatchEvent(new Event(event));
    });
}

/** The service worker posts `data` to the page. */
export function workerMessage(data: unknown): void {
    act(() => {
        worker.dispatchEvent(new MessageEvent('message', { data }));
    });
}

/** The service worker serves `url` from its copy, kept at 21:04 on the 30th in Montréal by default. */
export function servedFromCache(
    url: string,
    storedAt = '2026-10-31T01:04:00.000Z',
): void {
    workerMessage({ type: 'served-from-cache', url, storedAt });
}
