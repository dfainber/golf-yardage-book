export interface CourseMap { width: number; height: number; z: number; x0: number; y0: number; k: number; routes: number[][][]; svg: string }
export function closestHole(routes: number[][][], point: number[], reach: number): number;
export function onCourse(map: CourseMap, lat: number, lon: number): [number, number] | undefined;
export function courseMenu(box: Element, map: CourseMap, pick: (hole: number) => void): { mark(hole: number): void; here(point?: [number, number]): void };
export function offline(line: HTMLElement, files: string[], tries?: number): Promise<void>;
