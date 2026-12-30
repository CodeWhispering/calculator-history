import { describe, it, expect, beforeEach } from 'vitest';
import { createHistory } from '../src/history.js';

/** Storage em memória com a mesma interface do localStorage. */
function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}

describe('createHistory', () => {
  let storage;

  beforeEach(() => {
    storage = memoryStorage();
  });

  it('começa vazio', () => {
    expect(createHistory({ storage }).list()).toEqual([]);
  });

  it('adiciona entradas no topo e persiste', () => {
    const history = createHistory({ storage, key: 'k' });
    history.add('1+1', 2);
    history.add('2*3', 6);

    expect(history.list().map((e) => e.expression)).toEqual(['2*3', '1+1']);
    expect(JSON.parse(storage.data.k)).toHaveLength(2);
  });

  it('recarrega o que foi salvo', () => {
    createHistory({ storage, key: 'k' }).add('5-1', 4);
    const reloaded = createHistory({ storage, key: 'k' });
    expect(reloaded.list()[0]).toMatchObject({ expression: '5-1', result: 4 });
  });

  it('respeita o limite de entradas', () => {
    const history = createHistory({ storage, limit: 3 });
    for (let i = 1; i <= 5; i += 1) history.add(`${i}+0`, i);
    expect(history.list().map((e) => e.result)).toEqual([5, 4, 3]);
  });

  it('remove uma entrada pelo id', () => {
    const history = createHistory({ storage });
    const first = history.add('1+1', 2);
    history.add('2+2', 4);

    expect(history.remove(first.id)).toBe(true);
    expect(history.remove('inexistente')).toBe(false);
    expect(history.size).toBe(1);
  });

  it('limpa tudo', () => {
    const history = createHistory({ storage, key: 'k' });
    history.add('1+1', 2);
    history.clear();
    expect(history.list()).toEqual([]);
    expect(storage.data.k).toBe('[]');
  });

  it('ignora JSON corrompido', () => {
    storage = memoryStorage({ k: '{não é json' });
    expect(createHistory({ storage, key: 'k' }).list()).toEqual([]);
  });

  it('descarta entradas com formato inválido', () => {
    const valid = { id: 'a', expression: '1+1', result: 2, createdAt: 1 };
    storage = memoryStorage({ k: JSON.stringify([valid, { foo: 1 }, null, { ...valid, result: 'x' }]) });
    expect(createHistory({ storage, key: 'k' }).list()).toEqual([valid]);
  });

  it('continua funcionando se o storage falhar', () => {
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cota excedida');
      },
    };
    const history = createHistory({ storage: broken });
    history.add('1+1', 2);
    expect(history.size).toBe(1);
  });

  it('valida os argumentos de add', () => {
    const history = createHistory({ storage });
    expect(() => history.add('', 1)).toThrow(TypeError);
    expect(() => history.add('1/0', Infinity)).toThrow(TypeError);
    expect(() => history.add('x', '2')).toThrow(TypeError);
  });

  it('usa o relógio injetado', () => {
    const history = createHistory({ storage, now: () => 1700000000000 });
    expect(history.add('1+1', 2).createdAt).toBe(1700000000000);
  });

  it('devolve cópias, sem expor o estado interno', () => {
    const history = createHistory({ storage });
    history.add('1+1', 2);
    history.list()[0].result = 999;
    expect(history.list()[0].result).toBe(2);
  });
});
