import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { SlopeBar } from '@/components/courses/slope-bar';

// Spec course-ratings « Barre de slope » (design D6): the scale goes from 55 to
// 155, with a mark at 113. The page tests cover when the bar enters.
// Mutations: the slope taken for the percentage, 55 not removed → « 144% » and
// « 108% », the width tests go red; `entered` ignored → one of the two entrance
// tests goes red; `aria-hidden` dropped → the decor test goes red.

function draw(slope: number, entered: boolean) {
    const { container } = render(<SlopeBar slope={slope} entered={entered} />);
    const part = (name: string) =>
        container.querySelector<HTMLElement>(`[data-part="${name}"]`)!;

    return {
        bar: container.firstElementChild!,
        fill: part('fill'),
        mark: part('mark'),
    };
}

describe('SlopeBar', () => {
    it.each([
        { slope: 144, width: '89%' },
        { slope: 108, width: '53%' },
    ])('fills $width at $slope, the mark at 58 %', ({ slope, width }) => {
        const { fill, mark } = draw(slope, true);

        expect(fill.style.width).toBe(width);
        expect(mark).toHaveClass('left-[58%]');
    });

    it.each([
        { entered: false, transform: 'scaleX(0)' },
        { entered: true, transform: 'scaleX(1)' },
    ])(
        'is at $transform from the left when entered is $entered',
        ({ entered, transform }) => {
            const { fill } = draw(144, entered);

            expect(fill.style.transform).toBe(transform);
            expect(fill).toHaveClass('origin-left', 'duration-(--dur-bar)');
        },
    );

    it('is hidden from screen readers: the slope is written beside it', () => {
        expect(draw(144, true).bar).toHaveAttribute('aria-hidden', 'true');
    });
});
