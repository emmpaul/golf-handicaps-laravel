import { describe, expect, it } from 'vite-plus/test';
import { inSection } from '@/lib/sections';

// Spec app-shell, « Section courante indiquée » et « Fragment d'adresse ignoré ».
// Mutation: `path.startsWith(prefix)` without the trailing `/` in inSection →
// `/roundsx` falls in Rounds and the « Préfixe sans barre oblique » case goes red;
// `pagePath` cutting at `?` only → `/rounds#x` goes red; `pagePath` cutting at
// `?` and `#` but keeping the origin → `http://localhost/rounds#x` goes red.
const SECTION_HREFS = [
    '/import',
    '/rounds',
    '/handicaps',
    '/courses',
    '/players',
];

function sectionsOf(url: string): string[] {
    return SECTION_HREFS.filter((href) => inSection(url, href));
}

describe('inSection', () => {
    it.each([
        ['/rounds/0190a6b2-7c3e-7000-8000-000000000001', ['/rounds']],
        ['/imports/x', ['/import']],
        ['/courses', ['/courses']],
        ['/strokes', ['/handicaps']],
        ['/', []],
        ['/roundsx', []],
        ['/coursesx', []],
        ['/handicaps?x=1', ['/handicaps']],
        ['/rounds#x', ['/rounds']],
        ['http://localhost/rounds#x', ['/rounds']],
        ['/roundsx#y', []],
    ])('places %s in %j', (url, expected) => {
        expect(sectionsOf(url)).toEqual(expected);
    });

    // Spec app-shell, scénarios « Coups » et « Parcours ».
    // Mutation: keep `'/rounds': ['/courses']` or drop `'/handicaps': ['/strokes']`
    // in SECTION_PREFIXES → the first two cases go red.
    it.each([
        ['/strokes', '/handicaps', true],
        ['/courses', '/rounds', false],
        ['/courses/rating', '/courses', true],
        ['/coursesx', '/courses', false],
    ])('inSection(%s, %s) is %s', (url, href, expected) => {
        expect(inSection(url, href)).toBe(expected);
    });
});
