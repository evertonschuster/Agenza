import { describe, expect, it } from 'vitest';
import { serviceModalityLabel } from './serviceModality';

describe('serviceModalityLabel', () => {
  it('diz Presencial quando só atende presencialmente', () => {
    expect(serviceModalityLabel({ attendsInPerson: true, attendsOnline: false })).toBe(
      'Presencial',
    );
  });

  it('diz Online quando só atende online', () => {
    expect(serviceModalityLabel({ attendsInPerson: false, attendsOnline: true })).toBe('Online');
  });

  it('diz Presencial e online quando atende nos dois formatos', () => {
    expect(serviceModalityLabel({ attendsInPerson: true, attendsOnline: true })).toBe(
      'Presencial e online',
    );
  });
});
