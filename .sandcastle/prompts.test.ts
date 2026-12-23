import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import type { z } from 'zod';
import type { StepName } from './config.ts';
import { OUTPUT_TAG, STEPS } from './config.ts';
import {
    applyReport,
    conformityReport,
    councilReport,
    intakeReport,
    outcomeReport,
    pullRequestReport,
} from './reports.ts';
import { reviewReport } from './review-plan.ts';

// Design D10 d'ai-pipeline : un prompt et son étape ne divergent pas.
// Mutations nommées : un argument retiré d'un prompt ; un champ renommé dans un exemple de sortie.

const PROMPTS = join(import.meta.dirname, 'prompts');

const SCHEMAS: Record<StepName, z.ZodType> = {
    intake: intakeReport,
    propose: outcomeReport,
    'council-needs': councilReport,
    'council-architecture': councilReport,
    'council-execution': councilReport,
    revise: outcomeReport,
    apply: applyReport,
    repair: applyReport,
    conformity: conformityReport,
    review: reviewReport(['app/Actions/SaveRound.php', 'public/logo.bin']),
    fix: outcomeReport,
    archive: outcomeReport,
    'pull-request': pullRequestReport([]),
};

describe.each(Object.entries(STEPS))('prompt %s', (step, { args }) => {
    const file = join(PROMPTS, `${step}.md`);
    const prompt = existsSync(file) ? readFileSync(file, 'utf8') : '';

    it("cite exactement les arguments que l'étape fournit", () => {
        const cited = [...prompt.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(
            ([, name]) => name,
        );

        expect([...new Set(cited)].sort()).toEqual([...args].sort());
    });

    it('montre dans sa balise de sortie des exemples que son schéma accepte', () => {
        const examples = [
            ...prompt.matchAll(
                new RegExp(`<${OUTPUT_TAG}>([^]*?)</${OUTPUT_TAG}>`, 'g'),
            ),
        ].map(([, example]) => example);

        expect(examples.length).toBeGreaterThan(0);

        for (const example of examples) {
            expect(
                SCHEMAS[step as StepName].safeParse(JSON.parse(example)).error,
            ).toBeUndefined();
        }
    });

    it("n'exécute aucune commande en remplissant le gabarit", () => {
        expect(prompt).not.toMatch(/!`/);
    });
});

it("n'a pas de prompt sans étape", () => {
    expect(
        readdirSync(PROMPTS)
            .map((file) => file.replace(/\.md$/, ''))
            .sort(),
    ).toEqual(Object.keys(STEPS).sort());
});
