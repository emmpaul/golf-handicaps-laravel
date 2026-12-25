import { Head, usePoll } from '@inertiajs/react';
import { useEffect, useId, useReducer, useRef } from 'react';
import type { ReactNode, Ref } from 'react';
import type { CourseWriteKind } from '@/components/courses/course-action';
import { CourseRow } from '@/components/courses/course-row';
import { CourseSearch } from '@/components/courses/course-search';
import { ListPager } from '@/components/courses/list-pager';
import {
    listReducer,
    listView,
    openList,
} from '@/components/courses/list-state';
import type { ListRow, RowId } from '@/components/courses/list-state';
import { ComputationLink } from '@/components/handicaps/computation-help';
import { PageTopRow } from '@/components/page-top-row';
import { SectionLabel } from '@/components/section-label';
import { SegmentedControl } from '@/components/segmented-control';
import { averageSlope } from '@/lib/courses';
import type { CourseSort } from '@/lib/courses';
import { useEntered } from '@/lib/motion';
import { useSingleWrite } from '@/lib/single-write';

/** Un parcours connu, tel que CourseOverview l'envoie (design D6). */
export type CourseOverview = {
    courseName: string;
    tees: string;
    par: number;
    ratingT: number | null;
    slope: number | null;
    /** Stroke index of each hole, holes 1 to 18, from the latest round on this course and tees. */
    strokeIndexes: number[];
};

/** Statut de la recherche d'une ligne de `course_ratings` (enum `CourseRatingStatus`). */
export type CourseRatingStatus =
    | 'pending'
    | 'proposed'
    | 'choose_course'
    | 'choose_tee'
    | 'manual'
    | 'not_found'
    | 'failed'
    | 'confirmed';

/** Un tee lu sur la carte SGT, rating en dixièmes. */
export type SgtTee = { name: string; ratingT: number; slope: number };

/** Un parcours SGT candidat, au même par, quand plusieurs noms correspondent. */
export type SgtCandidate = {
    id: number;
    name: string;
    location: string;
    par: number;
    scorecardUrl: string;
};

/**
 * Un parcours de la page Parcours avec l'état de sa recherche sur Simulator
 * Golf Tour (design D8 de course-rating-sgt). Une paire sans ligne a `id` et
 * `status` à `null` ; `note` est `null` sur une ligne confirmée (Q18).
 */
export type CourseWithLookup = CourseOverview & {
    /** Rounds joués sur ce parcours et ces tees (« 3 rounds », D14). */
    roundCount: number;
    /** Date du dernier round joué, `yyyy-mm-dd` (design D3 de redesign-courses-page). */
    lastPlayedOn: string;
    id: string | null;
    status: CourseRatingStatus | null;
    label: string | null;
    note: string | null;
    source: 'manual' | 'sgt' | null;
    sgtCourseName: string | null;
    sgtCourseLocation: string | null;
    proposal: SgtTee | null;
    teesRead: SgtTee[];
    candidates: SgtCandidate[];
    scorecardUrl: string | null;
    courseViewUrl: string | null;
};

/** La page se relit toutes les 2 s tant qu'une recherche est en cours (design D9). */
const POLL_INTERVAL_MS = 2000;

/** Tris du groupe « Confirmés », « Difficulté » à l'arrivée. */
const SORTS = [
    { value: 'difficulty', label: 'Difficulté' },
    { value: 'recent', label: 'Récents' },
    { value: 'name', label: 'Nom' },
] as const satisfies readonly { value: CourseSort; label: string }[];

/**
 * Un groupe de lignes sous son libellé et son nombre, toutes pages comprises ;
 * rien s'il est vide.
 */
function CourseList({
    label,
    count,
    tone,
    titleRef,
    intro,
    pager,
    children,
}: {
    label: string;
    count: number;
    tone?: 'accent';
    titleRef?: Ref<HTMLHeadingElement>;
    /** Entre le libellé et les lignes : le rappel ou le tri. */
    intro: ReactNode;
    pager?: ReactNode;
    children: ReactNode;
}) {
    const labelId = useId();

    return count === 0 ? null : (
        <section className="mt-[30px]">
            <SectionLabel
                id={labelId}
                titleRef={titleRef}
                value={count}
                tone={tone}
            >
                {label}
            </SectionLabel>
            {intro}
            <ul aria-labelledby={labelId}>{children}</ul>
            {pager}
        </section>
    );
}

/**
 * Parcours connus avec leur course rating et leur slope (spec
 * `course-ratings`, « Mise en page de la page Parcours ») : slope moyen,
 * recherche, groupe « À régler » en ambre, puis « Confirmés », trié et par pages
 * de dix, une ligne repliable par parcours, et le lien vers l'explication du calcul. Tant qu'une recherche est en cours,
 * seules `courses` et `lookupPending` se relisent toutes les 2 s. Page de
 * section, l'onglet « Parcours » : rangée du haut « Golf », sans lien de retour
 * (design D3).
 *
 * Les règles de la liste (lignes ouvertes, recherche, tri, pages, demande de
 * focus) sont dans `components/courses/list-state.ts`. La page garde le dessin,
 * la relecture, l'envoi des écritures et l'application du focus et du
 * défilement. `writing` est la ligne dont l'écriture attend et la nature de
 * cette écriture. Une seule à la fois (`useSingleWrite`) : Inertia
 * interromprait la première, dont le refus n'arriverait jamais.
 */
export default function CoursesIndex({
    courses,
    lookupPending,
}: {
    courses: CourseWithLookup[];
    lookupPending: boolean;
}) {
    const [state, dispatch] = useReducer(listReducer, courses, openList);
    const { writing, track } = useSingleWrite<{
        row: RowId;
        kind: CourseWriteKind;
    }>();
    const title = useRef<HTMLHeadingElement>(null);
    const confirmedTitle = useRef<HTMLHeadingElement>(null);
    // Un seul pour la page : une barre montée plus tard est entière (design D6).
    const entered = useEntered();
    const slope = averageSlope(courses);
    const { start, stop } = usePoll(
        POLL_INTERVAL_MS,
        { only: ['courses', 'lookupPending'] },
        { autoStart: false },
    );

    useEffect(() => {
        if (lookupPending) {
            start();
        } else {
            stop();
        }
    }, [lookupPending, start, stop]);

    // Pendant le rendu, et non dans un effet, qui montrerait une image avec
    // l'ancienne liste (design D2 de unify-courses-list-state).
    if (courses !== state.courses) {
        dispatch({ type: 'receive', courses });
    }

    const { query, sort, page, focus } = state;
    const { toSettle, confirmed } = listView(state);

    // Une fois par demande : chacune est un objet neuf. Le titre laisse le
    // focus à l'élément qui le tient ; « Confirmés » le prend toujours, et vient
    // en haut de l'écran.
    useEffect(() => {
        if (focus?.on === 'title' && document.activeElement === document.body) {
            title.current?.focus({ preventScroll: true });
        }

        if (focus?.on === 'confirmed') {
            confirmedTitle.current?.focus({ preventScroll: true });
            confirmedTitle.current?.scrollIntoView({
                block: 'start',
                behavior: 'instant',
            });
        }
    }, [focus]);

    const renderRow = ({ id, course, open }: ListRow, dated: boolean) => (
        <CourseRow
            key={id}
            course={course}
            open={open}
            entered={entered}
            dated={dated}
            onToggle={() => dispatch({ type: 'toggle', row: id })}
            writes={{
                sending: writing?.row === id ? writing.kind : null,
                busy: writing !== null,
                visitOptions: (kind) => ({
                    preserveScroll: true,
                    ...track(
                        { row: id, kind },
                        {
                            onStart: () => dispatch({ type: 'send', row: id }),
                            onSettled: (outcome) =>
                                dispatch({
                                    type: 'settle',
                                    outcome: outcome.kind,
                                }),
                        },
                    ),
                }),
            }}
        />
    );

    return (
        <>
            <Head title="Parcours" />
            <PageTopRow meta={`${courses.length} PARCOURS`} />
            <h1 ref={title} tabIndex={-1} className="text-title">
                Parcours
            </h1>
            {slope === null ? null : (
                <p className="mt-5 flex items-center gap-4">
                    <span className="font-mono text-display-xl">{slope}</span>
                    <span className="text-body-13 text-ink-2">
                        slope moyen de vos parcours. 113 est la difficulté
                        standard.
                    </span>
                </p>
            )}
            {courses.length === 0 ? (
                <p className="mt-5 border-t border-rule pt-5 text-body text-ink-2">
                    Aucun parcours : enregistrez d'abord un round.
                </p>
            ) : (
                <CourseSearch
                    query={query}
                    found={toSettle.count + confirmed.count}
                    disabled={writing !== null}
                    onChange={(next) =>
                        dispatch({ type: 'search', query: next })
                    }
                />
            )}
            <CourseList
                label="À régler"
                count={toSettle.count}
                tone="accent"
                intro={
                    <p className="mt-2.5 text-body-13 text-ink-2">
                        Une valeur ne compte dans les index qu’une fois
                        confirmée.
                    </p>
                }
            >
                {toSettle.rows.map((row) => renderRow(row, false))}
            </CourseList>
            <CourseList
                label="Confirmés"
                count={confirmed.count}
                titleRef={confirmedTitle}
                intro={
                    <div className="mt-3.5">
                        <SegmentedControl
                            name="sort"
                            label="Trier les parcours confirmés"
                            options={SORTS}
                            value={sort}
                            disabled={writing !== null}
                            onChange={(next) =>
                                dispatch({ type: 'sort', sort: next })
                            }
                        />
                    </div>
                }
                pager={
                    <ListPager
                        page={page}
                        total={confirmed.count}
                        disabled={writing !== null}
                        onTurn={(next) =>
                            dispatch({ type: 'turn', page: next })
                        }
                    />
                }
            >
                {confirmed.rows.map((row) => renderRow(row, sort === 'recent'))}
            </CourseList>
            <div className="mt-7">
                <ComputationLink />
            </div>
        </>
    );
}
