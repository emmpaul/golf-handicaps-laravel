import { describe, expect, it } from 'vite-plus/test';
import { inSection } from '@/lib/sections';

// Spec app-shell, « Section courante indiquée » (scénarios « Coups » et
// « Parcours » compris) et « Fragment d'adresse ignoré ».
// Mutation: `path.startsWith(prefix)` without the trailing `/` in inSection →
// `/roundsx` falls in Rounds and the « Préfixe sans barre oblique » case goes red;
// `pagePath` cutting at `?` only → `/rounds#x` goes red; `pagePath` cutting at
// `?` and `#` but keeping the origin → `http://localhost/rounds#x` goes red;
// `'/rounds': ['/courses']` added to SECTION_PREFIXES → the `/courses` cases go
// red; `'/handicaps': ['/strokes']` dropped from it → the `/strokes` case goes red.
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
        ['/courses/rating', ['/courses']],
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
});
