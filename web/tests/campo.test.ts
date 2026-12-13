import { expect, test } from 'vitest';
import map from '@course/course-map.json';
import maps from '@course/map.json';
import { closestHole, onCourse } from '../../shared/campo.js';

test('a tap goes to the closest hole, and to none when far from all', () => {
  const routes = [[[0, 0], [10, 0]], [[0, 20], [5, 20], [5, 30]]];
  expect(closestHole(routes, [5, 3], 8)).toBe(1);
  expect(closestHole(routes, [6, 28], 8)).toBe(2);
  expect(closestHole(routes, [50, 50], 8)).toBe(0);
});

test('the blue dot: the origin of each hole map falls on its white tee, outside the course there is none', () => {
  maps.holes.forEach((h, i) => {
    const [x, y] = onCourse(map, h.origin[0], h.origin[1])!, [tx, ty] = map.routes[i][0];
    expect(Math.hypot(x - tx, y - ty)).toBeLessThan(0.2);
  });
  expect(onCourse(map, -23.5, -46.6)).toBeUndefined();
});

test('every hole has its number on the drawing', () => {
  expect(map.svg.match(/data-hole="\d+"/g)).toHaveLength(18);
});
