![Calculadora com Histórico](.github/banner.png)

# Calculadora com Histórico

[![Testes](https://github.com/CodeWhispering/calculator-history/actions/workflows/testes.yml/badge.svg)](https://github.com/CodeWhispering/calculator-history/actions/workflows/testes.yml)

Calculadora web com **parser próprio** (sem `eval`), prévia do resultado em tempo real, suporte completo ao teclado e **histórico persistente** no navegador.

![Calculadora com histórico — desktop](screenshots/desktop.png)

## O problema

Calculadoras simples perdem o resultado assim que você começa a próxima conta, e muitas implementações em JavaScript usam `eval()`, que executa qualquer texto como código. Este projeto resolve as duas coisas: guarda cada cálculo para reutilização e avalia expressões com um analisador sintático próprio, que só aceita números e operadores.

## Funcionalidades

- Operações `+ − × ÷`, parênteses aninhados e porcentagem (`200 × 10%` = 20)
- Precedência correta de operadores e números negativos (`3 × −2`)
- **Prévia ao vivo**: o resultado aparece enquanto você digita, mesmo com operador ou parêntese pendente
- Correção de imprecisão de ponto flutuante (`0,1 + 0,2` = `0,3`)
- Formatação no padrão brasileiro (`1.234,56`) e notação científica para valores extremos
- Histórico com data/hora, salvo no `localStorage` (até 50 itens)
- Clique em um item do histórico para reutilizar o resultado; remoção individual
- "Limpar histórico" com confirmação em dois cliques, para evitar perdas acidentais
- Mensagens de erro claras: divisão por zero, parêntese não fechado, operador fora de lugar
- Estado vazio, feedback visual de teclas e animação de erro
- Funciona mesmo com `localStorage` bloqueado (o histórico fica só na sessão)
- Responsivo e com respeito a `prefers-reduced-motion`

### Atalhos de teclado

| Tecla | Ação |
|---|---|
| `0–9`, `,` ou `.` | Números e decimal |
| `+ - * /` (ou `x`) | Operadores |
| `( )` `%` | Parênteses e porcentagem |
| `Enter` ou `=` | Calcular |
| `Backspace` | Apagar último caractere |
| `Esc` ou `Delete` | Limpar |

## Tecnologias

- **JavaScript (ES Modules)**, sem framework
- **Vite** (servidor de desenvolvimento e build)
- **Vitest** (testes automatizados)
- HTML5 e CSS3 (Grid, custom properties, media queries)

## Como funciona o cálculo

`src/calculator.js` implementa um **parser descendente recursivo** com esta gramática:

```
expression := term (('+' | '-') term)*
term       := factor (('*' | '/') factor)*
factor     := ('+' | '-') factor | primary ('%')*
primary    := number | '(' expression ')'
```

O texto passa por um *tokenizer* que rejeita qualquer caractere fora de `0-9 . , + - * / ( ) %`. Por isso não existe caminho para executar código digitado pelo usuário.

## Estrutura

```
calculator-history/
├── index.html          # Marcação da interface
├── public/favicon.svg
├── src/
│   ├── calculator.js   # Tokenizer, parser e formatação (lógica pura)
│   ├── input.js        # Regras de edição da expressão a cada tecla (lógica pura)
│   ├── history.js      # Histórico com storage injetável
│   ├── main.js         # Ligação entre a lógica e o DOM
│   └── style.css
├── tests/              # Testes Vitest das três camadas de lógica
└── screenshots/
```

A lógica fica em módulos puros, sem acesso ao DOM, e por isso é testável sem navegador. `main.js` só conecta eventos e renderização.

## Instalação

> **No Windows:** dois cliques em `iniciar.bat` instalam as dependências (só na primeira vez) e abrem o projeto.

Requisitos: **Node.js 20+** e npm.

```bash
git clone https://github.com/CodeWhispering/calculator-history.git
cd calculator-history
npm install
```

## Execução

```bash
npm run dev       # desenvolvimento em http://localhost:5173
npm run build     # build de produção em dist/
npm run preview   # serve o build localmente
```

## Testes

```bash
npm test          # executa uma vez
npm run test:watch
```

Os testes cobrem o tokenizer, a precedência de operadores, a porcentagem, os erros (divisão por zero, parênteses, operadores soltos), as regras de edição (zeros à esquerda, troca de operador, multiplicação implícita), a prévia ao vivo e o histórico (limite, persistência, JSON corrompido, storage indisponível).

## Exemplos de uso

| Você digita | Resultado |
|---|---|
| `1250 × 12%` | `150` |
| `(3,5 + 1,5) ÷ 4` | `1,25` |
| `2(3 + 4)` | `14` (a multiplicação implícita é inserida ao digitar) |
| `0,1 + 0,2` | `0,3` |
| `8 ÷ 0` | "Divisão por zero" |

## Capturas de tela

| Mobile | Erro | Estado vazio |
|---|---|---|
| ![Mobile](screenshots/mobile.png) | ![Erro](screenshots/error-state.png) | ![Vazio](screenshots/empty-state.png) |

## Licença

MIT
