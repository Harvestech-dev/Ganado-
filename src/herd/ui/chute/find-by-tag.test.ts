import { describe, expect, it } from 'vitest';
import { findByTag } from './find-by-tag';

const herd = ['101', '112', '120', '121', '212', 'P12'].map((tag) => ({ tag }));
const tags = (query: string) => findByTag(herd, query).map((animal) => animal.tag);

describe('findByTag', () => {
  it('finds the tags that contain what was typed: the exact one first, then the ones that start with it, then the rest', () => {
    expect(tags('12')).toEqual(['120', '121', '112', '212', 'P12']);
    expect(tags('112')).toEqual(['112']);
  });

  it('keeps the herd order within each group', () => {
    expect(tags('1')).toEqual(['101', '112', '120', '121', '212', 'P12']);
  });

  it('ignores a leading #, surrounding spaces and letter case', () => {
    expect(tags(' #p12 ')).toEqual(['P12']);
  });

  it('finds nothing for an empty query or one that matches no tag', () => {
    expect(tags('')).toEqual([]);
    expect(tags('  # ')).toEqual([]);
    expect(tags('999')).toEqual([]);
  });
});
