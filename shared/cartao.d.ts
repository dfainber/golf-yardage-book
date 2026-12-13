export type Score = number | 'X' | null;
export interface People { me: string; meId?: string; marks: string; marker: string; markerId: string; email?: string }
export interface Player { name: string; id: string }
export interface Card { club: { id: string; name: string }; date: string; tee: string; par: number[]; mine: Score[]; theirs: Score[]; people: People }
export function esc(text: unknown): string;
export function firstName(name: string | undefined): string;
export function shape(score: Score, par: number): { kind: '' | 'under' | 'over'; times: number };
export function mark(score: Score, par: number): string;
export function addCardStyle(): void;
export function lastPeople(): Required<People>;
export function rememberPeople(people: People): void;
export function rename(people: People, key: 'me' | 'marks' | 'marker', name: string, players: Player[]): People;
export function suggest(players: Player[], taken: string[], typed?: string): Player[];
export function peopleFields(people: People): string;
export function wirePeople(root: HTMLElement, people: People, changed: (people: People, picked?: string) => void): void;
export function cardText(card: Card): string;
export function cardImage(card: Card): HTMLCanvasElement;
export function openFederation(card: Card & { save(people: People): void; done(): void }): void;
