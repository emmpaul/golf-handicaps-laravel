import { Head, usePoll } from '@inertiajs/react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import type { CourseWriteKind } from '@/components/courses/course-action';
import { CourseRow } from '@/components/courses/course-row';
import { CourseSearch } from '@/components/courses/course-search';
import { ListPager } from '@/components/courses/list-pager';
import { ComputationLink } from '@/components/handicaps/computation-help';
import { PageTopRow } from '@/components/page-top-row';
import { SectionLabel } from '@/components/section-label';
import { SegmentedControl } from '@/components/segmented-control';
import {
    averageSlope,
    isConfirmed,
    matchesSearch,
    pageOf,
    sortCourses,
} from '@/lib/courses';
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

/** « À régler » ou « Confirmés ». */
type CourseGroup = 'to-settle' | 'confirmed';

/**
 * Une ligne de la page : un parcours dans son groupe. Un parcours qui change
 * de groupe donne une autre ligne, donc fermée (design D4).
 */
type RowId = { key: string; group: CourseGroup };

const rowOf = (course: CourseWithLookup): RowId => ({
    key: `${course.courseName} / ${course.tees}`,
    group: isConfirmed(course) ? 'confirmed' : 'to-settle',
});

const isSameRow = (a: RowId | null, b: RowId) =>
    a !== null && a.key === b.key && a.group === b.group;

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
 * La page tient l'ouverture des lignes et l'écriture en cours (design D4) :
 * `open` est la dernière ligne ouverte ; `held`, les lignes dont une écriture
 * attend sa réponse ou n'a pas réussi, qui restent ouvertes avec leur saisie ;
 * `writing`, celle dont l'écriture attend. Une seule écriture à la fois
 * (`useSingleWrite`) : Inertia interromprait la première, dont le refus
 * n'arriverait jamais. Une recherche, un tri ou un changement de page referme
 * tout.
 *
 * La page affichée suit le parcours confirmé que `open` désigne, et `page` la
 * prend aussitôt : refermer la ligne part de la page à l'écran. Une ligne de
 * `held` s'affiche à son rang en plus des dix, pour ne pas démonter un refus.
 */
export default function CoursesIndex({
    courses,
    lookupPending,
}: {
    courses: CourseWithLookup[];
    lookupPending: boolean;
}) {
    const [open, setOpen] = useState<RowId | null>(null);
    const [held, setHeld] = useState<RowId[]>([]);
    const { writing, track } = useSingleWrite<
        RowId & { kind: CourseWriteKind }
    >();
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<CourseSort>('difficulty');
    const [page, setPage] = useState(1);
    /** La ligne dont la réponse vient d'arriver, jusqu'au rendu qui la suit. */
    const answered = useRef<RowId | null>(null);
    /** La ligne qu'on vient de refermer, jusqu'au rendu qui la suit. */
    const closed = useRef<RowId | null>(null);
    /** Une flèche vient de changer la page, jusqu'au rendu qui la suit. */
    const turned = useRef(false);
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

    // Une ligne qui n'est plus là est oubliée : elle ne se rouvre pas seule si
    // son parcours revient dans le groupe.
    const isGone = (row: RowId) =>
        !courses.some((course) => isSameRow(rowOf(course), row));

    if (open !== null && isGone(open)) {
        setOpen(null);
    }

    if (held.some(isGone)) {
        setHeld(held.filter((row) => !isGone(row)));
    }

    const isOpen = (row: RowId) =>
        [open, ...held].some((other) => isSameRow(other, row));

    const found = courses.filter((course) => matchesSearch(course, query));
    const toSettle = found.filter((course) => !isConfirmed(course));
    const confirmed = sortCourses(found.filter(isConfirmed), sort);
    const openIndex = confirmed.findIndex((course) =>
        isSameRow(open, rowOf(course)),
    );
    const lastPage = Math.max(1, pageOf(confirmed.length - 1));
    const shownPage =
        openIndex === -1 ? Math.min(page, lastPage) : pageOf(openIndex);

    if (shownPage !== page) {
        setPage(shownPage);
    }

    const confirmedShown = confirmed.filter(
        (course, index) =>
            pageOf(index) === shownPage ||
            held.some((row) => isSameRow(row, rowOf(course))),
    );

    // Une ligne refermée par sa réponse, ou qui quitte la page en se refermant,
    // emporte le focus : il passe au titre, sauf si un autre élément le tient.
    // Une page changée donne le sien à « Confirmés », en haut de l'écran.
    useEffect(() => {
        const isShown = (row: RowId) =>
            [...toSettle, ...confirmedShown].some((course) =>
                isSameRow(row, rowOf(course)),
            );
        let focusLost = false;

        if (closed.current !== null) {
            focusLost = !isShown(closed.current);
            closed.current = null;
        }

        if (answered.current !== null && writing === null) {
            focusLost ||=
                !isOpen(answered.current) || !isShown(answered.current);
            answered.current = null;
        }

        if (focusLost && document.activeElement === document.body) {
            title.current?.focus({ preventScroll: true });
        }

        if (turned.current) {
            turned.current = false;
            confirmedTitle.current?.focus({ preventScroll: true });
            confirmedTitle.current?.scrollIntoView({
                block: 'start',
                behavior: 'instant',
            });
        }
    });

    /** Une recherche, un tri ou une page : toutes les lignes se referment. */
    function goTo(next: number) {
        setPage(next);
        setOpen(null);
        setHeld([]);
    }

    function release(row: RowId) {
        setHeld((rows) => rows.filter((other) => !isSameRow(other, row)));
    }

    function toggle(row: RowId) {
        if (!isOpen(row)) {
            setOpen(row);
        } else if (!isSameRow(writing, row)) {
            // Fermée pendant son attente, elle perdrait la saisie et le refus.
            setOpen((current) => (isSameRow(current, row) ? null : current));
            release(row);
            closed.current = row;
        }
    }

    function renderRow(course: CourseWithLookup) {
        const row = rowOf(course);

        return (
            <CourseRow
                key={row.key}
                course={course}
                open={isOpen(row)}
                entered={entered}
                dated={sort === 'recent' && row.group === 'confirmed'}
                onToggle={() => toggle(row)}
                writes={{
                    sending:
                        writing !== null && isSameRow(writing, row)
                            ? writing.kind
                            : null,
                    busy: writing !== null,
                    visitOptions: (kind) => ({
                        preserveScroll: true,
                        ...track(
                            { ...row, kind },
                            {
                                onStart: () =>
                                    setHeld((rows) => [
                                        ...rows.filter(
                                            ({ key }) => key !== row.key,
                                        ),
                                        row,
                                    ]),
                                onSettled: (outcome) => {
                                    answered.current = row;

                                    if (outcome.kind === 'accepted') {
                                        release(row);
                                    }
                                },
                            },
                        ),
                    }),
                }}
            />
        );
    }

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
                    found={found.length}
                    disabled={writing !== null}
                    onChange={(next) => {
                        setQuery(next);
                        goTo(1);
                    }}
                />
            )}
            <CourseList
                label="À régler"
                count={toSettle.length}
                tone="accent"
                intro={
                    <p className="mt-2.5 text-body-13 text-ink-2">
                        Une valeur ne compte dans les index qu’une fois
                        confirmée.
                    </p>
                }
            >
                {toSettle.map(renderRow)}
            </CourseList>
            <CourseList
                label="Confirmés"
                count={confirmed.length}
                titleRef={confirmedTitle}
                intro={
                    <div className="mt-3.5">
                        <SegmentedControl
                            name="sort"
                            label="Trier les parcours confirmés"
                            options={SORTS}
                            value={sort}
                            disabled={writing !== null}
                            onChange={(next) => {
                                setSort(next);
                                goTo(1);
                            }}
                        />
                    </div>
                }
                pager={
                    <ListPager
                        page={shownPage}
                        total={confirmed.length}
                        disabled={writing !== null}
                        onTurn={(next) => {
                            goTo(next);
                            turned.current = true;
                        }}
                    />
                }
            >
                {confirmedShown.map(renderRow)}
            </CourseList>
            <div className="mt-7">
                <ComputationLink />
            </div>
        </>
    );
}
