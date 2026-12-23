import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vite-plus/test';

// Design D3 d'ai-pipeline : la CI teste l'enchaînement sans charger Sandcastle.
// Mutation nommée : `pipeline.ts` qui importe un type de Sandcastle.

it("n'importe Sandcastle que dans agent.ts", () => {
    const importers = readdirSync(import.meta.dirname)
        .filter((file) => file.endsWith('.ts'))
        .filter((file) =>
            /(from|import)\s*\(?\s*['"]@ai-hero\/sandcastle/.test(
                readFileSync(join(import.meta.dirname, file), 'utf8'),
            ),
        );

    expect(importers).toEqual(['agent.ts']);
});
