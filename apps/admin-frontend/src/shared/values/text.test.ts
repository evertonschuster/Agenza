import { describe, expect, it } from 'vitest';
import { optionalText, requiredText } from './text';

const name = requiredText({
  maxLength: 5,
  required: 'Informe o nome.',
  tooLong: 'O nome deve ter no máximo 5 caracteres.',
});

const notes = optionalText({
  maxLength: 5,
  tooLong: 'A observação deve ter no máximo 5 caracteres.',
});

function messageOf(schema: typeof name | typeof notes, input: string) {
  return schema.safeParse(input).error?.issues[0]?.message;
}

describe('requiredText', () => {
  it('devolve o texto sem os espaços das pontas', () => {
    expect(name.parse('  Ana  ')).toBe('Ana');
  });

  it('pede o texto quando está vazio ou só tem espaços', () => {
    expect(messageOf(name, '')).toBe('Informe o nome.');
    expect(messageOf(name, '   ')).toBe('Informe o nome.');
  });

  it('aceita exatamente o limite e recusa o que passa dele', () => {
    expect(name.parse('abcde')).toBe('abcde');
    expect(messageOf(name, 'abcdef')).toBe('O nome deve ter no máximo 5 caracteres.');
  });

  it('conta o limite depois de tirar os espaços', () => {
    expect(name.parse('  abcde  ')).toBe('abcde');
  });
});

describe('optionalText', () => {
  it('devolve o texto sem os espaços das pontas', () => {
    expect(notes.parse('  oi  ')).toBe('oi');
  });

  it('devolve null quando está vazio ou só tem espaços', () => {
    expect(notes.parse('')).toBeNull();
    expect(notes.parse('   ')).toBeNull();
  });

  it('aceita exatamente o limite e recusa o que passa dele', () => {
    expect(notes.parse('abcde')).toBe('abcde');
    expect(messageOf(notes, 'abcdef')).toBe('A observação deve ter no máximo 5 caracteres.');
  });
});
