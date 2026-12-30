import { describe, it, expect } from 'vitest';
import {
  evaluate,
  tokenize,
  formatNumber,
  toDisplayExpression,
  normalizeResult,
  CalcError,
} from '../src/calculator.js';

describe('tokenize', () => {
  it('separa números e operadores', () => {
    expect(tokenize('12+3.5')).toEqual([
      { type: 'number', value: 12 },
      { type: 'operator', value: '+' },
      { type: 'number', value: 3.5 },
    ]);
  });

  it('aceita símbolos da interface e vírgula decimal', () => {
    expect(tokenize('2×3÷4−1,5').map((t) => t.value)).toEqual([2, '*', 3, '/', 4, '-', 1.5]);
  });

  it('ignora espaços', () => {
    expect(tokenize(' 1 +  2 ')).toHaveLength(3);
  });

  it('rejeita caracteres desconhecidos', () => {
    expect(() => tokenize('2+a')).toThrow(CalcError);
    expect(() => tokenize('alert(1)')).toThrow(/Caractere inválido/);
  });

  it('rejeita números com mais de um ponto decimal', () => {
    expect(() => tokenize('1.2.3')).toThrow(/Número inválido/);
    expect(() => tokenize('.')).toThrow(/Número inválido/);
  });

  it('rejeita entrada que não é texto', () => {
    expect(() => tokenize(42)).toThrow(CalcError);
  });
});

describe('evaluate', () => {
  it.each([
    ['1+2', 3],
    ['10-4', 6],
    ['6*7', 42],
    ['9/2', 4.5],
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['10-2-3', 5],
    ['100/10/2', 5],
    ['-5+2', -3],
    ['--5', 5],
    ['3*-2', -6],
    ['+7', 7],
    ['50%', 0.5],
    ['200*10%', 20],
    ['((1+2)*(3+4))', 21],
    ['.5+.5', 1],
  ])('%s = %s', (expression, expected) => {
    expect(evaluate(expression)).toBe(expected);
  });

  it('corrige imprecisão de ponto flutuante', () => {
    expect(evaluate('0.1+0.2')).toBe(0.3);
    expect(evaluate('1.1*3')).toBe(3.3);
  });

  it('não devolve zero negativo', () => {
    expect(Object.is(evaluate('-0*5'), 0)).toBe(true);
  });

  it('bloqueia divisão por zero', () => {
    expect(() => evaluate('5/0')).toThrow('Divisão por zero');
    expect(() => evaluate('5/(2-2)')).toThrow('Divisão por zero');
  });

  it('detecta parênteses sem fechamento', () => {
    expect(() => evaluate('(1+2')).toThrow('Parêntese não fechado');
  });

  it('detecta parêntese de fechamento sobrando', () => {
    expect(() => evaluate('1+2)')).toThrow(/Operador fora de lugar: \)/);
  });

  it('detecta expressões incompletas', () => {
    expect(() => evaluate('5+')).toThrow('Expressão incompleta');
    expect(() => evaluate('*5')).toThrow(/Operador fora de lugar: ×/);
  });

  it('detecta números sem operador entre eles', () => {
    expect(() => evaluate('(2)3')).toThrow('Falta um operador entre os números');
  });

  it('rejeita expressão vazia', () => {
    expect(() => evaluate('')).toThrow('Digite uma expressão');
    expect(() => evaluate('   ')).toThrow('Digite uma expressão');
  });

  it('rejeita resultados infinitos', () => {
    expect(() => evaluate('1' + '0'.repeat(200) + '*' + '1' + '0'.repeat(200))).toThrow(
      /fora do intervalo/,
    );
  });
});

describe('normalizeResult', () => {
  it('mantém inteiros grandes', () => {
    expect(normalizeResult(123456789)).toBe(123456789);
  });
});

describe('formatação', () => {
  it('usa o padrão brasileiro', () => {
    expect(formatNumber(1234.5)).toBe('1.234,5');
    expect(formatNumber(-0.25)).toBe('-0,25');
  });

  it('usa notação científica para valores extremos', () => {
    expect(formatNumber(1e20)).toBe('1e+20');
    expect(formatNumber(1.23e20)).toBe('1,23e+20');
    expect(formatNumber(-2.5e-12)).toBe('-2,5e-12');
  });

  it('converte a expressão para exibição', () => {
    expect(toDisplayExpression('2*3/4-1.5')).toBe('2×3÷4−1,5');
  });
});
