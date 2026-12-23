/** Characters of a name its column of the card shows. */
const SHOWN = 5;

/** The name in capitals, by character: an emoji is never cut in half. */
const capitals = (name: string) => Array.from(name.toLocaleUpperCase('fr'));

const head = (characters: string[], length: number) =>
    characters.slice(0, length).join('');

/**
 * The headers of the scorecard of a round, in the order of `names` (spec
 * `rounds`, « Noms distincts sur la carte »): the first five letters of each
 * name in capitals. Names that share these five letters read « JEA…F » and
 * « JEA…P » instead: three letters, then the first one that differs from all
 * the others of the group at the same place, letters and digits only. A name
 * without such a letter keeps its first five.
 */
export function scorecardNames(names: string[]): string[] {
    const players = names.map((name) => {
        const characters = capitals(name);

        return {
            characters,
            start: head(characters, SHOWN),
            compared: characters.filter((character) =>
                /[\p{L}\p{N}]/u.test(character),
            ),
        };
    });

    return players.map((player) => {
        const others = players.filter(
            (other) => other !== player && other.start === player.start,
        );

        if (others.length === 0) {
            return player.start;
        }

        const letter = player.compared.find((character, position) =>
            others.every((other) => other.compared[position] !== character),
        );

        return letter === undefined
            ? player.start
            : `${head(player.characters, 3)}…${letter}`;
    });
}
