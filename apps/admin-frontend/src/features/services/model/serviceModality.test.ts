import { describe, expect, it } from 'vitest';
import { serviceModalityKind } from './serviceModality';

describe('serviceModalityKind', () => {
  it('diz inPerson quando só atende presencialmente', () => {
    expect(serviceModalityKind({ attendsInPerson: true, attendsOnline: false })).toBe('inPerson');
  });

  it('diz online quando só atende online', () => {
    expect(serviceModalityKind({ attendsInPerson: false, attendsOnline: true })).toBe('online');
  });

  it('diz both quando atende nos dois formatos', () => {
    expect(serviceModalityKind({ attendsInPerson: true, attendsOnline: true })).toBe('both');
  });
});
