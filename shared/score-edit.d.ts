export function editCell<Card, Value>(card: Card, read: (card: Card) => Value, write: (card: Card, value: Value) => void, change: (previous: Value) => Value, expected?: Value): { previous: Value; value: Value } | undefined;
export function scoreFeedback(): { connect(where: HTMLElement): void; saved(message: string, back?: () => void): void; failed(message: string): void };
/** `name` goes straight into HTML: escape it. */
export function editButtons(who: number, score: number | 'X' | null, name: string): string;
export type Stat = 'putts' | 'penalties';
export type Stats = Record<Stat, (number | null)[]>;
export function statLists(stats?: Stats): [string, (number | null)[]][];
export function statsOn(): boolean;
export function newStats(): Stats;
export function readStats(value: unknown): Stats | undefined;
export function stepStat(value: number | null, by: number): number | null;
export function statRows(stats: Stats | undefined, i: number): string;
export function statSwitch(): string;
export function wireStatSwitch(root: HTMLElement, changed?: () => void): void;
