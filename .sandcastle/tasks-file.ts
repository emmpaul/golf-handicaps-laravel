import { createHash } from 'node:crypto';

export type Task = { id: string; text: string; done: boolean };

export type Section = {
    number: string;
    title: string;
    text: string;
    tasks: Task[];
};

export type PlanFile = { path: string; content: string };

export type Fingerprints = Record<string, string>;

const BOX = /^(\s*[-*] )\[([^\]]{0,3})\] (.*)$/;

/** Le numéro d'une tâche, par exemple « 3.2 », ou sa première ligne si elle n'en a pas. */
export function taskId(text: string): string {
    const [firstLine] = text.trim().split('\n');

    return /^\d+(\.\d+)*/.exec(firstLine)?.[0] ?? firstLine;
}

function parseTasks(lines: string[]): Task[] {
    const tasks: Task[] = [];
    let open = false;

    for (const line of lines) {
        const box = BOX.exec(line);

        if (box) {
            tasks.push({
                id: '',
                text: box[3],
                done: box[2].trim().toLowerCase() === 'x',
            });
            open = true;
        } else if (line.startsWith('#')) {
            open = false;
        } else if (open) {
            tasks[tasks.length - 1].text += `\n${line}`;
        }
    }

    return tasks.map(({ text, done }) => ({
        id: taskId(text),
        text: text.trimEnd(),
        done,
    }));
}

/** Les sections « ## N. Titre » qui ont au moins une case, dans l'ordre du fichier. */
export function parseSections(markdown: string): Section[] {
    return markdown
        .split(/^(?=## )/m)
        .map((text) => ({ text, heading: /^## (\d+)\.? (.+)/.exec(text) }))
        .flatMap(({ text, heading }) =>
            heading
                ? [
                      {
                          number: heading[1],
                          title: heading[2].trim(),
                          text: text.trimEnd(),
                          tasks: parseTasks(text.split('\n')),
                      },
                  ]
                : [],
        )
        .filter(({ tasks }) => tasks.length > 0);
}

/** Toutes les cases du fichier, même hors des sections numérotées. */
export function allTasks(markdown: string): Task[] {
    return parseTasks(markdown.split('\n'));
}

export function openTasks(markdown: string): Task[] {
    return allTasks(markdown).filter(({ done }) => !done);
}

/** Le texte des tâches sans l'état de leurs cases. */
function withoutBoxes(markdown: string): string {
    return markdown
        .split('\n')
        .map((line) => line.replace(BOX, '$1[ ] $3'))
        .join('\n');
}

/** L'empreinte de chaque fichier du plan : cocher une case n'en change aucune. */
export function planFingerprints(files: PlanFile[]): Fingerprints {
    return Object.fromEntries(
        files.map(({ path, content }) => [
            path,
            createHash('sha256')
                .update(path === 'tasks.md' ? withoutBoxes(content) : content)
                .digest('hex'),
        ]),
    );
}

/** Les fichiers ajoutés, retirés ou réécrits depuis ces empreintes. */
export function changedPlanFiles(
    before: Fingerprints,
    files: PlanFile[],
): string[] {
    const after = planFingerprints(files);

    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
        .filter((path) => before[path] !== after[path])
        .sort();
}
