import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { SegmentedControl } from '@/components/segmented-control';

// Spec course-ratings « Tri des parcours confirmés » and « Une écriture à la
// fois » (design D7): the control of the Strokes page, opened to N positions.
// Mutations: the cursor kept at half the frame → the width test goes red; the
// cursor moved for the second position only → the position test goes red;
// `disabled` not given to the radios → the last test goes red.

const SORTS = [
    { value: 'difficulty', label: 'Difficulté' },
    { value: 'recent', label: 'Récents' },
    { value: 'name', label: 'Nom' },
] as const;

type Sort = (typeof SORTS)[number]['value'];

function draw(first: Sort, disabled = false) {
    const onChange = vi.fn();

    function Control() {
        const [value, setValue] = useState<Sort>(first);

        return (
            <SegmentedControl
                name="sort"
                label="Trier"
                options={SORTS}
                value={value}
                disabled={disabled}
                onChange={(next) => {
                    onChange(next);
                    setValue(next);
                }}
            />
        );
    }

    render(<Control />);

    return onChange;
}

const radio = (name: string) => screen.getByRole('radio', { name });
const group = () => screen.getByRole('radiogroup', { name: 'Trier' });
const cursor = () => group().querySelector<HTMLElement>('[aria-hidden]')!;

describe('SegmentedControl', () => {
    it('gives three positions the same width, and the cursor a third of the frame', () => {
        draw('difficulty');

        expect(
            screen
                .getAllByRole('radio')
                .map((position) => position.closest('label')?.textContent),
        ).toEqual(['Difficulté', 'Récents', 'Nom']);
        // `auto-cols-fr` is minmax(0, 1fr): equal columns, however long the label.
        expect(group()).toHaveClass('grid-flow-col', 'auto-cols-fr');
        expect(cursor()).toHaveStyle({ width: 'calc((100% - 8px) / 3)' });
    });

    it.each([
        { value: 'difficulty', transform: 'translateX(0%)' },
        { value: 'recent', transform: 'translateX(100%)' },
        { value: 'name', transform: 'translateX(200%)' },
    ] as const)('puts the cursor at $transform for $value', (position) => {
        draw(position.value);

        expect(cursor().style.transform).toBe(position.transform);
    });

    it('moves with the arrows of the keyboard, from the chosen position', async () => {
        const onChange = draw('recent');

        await userEvent.tab();
        expect(radio('Récents')).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');

        expect(onChange).toHaveBeenCalledExactlyOnceWith('name');
        expect(radio('Nom')).toBeChecked();
        expect(radio('Nom')).toHaveFocus();
    });

    it('keeps its position and answers nothing while disabled', async () => {
        const onChange = draw('difficulty', true);

        await userEvent.click(radio('Nom'));

        for (const { label } of SORTS) {
            expect(radio(label)).toBeDisabled();
        }
        expect(onChange).not.toHaveBeenCalled();
        expect(radio('Difficulté')).toBeChecked();
    });
});
