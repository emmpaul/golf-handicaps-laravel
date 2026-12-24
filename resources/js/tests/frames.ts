import { act } from '@testing-library/react';
import { vi } from 'vite-plus/test';

// The two frames of an entrance (`useEntered`), played by hand:
// requestAnimationFrame is queued until the test asks for the next image.
// The caller removes the stubs with vi.unstubAllGlobals().

let frames: FrameRequestCallback[] = [];

/** Queues the frames instead of playing them; ids start at 1. */
export function queueFrames(): void {
    let ids = 0;

    frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        frames.push(callback);
        ids += 1;

        return ids;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
}

/** Plays the frames queued so far, as the browser paints one image. */
export function nextFrame(): void {
    const queued = frames;

    frames = [];
    act(() => {
        queued.forEach((callback) => callback(0));
    });
}

/** The device asks for reduced motion; jsdom has no matchMedia. */
export function reduceMotion(): void {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
}
