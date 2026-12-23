/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { sources } from './sources';

// Spec visual-theme « Noms accentués entiers » (design D2). jsdom lays nothing
// out: the utility is read from app.css itself.
// Mutations: `overflow: hidden` in `truncate-x` → the utility test goes red; a
// `truncate` left in score-grid.tsx → that file is named.
const app = readFileSync('resources/css/app.css', 'utf8');
const base = readFileSync('resources/css/base.css', 'utf8');

function utility(name: string): Record<string, string> {
    const block = app.match(
        new RegExp(`@utility\\s+${name}\\s*\\{([^}]*)\\}`),
    )?.[1];

    return Object.fromEntries(
        [...(block ?? '').matchAll(/([\w-]+):\s*([^;]+);/g)].map(
            ([, property, value]) => [property, value.trim()],
        ),
    );
}

describe('truncate-x utility in app.css', () => {
    it('cuts a name in width with « … », never in height', () => {
        expect(utility('truncate-x')).toEqual({
            'overflow-x': 'clip',
            'overflow-y': 'visible',
            'text-overflow': 'ellipsis',
            'white-space': 'nowrap',
        });
    });

    it('replaces every `truncate`, which clips accents and cedillas', () => {
        const offenders = sources().filter(
            (file) =>
                file.endsWith('.tsx') &&
                /(?<![\w-])truncate(?![\w-])/.test(readFileSync(file, 'utf8')),
        );

        expect(offenders).toEqual([]);
    });
});

// Spec app-shell « Largeur de page stable sur ordinateur » (design D6).
// Mutation: `scrollbar-gutter: auto`, or the declaration removed → red.
describe('html in base.css', () => {
    it('keeps the place of the scrollbar on a page that does not scroll', () => {
        const html = [...base.matchAll(/^html\s*\{([^}]*)\}/gm)]
            .map(([, declarations]) => declarations)
            .join('');

        expect(html).toMatch(/(?:^|[\s;])scrollbar-gutter:\s*stable;/);
    });
});
