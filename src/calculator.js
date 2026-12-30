/**
 * Motor de cálculo da calculadora.
 *
 * Avalia expressões aritméticas com um parser descendente recursivo,
 * sem usar eval() ou new Function() — nenhum texto digitado é executado
 * como código.
 *
 * Gramática suportada (precedência da menor para a maior):
 *   expression := term (('+' | '-') term)*
 *   term       := factor (('*' | '/') factor)*
 *   factor     := ('+' | '-') factor | primary ('%')*
 *   primary    := number | '(' expression ')'
 */

export class CalcError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalcError';
  }
}

const OPERATORS = new Set(['+', '-', '*', '/', '(', ')', '%']);

/** Converte os símbolos exibidos na interface para os símbolos internos. */
export function normalizeInput(input) {
  return input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/,/g, '.');
}

/** Quebra a expressão em tokens numéricos e de operador. */
export function tokenize(input) {
  if (typeof input !== 'string') {
    throw new CalcError('Expressão inválida');
  }

  const source = normalizeInput(input);
  const tokens = [];
  let i = 0;

  while (i < source.length) {
    const char = source[i];

    if (/\s/.test(char)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(char)) {
      let end = i;
      while (end < source.length && /[0-9.]/.test(source[end])) end += 1;
      const raw = source.slice(i, end);
      const dots = raw.split('.').length - 1;
      if (dots > 1 || raw === '.') {
        throw new CalcError(`Número inválido: ${raw.replace(/\./g, ',')}`);
      }
      tokens.push({ type: 'number', value: Number(raw) });
      i = end;
      continue;
    }

    if (OPERATORS.has(char)) {
      tokens.push({ type: 'operator', value: char });
      i += 1;
      continue;
    }

    throw new CalcError(`Caractere inválido: "${char}"`);
  }

  return tokens;
}

/**
 * Remove ruído de ponto flutuante (ex.: 0.1 + 0.2 → 0.3)
 * limitando o resultado a 12 dígitos significativos.
 */
export function normalizeResult(value) {
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Avalia a expressão e devolve o resultado numérico. */
export function evaluate(input) {
  const tokens = tokenize(input);
  if (tokens.length === 0) {
    throw new CalcError('Digite uma expressão');
  }

  let position = 0;
  const peek = () => tokens[position];
  const consume = () => tokens[position++];
  const isOperator = (symbol) => {
    const token = peek();
    return token?.type === 'operator' && token.value === symbol;
  };

  function expression() {
    let value = term();
    while (isOperator('+') || isOperator('-')) {
      const operator = consume().value;
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function term() {
    let value = factor();
    while (isOperator('*') || isOperator('/')) {
      const operator = consume().value;
      const right = factor();
      if (operator === '/') {
        if (right === 0) throw new CalcError('Divisão por zero');
        value /= right;
      } else {
        value *= right;
      }
    }
    return value;
  }

  function factor() {
    if (isOperator('-')) {
      consume();
      return -factor();
    }
    if (isOperator('+')) {
      consume();
      return factor();
    }
    let value = primary();
    while (isOperator('%')) {
      consume();
      value /= 100;
    }
    return value;
  }

  function primary() {
    const token = consume();
    if (!token) throw new CalcError('Expressão incompleta');
    if (token.type === 'number') return token.value;
    if (token.value === '(') {
      const value = expression();
      if (!isOperator(')')) throw new CalcError('Parêntese não fechado');
      consume();
      return value;
    }
    throw new CalcError(`Operador fora de lugar: ${displaySymbol(token.value)}`);
  }

  const result = expression();

  if (position < tokens.length) {
    const leftover = tokens[position];
    throw new CalcError(
      leftover.type === 'number'
        ? 'Falta um operador entre os números'
        : `Operador fora de lugar: ${displaySymbol(leftover.value)}`,
    );
  }

  if (!Number.isFinite(result)) {
    throw new CalcError('Resultado fora do intervalo suportado');
  }

  return normalizeResult(result);
}

/** Símbolo amigável para mensagens de erro. */
export function displaySymbol(symbol) {
  return { '*': '×', '/': '÷', '-': '−' }[symbol] ?? symbol;
}

/** Formata um número no padrão brasileiro (1.234,56). */
export function formatNumber(value, locale = 'pt-BR') {
  if (Math.abs(value) >= 1e15 || (value !== 0 && Math.abs(value) < 1e-9)) {
    // Ex.: 1.230000e+20 → 1,23e+20
    return value.toExponential(6).replace(/\.?0+e/, 'e').replace('.', ',');
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 10 }).format(value);
}

/** Converte a expressão interna para a forma exibida ao usuário. */
export function toDisplayExpression(expression) {
  return expression
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−')
    .replace(/\./g, ',');
}
