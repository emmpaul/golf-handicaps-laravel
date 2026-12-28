// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

// Spec local-development-environment, « Polices conservées pendant les tests
// frontend »; design D1 and D2. The fonts plugin deletes
// public/fonts-manifest.dev.json when Vitest exits, and the page served by
// `make dev` then loses its fonts: Vitest must not load that plugin.
// Mutations: the VITEST condition removed from `fonts` in vite.config.ts → the
// first case goes red; `fonts` empty everywhere → the second case goes red.

// Typed as string so that TypeScript does not follow the import: the config, or
// a type from vite-plus, brings in the types of @vitest/browser, whose
// toHaveTextContent hides the one of jest-dom and breaks unrelated tests.
const CONFIG: string = '../../../vite.config.ts';

async function pluginNames(): Promise<string[]> {
    vi.resetModules();

    const { default: config } = (await import(/* @vite-ignore */ CONFIG)) as {
        default: { plugins: ({ name: string } | { name: string }[])[] };
    };

    return config.plugins.flat().map((plugin) => plugin.name);
}

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('the fonts plugin of vite.config.ts', () => {
    it('is absent under Vitest', async () => {
        const names = await pluginNames();

        expect(names).toContain('laravel');
        expect(names).not.toContain('laravel:fonts');
    });

    it('is present for the development server and the build', async () => {
        vi.stubEnv('VITEST', undefined);

        expect(await pluginNames()).toContain('laravel:fonts');
    });
});
