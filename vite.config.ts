import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { local } from 'laravel-vite-plugin/fonts';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            // Design D3: one latin WOFF2 per weight, preloaded. Without the
            // optional fontaine package the plugin computes no fallback, so
            // the metric-adjusted fallbacks are written in app.css (plan B).
            // None under Vitest: at the exit of any process that created a Vite
            // server, the fonts plugin deletes public/fonts-manifest.dev.json,
            // even one written by a running `make dev`, whose pages then lose
            // their fonts. Remove the condition once laravel-vite-plugin skips
            // its fonts plugin under VITEST, as it does its main one (3.2.2
            // does not).
            fonts:
                process.env.VITEST !== undefined
                    ? []
                    : [
                          local('Geist', {
                              variants: [400, 500, 600].map((weight) => ({
                                  src: `node_modules/@fontsource/geist/files/geist-latin-${weight}-normal.woff2`,
                                  weight,
                              })),
                              variable: '--font-geist',
                              optimizedFallbacks: false,
                              fallbacks: ['"Geist fallback"'],
                          }),
                          local('Geist Mono', {
                              variants: [500, 600].map((weight) => ({
                                  src: `node_modules/@fontsource/geist-mono/files/geist-mono-latin-${weight}-normal.woff2`,
                                  weight,
                              })),
                              variable: '--font-geist-mono',
                              optimizedFallbacks: false,
                              fallbacks: ['"Geist Mono fallback"'],
                          }),
                      ],
        }),
        inertia(),
        react(),
        babel({
            presets: [reactCompilerPreset()],
        }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ]),
    server: {
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    test: {
        environment: 'jsdom',
        include: [
            'resources/js/**/*.test.{ts,tsx}',
            '.sandcastle/**/*.test.ts',
        ],
        setupFiles: ['resources/js/tests/setup.ts'],
        env: {
            TZ: 'America/Montreal',
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
            typeCheck: true,
        },
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            '.mcp.json',
            'AGENTS.md',
            'boost.json',
            'CHANGELOG.md',
            'composer.json',
            'openspec/**',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
            // The page of Simulator Golf Tour as served, read by SgtCoursesPage.
            'tests/fixtures/sgt/courses.html',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
