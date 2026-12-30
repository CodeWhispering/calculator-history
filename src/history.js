/**
 * Histórico de cálculos persistido no localStorage.
 *
 * O armazenamento é injetável para permitir testes sem navegador e para
 * que a calculadora continue funcionando quando o localStorage estiver
 * indisponível (modo privado, cota excedida etc.).
 */

const DEFAULT_KEY = 'calculator-history:v1';
const DEFAULT_LIMIT = 50;

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isValidEntry(entry) {
  return (
    entry !== null &&
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    typeof entry.expression === 'string' &&
    typeof entry.result === 'number' &&
    Number.isFinite(entry.result) &&
    typeof entry.createdAt === 'number'
  );
}

export function createHistory({
  storage = globalThis.localStorage,
  key = DEFAULT_KEY,
  limit = DEFAULT_LIMIT,
  now = () => Date.now(),
} = {}) {
  let entries = load();

  function load() {
    try {
      const raw = storage?.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidEntry).slice(0, limit) : [];
    } catch {
      // Dados corrompidos ou storage bloqueado: começa com histórico vazio.
      return [];
    }
  }

  function persist() {
    try {
      storage?.setItem(key, JSON.stringify(entries));
      return true;
    } catch {
      // Sem persistência, o histórico continua disponível na sessão atual.
      return false;
    }
  }

  return {
    list() {
      return entries.map((entry) => ({ ...entry }));
    },

    add(expression, result) {
      if (typeof expression !== 'string' || expression.trim() === '') {
        throw new TypeError('A expressão deve ser um texto não vazio');
      }
      if (typeof result !== 'number' || !Number.isFinite(result)) {
        throw new TypeError('O resultado deve ser um número finito');
      }
      const entry = { id: createId(), expression, result, createdAt: now() };
      entries = [entry, ...entries].slice(0, limit);
      persist();
      return { ...entry };
    },

    remove(id) {
      const before = entries.length;
      entries = entries.filter((entry) => entry.id !== id);
      if (entries.length !== before) persist();
      return entries.length !== before;
    },

    clear() {
      entries = [];
      persist();
    },

    get size() {
      return entries.length;
    },
  };
}
