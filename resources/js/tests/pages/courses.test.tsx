import { router } from '@inertiajs/react';
import type { MockInstance } from 'vite-plus/test';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { nextFrame, queueFrames, reduceMotion } from '@/tests/frames';
import {
    advancePoll,
    expectReloadsEvery2s,
    spyOnPollReload,
} from '@/tests/poll';
import type { PollReload } from '@/tests/poll';
import { STROKE_INDEXES } from '@/tests/reference-round';
import { expectInOrder, reservedBlock } from '@/tests/reserved-status';
import { LLANFAIR_PLACE, LONG_TEE } from '@/tests/worst-case';
import CoursesIndex from '@/pages/courses/index';
import type { CourseWithLookup } from '@/pages/courses/index';

// Spec course-ratings « Page Parcours », « Bloc d'un parcours », « Groupes de
// la page Parcours », « Slope moyen des parcours », « Saisie et correction à
// la main », « Retrait d'une rating », « Champs nommés par parcours » and
// loading-feedback « Attente de la saisie d'une rating », « Attente du retrait
// d'une rating ».
// Each open row submits through its own useForm, hence through the Inertia
// router; only the router's verbs are stubbed (jsdom cannot run a visit), and
// the visit callbacks they receive (onStart, onFlash, onSuccess, onError,
// onFinish) drive the page. Head needs the head manager of createInertiaApp
// and renders nothing here; the orb paints on a canvas jsdom cannot draw.
// Mutations: accessible names without the tees (« Rating de BETHPAGE BLACK »)
// → the naming test goes red; « Retirer la rating » shown on a row without
// rating → the removal presence test goes red; « Enregistrer » left enabled
// during the removal → the removal pending test goes red; `aria-describedby`
// dropped → the error test goes red; ComputationLink removed → the link test
// goes red.
// Spec course-ratings « Mise en page de la page Parcours » and « Recherche SGT
// dans le bloc d'un parcours »:
// - a relaunched course left in « Confirmés » (the rating alone looked at) →
//   the relaunched proposal test goes red;
// - a status pill on a confirmed row → the confirmed test goes red;
// - the SGT links dropped from the detail (SgtCourse not rendered) → the
//   proposal test finds no « Carte SGT » and goes red;
// - every status pill neutral (one variant) → the colour test goes red;
// - « 1 rounds » for one round → the count test goes red.
// Texts of the closed row, from the spec: the slope « 144 » on the right, then
// « Rating 71,4 · Par 71 · 1 round » or « Sans rating · Par 71 · 3 rounds ».
// The labels « Rating » and « Slope » of the fields and the names of the
// groups keep their case under `uppercase` (design D2).

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    Head: () => null,
    usePage: () => ({ url: '/courses', props: {} }),
}));

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

const BETHPAGE_ID = '0190a6b2-7c3e-7000-8000-0000000000d1';
const PAYNES_ID = '0190a6b2-7c3e-7000-8000-0000000000d2';
const GOLD_ID = '0190a6b2-7c3e-7000-8000-0000000000d3';
const SANCTUARY_ID = '0190a6b2-7c3e-7000-8000-0000000000d4';
const CALA_ID = '0190a6b2-7c3e-7000-8000-0000000000d5';

/** The five tees of the SGT card 30 (tests/fixtures/sgt/scorecard_30.jpg). */
const TEES_30 = [
    { name: 'Blue', ratingT: 775, slope: 155 },
    { name: 'White', ratingT: 742, slope: 148 },
    { name: 'Red', ratingT: 714, slope: 144 },
    { name: 'Junior', ratingT: 710, slope: 120 },
    { name: 'PAR3', ratingT: 540, slope: 120 },
];

/** A course without row of course_ratings: no lookup, no SGT course. */
function course(
    courseName: string,
    tees: string,
    overrides: Partial<CourseWithLookup> = {},
): CourseWithLookup {
    return {
        courseName,
        tees,
        par: 71,
        ratingT: null,
        slope: null,
        strokeIndexes: STROKE_INDEXES,
        roundCount: 1,
        lastPlayedOn: '2026-10-17',
        id: null,
        status: null,
        label: null,
        note: null,
        source: null,
        sgtCourseName: null,
        sgtCourseLocation: null,
        proposal: null,
        teesRead: [],
        candidates: [],
        scorecardUrl: null,
        courseViewUrl: null,
        ...overrides,
    };
}

/** BETHPAGE BLACK / Red, confirmed by hand at 71,4 / 144. */
const bethpage = course('BETHPAGE BLACK', 'Red', {
    id: BETHPAGE_ID,
    status: 'confirmed',
    label: 'Confirmé',
    ratingT: 714,
    slope: 144,
    source: 'manual',
    roundCount: 3,
});
const courses = [bethpage, course('PAYNES VALLEY', 'Blue', { par: 72 })];

const pending = course('BETHPAGE BLACK', 'Red', {
    id: BETHPAGE_ID,
    status: 'pending',
    label: 'Recherche en cours',
});
const confirmed = course('PAYNES VALLEY', 'Blue', {
    id: PAYNES_ID,
    par: 72,
    status: 'confirmed',
    label: 'Confirmé',
    ratingT: 714,
    slope: 144,
    source: 'sgt',
});
const failed = course('PAYNES VALLEY', 'Blue', {
    id: PAYNES_ID,
    par: 72,
    status: 'failed',
    label: 'Recherche échouée',
    note: 'SGT injoignable',
});
const proposed = course('BETHPAGE BLACK', 'Red', {
    id: BETHPAGE_ID,
    status: 'proposed',
    label: 'Proposition à confirmer',
    sgtCourseName: 'Bethpage Black',
    sgtCourseLocation: 'Farmingdale, NY',
    proposal: { name: 'Red', ratingT: 714, slope: 144 },
    teesRead: TEES_30,
    scorecardUrl:
        'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_30.jpg',
    courseViewUrl: 'https://thecourseview.com/courses/bethpage-black',
});
const chooseTee = course('BETHPAGE BLACK', 'Gold', {
    id: GOLD_ID,
    status: 'choose_tee',
    label: 'Tee à choisir',
    sgtCourseName: 'Bethpage Black',
    sgtCourseLocation: 'Farmingdale, NY',
    teesRead: TEES_30,
    scorecardUrl:
        'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_30.jpg',
    courseViewUrl: 'https://thecourseview.com/courses/bethpage-black',
});
const chooseCourse = course('SANCTUARY COVE', 'Blue', {
    id: SANCTUARY_ID,
    par: 72,
    status: 'choose_course',
    label: 'Parcours SGT à choisir',
    candidates: [
        {
            id: 477,
            name: 'Sanctuary',
            location: 'Sedalia, CO',
            par: 72,
            scorecardUrl:
                'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_477.jpg',
        },
        {
            id: 1951,
            name: 'The Pines Sanctuary Cove',
            location: 'Hope Island, Queensland, Australia',
            par: 72,
            scorecardUrl:
                'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_1951.jpg',
        },
    ],
});
const notFound = course('CALA NOVA', 'White', {
    id: CALA_ID,
    par: 72,
    status: 'not_found',
    label: 'Introuvable sur SGT',
});
const withoutRow = course('PAYNES VALLEY', 'White', { par: 72 });

/** PAYNES VALLEY / Blue with a proposal at 72,0 / 130, then once confirmed. */
const paynesProposed: CourseWithLookup = {
    ...failed,
    status: 'proposed',
    label: 'Proposition à confirmer',
    note: null,
    proposal: { name: 'Blue', ratingT: 720, slope: 130 },
};
const paynesConfirmed: CourseWithLookup = {
    ...confirmed,
    ratingT: 720,
    slope: 130,
};

type VisitOptions = {
    data?: Record<string, string>;
    preserveScroll?: boolean;
    onStart?: (visit: unknown) => void;
    onFlash?: (flash: {
        toast?: { type: 'error' | 'success'; message: string };
    }) => void;
    onSuccess?: (page: unknown) => unknown;
    onError?: (errors: Record<string, string>) => void;
    onFinish?: (visit: unknown) => void;
};

let put: MockInstance<typeof router.put>;
let remove: MockInstance<typeof router.delete>;
let post: MockInstance<typeof router.post>;
let reload: PollReload;

beforeEach(() => {
    queueFrames();
    post = vi.spyOn(router, 'post').mockImplementation(() => {});
    reload = spyOnPollReload();
    put = vi.spyOn(router, 'put').mockImplementation(() => {});
    remove = vi.spyOn(router, 'delete').mockImplementation(() => {});
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const page = (shown: CourseWithLookup[]) => (
    <CoursesIndex
        courses={shown}
        lookupPending={shown.some(({ status }) => status === 'pending')}
    />
);

/** Renders the page; the function returned gives it the courses of an answer. */
function show(shown: CourseWithLookup[]): (next: CourseWithLookup[]) => void {
    const { rerender } = render(page(shown));

    return (next) => rerender(page(next));
}

/** The row of a course, named by its course and tees. */
function row(label: string): HTMLElement {
    return screen.getByRole('listitem', { name: label });
}

/** The button that opens and closes a row, « BETHPAGE BLACK · Red ». */
function toggle(label: string): HTMLElement {
    return within(row(label)).getByRole('button', {
        name: label.replace(' / ', ' · '),
    });
}

/** Touches a row; fireEvent, so that it also runs on fake timers. */
function touch(label: string): void {
    fireEvent.click(toggle(label));
}

/** The rows open now, in the order of the page. */
function openRows(): (string | null)[] {
    return screen
        .queryAllByRole('button', { expanded: true })
        .map((button) => button.textContent);
}

/** The rows of a group, in order; null when the group is not on the page. */
function groupRows(name: 'À régler' | 'Confirmés'): (string | null)[] | null {
    const list = screen.queryByRole('list', { name });

    return (
        list &&
        [...list.children].map((item) => item.getAttribute('aria-label'))
    );
}

/** What a closed row says under its bar. */
function meta(label: string): string | null {
    return within(row(label)).getByTestId('course-meta').textContent;
}

/** Every button of an open row that sends something: all but the one that opens it. */
function sendButtons(label: string): HTMLElement[] {
    return within(row(label))
        .getAllByRole('button')
        .filter((button) => !button.hasAttribute('aria-expanded'));
}

const BETHPAGE = 'BETHPAGE BLACK / Red';
const GOLD = 'BETHPAGE BLACK / Gold';
const PAYNES = 'PAYNES VALLEY / Blue';
const SANCTUARY = 'SANCTUARY COVE / Blue';

const rating = (label: string) => screen.getByLabelText(`Rating de ${label}`);
const slope = (label: string) => screen.getByLabelText(`Slope de ${label}`);
const saveButton = (label: string) =>
    within(row(label)).getByRole('button', { name: 'Enregistrer' });

/** Options of the write under way, set by holdWrites(). */
let visit: VisitOptions;

/** Every write starts, then waits for the test to play its answer. */
function holdWrites(): void {
    const start = (options: unknown) => {
        visit = options as VisitOptions;
        visit.onStart?.({});
    };

    put.mockImplementation((_url, _data, options) => start(options));
    post.mockImplementation((_url, _data, options) => start(options));
    remove.mockImplementation((_url, options) => start(options));
}

/**
 * The answer of the server with its toast, in the order of Inertia: the new
 * courses are rendered first, then onFlash, onSuccess and onFinish. A business
 * refusal comes this way too, with an `error` toast and no onError.
 */
async function answer(
    type: 'success' | 'error',
    message: string,
    update: () => void = () => {},
): Promise<void> {
    update();
    await act(async () => {
        visit.onFlash?.({ toast: { type, message } });
        await visit.onSuccess?.({});
        visit.onFinish?.({});
    });
}

/** The answer to a refused field: onError, then onFinish. */
function refuseSlope(update: () => void = () => {}): void {
    update();
    act(() => {
        visit.onError?.({ slope: 'Slope entre 55 et 155' });
        visit.onFinish?.({});
    });
}

async function fill(field: HTMLElement, value: string): Promise<void> {
    await userEvent.clear(field);
    await userEvent.type(field, value);
}

const press = (name: string) =>
    userEvent.click(screen.getByRole('button', { name }));

const CONFIRM_PAYNES = 'Confirmer 72,0 / 130 pour PAYNES VALLEY / Blue';
const REMOVE_BETHPAGE = 'Retirer la rating de BETHPAGE BLACK / Red';
const BETHPAGE_ROW = 'BETHPAGE BLACK · Red';
const PAYNES_ROW = 'PAYNES VALLEY · Blue';

const title = () => screen.getByRole('heading', { level: 1 });

/** The wait written in an open row, empty at rest. */
const waitOf = (label: string) =>
    within(row(label)).getByRole('status').textContent;

describe('Courses page', () => {
    it('shows « BETHPAGE BLACK · Red », its slope 144 and « Rating 71,4 · Par 71 · 3 rounds », without pill, then the prefilled fields', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        const line = row(BETHPAGE);

        expect(
            within(line).getByRole('heading', { level: 3 }).textContent,
        ).toBe('BETHPAGE BLACK · Red');
        expect(within(line).getByText('· Red').className).toContain(
            'text-ink-2',
        );
        expect(within(line).getByText('144')).toHaveClass(
            'font-mono',
            'text-num-20',
        );
        // The slope says its name to a screen reader only.
        expect(within(line).getByText('Slope')).toHaveClass('sr-only');
        expect(meta(BETHPAGE)).toBe('Rating 71,4 · Par 71 · 3 rounds');
        expect(within(line).getByTestId('course-meta')).toHaveClass(
            'font-mono',
            'text-meta-12',
            'text-ink-2',
        );
        expect(within(line).queryByTestId('course-status')).toBeNull();
        expect(within(line).queryByText(/confirmé/i)).toBeNull();

        touch(BETHPAGE);

        expect(rating(BETHPAGE)).toHaveValue('71,4');
        expect(slope(BETHPAGE)).toHaveValue('144');
    });

    it('shows « Sans rating · Par 72 · 1 round » without slope, bar nor status, then empty fields for PAYNES VALLEY', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        const line = row(PAYNES);

        expect(meta(PAYNES)).toBe('Sans rating · Par 72 · 1 round');
        expect(within(line).queryByText('Slope')).toBeNull();
        expect(line.querySelector('[data-slot="slope-bar"]')).toBeNull();
        expect(within(line).queryByTestId('course-status')).toBeNull();
        expect(groupRows('À régler')).toEqual([PAYNES]);

        touch(PAYNES);

        expect(rating(PAYNES)).toHaveValue('');
        expect(slope(PAYNES)).toHaveValue('');
    });

    // Spec « Groupes de la page Parcours ».
    it('lists « À régler », 2, in amber with its reminder, above « Confirmés », 1', () => {
        render(page([bethpage, notFound, paynesProposed]));

        const toSettle = screen.getByRole('heading', {
            level: 2,
            name: 'À régler',
        });
        const settled = screen.getByRole('heading', {
            level: 2,
            name: 'Confirmés',
        });

        expect(groupRows('À régler')).toEqual(['CALA NOVA / White', PAYNES]);
        expect(groupRows('Confirmés')).toEqual([BETHPAGE]);
        expect(toSettle.parentElement?.textContent).toBe('À régler2');
        expect(toSettle.parentElement).toHaveClass('text-accent');
        expect(settled.parentElement?.textContent).toBe('Confirmés1');
        expect(settled.parentElement).toHaveClass('text-ink-2');
        expectInOrder(
            toSettle,
            screen.getByText(
                'Une valeur ne compte dans les index qu’une fois confirmée.',
            ),
            row(PAYNES),
            settled,
            row(BETHPAGE),
        );
    });

    it('shows « Confirmés » alone, without the reminder, when every course is confirmed', () => {
        render(page([bethpage, paynesConfirmed]));

        expect(groupRows('Confirmés')).toEqual([BETHPAGE, PAYNES]);
        expect(groupRows('À régler')).toBeNull();
        expect(screen.queryByText('À régler')).toBeNull();
        expect(screen.queryByText(/Une valeur ne compte/)).toBeNull();
    });

    // Spec « Slope moyen des parcours ». Mutation: the course without rating
    // counted at 0 → « 99 » and this goes red.
    it('shows the average slope « 132 » of 144, 131, 120 and a course without rating', () => {
        render(
            page([
                bethpage,
                { ...confirmed, slope: 131 },
                course('THE SANCTUARY', 'White'),
                course('TUALATIN COUNTRY CLUB', 'White', {
                    status: 'confirmed',
                    label: 'Confirmé',
                    ratingT: 690,
                    slope: 120,
                }),
            ]),
        );

        expect(screen.getByText('132')).toHaveClass(
            'font-mono',
            'text-display-xl',
        );
        expect(
            screen.getByText(
                'slope moyen de vos parcours. 113 est la difficulté standard.',
            ),
        ).toHaveClass('text-body-13');
    });

    it('shows neither average slope nor its text without any rating', () => {
        const { container } = render(page([withoutRow]));

        expect(container.querySelector('.text-display-xl')).toBeNull();
        expect(screen.queryByText(/difficulté standard/)).toBeNull();
    });

    it('lays out « RATING », « SLOPE » and the filled « Enregistrer » on one row, with their hints', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(PAYNES);

        const save = saveButton(PAYNES);
        const grid = save.parentElement as HTMLElement;

        expect(rating(PAYNES).getAttribute('placeholder')).toBe('ex. 71,4');
        expect(slope(PAYNES).getAttribute('placeholder')).toBe('ex. 144');
        expect(rating(PAYNES).className).toContain('font-mono');
        expect(within(row(PAYNES)).getByText('Rating').className).toContain(
            'uppercase',
        );
        expect(within(row(PAYNES)).getByText('Slope')).toBeInTheDocument();
        expect(save.className).toContain('bg-ink');
        expect(grid.className).toContain('grid-cols-[1fr_1fr_auto]');
        expect(
            grid.contains(rating(PAYNES)) && grid.contains(slope(PAYNES)),
        ).toBe(true);
    });

    it('writes « Relancer la recherche » and « Retirer la rating » as grey underlined links of 40 px under the fields', () => {
        render(page([bethpage]));
        touch(BETHPAGE);

        for (const name of [
            'Relancer la recherche pour BETHPAGE BLACK / Red',
            'Retirer la rating de BETHPAGE BLACK / Red',
        ]) {
            const link = within(row(BETHPAGE)).getByRole('button', { name });

            expect(link.className).toContain('underline');
            expect(link.className).toContain('text-link-13');
            expect(link.className).toContain('text-ink-2');
            expect(link.className).toContain('min-h-10');
            // Spec app-shell « Liens d'un parcours » (design D7): 40 px drawn
            // and 4 px between rows make 44. Mutations: `touch-target` removed
            // from COURSE_LINK, or `gap-y-1` from the row of links → red.
            expect(link).toHaveClass('touch-target');
            expect(link.parentElement).toHaveClass('gap-y-1');
            // Spec visual-theme « Action dessinée comme un lien ».
            // Mutation: `press-dim` removed from COURSE_LINK → red.
            expect(link).toHaveClass('press-dim');
        }
    });

    it('names each field of the open row after its course and tees', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        const fieldNames = () =>
            screen
                .queryAllByRole('textbox')
                .map((field) => field.getAttribute('aria-label'));

        expect(fieldNames()).toEqual(['Chercher un parcours']);

        touch(BETHPAGE);
        expect(fieldNames()).toEqual([
            'Chercher un parcours',
            'Rating de BETHPAGE BLACK / Red',
            'Slope de BETHPAGE BLACK / Red',
        ]);

        touch(PAYNES);
        expect(fieldNames()).toEqual([
            'Chercher un parcours',
            'Rating de PAYNES VALLEY / Blue',
            'Slope de PAYNES VALLEY / Blue',
        ]);
    });

    // Spec « Mise en page de la page Parcours », scenario « Rangée du haut »:
    // a section page, « Golf » to the home page, no back link « Rounds ».
    // Mutation: `back` to /rounds put back on the top row → red.
    it('opens on « Golf » and « 25 PARCOURS » without back link « Rounds », then the title « Parcours »', () => {
        render(
            page(
                Array.from({ length: 25 }, (_, index) =>
                    course(`COURSE ${index + 1}`, 'White'),
                ),
            ),
        );

        const topRow = document.querySelector(
            '[data-slot="page-top-row"]',
        ) as HTMLElement;

        expect(
            within(topRow)
                .getByRole('link', { name: 'Golf' })
                .getAttribute('href'),
        ).toBe('/');
        expect(within(topRow).getByText('25 PARCOURS')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Rounds' })).toBeNull();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
            'Parcours',
        );
        expect(
            screen.queryByText(/Course rating et slope par parcours/),
        ).toBeNull();
    });

    it("shows « Aucun parcours : enregistrez d'abord un round. » without course", () => {
        render(<CoursesIndex courses={[]} lookupPending={false} />);

        expect(
            screen.getByText("Aucun parcours : enregistrez d'abord un round.")
                .textContent,
        ).toBe("Aucun parcours : enregistrez d'abord un round.");
        expect(groupRows('À régler')).toBeNull();
        expect(groupRows('Confirmés')).toBeNull();
    });

    it('puts the typed rating of its row to /courses/rating', async () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(PAYNES);

        await userEvent.type(rating(PAYNES), '74,1');
        await userEvent.type(slope(PAYNES), '140');
        await userEvent.click(saveButton(PAYNES));

        expect(put).toHaveBeenCalledTimes(1);
        expect(put.mock.calls[0][0]).toBe('/courses/rating');
        expect(put.mock.calls[0][1]).toEqual({
            courseName: 'PAYNES VALLEY',
            tees: 'Blue',
            rating: '74,1',
            slope: '140',
        });
        expect(
            (put.mock.calls[0][2] as { preserveScroll?: boolean })
                .preserveScroll,
        ).toBe(true);
    });

    it('shows « Enregistrement de la rating… » on the sent row, its button disabled', async () => {
        holdWrites();
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(BETHPAGE);

        await userEvent.click(saveButton(BETHPAGE));

        expect(waitOf(BETHPAGE)).toBe('Enregistrement de la rating…');
        expect(saveButton(BETHPAGE)).toBeDisabled();
    });

    it('shows « Slope entre 55 et 155 » tied to the slope field of its row', async () => {
        put.mockImplementation((_url, _data, options) => {
            (options as VisitOptions).onError?.({
                slope: 'Slope entre 55 et 155',
            });
        });

        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(BETHPAGE);

        await userEvent.click(saveButton(BETHPAGE));

        const alert = screen.getByRole('alert');

        expect(row(BETHPAGE)).toContainElement(alert);
        expect(alert.textContent).toBe('Slope entre 55 et 155');
        expect(alert.id).not.toBe('');
        expect(slope(BETHPAGE).getAttribute('aria-describedby')).toBe(alert.id);
        expect(slope(BETHPAGE).getAttribute('aria-invalid')).toBe('true');
    });

    // Spec loading-feedback « Attente et refus sans décalage », « Rating
    // refusée ». Mutations: the wait or a refusal outside the block, or the
    // block after « Retirer la rating » → red.
    it('keeps the wait then the refusals in one reserved block, above « Retirer la rating »', async () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(BETHPAGE);
        const line = row(BETHPAGE);
        const block = reservedBlock(within(line).getByRole('status'));

        expectInOrder(
            slope(BETHPAGE),
            block,
            within(line).getByRole('button', {
                name: `Retirer la rating de ${BETHPAGE}`,
            }),
        );

        await userEvent.click(saveButton(BETHPAGE));
        const visit = put.mock.calls[0][2] as VisitOptions;
        act(() => visit.onStart?.({}));

        expect(block.textContent).toBe('Enregistrement de la rating…');

        act(() => {
            visit.onError?.({
                rating: 'Rating entre 40,0 et 90,0',
                slope: 'Slope entre 55 et 155',
            });
            visit.onFinish?.({});
        });

        expect(
            within(block)
                .getAllByRole('alert')
                .map((alert) => alert.textContent),
        ).toEqual(['Rating entre 40,0 et 90,0', 'Slope entre 55 et 155']);
    });

    // Mutations: form.clearErrors() removed from save(), or from remove() → the
    // slope field stays invalid during the new write and its case goes red.
    it.each([
        {
            write: 'save',
            button: 'Enregistrer',
            wait: 'Enregistrement de la rating…',
        },
        {
            write: 'removal',
            button: REMOVE_BETHPAGE,
            wait: 'Retrait de la rating…',
        },
    ])(
        'clears the slope error of its row when a $write starts',
        async ({ button, wait }) => {
            holdWrites();
            render(<CoursesIndex courses={courses} lookupPending={false} />);
            touch(BETHPAGE);

            await userEvent.click(saveButton(BETHPAGE));
            refuseSlope();
            expect(screen.getByRole('alert').textContent).toBe(
                'Slope entre 55 et 155',
            );

            await press(button);

            expect(waitOf(BETHPAGE)).toBe(wait);
            expect(screen.queryByRole('alert')).toBeNull();
            expect(slope(BETHPAGE).getAttribute('aria-invalid')).toBeNull();
        },
    );

    it('offers « Retirer la rating de BETHPAGE BLACK / Red », and none on PAYNES VALLEY', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        touch(BETHPAGE);
        expect(
            within(row(BETHPAGE)).getByRole('button', {
                name: 'Retirer la rating de BETHPAGE BLACK / Red',
            }).textContent,
        ).toBe('Retirer la rating');

        touch(PAYNES);
        expect(saveButton(PAYNES)).toBeInTheDocument();
        expect(
            within(row(PAYNES)).queryByRole('button', {
                name: /Retirer la rating/,
            }),
        ).toBeNull();
    });

    it('deletes the rating with the course and its tees, without confirmation', async () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(BETHPAGE);

        await userEvent.click(
            screen.getByRole('button', {
                name: 'Retirer la rating de BETHPAGE BLACK / Red',
            }),
        );

        expect(screen.queryByRole('alertdialog')).toBeNull();
        expect(remove).toHaveBeenCalledTimes(1);
        expect(remove.mock.calls[0][0]).toBe('/courses/rating');

        const options = remove.mock.calls[0][1] as VisitOptions;

        expect(options.data).toEqual({
            courseName: 'BETHPAGE BLACK',
            tees: 'Red',
        });
        expect(options.preserveScroll).toBe(true);
    });

    it('shows « Retrait de la rating… » and disables both buttons of the row while removing', async () => {
        holdWrites();
        render(<CoursesIndex courses={courses} lookupPending={false} />);
        touch(BETHPAGE);

        await press(REMOVE_BETHPAGE);

        expect(waitOf(BETHPAGE)).toBe('Retrait de la rating…');
        expect(saveButton(BETHPAGE)).toBeDisabled();
        expect(
            screen.getByRole('button', { name: REMOVE_BETHPAGE }),
        ).toBeDisabled();
    });

    // Spec handicap-index « Lien vers le calcul de l'index »: a link to the
    // computation page, none of the rule lines on the page. Mutations: the
    // former folded block kept, or the link sent to /handicaps → red.
    it('links « Comment l’index est calculé » to /handicaps/calcul, without the rule lines', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        expect(
            screen
                .getByRole('link', { name: 'Comment l’index est calculé' })
                .getAttribute('href'),
        ).toBe('/handicaps/calcul');
        expect(
            screen.queryByText(
                'Score ajusté : chaque trou compte au plus par + 4.',
            ),
        ).toBeNull();
        expect(
            screen.queryByText(
                'Parcours sans rating : la course rating vaut le par du round et le slope 113.',
            ),
        ).toBeNull();
    });
});

// Spec course-ratings « Statuts de la recherche », « Parcours SGT et
// proposition sur la page Parcours », « Page Parcours rafraîchie pendant une
// recherche », « Relance de la recherche », « Actions de recherche nommées par
// parcours » and loading-feedback « Attentes des actions de la recherche »,
// « Recherche en cours signalée » (design D9 of course-rating-sgt).
// Mutations:
// - the poll never stopped (no stop() once lookupPending is false) → the poll
//   test records reloads after the lookup ends and goes red;
// - accessible names without the tees (« Confirmer 71,4 / 144 pour BETHPAGE
//   BLACK », « Retenir le tee White pour BETHPAGE BLACK ») → the proposal and
//   tee tests go red;
// - « Relancer la recherche » hidden on a pending row (as in Next) → the
//   relaunch presence test goes red;
// - the proposal shown only without tees read → the poll test, whose reload
//   brings the proposal of BETHPAGE BLACK / Red, goes red;
// - the manual form keyed on the status too → the reload keeps-typing tests
//   go red.
describe('Courses page, lookup on Simulator Golf Tour', () => {
    it('shows « Recherche en cours » in cyan with the pending indicator, and a confirmed row without status, indicator nor note', () => {
        render(
            page([pending, { ...confirmed, note: 'Lecture IA impossible' }]),
        );

        const searching = row('BETHPAGE BLACK / Red');
        const done = row('PAYNES VALLEY / Blue');
        const status = within(searching).getByTestId('course-status');

        expect(status.textContent).toBe('Recherche en cours');
        expect(status.className).toContain('text-info');
        expect(status.className).toContain('bg-info/15');
        expect(within(searching).getAllByTestId('orb')).toHaveLength(1);
        expect(groupRows('Confirmés')).toEqual([PAYNES]);
        expect(within(done).getByText('144')).toBeInTheDocument();
        expect(meta(PAYNES)).toBe('Rating 71,4 · Par 72 · 1 round');
        expect(within(done).queryByTestId('course-status')).toBeNull();
        expect(within(done).queryByTestId('orb')).toBeNull();
        expect(within(done).queryByTestId('course-note')).toBeNull();
    });

    it('colours the statuts: a choice to make in amber, a failure in red, the others neutral', () => {
        render(
            <CoursesIndex
                courses={[
                    proposed,
                    chooseTee,
                    chooseCourse,
                    failed,
                    notFound,
                    course('PAYNES VALLEY', 'White', {
                        id: PAYNES_ID,
                        status: 'manual',
                        label: 'Saisie manuelle',
                        note: 'Lecture IA impossible',
                    }),
                ]}
                lookupPending={false}
            />,
        );

        const statusOf = (label: string) =>
            within(row(label)).getByTestId('course-status').className;

        expect(statusOf('BETHPAGE BLACK / Red')).toContain('text-accent');
        expect(statusOf('BETHPAGE BLACK / Gold')).toContain('text-accent');
        expect(statusOf('SANCTUARY COVE / Blue')).toContain('text-accent');
        expect(statusOf('PAYNES VALLEY / Blue')).toContain('text-signal');
        expect(statusOf('CALA NOVA / White')).toContain('text-ink-2');
        expect(statusOf('PAYNES VALLEY / White')).toContain('text-ink-2');
        expect(
            within(row('PAYNES VALLEY / White')).getByTestId('course-note')
                .className,
        ).toContain('text-body-13');
    });

    it('shows « Sans rating », the red « Recherche échouée » and « SGT injoignable » on the closed row', () => {
        render(<CoursesIndex courses={[failed]} lookupPending={false} />);

        const line = row('PAYNES VALLEY / Blue');

        expect(openRows()).toEqual([]);
        expect(meta(PAYNES)).toBe('Sans rating · Par 72 · 1 round');
        expect(within(line).getByTestId('course-status').textContent).toBe(
            'Recherche échouée',
        );
        expect(within(line).getByTestId('course-note').textContent).toBe(
            'SGT injoignable',
        );
    });

    it('keeps the slope 144, its bar and « Rating 71,4 » in « À régler » beside « Proposition à confirmer » after a relaunch of a confirmed course', () => {
        render(
            <CoursesIndex
                courses={[{ ...proposed, ratingT: 714, slope: 144 }]}
                lookupPending={false}
            />,
        );

        const line = row('BETHPAGE BLACK / Red');

        expect(groupRows('À régler')).toEqual([BETHPAGE]);
        expect(groupRows('Confirmés')).toBeNull();
        expect(within(line).getByText('144')).toBeInTheDocument();
        expect(line.querySelector('[data-slot="slope-bar"]')).not.toBeNull();
        expect(meta(BETHPAGE)).toBe('Rating 71,4 · Par 71 · 1 round');
        expect(within(line).getByTestId('course-status').textContent).toBe(
            'Proposition à confirmer',
        );
    });

    it('shows the SGT course, its proposal, « Confirmer » and the two links of a proposed row', () => {
        render(<CoursesIndex courses={[proposed]} lookupPending={false} />);
        touch(BETHPAGE);

        const line = row('BETHPAGE BLACK / Red');

        expect(within(line).getByText('SGT : Bethpage Black').textContent).toBe(
            'SGT : Bethpage Black',
        );
        expect(within(line).getByText('Farmingdale, NY').textContent).toBe(
            'Farmingdale, NY',
        );
        const proposal = within(line).getByTestId('course-proposal');
        expect([...proposal.children].map((part) => part.textContent)).toEqual([
            '71,4 / 144',
            'Tee Red, lu sur la carte SGT',
        ]);
        expect(within(proposal).getByText('71,4 / 144')).toHaveClass(
            'font-mono',
            'text-num-m',
        );
        expect(meta(BETHPAGE)).toBe('Sans rating · Par 71 · 1 round');
        const confirmButton = within(line).getByRole('button', {
            name: 'Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red',
        });
        expect(confirmButton.textContent).toBe('Confirmer');
        expect(confirmButton).toHaveClass('bg-ink', 'text-bg');
        expect(confirmButton.className).toContain('h-11');
        // Above the fields of the block.
        expect(
            confirmButton.compareDocumentPosition(
                screen.getByLabelText('Rating de BETHPAGE BLACK / Red'),
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();

        const card = within(line).getByRole('link', { name: 'Carte SGT' });
        const view = within(line).getByRole('link', {
            name: 'The Course View',
        });

        expect(card.getAttribute('href')).toBe(
            'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_30.jpg',
        );
        expect(view.getAttribute('href')).toBe(
            'https://thecourseview.com/courses/bethpage-black',
        );
        for (const link of [card, view]) {
            expect(link.getAttribute('target')).toBe('_blank');
            expect(link.getAttribute('rel')).toBe('noreferrer');
            expect(link.className).toContain('text-link-13');
            expect(link.className).toContain('min-h-10');
            expect(link).toHaveClass('touch-target', 'press-dim');
            expect(link.parentElement).toHaveClass('gap-y-1');
        }
        expect(
            within(line).getByText('SGT : Bethpage Black').className,
        ).toContain('text-link');
    });

    it('shows no SGT link on a row « Introuvable sur SGT »', () => {
        render(<CoursesIndex courses={[notFound]} lookupPending={false} />);
        touch('CALA NOVA / White');

        const line = row('CALA NOVA / White');

        expect(within(line).getByTestId('course-status').textContent).toBe(
            'Introuvable sur SGT',
        );
        expect(saveButton('CALA NOVA / White')).toBeInTheDocument();
        expect(within(line).queryByRole('link')).toBeNull();
    });

    it('lists the five tees read, each with « Retenir », and posts the tee kept', async () => {
        render(<CoursesIndex courses={[chooseTee]} lookupPending={false} />);
        touch(GOLD);

        const line = row('BETHPAGE BLACK / Gold');
        const tees = within(line).getByRole('list', {
            name: 'Tees lus pour BETHPAGE BLACK / Gold',
        });

        expect(
            within(tees)
                .getAllByRole('listitem')
                .map((tee) => tee.textContent),
        ).toEqual([
            'Blue77,5 / 155Retenir',
            'White74,2 / 148Retenir',
            'Red71,4 / 144Retenir',
            'Junior71,0 / 120Retenir',
            'PAR354,0 / 120Retenir',
        ]);
        for (const tee of within(tees).getAllByRole('listitem')) {
            expect(tee.className).toContain('min-h-13');
            expect(tee.className).toContain('border-rule-soft');
        }

        await userEvent.click(
            within(line).getByRole('button', {
                name: 'Retenir le tee White pour BETHPAGE BLACK / Gold',
            }),
        );

        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toEqual({
            url: `/courses/ratings/${GOLD_ID}/tee`,
            method: 'post',
        });
        expect(post.mock.calls[0][1]).toEqual({ tee: 'White' });
    });

    it('lists the SGT candidates with their place, « Par 72 », their card and « Choisir »', async () => {
        render(<CoursesIndex courses={[chooseCourse]} lookupPending={false} />);
        touch(SANCTUARY);

        const line = row('SANCTUARY COVE / Blue');
        const candidates = within(line).getByRole('list', {
            name: 'Parcours SGT possibles pour SANCTUARY COVE / Blue',
        });
        const items = within(candidates).getAllByRole('listitem');

        expect(items).toHaveLength(2);
        expect(within(items[0]).getByText('Sanctuary').textContent).toBe(
            'Sanctuary',
        );
        expect(within(items[0]).getByText('Sedalia, CO').textContent).toBe(
            'Sedalia, CO',
        );
        expect(
            within(items[1]).getByText('The Pines Sanctuary Cove').textContent,
        ).toBe('The Pines Sanctuary Cove');
        expect(
            within(candidates)
                .getAllByText('Par 72')
                .map((par) => par.textContent),
        ).toEqual(['Par 72', 'Par 72']);
        expect(
            within(items[1])
                .getByRole('link', { name: 'Carte SGT' })
                .getAttribute('href'),
        ).toBe(
            'https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_1951.jpg',
        );

        await userEvent.click(
            within(line).getByRole('button', {
                name: 'Choisir Sanctuary (Sedalia, CO)',
            }),
        );

        expect(post.mock.calls[0][0]).toEqual({
            url: `/courses/ratings/${SANCTUARY_ID}/candidate`,
            method: 'post',
        });
        expect(post.mock.calls[0][1]).toEqual({ sgtCourseId: 477 });
    });

    // Spec course-ratings « Noms longs dans les résultats SGT » (design D8).
    // jsdom lays nothing out: these are the classes that carry the fix, the
    // edges are measured in the browser.
    // Mutations: the wrap class dropped from the place, the tee or the proposal
    // → the test of that name goes red; `whitespace-nowrap` dropped from the
    // rating of a tee or of the proposal → its test goes red.
    describe('with long names', () => {
        const longTee = { name: LONG_TEE, ratingT: 771, slope: 155 };

        it('wraps the place of a candidate inside a word', () => {
            render(
                <CoursesIndex
                    courses={[
                        {
                            ...chooseCourse,
                            candidates: [
                                {
                                    ...chooseCourse.candidates[0],
                                    location: LLANFAIR_PLACE,
                                },
                            ],
                        },
                    ]}
                    lookupPending={false}
                />,
            );
            touch(SANCTUARY);

            expect(
                screen.getByText(
                    'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales',
                ),
            ).toHaveClass('[overflow-wrap:anywhere]');
        });

        it('wraps the name of a tee and keeps « 77,1 / 155 » on one line', () => {
            render(
                <CoursesIndex
                    courses={[{ ...chooseTee, teesRead: [longTee] }]}
                    lookupPending={false}
                />,
            );
            touch(GOLD);

            expect(
                screen.getByText(
                    'Championship/Tournament Men Combo Blue-White',
                ),
            ).toHaveClass('[overflow-wrap:anywhere]');
            expect(screen.getByText('77,1 / 155')).toHaveClass(
                'whitespace-nowrap',
            );
        });

        it('wraps the proposal and keeps « 77,1 / 155 » on one line', () => {
            render(
                <CoursesIndex
                    courses={[{ ...proposed, proposal: longTee }]}
                    lookupPending={false}
                />,
            );
            touch(BETHPAGE);

            const proposal = screen.getByTestId('course-proposal');

            expect(
                within(proposal).getByText(
                    'Tee Championship/Tournament Men Combo Blue-White, lu sur la carte SGT',
                ),
            ).toHaveClass('[overflow-wrap:anywhere]');
            expect(within(proposal).getByText('77,1 / 155')).toHaveClass(
                'whitespace-nowrap',
            );
        });
    });

    it('offers « Relancer la recherche » on every row with an id, pending included, and on none without', () => {
        render(
            <CoursesIndex
                courses={[pending, failed, notFound, withoutRow]}
                lookupPending
            />,
        );

        const relaunchNames = [
            BETHPAGE,
            PAYNES,
            'CALA NOVA / White',
            'PAYNES VALLEY / White',
        ].map((label) => {
            touch(label);

            return within(row(label))
                .queryAllByRole('button', { name: /^Relancer la recherche/ })
                .map((button) => button.getAttribute('aria-label'));
        });

        expect(relaunchNames).toEqual([
            ['Relancer la recherche pour BETHPAGE BLACK / Red'],
            ['Relancer la recherche pour PAYNES VALLEY / Blue'],
            ['Relancer la recherche pour CALA NOVA / White'],
            [],
        ]);
        expect(saveButton('PAYNES VALLEY / White')).toBeInTheDocument();
    });

    /**
     * Renders BETHPAGE BLACK / Red proposed and PAYNES VALLEY / Blue failed,
     * opens the row `label`, then clicks its button named `name`; the visit
     * starts and never ends.
     */
    async function clickWhileSending(
        label: string,
        name: string,
    ): Promise<void> {
        post.mockImplementation((_url, _data, options) => {
            (options as VisitOptions).onStart?.({});
        });

        render(
            <CoursesIndex courses={[proposed, failed]} lookupPending={false} />,
        );
        touch(label);

        await userEvent.click(screen.getByRole('button', { name }));
    }

    it('posts « Confirmer » on its Wayfinder action, « Confirmation de la rating… » on its row, its send buttons disabled', async () => {
        await clickWhileSending(
            BETHPAGE,
            'Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red',
        );

        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toEqual({
            url: `/courses/ratings/${BETHPAGE_ID}/confirmation`,
            method: 'post',
        });
        expect((post.mock.calls[0][2] as VisitOptions).preserveScroll).toBe(
            true,
        );

        const sent = row('BETHPAGE BLACK / Red');

        expect(within(sent).getByRole('status').textContent).toBe(
            'Confirmation de la rating…',
        );
        expect(sendButtons(BETHPAGE)).toHaveLength(3);
        for (const button of sendButtons(BETHPAGE)) {
            expect(button).toBeDisabled();
        }
        // The one that opens the row stays active.
        expect(toggle(BETHPAGE)).toBeEnabled();

        act(() => (post.mock.calls[0][2] as VisitOptions).onFinish?.({}));
        expect(within(sent).getByRole('status')).toBeEmptyDOMElement();
        expect(
            within(sent).getByRole('button', { name: 'Enregistrer' }),
        ).toBeEnabled();
    });

    it('shows « Relance de la recherche… » while relaunching', async () => {
        await clickWhileSending(
            PAYNES,
            'Relancer la recherche pour PAYNES VALLEY / Blue',
        );

        expect(post.mock.calls[0][0]).toEqual({
            url: `/courses/ratings/${PAYNES_ID}/lookup`,
            method: 'post',
        });

        const line = row('PAYNES VALLEY / Blue');

        expect(within(line).getByRole('status').textContent).toBe(
            'Relance de la recherche…',
        );
        expect(
            within(line).getByRole('button', {
                name: 'Relancer la recherche pour PAYNES VALLEY / Blue',
            }),
        ).toBeDisabled();
    });

    it('reloads the courses and lookupPending every 2 s while a lookup runs, and stops once none runs', async () => {
        vi.useFakeTimers();

        const { rerender } = render(
            <CoursesIndex courses={[pending]} lookupPending />,
        );
        touch(BETHPAGE);

        await expectReloadsEvery2s(reload, ['courses', 'lookupPending']);

        // The reload brings the outcome of the lookup: the open row shows the
        // proposal without any action, and the poll stops.
        rerender(<CoursesIndex courses={[proposed]} lookupPending={false} />);

        const line = row('BETHPAGE BLACK / Red');

        expect(within(line).getByTestId('course-status').textContent).toBe(
            'Proposition à confirmer',
        );
        expect(
            within(line).getByText('Tee Red, lu sur la carte SGT'),
        ).toBeInTheDocument();
        await advancePoll(10_000);
        expect(reload).toHaveBeenCalledTimes(2);
    });

    it('does not reload when no lookup runs', async () => {
        vi.useFakeTimers();

        render(<CoursesIndex courses={[confirmed]} lookupPending={false} />);

        await advancePoll(10_000);
        expect(reload).not.toHaveBeenCalled();
    });

    it('keeps a field being typed when a reload keeps 71,4 / 144', async () => {
        const relaunched: CourseWithLookup = {
            ...confirmed,
            status: 'pending',
            label: 'Recherche en cours',
        };
        const { rerender } = render(
            <CoursesIndex courses={[relaunched]} lookupPending />,
        );
        touch(PAYNES);

        await userEvent.clear(slope(PAYNES));
        await userEvent.type(slope(PAYNES), '150');

        rerender(
            <CoursesIndex
                courses={[
                    {
                        ...relaunched,
                        status: 'proposed',
                        label: 'Proposition à confirmer',
                    },
                ]}
                lookupPending={false}
            />,
        );

        expect(slope(PAYNES)).toHaveValue('150');
    });

    it('keeps the row open, « 71 » typed in « Rating », when the lookup finds a proposal', async () => {
        const update = show([pending]);
        touch(BETHPAGE);
        await userEvent.type(rating(BETHPAGE), '71');

        update([proposed]);

        expect(openRows()).toEqual(['BETHPAGE BLACK · Red']);
        expect(
            screen.getByText('Tee Red, lu sur la carte SGT'),
        ).toBeInTheDocument();
        expect(rating(BETHPAGE)).toHaveValue('71');
    });

    // Spec visual-theme « Contenu révélé », « Textes d'un résultat affichés
    // d'un coup », « Contenu présent à l'ouverture de la page ». The detail of
    // a row enters as one block when it opens; what a lookup brings to a row
    // already open enters for itself.
    // Mutations: the change looked for in SgtOutcome, mounted with the result
    // only → it sees none, the outcomes go red; `reveal` set without condition
    // on the outcome → the rows opened with an outcome go red; `reveal`
    // dropped from the detail → the same rows go red; `reveal` on the note →
    // « SGT injoignable » goes red.
    describe('entrance of the outcome', () => {
        /** The same row while its lookup runs, without SGT course. */
        const searching = ({ courseName, tees, id, par }: CourseWithLookup) =>
            course(courseName, tees, {
                id,
                par,
                status: 'pending',
                label: 'Recherche en cours',
            });
        /** The element that enters and holds `content`, or null. */
        const entering = (content: HTMLElement) =>
            content.closest<HTMLElement>('.reveal');
        /** The detail of an open row, which its button controls. */
        const detail = (label: string) =>
            document.getElementById(
                toggle(label).getAttribute('aria-controls') as string,
            );

        it('reveals the SGT course and its proposal in an open row, and leaves nothing open once confirmed', () => {
            const update = show([pending]);
            touch(BETHPAGE);

            update([proposed]);

            const sgtCourse = entering(
                screen.getByText('SGT : Bethpage Black'),
            );
            const proposal = entering(screen.getByTestId('course-proposal'));
            expect(sgtCourse).not.toBeNull();
            expect(proposal).not.toBeNull();
            expect(sgtCourse).not.toBe(detail(BETHPAGE));
            expect(proposal).not.toBe(detail(BETHPAGE));
            expect(sgtCourse).not.toContainElement(proposal);
            expect(proposal).not.toContainElement(sgtCourse);

            update([
                {
                    ...proposed,
                    status: 'confirmed',
                    label: 'Confirmé',
                    ratingT: 714,
                    slope: 144,
                    source: 'sgt',
                    proposal: null,
                },
            ]);

            expect(groupRows('Confirmés')).toEqual([BETHPAGE]);
            expect(openRows()).toEqual([]);
            expect(screen.queryByText('SGT : Bethpage Black')).toBeNull();
            expect(row(BETHPAGE).querySelector('.reveal')).toBeNull();
        });

        it('reveals the detail as one block when the row of a proposal opens', () => {
            render(page([proposed]));
            touch(BETHPAGE);

            expect(detail(BETHPAGE)).toHaveClass('reveal');
            expect(entering(screen.getByText('SGT : Bethpage Black'))).toBe(
                detail(BETHPAGE),
            );
            expect(entering(screen.getByTestId('course-proposal'))).toBe(
                detail(BETHPAGE),
            );
            expect(entering(rating(BETHPAGE))).toBe(detail(BETHPAGE));
        });

        it.each([
            {
                outcome: chooseTee,
                label: GOLD,
                list: 'Tees lus pour BETHPAGE BLACK / Gold',
            },
            {
                outcome: chooseCourse,
                label: SANCTUARY,
                list: 'Parcours SGT possibles pour SANCTUARY COVE / Blue',
            },
        ])(
            'reveals the list « $list » when the lookup ends, not when the row opens with it',
            ({ outcome, label, list }) => {
                const { rerender, unmount } = render(
                    page([searching(outcome)]),
                );
                touch(label);
                expect(screen.queryByRole('list', { name: list })).toBeNull();

                rerender(page([outcome]));
                expect(screen.getByRole('list', { name: list })).toHaveClass(
                    'reveal',
                );
                unmount();

                render(page([outcome]));
                touch(label);
                expect(
                    screen.getByRole('list', { name: list }),
                ).not.toHaveClass('reveal');
            },
        );

        it('shows « SGT injoignable » at once when the lookup fails', () => {
            const update = show([searching(failed)]);

            update([failed]);

            expect(entering(screen.getByText('SGT injoignable'))).toBeNull();
        });
    });
});

// Spec course-ratings « Ouverture de la ligne d'un parcours », « Focus d'une
// ligne refermée », « Barre de slope » (design D4 to D6).
// Mutations:
// - the open row known by its course alone, without its group → a confirmed
//   course stays open in « Confirmés »: the confirmation test goes red;
// - the title focused whatever holds the focus → the typing test goes red;
// - the open row not forgotten once its course has left the group → it opens
//   by itself when it comes back: the last opening test goes red;
// - `useEntered` called in each row → the bar of PAYNES VALLEY starts at
//   scaleX(0) in « Confirmés »: its test goes red;
// - `entered` always true → the bars at arrival go red.
describe('Courses page, opening a row', () => {
    beforeEach(holdWrites);

    it('opens one row at a time, none when the page opens, each with its own fields', () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        expect(openRows()).toEqual([]);
        expect(toggle(BETHPAGE)).toHaveAttribute('aria-expanded', 'false');

        touch(BETHPAGE);
        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expect(rating(BETHPAGE)).toHaveValue('71,4');
        expect(slope(BETHPAGE)).toHaveValue('144');

        touch(PAYNES);
        expect(openRows()).toEqual([PAYNES_ROW]);
        expect(rating(PAYNES)).toHaveValue('');
        expect(slope(PAYNES)).toHaveValue('');
        expect(screen.queryByLabelText(`Rating de ${BETHPAGE}`)).toBeNull();
    });

    it('opens on Enter, and drops what was typed when closed', async () => {
        render(<CoursesIndex courses={courses} lookupPending={false} />);

        toggle(BETHPAGE).focus();
        await userEvent.keyboard('{Enter}');
        expect(toggle(BETHPAGE)).toHaveAttribute('aria-expanded', 'true');

        await fill(slope(BETHPAGE), '150');
        touch(BETHPAGE);
        expect(openRows()).toEqual([]);

        touch(BETHPAGE);
        expect(slope(BETHPAGE)).toHaveValue('144');
    });

    it('moves a confirmed proposal to « Confirmés », closed, and focuses « Parcours » without scrolling', async () => {
        const update = show([paynesProposed, bethpage]);
        const focus = vi.spyOn(title(), 'focus');
        touch(PAYNES);

        await press(CONFIRM_PAYNES);
        expect(title()).not.toHaveFocus();
        await answer('success', 'Rating confirmée.', () =>
            update([bethpage, paynesConfirmed]),
        );

        expect(groupRows('À régler')).toBeNull();
        expect(groupRows('Confirmés')).toEqual([BETHPAGE, PAYNES]);
        expect(openRows()).toEqual([]);
        expect(title()).toHaveFocus();
        expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it('leaves « 70 » and the focus in « Rating » of BETHPAGE BLACK when the confirmation of PAYNES VALLEY arrives', async () => {
        const update = show([paynesProposed, bethpage]);
        touch(PAYNES);
        await press(CONFIRM_PAYNES);
        await userEvent.click(toggle(BETHPAGE));
        await fill(rating(BETHPAGE), '70');

        await answer('success', 'Rating confirmée.', () =>
            update([bethpage, paynesConfirmed]),
        );

        expect(groupRows('Confirmés')).toEqual([BETHPAGE, PAYNES]);
        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expect(rating(BETHPAGE)).toHaveValue('70');
        expect(rating(BETHPAGE)).toHaveFocus();
    });

    it('keeps the row open after a correction, on the slope 130 and « Rating 70,0 »', async () => {
        const update = show([bethpage]);
        touch(BETHPAGE);
        await fill(rating(BETHPAGE), '70,0');
        await fill(slope(BETHPAGE), '130');

        await userEvent.click(saveButton(BETHPAGE));
        await answer('success', 'Rating enregistrée.', () =>
            update([{ ...bethpage, ratingT: 700, slope: 130 }]),
        );

        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expect(within(row(BETHPAGE)).getByText('130')).toBeInTheDocument();
        expect(meta(BETHPAGE)).toBe('Rating 70,0 · Par 71 · 3 rounds');
        expect(rating(BETHPAGE)).toHaveValue('70,0');
        expect(title()).not.toHaveFocus();
    });

    it('keeps the row and its field when the page reloads every 2 s', () => {
        const searching: CourseWithLookup = { ...failed, status: 'pending' };
        const update = show([bethpage, searching]);
        touch(BETHPAGE);
        fireEvent.change(rating(BETHPAGE), { target: { value: '70' } });

        update([{ ...bethpage }, { ...searching }]);
        update([{ ...bethpage }, failed]);

        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expect(rating(BETHPAGE)).toHaveValue('70');
    });

    it('does not open by itself a row whose course left the group and came back', () => {
        const update = show([bethpage]);
        touch(BETHPAGE);

        update([proposed]);
        expect(openRows()).toEqual([]);

        update([bethpage]);
        expect(openRows()).toEqual([]);
    });

    describe('bars', () => {
        /** The scale of each bar, in the order of the page. */
        const bars = () =>
            Array.from(
                document.querySelectorAll<HTMLElement>('[data-part="fill"]'),
            ).map((bar) => bar.style.transform);

        it('grow from the left when the page opens', () => {
            render(page([bethpage, paynesConfirmed]));

            expect(bars()).toEqual(['scaleX(0)', 'scaleX(0)']);

            nextFrame();
            nextFrame();
            expect(bars()).toEqual(['scaleX(1)', 'scaleX(1)']);
        });

        it('are whole from the first image under reduced motion', () => {
            reduceMotion();
            render(page([bethpage, paynesConfirmed]));

            expect(bars()).toEqual(['scaleX(1)', 'scaleX(1)']);
        });

        it('are whole at once in a row that joins « Confirmés » later', () => {
            const update = show([paynesProposed, bethpage]);
            nextFrame();
            nextFrame();

            update([bethpage, paynesConfirmed]);

            expect(groupRows('Confirmés')).toEqual([BETHPAGE, PAYNES]);
            expect(bars()).toEqual(['scaleX(1)', 'scaleX(1)']);
        });
    });
});

// Spec course-ratings « Ligne en attente de réponse », « Parcours modifié
// ailleurs pendant une saisie », « Une écriture à la fois » and
// loading-feedback, the three « Attente… » of the page (design D4).
// Mutations:
// - the detail unmounted when another row opens during the write → the tests
//   of a refusal after another row opened go red;
// - `held` replaced by the last write → the test of PAYNES VALLEY saved after
//   a refusal goes red;
// - a waiting row closed when touched → its test goes red;
// - `writing` read by its own row only → the four « one write at a time »
//   tests go red;
// - every onSuccess taken for a success, the toast not read → the refused
//   confirmation (CourseAction) and the refused removal of a proposed course
//   (ManualRatingForm) go red;
// - every toast taken for a refusal → the correction accepted after another
//   row opened goes red.
describe('Courses page, writes', () => {
    beforeEach(holdWrites);

    /** Opens BETHPAGE BLACK, types the slope 160 and sends it. */
    async function send160(): Promise<void> {
        await userEvent.click(toggle(BETHPAGE));
        await fill(slope(BETHPAGE), '160');
        await userEvent.click(saveButton(BETHPAGE));
    }

    function expectRefused160(): void {
        expect(slope(BETHPAGE)).toHaveValue('160');
        expect(within(row(BETHPAGE)).getByRole('alert').textContent).toBe(
            'Slope entre 55 et 155',
        );
    }

    it('keeps both rows open when a refusal arrives after another row opened', async () => {
        render(page([paynesProposed, bethpage]));
        await send160();
        await userEvent.click(toggle(PAYNES));
        expect(openRows()).toEqual([PAYNES_ROW, BETHPAGE_ROW]);

        refuseSlope();

        expect(openRows()).toEqual([PAYNES_ROW, BETHPAGE_ROW]);
        expectRefused160();
    });

    it('stays open when touched while it waits, then shows the refusal', async () => {
        render(page([bethpage]));
        await send160();

        await userEvent.click(toggle(BETHPAGE));
        expect(openRows()).toEqual([BETHPAGE_ROW]);

        refuseSlope();

        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expectRefused160();
    });

    it('closes when touched after the refusal, and opens again on 71,4 and 144 without message', async () => {
        render(page([bethpage]));
        await send160();
        refuseSlope();

        await userEvent.click(toggle(BETHPAGE));
        expect(openRows()).toEqual([]);

        await userEvent.click(toggle(BETHPAGE));
        expect(rating(BETHPAGE)).toHaveValue('71,4');
        expect(slope(BETHPAGE)).toHaveValue('144');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('keeps « 160 » and its message while PAYNES VALLEY is saved', async () => {
        const update = show([paynesProposed, bethpage]);
        await send160();
        refuseSlope();
        await userEvent.click(toggle(PAYNES));
        await fill(rating(PAYNES), '72,0');
        await fill(slope(PAYNES), '130');

        await userEvent.click(saveButton(PAYNES));
        await answer('success', 'Rating enregistrée.', () =>
            update([bethpage, paynesConfirmed]),
        );

        expect(groupRows('Confirmés')).toEqual([BETHPAGE, PAYNES]);
        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expectRefused160();
    });

    it('closes once its correction is accepted, when PAYNES VALLEY was opened meanwhile', async () => {
        const update = show([paynesProposed, bethpage]);
        await userEvent.click(toggle(BETHPAGE));
        await fill(rating(BETHPAGE), '70,0');
        await fill(slope(BETHPAGE), '130');
        await userEvent.click(saveButton(BETHPAGE));
        await userEvent.click(toggle(PAYNES));

        await answer('success', 'Rating enregistrée.', () =>
            update([paynesProposed, { ...bethpage, ratingT: 700, slope: 130 }]),
        );

        expect(openRows()).toEqual([PAYNES_ROW]);
        expect(meta(BETHPAGE)).toBe('Rating 70,0 · Par 71 · 3 rounds');
    });

    it('keeps the row and its fields when the server never answers', async () => {
        render(page([paynesProposed, bethpage]));
        await userEvent.click(toggle(BETHPAGE));
        await fill(rating(BETHPAGE), '70,0');
        await fill(slope(BETHPAGE), '130');
        await userEvent.click(saveButton(BETHPAGE));
        await userEvent.click(toggle(PAYNES));

        act(() => visit.onFinish?.({}));

        expect(openRows()).toEqual([PAYNES_ROW, BETHPAGE_ROW]);
        expect(rating(BETHPAGE)).toHaveValue('70,0');
        expect(slope(BETHPAGE)).toHaveValue('130');
        expect(saveButton(BETHPAGE)).toBeEnabled();
    });

    it('keeps both rows and « 70 » when « Aucune proposition à confirmer » refuses the confirmation', async () => {
        const update = show([paynesProposed, bethpage]);
        await userEvent.click(toggle(PAYNES));
        await fill(rating(PAYNES), '70');
        await press(CONFIRM_PAYNES);
        await userEvent.click(toggle(BETHPAGE));

        // Its lookup was relaunched from another phone.
        await answer('error', 'Aucune proposition à confirmer', () =>
            update([
                {
                    ...paynesProposed,
                    status: 'pending',
                    label: 'Recherche en cours',
                    proposal: null,
                },
                bethpage,
            ]),
        );

        expect(openRows()).toEqual([PAYNES_ROW, BETHPAGE_ROW]);
        expect(rating(PAYNES)).toHaveValue('70');
        for (const button of [
            ...sendButtons(PAYNES),
            ...sendButtons(BETHPAGE),
        ]) {
            expect(button).toBeEnabled();
        }
    });

    it('closes in « À régler » when « Parcours déjà sans rating » refuses the removal of a confirmed course', async () => {
        const update = show([bethpage]);
        await userEvent.click(toggle(BETHPAGE));
        await press(REMOVE_BETHPAGE);

        await answer('error', 'Parcours déjà sans rating', () =>
            update([
                {
                    ...bethpage,
                    status: 'manual',
                    label: 'Saisie manuelle',
                    ratingT: null,
                    slope: null,
                },
            ]),
        );

        expect(groupRows('À régler')).toEqual([BETHPAGE]);
        expect(openRows()).toEqual([]);
        expect(meta(BETHPAGE)).toBe('Sans rating · Par 71 · 3 rounds');
        expect(title()).toHaveFocus();
    });

    it('stays open on empty fields when the same refusal keeps the course in « À régler »', async () => {
        const update = show([
            { ...proposed, ratingT: 714, slope: 144 },
            paynesProposed,
        ]);
        await userEvent.click(toggle(BETHPAGE));
        await press(REMOVE_BETHPAGE);
        await userEvent.click(toggle(PAYNES));

        await answer('error', 'Parcours déjà sans rating', () =>
            update([proposed, paynesProposed]),
        );

        expect(openRows()).toEqual([BETHPAGE_ROW, PAYNES_ROW]);
        expect(rating(BETHPAGE)).toHaveValue('');
        expect(slope(BETHPAGE)).toHaveValue('');
    });

    it('starts again from 70,0 and 130, corrected elsewhere, when 160 is refused', async () => {
        const update = show([bethpage]);
        await send160();

        refuseSlope(() => update([{ ...bethpage, ratingT: 700, slope: 130 }]));

        expect(openRows()).toEqual([BETHPAGE_ROW]);
        expect(within(row(BETHPAGE)).getByText('130')).toBeInTheDocument();
        expect(rating(BETHPAGE)).toHaveValue('70,0');
        expect(slope(BETHPAGE)).toHaveValue('130');
    });

    it.each([
        {
            write: 'a save',
            sender: BETHPAGE,
            button: 'Enregistrer',
            wait: 'Enregistrement de la rating…',
            other: PAYNES,
            sends: 3,
        },
        {
            write: 'a removal',
            sender: BETHPAGE,
            button: REMOVE_BETHPAGE,
            wait: 'Retrait de la rating…',
            other: GOLD,
            sends: 7,
        },
        {
            write: 'a confirmation',
            sender: PAYNES,
            button: CONFIRM_PAYNES,
            wait: 'Confirmation de la rating…',
            other: SANCTUARY,
            sends: 4,
        },
        {
            write: 'a relaunch',
            sender: PAYNES,
            button: 'Relancer la recherche pour PAYNES VALLEY / Blue',
            wait: 'Relance de la recherche…',
            other: BETHPAGE,
            sends: 3,
        },
    ])(
        'lets $other open and fill during $write, but sends nothing until the answer',
        async ({ sender, button, wait, other, sends }) => {
            render(page([bethpage, chooseTee, paynesProposed, chooseCourse]));
            await userEvent.click(toggle(sender));
            await press(button);

            await userEvent.click(toggle(other));
            await fill(rating(other), '72,0');
            await fill(slope(other), '130');
            await userEvent.keyboard('{Enter}');

            expect(
                put.mock.calls.length +
                    post.mock.calls.length +
                    remove.mock.calls.length,
            ).toBe(1);
            expect(sendButtons(other)).toHaveLength(sends);
            for (const send of [
                ...sendButtons(sender),
                ...sendButtons(other),
            ]) {
                expect(send).toBeDisabled();
            }
            expect(toggle(other)).toBeEnabled();
            expect(waitOf(sender)).toBe(wait);
            expect(waitOf(other)).toBe('');

            act(() => visit.onFinish?.({}));

            for (const send of [
                ...sendButtons(sender),
                ...sendButtons(other),
            ]) {
                expect(send).toBeEnabled();
            }
            expect(waitOf(sender)).toBe('');
            expect(rating(other)).toHaveValue('72,0');
            expect(slope(other)).toHaveValue('130');
        },
    );
});

const CALA = 'CALA NOVA / White';

/** COURSE 01 to COURSE 23, White: the higher the number, the harder and the longer ago. */
const numbered = Array.from({ length: 23 }, (_, index) =>
    course(`COURSE ${String(index + 1).padStart(2, '0')}`, 'White', {
        status: 'confirmed',
        label: 'Confirmé',
        ratingT: 700,
        slope: 105 + index,
        lastPlayedOn: `2026-03-${String(28 - index).padStart(2, '0')}`,
    }),
);

const paynesLatest: CourseWithLookup = {
    ...paynesConfirmed,
    lastPlayedOn: '2026-12-20',
};

/**
 * 25 confirmed courses, by name as the server sends them. « Difficulté » gives
 * BETHPAGE BLACK (144), PAYNES VALLEY (130), then COURSE 23 (127) to 01 (105).
 */
const twentyFive = [bethpage, ...numbered, paynesLatest];

/** The rows « COURSE 05 / White » of these numbers. */
const rowsOf = (...numbers: string[]) =>
    numbers.map((number) => `COURSE ${number} / White`);

const search = () => screen.getByLabelText('Chercher un parcours');
const pager = () =>
    screen.queryByRole('navigation', { name: 'Pages des parcours confirmés' });
/** « 1–10 sur 25 », null without pages. */
const range = () => pager()?.textContent ?? null;
const NEXT = 'Page suivante';
const PREVIOUS = 'Page précédente';
const sortBy = (name: string) =>
    userEvent.click(screen.getByRole('radio', { name }));
const confirmedTitle = () =>
    screen.getByRole('heading', { level: 2, name: 'Confirmés' });

/** What the page says of the search, the waits of the rows left out. */
const found = () =>
    screen
        .getAllByRole('status')
        .filter((status) => status.closest('li') === null)
        .map((status) => status.textContent);

/** jsdom has no scrollIntoView. */
function stubScrollIntoView() {
    const scrollIntoView = vi.fn();

    Element.prototype.scrollIntoView = scrollIntoView;

    return scrollIntoView;
}

/** Opens a row, types its slope and sends it. */
async function sendSlope(label: string, value: string): Promise<void> {
    await userEvent.click(toggle(label));
    await fill(slope(label), value);
    await userEvent.click(saveButton(label));
}

// Spec course-ratings « Tri des parcours confirmés », « Recherche dans la page
// Parcours », « Pagination des parcours confirmés », « Slope moyen des
// parcours » and « Une écriture à la fois » (design D8 and D9).
// Mutations:
// - the average taken on the courses found → « 144 » in place of « 132 »;
// - the page not back to 1 after the search, or after the sort → « back to the
//   first page » goes red;
// - « À régler » cut in pages → its test of 11 courses goes red;
// - `held` not emptied by the search, by the sort, or by the pages → the test
//   of that gesture goes red;
// - the focus left on the arrow → the test of « Confirmés » goes red;
// - the sort applied to both groups → « À régler » in name order goes red;
// - the number of a group taken before the filter → the count test goes red;
// - the date written in both groups → the « Récents » test goes red.
describe('Courses page, search, sort and pages', () => {
    let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

    beforeEach(() => {
        holdWrites();
        scrollIntoView = stubScrollIntoView();
    });

    it('opens on « Difficulté », the hardest first', () => {
        render(page(twentyFive));

        expect(
            screen
                .getAllByRole('radio')
                .map((radio) => radio.closest('label')?.textContent),
        ).toEqual(['Difficulté', 'Récents', 'Nom']);
        expect(screen.getByRole('radio', { name: 'Difficulté' })).toBeChecked();
        expect(groupRows('Confirmés')).toEqual([
            BETHPAGE,
            PAYNES,
            ...rowsOf('23', '22', '21', '20', '19', '18', '17', '16'),
        ]);
    });

    it('puts the latest round first under « Récents », with « 17.10.2026 » in place of « 3 rounds »', async () => {
        render(page([notFound, ...twentyFive]));

        await sortBy('Récents');

        expect(groupRows('Confirmés')).toEqual([
            PAYNES,
            BETHPAGE,
            ...rowsOf('01', '02', '03', '04', '05', '06', '07', '08'),
        ]);
        expect(meta(BETHPAGE)).toBe('Rating 71,4 · Par 71 · 17.10.2026');
        expect(meta(CALA)).toBe('Sans rating · Par 72 · 1 round');

        await sortBy('Difficulté');
        expect(meta(BETHPAGE)).toBe('Rating 71,4 · Par 71 · 3 rounds');
    });

    it('brings rows of another page under « Nom », their bars whole from the first image', async () => {
        render(page(twentyFive));
        nextFrame();
        nextFrame();

        await sortBy('Nom');

        expect(groupRows('Confirmés')).toEqual([
            BETHPAGE,
            ...rowsOf('01', '02', '03', '04', '05', '06', '07', '08', '09'),
        ]);
        expect(
            [
                ...document.querySelectorAll<HTMLElement>('[data-part="fill"]'),
            ].map((bar) => bar.style.transform),
        ).toEqual(Array.from({ length: 10 }, () => 'scaleX(1)'));
    });

    it('goes from « 1–10 sur 25 » to « 21–25 sur 25 », each end without its arrow', async () => {
        render(page(twentyFive));

        expect(range()).toBe('1–10 sur 25');
        expect(screen.getByRole('button', { name: PREVIOUS })).toBeDisabled();
        for (const name of [PREVIOUS, NEXT]) {
            expect(screen.getByRole('button', { name })).toHaveClass('size-11');
        }

        await press(NEXT);
        expect(range()).toBe('11–20 sur 25');
        expect(screen.getByRole('button', { name: PREVIOUS })).toBeEnabled();

        await press(NEXT);
        expect(range()).toBe('21–25 sur 25');
        expect(groupRows('Confirmés')).toEqual(
            rowsOf('05', '04', '03', '02', '01'),
        );
        expect(confirmedTitle().parentElement?.textContent).toBe('Confirmés25');
        expect(screen.getByRole('button', { name: NEXT })).toBeDisabled();
    });

    it('has no pages for 10 courses', () => {
        render(page(numbered.slice(0, 10)));

        expect(groupRows('Confirmés')).toHaveLength(10);
        expect(pager()).toBeNull();
    });

    it('never cuts « À régler » in pages', () => {
        render(
            page(
                Array.from({ length: 11 }, (_, index) =>
                    course(`COURSE ${index + 1}`, 'White'),
                ),
            ),
        );

        expect(groupRows('À régler')).toHaveLength(11);
        expect(pager()).toBeNull();
    });

    it('gives the focus to « Confirmés », brought to the top at once, when the page turns', async () => {
        render(page(twentyFive));
        const focus = vi.spyOn(confirmedTitle(), 'focus');

        await press(NEXT);

        expect(confirmedTitle()).toHaveFocus();
        expect(focus).toHaveBeenCalledWith({ preventScroll: true });
        expect(scrollIntoView.mock.contexts).toEqual([confirmedTitle()]);
        expect(scrollIntoView).toHaveBeenCalledWith({
            block: 'start',
            behavior: 'instant',
        });
    });

    it.each([
        {
            gesture: 'a key typed',
            act: () => userEvent.type(search(), 'w'),
            shown: '1–10 sur 23',
        },
        {
            gesture: 'a sort',
            act: () => sortBy('Nom'),
            shown: '1–10 sur 25',
        },
    ])(
        'comes back to the first page after $gesture',
        async ({ act: play, shown }) => {
            render(page(twentyFive));
            await press(NEXT);
            await press(NEXT);

            await play();

            expect(range()).toBe(shown);
        },
    );

    it.each([
        { gesture: 'a key typed', act: () => userEvent.type(search(), 'a') },
        { gesture: 'a sort', act: () => sortBy('Nom') },
        { gesture: 'a page turned', act: () => press(NEXT) },
    ])(
        'closes the open row and the refused one after $gesture',
        async ({ act: play }) => {
            render(page(twentyFive));
            await sendSlope(BETHPAGE, '160');
            refuseSlope();
            await userEvent.click(toggle(PAYNES));
            expect(openRows()).toEqual([BETHPAGE_ROW, PAYNES_ROW]);

            await play();

            expect(openRows()).toEqual([]);
        },
    );

    it('keeps the search, the sort and the page when the page reloads', async () => {
        const update = show(twentyFive);
        await sortBy('Nom');
        await userEvent.type(search(), 'white');
        await press(NEXT);

        update(twentyFive.map((known) => ({ ...known })));

        expect(search()).toHaveValue('white');
        expect(range()).toBe('11–20 sur 23');
        expect(groupRows('Confirmés')?.[0]).toBe('COURSE 11 / White');
    });

    it('filters both groups and their numbers, says how many are found, and sends nothing', async () => {
        const visited = vi.spyOn(router, 'visit').mockImplementation(() => {});
        render(page([bethpage, notFound, paynesConfirmed, chooseCourse]));
        expect(found()).toEqual(['']);

        await userEvent.type(search(), 'blue');

        expect(groupRows('À régler')).toEqual([SANCTUARY]);
        expect(groupRows('Confirmés')).toEqual([PAYNES]);
        expect(
            screen.getByRole('heading', { level: 2, name: 'À régler' })
                .parentElement?.textContent,
        ).toBe('À régler1');
        expect(confirmedTitle().parentElement?.textContent).toBe('Confirmés1');
        expect(found()).toEqual(['2 parcours trouvés']);

        await userEvent.type(search(), ' pay');

        expect(groupRows('À régler')).toBeNull();
        expect(found()).toEqual(['1 parcours trouvé']);
        for (const request of [visited, put, post, remove, reload]) {
            expect(request).not.toHaveBeenCalled();
        }
    });

    it('shows « Aucun parcours pour « zzz ». » alone, then every course once cleared, the focus in the field', async () => {
        render(page([notFound, ...twentyFive]));
        expect(
            screen.queryByRole('button', { name: 'Effacer la recherche' }),
        ).toBeNull();

        await userEvent.type(search(), 'zzz');

        expect(found()).toEqual(['Aucun parcours pour « zzz ».']);
        // Read on the page too, not only announced.
        expect(
            screen.getByText('Aucun parcours pour « zzz ».'),
        ).not.toHaveClass('sr-only');
        expect(groupRows('À régler')).toBeNull();
        expect(groupRows('Confirmés')).toBeNull();
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(pager()).toBeNull();

        await press('Effacer la recherche');

        expect(search()).toHaveValue('');
        expect(search()).toHaveFocus();
        expect(found()).toEqual(['']);
        expect(groupRows('À régler')).toEqual([CALA]);
        expect(range()).toBe('1–10 sur 25');
    });

    it('leaves the average slope at « 132 » when the search keeps 144 alone', async () => {
        render(
            page([
                bethpage,
                { ...numbered[0], slope: 120 },
                { ...paynesConfirmed, slope: 131 },
            ]),
        );

        await userEvent.type(search(), 'bethpage');

        expect(groupRows('Confirmés')).toEqual([BETHPAGE]);
        expect(screen.getByText('132')).toHaveClass('text-display-xl');
    });

    it('keeps « À régler » by name under the three sorts', async () => {
        const relaunched = { status: 'proposed', ratingT: 700 } as const;
        render(
            page([
                bethpage,
                course('CALA NOVA', 'White', {
                    ...relaunched,
                    slope: 110,
                    lastPlayedOn: '2026-01-04',
                }),
                course('SANCTUARY COVE', 'Blue', {
                    ...relaunched,
                    slope: 140,
                    lastPlayedOn: '2026-12-20',
                }),
            ]),
        );

        for (const sort of ['Difficulté', 'Récents', 'Nom']) {
            await sortBy(sort);
            expect(groupRows('À régler')).toEqual([CALA, SANCTUARY]);
        }
    });

    it('disables the search, the sorts and the arrows during a write, until the answer', async () => {
        render(page(twentyFive));
        await userEvent.type(search(), 'white');
        await press(NEXT);
        const controls = () => [
            search(),
            screen.getByRole('button', { name: 'Effacer la recherche' }),
            ...screen.getAllByRole('radio'),
            screen.getByRole('button', { name: PREVIOUS }),
            screen.getByRole('button', { name: NEXT }),
        ];

        await sendSlope('COURSE 13 / White', '160');

        expect(controls()).toHaveLength(7);
        for (const control of controls()) {
            expect(control).toBeDisabled();
        }

        refuseSlope();

        for (const control of controls()) {
            expect(control).toBeEnabled();
        }
    });

    it('has neither search, sort nor pages without course', () => {
        render(page([]));

        expect(screen.queryByLabelText('Chercher un parcours')).toBeNull();
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(pager()).toBeNull();
    });
});

// Spec course-ratings « Page affichée et parcours ouvert » and « Focus d'une
// ligne refermée » (design D4).
// Mutations:
// - the page only kept within the last one, without following the open row →
//   the corrected row leaves the page: every test of the correction goes red;
// - the page followed not written back to `page` → « 1–10 sur 25 » once the
//   row is closed: the two tests of the closed row and the arrow go red;
// - only a closed row looked at once answered → the relaunch test goes red;
// - a row of `held` left out of the page → the refused row test goes red;
// - the title focused each time a row closes → the last test goes red.
describe('Courses page, page of the open row', () => {
    beforeEach(() => {
        holdWrites();
        stubScrollIntoView();
    });

    /** Corrects a course of the first page to 100, the lowest slope of the 25. */
    async function correctTo100(
        label: string,
        update: (next: CourseWithLookup[]) => void,
    ): Promise<void> {
        await sendSlope(label, '100');
        await answer('success', 'Rating enregistrée.', () =>
            update(
                [notFound, ...twentyFive].map((known) =>
                    `${known.courseName} / ${known.tees}` === label
                        ? { ...known, slope: 100 }
                        : known,
                ),
            ),
        );
    }

    const LAST_PAGE = [...rowsOf('04', '03', '02', '01'), BETHPAGE];

    it('follows the open course corrected from 144 to 100, to « 21–25 sur 25 »', async () => {
        const update = show([notFound, ...twentyFive]);

        await correctTo100(BETHPAGE, update);

        expect(range()).toBe('21–25 sur 25');
        expect(groupRows('Confirmés')).toEqual(LAST_PAGE);
        expect(openRows()).toEqual([BETHPAGE_ROW]);
    });

    it.each([
        { gesture: 'its row closes', touched: BETHPAGE, open: [] },
        {
            gesture: 'a row of « À régler » opens',
            touched: CALA,
            open: ['CALA NOVA · White'],
        },
    ])('stays on « 21–25 sur 25 » when $gesture', async ({ touched, open }) => {
        const update = show([notFound, ...twentyFive]);
        await correctTo100(BETHPAGE, update);

        await userEvent.click(toggle(touched));

        expect(openRows()).toEqual(open);
        expect(range()).toBe('21–25 sur 25');
        expect(groupRows('Confirmés')).toEqual(LAST_PAGE);
    });

    it('goes to « 11–20 sur 25 » by « Page précédente »', async () => {
        const update = show([notFound, ...twentyFive]);
        await correctTo100(BETHPAGE, update);

        await press(PREVIOUS);

        expect(range()).toBe('11–20 sur 25');
        expect(openRows()).toEqual([]);
    });

    it('shows « 21–24 sur 24 » once its rating is removed', async () => {
        const update = show([notFound, ...twentyFive]);
        await correctTo100(BETHPAGE, update);

        await press(REMOVE_BETHPAGE);
        await answer('success', 'Rating retirée.', () =>
            update([
                {
                    ...bethpage,
                    status: 'manual',
                    label: 'Saisie manuelle',
                    ratingT: null,
                    slope: null,
                },
                notFound,
                ...numbered,
                paynesLatest,
            ]),
        );

        expect(range()).toBe('21–24 sur 24');
        expect(groupRows('À régler')).toEqual([BETHPAGE, CALA]);
        expect(openRows()).toEqual([]);
    });

    it('keeps the refused BETHPAGE BLACK above « 21–25 sur 25 » until it closes, then focuses « Parcours »', async () => {
        const update = show([notFound, ...twentyFive]);
        await sendSlope(BETHPAGE, '160');
        refuseSlope();

        await correctTo100(PAYNES, update);

        expect(range()).toBe('21–25 sur 25');
        expect(groupRows('Confirmés')).toEqual([
            BETHPAGE,
            ...rowsOf('04', '03', '02', '01'),
            PAYNES,
        ]);
        expect(openRows()).toEqual([BETHPAGE_ROW, PAYNES_ROW]);
        expect(slope(BETHPAGE)).toHaveValue('160');
        expect(within(row(BETHPAGE)).getByRole('alert').textContent).toBe(
            'Slope entre 55 et 155',
        );
        const focus = vi.spyOn(title(), 'focus');

        await userEvent.click(toggle(BETHPAGE));

        expect(groupRows('Confirmés')).toEqual([
            ...rowsOf('04', '03', '02', '01'),
            PAYNES,
        ]);
        expect(range()).toBe('21–25 sur 25');
        expect(title()).toHaveFocus();
        expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it('gives back the first 10 when the second page of 11 is emptied', async () => {
        const last = numbered[0];
        const others = numbered.slice(1, 11);
        const update = show([last, ...others]);
        await press(NEXT);
        expect(range()).toBe('11–11 sur 11');
        await userEvent.click(toggle('COURSE 01 / White'));

        await press('Retirer la rating de COURSE 01 / White');
        await answer('success', 'Rating retirée.', () =>
            update([
                { ...last, status: 'manual', ratingT: null, slope: null },
                ...others,
            ]),
        );

        expect(groupRows('Confirmés')).toEqual(
            rowsOf('11', '10', '09', '08', '07', '06', '05', '04', '03', '02'),
        );
        expect(pager()).toBeNull();
    });

    // The place of the SGT course goes with the relaunch, and the row with it.
    it('focuses « Parcours » when a relaunch takes its row out of the search', async () => {
        const update = show([proposed, notFound]);
        await userEvent.type(search(), 'farmingdale');
        await userEvent.click(toggle(BETHPAGE));

        await press('Relancer la recherche pour BETHPAGE BLACK / Red');
        await answer('success', 'Recherche relancée.', () =>
            update([pending, notFound]),
        );

        expect(groupRows('À régler')).toBeNull();
        expect(title()).toHaveFocus();
    });

    // Safari gives no focus to a touched button: `body` holds it then.
    it('leaves the focus alone when a closed row stays on the page', () => {
        render(page(twentyFive));

        touch(BETHPAGE);
        touch(BETHPAGE);

        expect(openRows()).toEqual([]);
        expect(title()).not.toHaveFocus();
    });
});
