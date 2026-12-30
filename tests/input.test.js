import { describe, it, expect } from 'vitest';
import {
  applyInput,
  backspace,
  hasOperator,
  numberToExpression,
  previewExpression,
} from '../src/input.js';

/** Aplica uma sequência de teclas a partir do estado vazio. */
function type(keys, initial = { expression: '', justEvaluated: false }) {
  return [...keys].reduce((state, key) => applyInput(state, key), initial);
}

describe('applyInput', () => {
  it('monta números e operações', () => {
    expect(type('12+3').expression).toBe('12+3');
  });

  it('remove zeros à esquerda', () => {
    expect(type('007').expression).toBe('7');
    expect(type('1+05').expression).toBe('1+5');
  });

  it('completa o decimal com zero', () => {
    expect(type('.5').expression).toBe('0.5');
    expect(type('2+.').expression).toBe('2+0.');
  });

  it('ignora um segundo ponto no mesmo número', () => {
    expect(type('1.2.3').expression).toBe('1.23');
  });

  it('troca o operador quando dois são digitados em seguida', () => {
    expect(type('5+*').expression).toBe('5*');
    expect(type('5-+').expression).toBe('5+');
  });

  it('permite número negativo depois de multiplicação ou divisão', () => {
    expect(type('5*-2').expression).toBe('5*-2');
    expect(type('5/-2').expression).toBe('5/-2');
  });

  it('substitui o par "×−" inteiro ao trocar de operador', () => {
    expect(type('5*-+').expression).toBe('5+');
  });

  it('só aceita menos como primeiro caractere', () => {
    expect(type('*').expression).toBe('');
    expect(type('-3').expression).toBe('-3');
  });

  it('insere multiplicação implícita antes de parêntese', () => {
    expect(type('2(').expression).toBe('2*(');
    expect(type('(1)2').expression).toBe('(1)*2');
  });

  it('só fecha parêntese quando há um aberto', () => {
    expect(type('2)').expression).toBe('2');
    expect(type('(2)').expression).toBe('(2)');
    expect(type('(2+)').expression).toBe('(2+');
  });

  it('só aplica porcentagem depois de número ou parêntese', () => {
    expect(type('%').expression).toBe('');
    expect(type('50%').expression).toBe('50%');
  });

  it('começa um novo número depois de um resultado', () => {
    const evaluated = { expression: '42', justEvaluated: true };
    expect(type('7', evaluated).expression).toBe('7');
  });

  it('continua a conta a partir do resultado ao digitar operador', () => {
    const evaluated = { expression: '42', justEvaluated: true };
    expect(type('+1', evaluated).expression).toBe('42+1');
  });

  it('remove ponto solto antes de operador', () => {
    expect(type('5.+').expression).toBe('5+');
  });
});

describe('backspace', () => {
  it('apaga o último caractere', () => {
    expect(backspace({ expression: '123', justEvaluated: false }).expression).toBe('12');
  });

  it('não quebra com expressão vazia', () => {
    expect(backspace({ expression: '', justEvaluated: false }).expression).toBe('');
  });
});

describe('previewExpression', () => {
  it('ignora operadores pendentes no final', () => {
    expect(previewExpression('1024/8-')).toBe('1024/8');
    expect(previewExpression('5*-')).toBe('5');
    expect(previewExpression('2.')).toBe('2');
  });

  it('fecha parênteses abertos', () => {
    expect(previewExpression('(1+2')).toBe('(1+2)');
    expect(previewExpression('((1+2)*(3')).toBe('((1+2)*(3))');
    expect(previewExpression('2*(')).toBe('2');
  });

  it('mantém expressões completas', () => {
    expect(previewExpression('3+4')).toBe('3+4');
  });
});

describe('hasOperator', () => {
  it('ignora o sinal negativo inicial', () => {
    expect(hasOperator('-5')).toBe(false);
    expect(hasOperator('-5+1')).toBe(true);
  });
});

describe('numberToExpression', () => {
  it('evita notação científica', () => {
    expect(numberToExpression(1e21)).toBe('1000000000000000000000');
    expect(numberToExpression(1.5)).toBe('1.5');
  });
});
