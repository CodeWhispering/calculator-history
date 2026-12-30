import './style.css';
import { evaluate, formatNumber, toDisplayExpression, CalcError } from './calculator.js';
import { createHistory } from './history.js';
import {
  applyInput,
  backspace,
  hasOperator,
  numberToExpression,
  previewExpression,
} from './input.js';

const elements = {
  display: document.querySelector('.display'),
  expression: document.querySelector('#expression'),
  result: document.querySelector('#result'),
  error: document.querySelector('#error'),
  keypad: document.querySelector('#keypad'),
  historyList: document.querySelector('#history-list'),
  historyEmpty: document.querySelector('#history-empty'),
  historyCount: document.querySelector('#history-count'),
  historyClear: document.querySelector('#history-clear'),
  toast: document.querySelector('#toast'),
};

const history = createHistory();
let state = { expression: '', justEvaluated: false };
let clearConfirmTimer = null;
let toastTimer = null;

const timeFormatter = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/* ---------- Renderização ---------- */

function renderDisplay() {
  const { expression, justEvaluated } = state;
  elements.expression.textContent = justEvaluated
    ? state.evaluatedFrom
      ? `${toDisplayExpression(state.evaluatedFrom)} =`
      : ''
    : toDisplayExpression(expression);

  if (expression === '') {
    elements.result.textContent = '0';
    elements.display.dataset.state = 'idle';
    return;
  }

  if (justEvaluated) {
    elements.result.textContent = formatNumber(Number(expression));
    elements.display.dataset.state = 'evaluated';
    return;
  }

  // Prévia ao vivo: mostra o resultado enquanto o usuário digita, sem mensagens de erro.
  elements.display.dataset.state = 'typing';
  const preview = previewExpression(expression);
  if (hasOperator(preview)) {
    try {
      elements.result.textContent = `= ${formatNumber(evaluate(preview))}`;
      return;
    } catch {
      // Prévia impossível (ex.: divisão por zero): o erro só aparece ao pressionar "=".
    }
  }
  elements.result.textContent = preview === '' || hasOperator(preview) ? '…' : toDisplayExpression(preview);
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? timeFormatter.format(date) : dateTimeFormatter.format(date);
}

function renderHistory() {
  const entries = history.list();
  elements.historyList.replaceChildren(
    ...entries.map((entry) => {
      const item = document.createElement('li');
      item.className = 'history__item';

      const reuse = document.createElement('button');
      reuse.type = 'button';
      reuse.className = 'history__reuse';
      reuse.dataset.id = entry.id;
      reuse.title = 'Usar este resultado';

      const expression = document.createElement('span');
      expression.className = 'history__expression';
      expression.textContent = toDisplayExpression(entry.expression);

      const result = document.createElement('span');
      result.className = 'history__result';
      result.textContent = `= ${formatNumber(entry.result)}`;

      const time = document.createElement('time');
      time.className = 'history__time';
      time.dateTime = new Date(entry.createdAt).toISOString();
      time.textContent = formatTimestamp(entry.createdAt);

      reuse.append(expression, result, time);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'history__remove';
      remove.dataset.removeId = entry.id;
      remove.setAttribute('aria-label', `Remover ${toDisplayExpression(entry.expression)} do histórico`);
      remove.textContent = '×';

      item.append(reuse, remove);
      return item;
    }),
  );

  const count = entries.length;
  elements.historyCount.textContent = `${count} ${count === 1 ? 'cálculo' : 'cálculos'}`;
  elements.historyEmpty.hidden = count > 0;
  elements.historyClear.disabled = count === 0;
}

function showError(message) {
  elements.error.textContent = message;
  elements.display.classList.remove('display--shake');
  // Força o reflow para reiniciar a animação em erros consecutivos.
  void elements.display.offsetWidth;
  elements.display.classList.add('display--shake');
}

function clearError() {
  elements.error.textContent = '';
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('toast--visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('toast--visible'), 1800);
}

/* ---------- Ações ---------- */

function handleInput(input) {
  clearError();
  state = applyInput(state, input);
  renderDisplay();
}

function handleEquals() {
  if (state.expression === '' || state.justEvaluated) return;
  try {
    const result = evaluate(state.expression);
    history.add(state.expression, result);
    state = {
      expression: numberToExpression(result),
      justEvaluated: true,
      evaluatedFrom: state.expression,
    };
    clearError();
    renderDisplay();
    renderHistory();
  } catch (error) {
    showError(error instanceof CalcError ? error.message : 'Não foi possível calcular');
  }
}

function handleClear() {
  state = { expression: '', justEvaluated: false };
  clearError();
  renderDisplay();
}

function handleBackspace() {
  clearError();
  state = state.justEvaluated ? { expression: '', justEvaluated: false } : backspace(state);
  renderDisplay();
}

function flashKey(selector) {
  const key = elements.keypad.querySelector(selector);
  if (!key) return;
  key.classList.add('key--pressed');
  setTimeout(() => key.classList.remove('key--pressed'), 120);
}

/* ---------- Eventos ---------- */

elements.keypad.addEventListener('click', (event) => {
  const key = event.target.closest('button');
  if (!key) return;
  // Clique de mouse/toque (detail > 0): solta o foco para o teclado físico
  // continuar controlando a calculadora sem acionar o botão focado.
  if (event.detail > 0) key.blur();
  if (key.dataset.input) handleInput(key.dataset.input);
  else if (key.dataset.action === 'equals') handleEquals();
  else if (key.dataset.action === 'clear') handleClear();
  else if (key.dataset.action === 'backspace') handleBackspace();
});

const KEY_MAP = { ',': '.', x: '*', X: '*' };

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = KEY_MAP[event.key] ?? event.key;

  if (/^[0-9+\-*/().%]$/.test(key)) {
    event.preventDefault();
    handleInput(key);
    flashKey(`[data-input="${CSS.escape(key)}"]`);
  } else if (key === 'Enter' || key === '=') {
    event.preventDefault();
    handleEquals();
    flashKey('[data-action="equals"]');
  } else if (key === 'Backspace') {
    event.preventDefault();
    handleBackspace();
    flashKey('[data-action="backspace"]');
  } else if (key === 'Escape' || key === 'Delete') {
    handleClear();
    flashKey('[data-action="clear"]');
  }
});

elements.historyList.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-id]');
  if (removeButton) {
    history.remove(removeButton.dataset.removeId);
    renderHistory();
    return;
  }

  const reuseButton = event.target.closest('[data-id]');
  if (!reuseButton) return;
  const entry = history.list().find((item) => item.id === reuseButton.dataset.id);
  if (!entry) return;
  state = {
    expression: numberToExpression(entry.result),
    justEvaluated: true,
    evaluatedFrom: entry.expression,
  };
  clearError();
  renderDisplay();
  showToast(`Resultado ${formatNumber(entry.result)} carregado`);
});

// Limpar exige um segundo clique em até 3 s, evitando perdas acidentais.
elements.historyClear.addEventListener('click', () => {
  if (elements.historyClear.dataset.confirm === 'true') {
    clearTimeout(clearConfirmTimer);
    history.clear();
    elements.historyClear.dataset.confirm = 'false';
    elements.historyClear.textContent = 'Limpar';
    renderHistory();
    showToast('Histórico apagado');
    return;
  }
  elements.historyClear.dataset.confirm = 'true';
  elements.historyClear.textContent = 'Confirmar?';
  clearConfirmTimer = setTimeout(() => {
    elements.historyClear.dataset.confirm = 'false';
    elements.historyClear.textContent = 'Limpar';
  }, 3000);
});

elements.display.addEventListener('animationend', () => {
  elements.display.classList.remove('display--shake');
});

renderDisplay();
renderHistory();
