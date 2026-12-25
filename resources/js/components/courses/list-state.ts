import { isConfirmed, matchesSearch, pageOf, sortCourses } from '@/lib/courses';
import type { CourseSort } from '@/lib/courses';
import type { WriteOutcome } from '@/lib/single-write';
import type { CourseWithLookup } from '@/pages/courses/index';

/**
 * Une ligne de la liste : un parcours dans son groupe. Un parcours qui change
 * de groupe donne une autre ligne, donc fermée. Le texte ne se découpe pas : la
 * page le reçoit de `listView` et le rend dans un geste.
 */
export type RowId = string;

/**
 * Le titre de la page ou « Confirmés » doit prendre le focus. Un objet neuf à
 * chaque demande : la page l'applique une fois, même deux fois de suite pour la
 * même destination.
 */
export type ListFocus = { on: 'title' | 'confirmed' };

/**
 * État de la liste des parcours (design D1 de unify-courses-list-state) :
 *
 * - `page` est toujours la page à l'écran ;
 * - `open` est la dernière ligne ouverte ;
 * - `held`, les lignes dont une écriture attend sa réponse ou n'a pas réussi :
 *   elles restent ouvertes, avec leur saisie ;
 * - `waiting`, celle dont l'écriture attend.
 */
export type ListState = {
    courses: readonly CourseWithLookup[];
    query: string;
    sort: CourseSort;
    page: number;
    open: RowId | null;
    held: readonly RowId[];
    waiting: RowId | null;
    focus: ListFocus | null;
};

export type ListGesture =
    | { type: 'receive'; courses: readonly CourseWithLookup[] }
    | { type: 'toggle'; row: RowId }
    | { type: 'search'; query: string }
    | { type: 'sort'; sort: CourseSort }
    | { type: 'turn'; page: number }
    | { type: 'send'; row: RowId }
    | { type: 'settle'; outcome: WriteOutcome['kind'] };

export type ListRow = { id: RowId; course: CourseWithLookup; open: boolean };

/** Les lignes à l'écran d'un groupe, et son nombre, toutes pages comprises. */
export type ListGroup = { count: number; rows: ListRow[] };

const rowOf = (course: CourseWithLookup): RowId =>
    `${isConfirmed(course) ? 'confirmed' : 'to-settle'}: ${course.courseName} / ${course.tees}`;

const isOpen = ({ open, held }: ListState, row: RowId) =>
    open === row || held.includes(row);

/** Les parcours trouvés, par groupe ; le tri ne vaut que pour « Confirmés ». */
function foundCourses({ courses, query, sort }: ListState) {
    const found = courses.filter((course) => matchesSearch(course, query));

    return {
        toSettle: found.filter((course) => !isConfirmed(course)),
        confirmed: sortCourses(found.filter(isConfirmed), sort),
    };
}

/**
 * Fin de tout geste qui change l'état. Une ligne dont le parcours n'est plus là
 * est oubliée : elle ne se rouvre pas seule s'il revient dans le groupe. La
 * page suit le parcours confirmé que `open` désigne ; sans lui, elle reste, au
 * plus la dernière. `waiting` n'est pas oubliée : l'issue doit encore savoir
 * quelle ligne sa réponse a refermée.
 */
function withinList(state: ListState): ListState {
    const known = new Set(state.courses.map(rowOf));
    const open =
        state.open !== null && known.has(state.open) ? state.open : null;
    const { confirmed } = foundCourses(state);
    const openIndex = confirmed.findIndex((course) => rowOf(course) === open);
    const lastPage = Math.max(1, pageOf(confirmed.length - 1));

    return {
        ...state,
        open,
        held: state.held.filter((row) => known.has(row)),
        page:
            openIndex === -1
                ? Math.min(state.page, lastPage)
                : pageOf(openIndex),
    };
}

/** Une recherche, un tri ou une page : toutes les lignes se referment. */
const closeAll = (state: ListState): ListState =>
    withinList({ ...state, open: null, held: [] });

/** Demande le titre si `isLost` : la ligne qui portait le focus l'a emporté. */
const focusTitleIf = (isLost: boolean, state: ListState): ListState =>
    isLost ? { ...state, focus: { on: 'title' } } : state;

/** La ligne à l'écran ; rien si elle a quitté son groupe, la recherche ou la page. */
function shownRow(state: ListState, id: RowId): ListRow | undefined {
    const { toSettle, confirmed } = listView(state);

    return [...toSettle.rows, ...confirmed.rows].find((row) => row.id === id);
}

function toggle(state: ListState, row: RowId): ListState {
    if (!isOpen(state, row)) {
        return withinList({ ...state, open: row });
    }

    if (state.waiting === row) {
        // Fermée pendant son attente, elle perdrait la saisie et le refus.
        return state;
    }

    const next = withinList({
        ...state,
        open: state.open === row ? null : state.open,
        held: state.held.filter((other) => other !== row),
    });

    return focusTitleIf(shownRow(next, row) === undefined, next);
}

/**
 * L'issue de l'écriture en cours, les parcours de sa réponse déjà reçus. Après
 * `left`, l'écran part : ses lignes ne bougent plus.
 */
function settle(state: ListState, outcome: WriteOutcome['kind']): ListState {
    const { waiting, held } = state;

    if (waiting === null || outcome === 'left') {
        return state;
    }

    const next = withinList({
        ...state,
        waiting: null,
        held:
            outcome === 'accepted'
                ? held.filter((row) => row !== waiting)
                : held,
    });

    return focusTitleIf(!shownRow(next, waiting)?.open, next);
}

/** La liste à l'ouverture de la page : « Difficulté », première page, tout fermé. */
export function openList(courses: readonly CourseWithLookup[]): ListState {
    return {
        courses,
        query: '',
        sort: 'difficulty',
        page: 1,
        open: null,
        held: [],
        waiting: null,
        focus: null,
    };
}

export function listReducer(state: ListState, gesture: ListGesture): ListState {
    switch (gesture.type) {
        case 'receive':
            return withinList({ ...state, courses: gesture.courses });
        case 'toggle':
            return toggle(state, gesture.row);
        case 'search':
            return closeAll({ ...state, query: gesture.query, page: 1 });
        case 'sort':
            return closeAll({ ...state, sort: gesture.sort, page: 1 });
        case 'turn':
            return closeAll({
                ...state,
                page: gesture.page,
                focus: { on: 'confirmed' },
            });
        case 'send':
            return withinList({
                ...state,
                waiting: gesture.row,
                held: [
                    ...state.held.filter((row) => row !== gesture.row),
                    gesture.row,
                ],
            });
        case 'settle':
            return settle(state, gesture.outcome);
    }
}

/**
 * Ce que la page dessine. Une ligne de `held` s'affiche à son rang en plus des
 * dix de la page, pour ne pas démonter un refus.
 */
export function listView(state: ListState): {
    toSettle: ListGroup;
    confirmed: ListGroup;
} {
    const { toSettle, confirmed } = foundCourses(state);
    const toRow = (course: CourseWithLookup): ListRow => {
        const id = rowOf(course);

        return { id, course, open: isOpen(state, id) };
    };

    return {
        toSettle: { count: toSettle.length, rows: toSettle.map(toRow) },
        confirmed: {
            count: confirmed.length,
            rows: confirmed
                .map(toRow)
                .filter(
                    ({ id }, index) =>
                        pageOf(index) === state.page || state.held.includes(id),
                ),
        },
    };
}
