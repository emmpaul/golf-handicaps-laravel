import { ChevronDownIcon } from 'lucide-react';
import { useId } from 'react';
import { relaunch } from '@/actions/App/Http/Controllers/CourseRatingLookupController';
import {
    CourseAction,
    CourseWritesScope,
} from '@/components/courses/course-action';
import type { CourseWrites } from '@/components/courses/course-action';
import { LookupStatus } from '@/components/courses/lookup-status';
import { ManualRatingForm } from '@/components/courses/manual-rating-form';
import {
    choiceKind,
    hasSgtCourse,
    SgtOutcome,
} from '@/components/courses/sgt-outcome';
import { SlopeBar } from '@/components/courses/slope-bar';
import { isConfirmed } from '@/lib/courses';
import { formatDottedPlayedOn, formatTenths } from '@/lib/format';
import { useChangedSinceMount } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { CourseWithLookup } from '@/pages/courses/index';

/**
 * Le détail d'une ligne ouverte : ce que la recherche a trouvé, la saisie à la
 * main, puis « Relancer la recherche » quand le parcours a une ligne en base,
 * recherche en cours comprise (Q6), et « Retirer la rating ». Il n'est monté
 * qu'ouvert, et entre d'un bloc. Le résultat d'une recherche qui se termine
 * ligne ouverte entre ensuite pour lui-même ; le changement se suit ici,
 * `SgtOutcome` n'étant monté qu'avec un résultat.
 */
function CourseDetail({
    id: detailId,
    course,
}: {
    id: string;
    course: CourseWithLookup;
}) {
    const label = `${course.courseName} / ${course.tees}`;
    const { id, ratingT, slope } = course;
    const sgtCourseShown = hasSgtCourse(course);
    const choice = choiceKind(course);
    const courseRevealed = useChangedSinceMount(sgtCourseShown);
    const choiceRevealed = useChangedSinceMount(choice);

    return (
        <div id={detailId} className="min-w-0 reveal pb-3.5">
            {sgtCourseShown || choice !== null ? (
                <div className="flex min-w-0 flex-col gap-1">
                    <SgtOutcome
                        course={course}
                        courseRevealed={courseRevealed}
                        choiceRevealed={choiceRevealed}
                    />
                </div>
            ) : null}
            {/* Clé sur la rating reçue : après une saisie ou un retrait, les champs repartent des valeurs du serveur ; une relecture qui la garde ne vide pas une saisie en cours. */}
            <ManualRatingForm
                key={`${ratingT}-${slope}`}
                courseName={course.courseName}
                tees={course.tees}
                ratingT={ratingT}
                slope={slope}
                links={
                    id === null ? null : (
                        <CourseAction
                            action={relaunch(id)}
                            kind="relaunch"
                            label="Relancer la recherche"
                            accessibleName={`Relancer la recherche pour ${label}`}
                            appearance="link"
                        />
                    )
                }
            />
        </div>
    );
}

/**
 * La ligne repliable d'un parcours (spec `course-ratings`, « Bloc d'un
 * parcours » et « Ouverture de la ligne d'un parcours » ; design D5). Fermée :
 * nom, « · » et tees, slope à droite, barre de slope, puis « Rating 71,4 · Par
 * 71 · 3 rounds » et le chevron ; dans « À régler », le statut de la recherche
 * et sa note. Sous le tri « Récents », la date du dernier round remplace le
 * nombre de rounds. Le bouton ne contient que le nom et les tees, pour que le lecteur
 * d'écran ne lise qu'eux, et son `::after` couvre tout l'en-tête, qui se touche
 * donc partout.
 */
export function CourseRow({
    course,
    open,
    entered,
    dated = false,
    writes,
    onToggle,
}: {
    course: CourseWithLookup;
    open: boolean;
    /** Le `useEntered` de la page, pour la barre. */
    entered: boolean;
    /** « 17.10.2026 » à la place de « 3 rounds ». */
    dated?: boolean;
    writes: CourseWrites;
    onToggle: () => void;
}) {
    const { courseName, tees, ratingT, slope, roundCount } = course;
    const detailId = useId();

    return (
        <li
            aria-label={`${courseName} / ${tees}`}
            className="min-w-0 border-b border-rule-soft"
        >
            <div className="relative isolate py-3.5 press-dim">
                <div className="flex items-baseline justify-between gap-3">
                    <h3 className="min-w-0 text-name-m-17 leading-[1.2] [overflow-wrap:anywhere]">
                        <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={detailId}
                            onClick={onToggle}
                            className="cursor-pointer text-left after:absolute after:inset-0 after:z-1"
                        >
                            {courseName}{' '}
                            <span className="font-normal text-ink-2">
                                · {tees}
                            </span>
                        </button>
                    </h3>
                    {slope === null ? null : (
                        <span className="flex-none font-mono text-num-20">
                            <span className="sr-only">Slope </span>
                            {slope}
                        </span>
                    )}
                </div>
                {slope === null ? null : (
                    <div className="mt-2.5">
                        <SlopeBar slope={slope} entered={entered} />
                    </div>
                )}
                <div className="mt-2.5 flex items-center justify-between gap-3">
                    <p
                        data-testid="course-meta"
                        className="min-w-0 font-mono text-meta-12 text-ink-2"
                    >
                        {ratingT === null
                            ? 'Sans rating'
                            : `Rating ${formatTenths(ratingT)}`}{' '}
                        · Par {course.par} ·{' '}
                        {dated
                            ? formatDottedPlayedOn(course.lastPlayedOn)
                            : `${roundCount} ${roundCount > 1 ? 'rounds' : 'round'}`}
                    </p>
                    <ChevronDownIcon
                        aria-hidden="true"
                        className={cn(
                            'size-4 flex-none text-ink-2 transition-[rotate] duration-(--dur-fade) ease-(--ease-design)',
                            open && 'rotate-180',
                        )}
                    />
                </div>
                <LookupStatus course={course} />
                {course.note === null || isConfirmed(course) ? null : (
                    <p
                        data-testid="course-note"
                        className="mt-2 text-body-13 text-ink-2"
                    >
                        {course.note}
                    </p>
                )}
            </div>
            {open ? (
                <CourseWritesScope value={writes}>
                    <CourseDetail id={detailId} course={course} />
                </CourseWritesScope>
            ) : null}
        </li>
    );
}
