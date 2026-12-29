/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { contrast, hex } from './palette';
import { sources } from './sources';

// Spec visual-theme « Contraste sur le thème sombre » and design D9: every text
// pair keeps 4.5:1, every non-text mark 3:1, except the three pairs of the
// maintainer's decision Q4, each pinned to its ratio.
// Mutations: --color-ink-2 set to oklch(0.55 0.01 260) → "ink-2/bg" and the
// other ink-2 pairs are named under 4.5; the field outline (--color-rule) set to
// the value of ink-3 → the "color-rule/color-bg" exception reads 3.35 instead of
// 1.34.
// DO15: the four tokens kept out of the pairs are never readable text.
// Mutations: input placeholder at `placeholder:text-ink-3` → input.tsx is
// named; --color-ink-3 dropped from OUT_OF_PAIRS → the classification test
// names it.
// index-computation-page D7: ink-soft is the text of the rule lines, on bg and
// surface-1. Mutation: --color-ink-soft set to oklch(0.4 0.005 260) → the pair
// test names it.

// Text: running text, secondary text, text on filled controls and pills.
const textPairs: [string, string][] = [
    ['color-ink', 'color-bg'],
    ['color-ink', 'color-surface-1'],
    ['color-ink', 'color-surface-2'],
    ['color-ink', 'color-surface-3'],
    ['color-ink-2', 'color-bg'],
    ['color-ink-2', 'color-surface-1'],
    ['color-ink-2', 'color-surface-2'],
    ['color-ink-2', 'color-surface-3'],
    ['color-ink-soft', 'color-bg'],
    ['color-ink-soft', 'color-surface-1'],
    ['color-bg', 'color-ink'],
    ['color-accent', 'color-bg'],
    ['color-signal', 'color-bg'],
    ['color-info', 'color-bg'],
    ['color-ok', 'color-bg'],
    ['color-bg', 'color-signal'],
    ['color-bg', 'color-accent'],
];

// Non-text marks: focus outline, « over par » marks, the Importer icon.
const markPairs: [string, string][] = [
    ['ring', 'color-bg'],
    ['color-ink', 'color-bg'],
    ['color-over', 'color-bg'],
];

// [fg, bg, threshold the pair stays under, ratio rounded to the hundredth]
const EXCEPTIONS: [string, string, number, number][] = [
    // Field outline (design value oklch(0.27 0.008 260)).
    ['color-rule', 'color-bg', 3, 1.34],
    // Border of an unchecked box (design value oklch(0.4 0.01 260)).
    ['color-ink-4', 'color-bg', 3, 2.18],
    // White text of the red « Supprimer » button.
    ['color-on-signal', 'color-signal', 4.5, 2.88],
];

// Colour tokens kept out of the pairs (DO15), with the only use each is
// allowed: none of them is readable text. A graphic mark whose information is
// also written as text is a permitted use of ink-4 and bar (DO22).
const OUT_OF_PAIRS: [string, string][] = [
    ['color-ink-3', 'contrôle désactivé (exempté par WCAG 1.4.3) ou décor'],
    [
        'color-ink-4',
        'décor masqué aux lecteurs d’écran ou trait non porteur d’information ; bordure de case décochée (exception Q4) ; segment « Double bogey + », dont le compte est écrit (DO22)',
    ],
    [
        'color-bar',
        'décor ou trait non porteur d’information ; barre de différentiel qui ne compte pas, l’historique portant « Compte » (DO22)',
    ],
    ['color-rule-soft', 'décor ou trait non porteur d’information'],
];

// The shadcn variables of the pairs, as the tokens they point at (app.css).
const ALIASES: Record<string, string> = {
    ring: 'color-ink',
};

// Colour tokens that are no text nor mark of the pairs: utility keywords, the
// scrim, and the player colours, out of the sRGB gamut, always beside a name.
const NOT_MEASURED = /^color-(transparent|current|scrim|player-\d)$/;

// theme-tokens.test.ts pins the OKLCH value of every token, wherever it is
// declared. The first three are in no pair and no exception: this table alone
// proves they stay in `@theme static`, where Tailwind makes their classes
// (mutation: --color-bar moved to `:root` → its line goes red). The three
// aliases prove the OKLCH → sRGB conversion of palette.ts.
describe('dark palette values', () => {
    for (const [name, expected] of [
        ['color-rule-soft', '#17181B'],
        ['color-bar', '#2B2E32'],
        ['color-ink-3', '#606369'],
        ['background', '#060709'],
        ['destructive', '#F66D67'],
        ['ring', '#F4F5F7'],
    ] as const) {
        it(`--${name} is ${expected}`, () => {
            expect(hex(name)).toBe(expected);
        });
    }
});

describe('dark palette contrast', () => {
    it('keeps every text pair at 4.5:1 and every mark at 3:1', () => {
        const under = [
            ...textPairs.map(([fg, bg]) => [fg, bg, 4.5] as const),
            ...markPairs.map(([fg, bg]) => [fg, bg, 3] as const),
        ]
            .filter(([fg, bg, threshold]) => contrast(fg, bg) < threshold)
            .map(
                ([fg, bg, threshold]) =>
                    `${fg}/${bg} ${contrast(fg, bg).toFixed(2)} < ${threshold}`,
            );

        expect(under).toEqual([]);
    });

    it('measures the secondary text of the spec scenario', () => {
        expect(contrast('color-ink-2', 'color-bg').toFixed(2)).toBe('6.98');
        expect(contrast('color-ink-2', 'color-surface-3').toFixed(2)).toBe(
            '6.01',
        );
        expect(contrast('color-over', 'color-bg').toFixed(2)).toBe('5.10');
    });

    for (const [fg, bg, threshold, ratio] of EXCEPTIONS) {
        it(`keeps the exception ${fg}/${bg} at ${ratio}:1, under ${threshold}`, () => {
            expect(contrast(fg, bg).toFixed(2)).toBe(ratio.toFixed(2));
        });
    }
});

describe('tokens kept out of the pairs (DO15)', () => {
    it('classifies every colour token of tokens.css: in a pair, an exception or out of the pairs', () => {
        const classified = new Set(
            [
                ...textPairs.flat(),
                ...markPairs.flat(),
                ...EXCEPTIONS.flatMap(([fg, bg]) => [fg, bg]),
                ...OUT_OF_PAIRS.map(([token]) => token),
            ].map((name) => ALIASES[name] ?? name),
        );
        const tokens = [
            ...readFileSync('resources/css/tokens.css', 'utf8').matchAll(
                /^\s*--(color-[\w-]+):/gm,
            ),
        ]
            .map(([, name]) => name)
            .filter((name) => !NOT_MEASURED.test(name));

        expect(tokens).toContain('color-surface-2');
        expect(tokens.filter((name) => !classified.has(name))).toEqual([]);
    });

    it('writes no placeholder and no enabled text in ink-3 or ink-4', () => {
        // A class such as `placeholder:text-ink-3`, `text-ink-4` or
        // `hover:text-ink-3`; allowed only under a disabled variant
        // (`disabled:`, `aria-disabled:`, `*:disabled:`…).
        const offenders = sources().flatMap((file) =>
            [
                ...readFileSync(file, 'utf8').matchAll(
                    /(?<![\w-])((?:[^\s"'`:]+:)*)text-ink-[34](?![\w-])/g,
                ),
            ]
                .filter(([, variants]) => {
                    const chain = variants.split(':').filter(Boolean);

                    return (
                        chain.includes('placeholder') ||
                        !chain.some((variant) => variant.includes('disabled'))
                    );
                })
                .map(([match]) => `${file}: ${match}`),
        );

        expect(offenders).toEqual([]);
    });
});
