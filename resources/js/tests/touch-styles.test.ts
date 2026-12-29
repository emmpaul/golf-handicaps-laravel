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

/** The declarations of `block`, its comments and nested rules left out. */
function declarations(block: string): Record<string, string> {
    return Object.fromEntries(
        [
            ...block
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .matchAll(/([\w-]+):\s*([^;{}]+);/g),
        ].map(([, property, value]) => [property, value.trim()]),
    );
}

/** The selectors of every rule of base.css that declares `property`, by its value. */
function selectorsOf(property: string): Record<string, string[]> {
    const found: Record<string, string[]> = {};

    for (const [, selectors, block] of base
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const value = declarations(block)[property];

        if (value !== undefined) {
            (found[value] ??= []).push(
                ...selectors.split(',').map((selector) => selector.trim()),
            );
        }
    }

    return found;
}

// Spec app-shell « Zone de toucher plus grande que le dessin » (design D7).
// Mutations: 40px in place of a 44px → red; `position: relative` removed, so
// the zone leaves its element → red.
describe('touch-target utility in app.css', () => {
    it('answers on 44 px in both directions, centred on the drawing', () => {
        const [, own, after] =
            app.match(
                /@utility touch-target\s*\{([^{}]*)&::after\s*\{([^}]*)\}\s*\}/,
            ) ?? [];

        expect(declarations(own ?? '')).toEqual({ position: 'relative' });
        expect(declarations(after ?? '')).toEqual({
            content: "''",
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 'max(100%, 44px)',
            height: 'max(100%, 44px)',
            translate: '-50% -50%',
        });
    });
});

// Spec visual-theme « Appui sur les boutons » (design D10): what has no
// background answers like a list row.
// Mutations: `--dur-swap` in place of `--dur-press` → red; `:not(:disabled)`
// removed, so a disabled button answers → red.
describe('press-dim utility in app.css', () => {
    it('dims to 0,6 in 150 ms while pressed, unless disabled', () => {
        const [, own, pressed] =
            app.match(
                /@utility press-dim\s*\{([^{}]*)&:active:not\(:disabled\)\s*\{([^}]*)\}\s*\}/,
            ) ?? [];

        expect(declarations(own ?? '')).toEqual({
            transition: 'opacity var(--dur-press) ease',
        });
        expect(declarations(pressed ?? '')).toEqual({ opacity: '0.6' });
    });
});

// Spec visual-theme « Focus visible au clavier » (design D4): this rule is the
// only source of the outline for the controls outside `components/ui`.
// Mutation: the `:focus-visible` rule removed from base.css → red.
describe('keyboard focus in base.css', () => {
    it('draws 2 px of ink, 2 px away, on `:focus-visible` alone', () => {
        expect(selectorsOf('outline')).toEqual({
            '2px solid var(--color-ink)': [':focus-visible'],
        });
        expect(selectorsOf('outline-offset')).toEqual({
            '2px': [':focus-visible'],
        });
    });
});

// Spec app-shell « Gestes du système sur les contrôles » (design D8). Only a
// real phone shows the effect; these rules are what asks for it.
// Mutations: `touch-action: none`, which also stops the scroll and the pinch →
// red; `user-select: none` on `a` or `body` → red; `(pointer: fine)` removed
// from the hover variant → red.
describe('system gestures', () => {
    it('zooms no control on a double tap, and keeps the pinch', () => {
        expect(selectorsOf('touch-action')).toEqual({
            manipulation: [
                'a',
                'button',
                'input',
                'select',
                'summary',
                'label',
            ],
        });
    });

    it('selects no text of a control on a long press, and leaves the content selectable', () => {
        const controls = [
            'button',
            'summary',
            'label:has(input)',
            "nav[aria-label='Sections'] a",
        ];

        expect(selectorsOf('user-select')).toEqual({ none: controls });
        expect(selectorsOf('-webkit-touch-callout')).toEqual({
            none: controls,
        });
    });

    it('applies `hover:` to a mouse or a trackpad only', () => {
        const variant = app.match(
            /@custom-variant hover\s*\{([\s\S]*?)\n\}/,
        )?.[1];

        expect(variant?.replace(/\s+/g, ' ').trim()).toBe(
            '&:hover { @media (hover: hover) and (pointer: fine) { @slot; } }',
        );
    });
});
