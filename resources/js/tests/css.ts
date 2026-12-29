/** The declarations of `block`, its comments and nested rules left out. */
export function declarations(block = ''): Record<string, string> {
    return Object.fromEntries(
        [
            ...block
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .matchAll(/([\w-]+):\s*([^;{}]+);/g),
        ].map(([, property, value]) => [property, value.trim()]),
    );
}
