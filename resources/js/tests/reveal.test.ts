/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';

// Spec visual-theme « Contenu révélé » and « Contenu présent à l'ouverture de
// la page » (mouvement réduit); design D1. jsdom plays no animation and
// evaluates no media query: the utility is read from app.css itself.
// Mutations: the @media (prefers-reduced-motion: no-preference) block removed
// around the animation → the animation test goes red; 10px instead of 6px →
// the start test goes red.
const app = readFileSync('resources/css/app.css', 'utf8');

function declarations(block: string | undefined): Record<string, string> {
    return Object.fromEntries(
        [...(block ?? '').matchAll(/([\w-]+):\s*([^;]+);/g)].map(
            ([, property, value]) => [property, value.trim()],
        ),
    );
}

describe('reveal utility in app.css', () => {
    it('starts transparent, 6 px above its place', () => {
        const start = app.match(
            /@keyframes\s+reveal\s*\{\s*from\s*\{([^}]*)\}\s*\}/,
        );

        expect(declarations(start?.[1])).toEqual({
            opacity: '0',
            translate: '0 -6px',
        });
    });

    it('plays in 250 ms on the design curve, only without reduced motion', () => {
        const utility = app.match(
            /@utility\s+reveal\s*\{\s*@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{([^}]*)\}\s*\}/,
        );

        expect(declarations(utility?.[1])).toEqual({
            animation: 'reveal var(--dur-fade) var(--ease-design)',
        });
    });
});
