/**
 * Regras de edição da expressão (o que acontece ao pressionar cada tecla).
 * Funções puras: recebem o estado atual e devolvem o próximo estado.
 *
 * Estado: { expression: string, justEvaluated: boolean }
 */

const BINARY_OPERATORS = ['+', '-', '*', '/'];
const DIGITS = /^[0-9]$/;

/** Converte um número em texto aceito pelo tokenizer (sem notação científica). */
export function numberToExpression(value) {
  const text = String(value);
  if (!/e/i.test(text)) return text;
  return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 });
}

function lastChar(expression) {
  return expression.at(-1) ?? '';
}

/** Trecho numérico em edição no final da expressão (ex.: "12+3.4" → "3.4"). */
function currentNumber(expression) {
  const match = expression.match(/[0-9.]*$/);
  return match ? match[0] : '';
}

function countOpenParens(expression) {
  let open = 0;
  for (const char of expression) {
    if (char === '(') open += 1;
    if (char === ')') open -= 1;
  }
  return open;
}

export function applyInput(state, input) {
  const { expression, justEvaluated } = state;
  const last = lastChar(expression);

  if (DIGITS.test(input)) {
    if (justEvaluated) return { expression: input, justEvaluated: false };
    if (last === ')' || last === '%') return { expression: `${expression}*${input}`, justEvaluated: false };
    // Evita zeros à esquerda: "0" + "5" vira "5", mas "0." + "5" continua "0.5".
    if (currentNumber(expression) === '0') {
      return { expression: expression.slice(0, -1) + input, justEvaluated: false };
    }
    return { expression: expression + input, justEvaluated: false };
  }

  if (input === '.') {
    if (justEvaluated) return { expression: '0.', justEvaluated: false };
    if (currentNumber(expression).includes('.')) return state;
    if (last === ')' || last === '%') return { expression: `${expression}*0.`, justEvaluated: false };
    const prefix = currentNumber(expression) === '' ? '0.' : '.';
    return { expression: expression + prefix, justEvaluated: false };
  }

  if (BINARY_OPERATORS.includes(input)) {
    if (expression === '') {
      return input === '-' ? { expression: '-', justEvaluated: false } : state;
    }
    if (last === '(') {
      return input === '-' ? { expression: expression + '-', justEvaluated: false } : state;
    }
    if (BINARY_OPERATORS.includes(last)) {
      // Permite número negativo depois de × ou ÷ (ex.: 5 × −2).
      if (input === '-' && (last === '*' || last === '/')) {
        return { expression: expression + '-', justEvaluated: false };
      }
      // Troca o operador anterior (e um eventual sinal negativo pendurado).
      const trimmed = expression.replace(/[+\-*/]+$/, '');
      if (trimmed === '') return input === '-' ? { expression: '-', justEvaluated: false } : state;
      return { expression: trimmed + input, justEvaluated: false };
    }
    if (last === '.') return { expression: expression.slice(0, -1) + input, justEvaluated: false };
    return { expression: expression + input, justEvaluated: false };
  }

  if (input === '(') {
    if (justEvaluated) return { expression: '(', justEvaluated: false };
    if (DIGITS.test(last) || last === ')' || last === '%') {
      return { expression: `${expression}*(`, justEvaluated: false };
    }
    return { expression: expression + '(', justEvaluated: false };
  }

  if (input === ')') {
    const canClose = countOpenParens(expression) > 0 && (DIGITS.test(last) || last === ')' || last === '%');
    return canClose ? { expression: expression + ')', justEvaluated: false } : state;
  }

  if (input === '%') {
    const canApply = DIGITS.test(last) || last === ')';
    return canApply ? { expression: expression + '%', justEvaluated: false } : state;
  }

  return state;
}

export function backspace(state) {
  return { expression: state.expression.slice(0, -1), justEvaluated: false };
}

/**
 * Versão "completável" da expressão para a prévia ao vivo:
 * descarta operadores/parênteses pendentes no final e fecha os parênteses abertos.
 * Ex.: "(1024/8-" → "(1024/8)"
 */
export function previewExpression(expression) {
  let trimmed = expression;
  while (/[+\-*/(.]$/.test(trimmed)) trimmed = trimmed.slice(0, -1);
  const open = Math.max(0, countOpenParens(trimmed));
  return trimmed + ')'.repeat(open);
}

export function hasOperator(expression) {
  return /[+\-*/%(]/.test(expression.replace(/^-/, ''));
}
