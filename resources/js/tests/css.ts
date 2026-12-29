/**
 * The declarations of `block`, its comments left out. `block` must hold no
 * nested rule: its declarations would be read as those of the block.
 */
export function declarations(block = ''): Record<string, string> {
    return Object.fromEntries(
        [
            ...block
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .matchAll(/([\w-]+):\s*([^;{}]+);/g),
        ].map(([, property, value]) => [property, value.trim()]),
    );
}
