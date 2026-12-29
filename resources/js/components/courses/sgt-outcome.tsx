import {
    chooseCandidate,
    chooseTee,
    confirm,
} from '@/actions/App/Http/Controllers/CourseRatingLookupController';
import { COURSE_LINK, CourseAction } from '@/components/courses/course-action';
import { courseLabel } from '@/lib/courses';
import { formatTenths } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CourseWithLookup } from '@/pages/courses/index';

const ratingText = (ratingT: number, slope: number) =>
    `${formatTenths(ratingT)} / ${slope}`;

/** Ligne d'un tee lu ou d'un candidat : 52 px, filet `rule-soft` (spec « Lignes de choix »). */
const CHOICE_LINE =
    'flex min-h-13 flex-wrap items-center justify-between gap-2 border-t border-rule-soft py-1';

/** Lien d'aide vers SGT ou The Course View, ouvert dans un nouvel onglet. */
function ExternalLink({ href, children }: { href: string; children: string }) {
    return (
        <a href={href} target="_blank" rel="noreferrer" className={COURSE_LINK}>
            {children}
        </a>
    );
}

/** Le parcours SGT retenu (nom et lieu, contre les homonymes) et ses liens d'aide. */
function SgtCourse({
    course,
    revealed,
}: {
    course: CourseWithLookup;
    revealed: boolean;
}) {
    const { sgtCourseName, sgtCourseLocation, scorecardUrl, courseViewUrl } =
        course;

    if (scorecardUrl === null) {
        return null;
    }

    return (
        <div className={cn('flex flex-col', revealed && 'reveal')}>
            {sgtCourseName === null ? null : (
                // Nom en Geist 500, 14 px, lieu en gris, en deux éléments, sans point médian.
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 [overflow-wrap:anywhere]">
                    <span className="text-link">SGT : {sgtCourseName}</span>
                    {sgtCourseLocation !== null ? (
                        <span className="text-body-13 text-ink-2">
                            {sgtCourseLocation}
                        </span>
                    ) : null}
                </span>
            )}
            <span className="flex flex-wrap gap-x-4 gap-y-1">
                <ExternalLink href={scorecardUrl}>Carte SGT</ExternalLink>
                {courseViewUrl !== null ? (
                    <ExternalLink href={courseViewUrl}>
                        The Course View
                    </ExternalLink>
                ) : null}
            </span>
        </div>
    );
}

/** La proposition, les tees lus ou les candidats SGT, selon l'état de la recherche. */
function Outcome({
    course,
    id,
    revealed,
}: {
    course: CourseWithLookup;
    id: string;
    revealed: boolean;
}) {
    const label = courseLabel(course);

    if (course.status === 'proposed' && course.proposal !== null) {
        const { name, ratingT, slope } = course.proposal;

        return (
            <div
                className={cn(
                    'flex items-center justify-between gap-3',
                    revealed && 'reveal',
                )}
            >
                <div data-testid="course-proposal" className="min-w-0">
                    <p className="font-mono text-num-m whitespace-nowrap">
                        {ratingText(ratingT, slope)}
                    </p>
                    <p className="mt-1.5 text-body-13 [overflow-wrap:anywhere] text-ink-2">
                        Tee {name}, lu sur la carte SGT
                    </p>
                </div>
                <CourseAction
                    action={confirm(id)}
                    kind="confirm"
                    label="Confirmer"
                    accessibleName={`Confirmer ${ratingText(ratingT, slope)} pour ${label}`}
                    appearance="filled"
                />
            </div>
        );
    }

    if (course.status === 'choose_tee' && course.teesRead.length > 0) {
        return (
            <ul
                aria-label={`Tees lus pour ${label}`}
                className={cn('flex flex-col', revealed && 'reveal')}
            >
                {course.teesRead.map((tee) => (
                    <li key={tee.name} className={CHOICE_LINE}>
                        <span className="flex min-w-0 gap-x-3 text-body-13">
                            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                                {tee.name}
                            </span>
                            <span className="flex-none font-mono text-meta whitespace-nowrap tabular-nums">
                                {ratingText(tee.ratingT, tee.slope)}
                            </span>
                        </span>
                        <CourseAction
                            action={chooseTee(id)}
                            data={{ tee: tee.name }}
                            kind="confirm"
                            label="Retenir"
                            accessibleName={`Retenir le tee ${tee.name} pour ${label}`}
                        />
                    </li>
                ))}
            </ul>
        );
    }

    if (course.status === 'choose_course' && course.candidates.length > 0) {
        return (
            <ul
                aria-label={`Parcours SGT possibles pour ${label}`}
                className={cn('flex flex-col', revealed && 'reveal')}
            >
                {course.candidates.map((candidate) => (
                    <li key={candidate.id} className={CHOICE_LINE}>
                        <span className="flex min-w-0 flex-col gap-1 text-body-13">
                            <span className="font-medium [overflow-wrap:anywhere]">
                                {candidate.name}
                            </span>
                            <span className="flex flex-wrap gap-x-3 text-ink-2">
                                <span className="min-w-0 [overflow-wrap:anywhere]">
                                    {candidate.location}
                                </span>
                                <span>Par {candidate.par}</span>
                            </span>
                        </span>
                        <span className="flex flex-wrap items-center gap-3">
                            <ExternalLink href={candidate.scorecardUrl}>
                                Carte SGT
                            </ExternalLink>
                            <CourseAction
                                action={chooseCandidate(id)}
                                data={{ sgtCourseId: candidate.id }}
                                kind="relaunch"
                                label="Choisir"
                                accessibleName={`Choisir ${candidate.name} (${candidate.location})`}
                            />
                        </span>
                    </li>
                ))}
            </ul>
        );
    }

    return null;
}

/**
 * Ce que la recherche Simulator Golf Tour a trouvé pour un parcours (spec
 * `course-ratings`, « Parcours SGT et proposition sur la page Parcours ») :
 * parcours SGT retenu et ses liens, puis proposition et « Confirmer », tees lus
 * et « Retenir », ou candidats et « Choisir ». Chacun des deux blocs entre pour
 * lui-même quand il arrive sur une ligne déjà ouverte (spec « Contenu
 * révélé »).
 */
export function SgtOutcome({
    course,
    courseRevealed,
    choiceRevealed,
}: {
    course: CourseWithLookup;
    courseRevealed: boolean;
    choiceRevealed: boolean;
}) {
    return (
        <>
            <SgtCourse course={course} revealed={courseRevealed} />
            {course.id === null ? null : (
                <Outcome
                    course={course}
                    id={course.id}
                    revealed={choiceRevealed}
                />
            )}
        </>
    );
}

/** Un parcours SGT est-il retenu pour ce parcours ? */
export function hasSgtCourse(course: CourseWithLookup): boolean {
    return course.scorecardUrl !== null;
}

/** La sorte de choix à montrer dans la colonne SGT, ou `null` s'il n'y en a pas. */
export function choiceKind(
    course: CourseWithLookup,
): 'proposed' | 'choose_tee' | 'choose_course' | null {
    const { status, proposal, teesRead, candidates } = course;

    if (
        (status === 'proposed' && proposal !== null) ||
        (status === 'choose_tee' && teesRead.length > 0) ||
        (status === 'choose_course' && candidates.length > 0)
    ) {
        return status;
    }

    return null;
}
