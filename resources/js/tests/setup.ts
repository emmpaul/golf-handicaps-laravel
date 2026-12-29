import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, vi } from 'vite-plus/test';

import { installKeyWarningGuard, takeKeyWarnings } from './key-warnings';

installKeyWarningGuard();

// The orb of a wait paints on a canvas, which jsdom cannot draw: every test
// gets a canvas to look for instead. `pending.test.tsx` replaces it by its own,
// which reads the props of the orb.
vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => createElement('canvas', { 'data-testid': 'orb' }),
}));

// Vitest globals are off, so Testing Library cannot register its own cleanup:
// unmount every rendered tree after each test, then fail it on a React key
// warning it caused (L18).
afterEach(() => {
    cleanup();

    const warnings = takeKeyWarnings();

    if (warnings.length > 0) {
        throw new Error(`React key warning:\n${warnings.join('\n')}`);
    }
});
