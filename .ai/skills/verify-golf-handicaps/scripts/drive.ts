/**
 * Pilote l'application dans le Chrome de `make browser`, une commande par geste.
 * Chaque commande se connecte par CDP, agit sur la page ouverte, affiche l'adresse, les erreurs
 * de console et l'arbre ARIA, puis se détache : le navigateur garde la page et la session.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs, parseEnv } from 'node:util';
import { chromium } from 'playwright-core';
import type {
    Browser,
    CDPSession,
    ConsoleMessage,
    Locator,
    Page,
} from 'playwright-core';

type Role = Parameters<Page['getByRole']>[0];

type Settings = {
    /** Le navigateur de `make browser` : ses réglages ne passent pas au suivant. */
    browser: string;
    viewport: { width: number; height: number };
    reducedMotion: 'reduce' | 'no-preference';
};

type ScopeOptions = { in?: string; named?: string; heading?: string };

const USAGE = `Usage : node .ai/skills/verify-golf-handicaps/scripts/drive.ts <commande>

  doctor                          dit si l'instance mérite d'être pilotée, sans rien modifier
  login                           ouvre la session avec le code de .env, sans l'afficher
  open <chemin>                   ouvre une page, par exemple /rounds
  click <rôle> <nom>              touche un élément, par exemple click link "Rounds"
  fill <libellé> <valeur>         remplit un champ ; pour un champ de fichier, la valeur est un chemin
  select <libellé> <option>       choisit une option d'une liste
  snapshot                        affiche les repères de la page ouverte
  screenshot <changement>/<nom>   écrit reports/captures/<changement>/<nom>.png et son relevé .txt
  viewport <largeur> <hauteur>    garde cette taille pour les commandes suivantes
  media reduce|no-preference      règle prefers-reduced-motion pour les commandes suivantes

  --in <rôle> --named <nom>       avec click, fill et select : cherche seulement dans cette zone
  --in <rôle> --heading <titre>   même chose, pour une zone sans nom qui porte ce titre
  --full                          avec screenshot : page entière`;

const ROOT = resolve(import.meta.dirname, '../../../..');
const SETTINGS_FILE = join(ROOT, 'reports/browser/drive.json');
const CDP_URL = `http://127.0.0.1:${process.env.CDP_PORT ?? '9333'}`;
const FIND_TIMEOUT_MS = 5000;
const QUIET_MS = 400;
const SETTLE_TIMEOUT_MS = 8000;

const envFile = join(ROOT, '.env');
const env = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
const appUrl = (env.APP_URL ?? 'http://localhost').replace(/\/$/, '');
const passcode = env.APP_PASSCODE ?? '';

/** Le code d'accès ne sort jamais, même cité par une erreur de Playwright. */
function redact(text: string): string {
    return passcode === '' ? text : text.replaceAll(passcode, '••••');
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function print(text: string): void {
    process.stdout.write(`${redact(text)}\n`);
}

async function get(url: string): Promise<Response | null> {
    try {
        return await fetch(url, { signal: AbortSignal.timeout(5000) });
    } catch {
        return null;
    }
}

/**
 * Qui tient le port de débogage. Seule une connexion refusée veut dire que rien n'écoute : un
 * programme muet ou qui coupe la connexion tient le port autant que celui qui répond en erreur.
 */
async function portHolder(): Promise<'none' | 'browser' | 'other'> {
    try {
        const version = await fetch(`${CDP_URL}/json/version`, {
            signal: AbortSignal.timeout(5000),
        });

        return version.ok ? 'browser' : 'other';
    } catch (error) {
        const cause = error instanceof Error ? error.cause : null;

        return cause instanceof Error &&
            'code' in cause &&
            cause.code === 'ECONNREFUSED'
            ? 'none'
            : 'other';
    }
}

/** Un navigateur absent, un port pris et un pilotage refusé ne se corrigent pas du même geste. */
async function connect(): Promise<Browser> {
    try {
        return await chromium.connectOverCDP(CDP_URL, { timeout: 5000 });
    } catch (error) {
        const holder = await portHolder();

        if (holder === 'none') {
            throw new Error(
                `Aucun navigateur n'écoute sur ${CDP_URL} : make browser`,
            );
        }

        if (holder === 'other') {
            throw new Error(
                `Un autre programme tient le port de ${CDP_URL} : choisir un autre CDP_PORT, le même pour make browser et drive`,
            );
        }

        const [cause] = messageOf(error).split('\n');

        throw new Error(
            `Un navigateur répond sur ${CDP_URL} mais refuse le pilotage : make browser-stop, puis make browser. S'il refuse encore, un autre programme tient le port : choisir un autre CDP_PORT. (${cause})`,
        );
    }
}

/** Ce qui empêche de piloter le navigateur, ou null. Se détache aussitôt, sans toucher à la page. */
async function connectionFailure(): Promise<string | null> {
    try {
        await (await connect()).close();

        return null;
    } catch (error) {
        return messageOf(error);
    }
}

async function doctor(): Promise<boolean> {
    const expected = readFileSync(join(ROOT, 'version.txt'), 'utf8').trim();
    const up = await get(`${appUrl}/up`);
    const versionResponse = await get(`${appUrl}/api/version`);
    const served = versionResponse?.ok
        ? ((await versionResponse.json()) as { version: string }).version
        : 'aucune';
    const hot = existsSync(join(ROOT, 'public/hot'));
    const built = existsSync(join(ROOT, 'public/build/manifest.json'));
    const browserFailure = await connectionFailure();

    const points = [
        {
            name: 'application',
            ok: up?.ok === true,
            detail: `${appUrl}/up ne répond pas : make up`,
        },
        {
            name: 'version',
            ok: served === expected,
            detail: `version servie ${served}, version.txt dit ${expected} : make down, puis make up`,
        },
        {
            name: 'assets compilés',
            ok: built && !hot,
            detail: hot
                ? 'public/hot existe, Vite sert les assets : make dev-stop'
                : 'public/build/manifest.json manque : make build',
        },
        {
            name: "code d'accès",
            ok: passcode !== '',
            detail: 'APP_PASSCODE est vide dans .env : le mainteneur le règle',
        },
        {
            name: 'navigateur',
            ok: browserFailure === null,
            detail: browserFailure,
        },
    ];

    for (const point of points) {
        print(
            point.ok ? `✓ ${point.name}` : `✗ ${point.name} — ${point.detail}`,
        );
    }

    return points.every((point) => point.ok);
}

function readSettings(): Settings {
    const pidFile = join(ROOT, 'reports/browser/chrome.pid');
    const defaults: Settings = {
        browser: existsSync(pidFile)
            ? readFileSync(pidFile, 'utf8').trim()
            : '',
        viewport: { width: 390, height: 844 },
        reducedMotion: 'no-preference',
    };

    if (!existsSync(SETTINGS_FILE)) {
        return defaults;
    }

    const saved = JSON.parse(readFileSync(SETTINGS_FILE, 'utf8')) as Settings;

    return saved.browser === defaults.browser ? saved : defaults;
}

function writeSettings(changed: Partial<Settings>): void {
    mkdirSync(dirname(SETTINGS_FILE), { recursive: true });
    writeFileSync(
        SETTINGS_FILE,
        JSON.stringify({ ...readSettings(), ...changed }),
    );
}

/**
 * Sous 768 px, la page s'affiche comme sur un téléphone, où la barre de défilement flotte :
 * sinon `scrollbar-gutter` lui garde 15 px, et une page de 390 px n'en a plus que 375.
 * La capture passe par la session rendue : `page.screenshot()` annulerait ce réglage.
 */
async function resize(
    page: Page,
    { width, height }: Settings['viewport'],
): Promise<CDPSession> {
    await page.setViewportSize({ width, height });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 0,
        mobile: width < 768,
    });

    return session;
}

/** Attend que la page n'ait plus aucune requête en cours depuis QUIET_MS. */
function trackRequests(page: Page): () => Promise<void> {
    const pending = new Set<unknown>();
    let lastChange = Date.now();
    page.on('request', (request) => {
        pending.add(request);
        lastChange = Date.now();
    });

    for (const event of ['requestfinished', 'requestfailed'] as const) {
        page.on(event as 'requestfinished', (request) => {
            pending.delete(request);
            lastChange = Date.now();
        });
    }

    return async () => {
        const deadline = Date.now() + SETTLE_TIMEOUT_MS;
        lastChange = Date.now();

        while (
            Date.now() < deadline &&
            (pending.size > 0 || Date.now() - lastChange < QUIET_MS)
        ) {
            await new Promise((done) => setTimeout(done, 50));
        }
    };
}

/**
 * Les erreurs reçues pendant la commande, plus celles que la page ouverte a levées pendant que le
 * script était détaché : Chrome les garde jusqu'au prochain chargement.
 */
function trackErrors(page: Page): () => Promise<string[]> {
    const describe = (message: ConsoleMessage): string =>
        `${message.text()} (${message.location().url || page.url()})`;
    const errors = new Set<string>();
    page.on('pageerror', (error) => errors.add(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') {
            errors.add(describe(message));
        }
    });

    return async () => {
        for (const error of await page.pageErrors()) {
            errors.add(error.message);
        }

        for (const message of await page.consoleMessages()) {
            if (message.type() === 'error') {
                errors.add(describe(message));
            }
        }

        return [...errors];
    };
}

/** Un repère introuvable ou ambigu arrête la commande avant tout geste. */
async function single(locator: Locator, description: string): Promise<Locator> {
    try {
        await locator
            .first()
            .waitFor({ state: 'visible', timeout: FIND_TIMEOUT_MS });
    } catch {
        // Un champ de fichier est souvent caché : sa présence suffit.
        if ((await locator.count()) === 0) {
            throw new Error(`Introuvable sur cette page : ${description}`);
        }
    }

    const count = await locator.count();

    if (count > 1) {
        throw new Error(
            `Ambigu, ${count} éléments : ${description}. Préciser la zone avec --in <rôle> et --named <nom> ou --heading <titre>.`,
        );
    }

    return locator;
}

/** Un champ de formulaire par son libellé : un lien ou une zone du même nom ne compte pas. */
function fieldByLabel(scope: Page | Locator, label: string): Locator {
    const fields = 'input, select, textarea, [role=combobox], [role=textbox]';

    return scope
        .getByLabel(label, { exact: true })
        .and(('page' in scope ? scope.page() : scope).locator(fields));
}

async function zone(
    page: Page,
    role: string,
    { named, heading }: ScopeOptions,
): Promise<Locator> {
    const candidates = page.getByRole(role as Role, {
        name: named,
        exact: true,
    });

    return single(
        heading === undefined
            ? candidates
            : candidates.filter({
                  has: page.getByRole('heading', {
                      name: heading,
                      exact: true,
                  }),
              }),
        `${role} « ${named ?? heading ?? ''} »`,
    );
}

async function login(page: Page, settle: () => Promise<void>): Promise<void> {
    if (passcode === '') {
        throw new Error('APP_PASSCODE est vide dans .env');
    }

    await page.goto(`${appUrl}/login`);

    if (new URL(page.url()).pathname === '/login') {
        await page.getByLabel("Code d'accès", { exact: true }).fill(passcode);
        await page.getByRole('button', { name: 'Entrer', exact: true }).click();
        await settle();
    }

    if (new URL(page.url()).pathname === '/login') {
        const alert = page.getByRole('alert');
        const reason =
            (await alert.count()) > 0
                ? await alert.first().innerText()
                : 'aucun message';

        throw new Error(`La session ne s'est pas ouverte : ${reason}`);
    }
}

async function choose(field: Locator, option: string): Promise<void> {
    if (
        (await field.evaluate((element: Element) => element.tagName)) ===
        'SELECT'
    ) {
        await field.selectOption({ label: option });

        return;
    }

    await field.click();
    const choice = await single(
        field.page().getByRole('option', { name: option, exact: true }),
        `option « ${option} »`,
    );
    await choice.click();
}

async function report(page: Page, errors: string[]): Promise<string> {
    const tree = await page.locator('body').ariaSnapshot();

    return [
        `Adresse : ${page.url()}`,
        errors.length === 0
            ? 'Console : aucune erreur'
            : `Console : ${errors.length} erreur(s)\n${errors.map((error) => `  ✗ ${error}`).join('\n')}`,
        'Repères :',
        tree,
    ].join('\n');
}

async function drive(
    command: string,
    args: string[],
    options: ScopeOptions & { full?: boolean },
): Promise<void> {
    const browser = await connect();

    try {
        const context = browser.contexts()[0];
        const page = context.pages().at(-1) ?? (await context.newPage());
        const readErrors = trackErrors(page);
        const settle = trackRequests(page);
        const settings = readSettings();
        // Chrome oublie ces réglages dès que la commande se détache : chacune les repose.
        let session = await resize(page, settings.viewport);
        await page.emulateMedia({ reducedMotion: settings.reducedMotion });

        const scope = options.in ? await zone(page, options.in, options) : page;
        const [first, second] = args;

        switch (command) {
            case 'login':
                await login(page, settle);
                break;
            case 'open':
                await page.goto(new URL(first, `${appUrl}/`).toString());
                break;
            case 'click':
                await (
                    await single(
                        scope.getByRole(first as Role, {
                            name: second,
                            exact: true,
                        }),
                        `${first} « ${second} »`,
                    )
                ).click();
                break;
            case 'fill': {
                const field = await single(
                    fieldByLabel(scope, first),
                    `champ « ${first} »`,
                );
                await ((await field.getAttribute('type')) === 'file'
                    ? field.setInputFiles(resolve(second))
                    : field.fill(second));
                break;
            }
            case 'select':
                await choose(
                    await single(
                        fieldByLabel(scope, first),
                        `liste « ${first} »`,
                    ),
                    second,
                );
                break;
        }

        await settle();
        const text = await report(page, await readErrors());

        if (command === 'screenshot') {
            const target = join(ROOT, 'reports/captures', first);
            mkdirSync(dirname(target), { recursive: true });

            if (options.full) {
                // Un écran aussi haut que la page garde la barre d'onglets en bas de l'image.
                const height = await page.evaluate(
                    () => document.documentElement.scrollHeight,
                );
                session = await resize(page, {
                    ...settings.viewport,
                    height,
                });
                await settle();
            }

            const { data } = await session.send('Page.captureScreenshot');
            writeFileSync(`${target}.png`, Buffer.from(data, 'base64'));
            writeFileSync(`${target}.txt`, `${redact(text)}\n`);
            print(`Capture : reports/captures/${first}.png`);
        }

        print(text);
    } finally {
        // Sur une connexion CDP, close() se détache sans fermer Chrome.
        await browser.close();
    }
}

const ARGUMENT_COUNTS: Record<string, number> = {
    doctor: 0,
    login: 0,
    open: 1,
    click: 2,
    fill: 2,
    select: 2,
    snapshot: 0,
    screenshot: 1,
    viewport: 2,
    media: 1,
};

async function main(): Promise<number> {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            in: { type: 'string' },
            named: { type: 'string' },
            heading: { type: 'string' },
            full: { type: 'boolean' },
        },
    });
    const [command, ...args] = positionals;

    const hasZoneWithoutRole =
        values.in === undefined &&
        (values.named !== undefined || values.heading !== undefined);

    if (ARGUMENT_COUNTS[command] !== args.length || hasZoneWithoutRole) {
        process.stderr.write(`${USAGE}\n`);

        return 2;
    }

    if (command === 'doctor') {
        return (await doctor()) ? 0 : 1;
    }

    if (command === 'viewport') {
        const [width, height] = args.map(Number);

        if (!(width > 0 && height > 0)) {
            throw new Error(
                'viewport attend deux nombres, par exemple 390 844',
            );
        }

        writeSettings({ viewport: { width, height } });
    }

    if (command === 'media') {
        if (args[0] !== 'reduce' && args[0] !== 'no-preference') {
            throw new Error('media attend reduce ou no-preference');
        }

        writeSettings({ reducedMotion: args[0] });
    }

    if (
        command === 'screenshot' &&
        !/^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/.test(args[0])
    ) {
        throw new Error(
            'screenshot attend <changement>/<nom>, en minuscules, chiffres et tirets',
        );
    }

    await drive(command, args, values);

    return 0;
}

try {
    process.exitCode = await main();
} catch (error) {
    process.stderr.write(`${redact(messageOf(error))}\n`);
    process.exitCode = 1;
}
