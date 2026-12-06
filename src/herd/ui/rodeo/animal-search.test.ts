import { describe, expect, it } from 'vitest';
import { matchesSearch } from './animal-search';

const animal = { tag: '1140', rfid: '032 0000 10148140' };

describe('matchesSearch', () => {
  it('matches everything when the query is blank', () => {
    expect(matchesSearch(animal, '  ')).toBe(true);
  });

  it('matches part of the tag, ignoring case and spaces around', () => {
    expect(matchesSearch(animal, ' 114 ')).toBe(true);
    expect(matchesSearch({ tag: 'AB-12', rfid: null }, 'ab')).toBe(true);
    expect(matchesSearch(animal, '999')).toBe(false);
  });

  it('matches part of the RFID ignoring its spaces', () => {
    expect(matchesSearch(animal, '10148140')).toBe(true);
    expect(matchesSearch(animal, '0000 1014')).toBe(true);
    expect(matchesSearch({ tag: '7', rfid: null }, '0320')).toBe(false);
  });
});
