import { describe, expect, it } from 'vite-plus/test';

import { scorecardNames } from '@/lib/scorecard-names';
import {
    JEAN_FRANCOIS,
    JEAN_PHILIPPE,
    JO,
    PAPADIMITRAKOPOULOS,
} from '@/tests/worst-case';

// Spec rounds « Noms distincts sur la carte ».
// Mutations:
// - the rule applied to every name, alone in its group or not → « MANU »,
//   « JEAN- » and « PAPAD » go red;
// - the letter compared with the first name of the group only → Jean-Philippe
//   and Jean-Paul both read « JEA…P » and the three names test goes red;
// - hyphens and spaces kept in the comparison → Marie-Ève reads « MAR…- » and
//   goes red.
describe('scorecardNames', () => {
    it('tells two names with the same first five letters apart, the others keep theirs', () => {
        expect(scorecardNames([JEAN_FRANCOIS, JEAN_PHILIPPE, 'Manu'])).toEqual([
            'JEA…F',
            'JEA…P',
            'MANU',
        ]);
    });

    it('keeps the first five letters of a compound first name alone on the card', () => {
        expect(scorecardNames([JEAN_FRANCOIS, 'Gab'])).toEqual([
            'JEAN-',
            'GAB',
        ]);
    });

    it('takes the first letter that differs from all the others of the group', () => {
        expect(
            scorecardNames([JEAN_FRANCOIS, JEAN_PHILIPPE, 'Jean-Paul']),
        ).toEqual(['JEA…F', 'JEA…H', 'JEA…A']);
    });

    it('keeps the first five letters of a name contained in another', () => {
        expect(scorecardNames(['Philippe', 'Philippe R'])).toEqual([
            'PHILI',
            'PHI…R',
        ]);
    });

    it('compares letters and digits only, never a hyphen with a space', () => {
        expect(scorecardNames(['Marie-Ève', 'Marie Claude'])).toEqual([
            'MAR…È',
            'MAR…C',
        ]);
    });

    it('cuts a long name at five letters and keeps a short one whole', () => {
        expect(scorecardNames([PAPADIMITRAKOPOULOS, JO])).toEqual([
            'PAPAD',
            'JO',
        ]);
    });
});
