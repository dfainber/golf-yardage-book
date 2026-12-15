export type Score = number | 'X' | null;
export interface People { me: string; meId?: string; marks: string; marker: string; markerId: string; third?: string; fourth?: string; email?: string }
export interface Player { name: string; id: string }
export interface Card { club: { id: string; name: string; email?: string }; date: string; tee: string; par: number[]; si: number[]; handicap?: string; mine: Score[]; theirs: Score[][]; people: People; photo?: File }
export const OTHERS: readonly ['marks', 'third', 'fourth'];
export function othersOf(people: People | undefined, theirs: Score[][]): { k: number; name: string; scores: Score[] }[];
export function esc(text: unknown): string;
export function firstName(name: string | undefined): string;
export function shape(score: Score, par: number): { kind: '' | 'under' | 'over'; times: number; more: boolean };
export interface CardRow { label: string; score?: boolean; values: (Score | undefined)[]; cells: (string | number)[]; adds: boolean }
export function scoreRow(label: string, scores: Score[], par: number[]): CardRow;
export function numberRow(label: string, values: (number | null)[], adds?: boolean): CardRow;
export function paperCard(rows: CardRow[], hole: (i: number) => string): string;
export function pencil(score: Score, mark: ReturnType<typeof shape>, seed: number): [path: string, width: number, opacity: number, colour: string][];
export const look: { pencil: boolean };
export const camera: string;
export function mark(score: Score, par: number, seed?: number): string;
export function addCardStyle(): void;
export function lastPeople(): Required<People>;
export function rememberPeople(people: People): void;
export function rename(people: People, key: 'me' | 'marks' | 'marker', name: string, players: Player[]): People;
export function knownPlayers(): Player[];
export function addPlayers(list: Player[]): void;
export function sendFile(file: File, ...more: File[]): Promise<boolean>;
export function suggest(players: Player[], taken: string[], typed?: string): Player[];
export function peopleFields(people: People): string;
export function wirePeople(root: HTMLElement, people: People, changed: (people: People, picked?: string) => void): void;
export function cardOf(card: Card, key: string): Card;
export function cardText(card: Card): string;
export function cardImage(card: Card): HTMLCanvasElement;
export function sum(list: Score[]): number | null;
export function seats(before: People, after: People, theirs: Score[][]): { from: (number | null)[]; ask: number[] };
export type Sheet = (card: Card & { save(people: People, move?: <T>(lists: T[][]) => (T | null)[][]): void; done(): void }) => void;
export const openPlayers: Sheet;
export const openSend: Sheet;
export const openFederation: Sheet;
