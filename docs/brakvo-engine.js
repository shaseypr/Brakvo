/* Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   © 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.
   Engine compartido: playground web (docs/index.html) y Brakvo Cloud (cloud/worker.mjs).
   Sandbox puro: sin red, sin archivos, sin shell, sin eval. */
'use strict';
/* Brakvo playground engine: pure JS subset interpreter.
   No dynamic code execution, no network, no DOM. Exposes
   globalThis.BrakvoPlayground = { runBrakvo, examples }.
   runBrakvo(source) -> { output, error }  (error is null on success) */

const BRAKVO_EXAMPLES = [
  {
    id: 'es-fib',
    label: 'Español — fib, segun y estructura',
    code: [
      '// brakvo:es',
      'estructura Persona {',
      '  nombre: texto,',
      '  edad: entero',
      '}',
      '',
      'funcion fib(n) {',
      '  si n < 2 { retorna n }',
      '  retorna fib(n - 1) + fib(n - 2)',
      '}',
      '',
      'sea ana = Persona{ nombre: "Ana", edad: 30 }',
      'imprimir("Hola ${ana.nombre}, tienes ${ana.edad} años")',
      'imprimir("fib(10) = ${fib(10)}")',
      '',
      'segun fib(6) {',
      '  cuando 8 { imprimir("segun: ocho") }',
      '  sino { imprimir("segun: otro") }',
      '}',
      '',
      'para i en 1..=3 {',
      '  imprimir("vuelta ${i}")',
      '}'
    ].join('\n')
  },
  {
    id: 'en-hello',
    label: 'English — struct, for, match, try/catch',
    code: [
      '// brakvo:en',
      'struct Person {',
      '  name: string,',
      '  age: int',
      '}',
      '',
      'fn greet(person) {',
      '  return "Hello, ${person.name}!"',
      '}',
      '',
      'let ana = Person({ name: "Ana", age: 30 })',
      'print(greet(ana))',
      '',
      'let total = 0',
      'for i in 1..=4 { total += i }',
      'print("total = ${total}")',
      '',
      'match total {',
      '  case 10 { print("match: ten") }',
      '  default { print("match: other") }',
      '}',
      '',
      'try { fail("boom") } catch err { print("caught: ${err}") }'
    ].join('\n')
  },
  {
    id: 'es-listas',
    label: 'Español — listas, mapas, closures e intenta',
    code: [
      '// brakvo:es',
      'sea numeros = [3, 1, 4]',
      'agregar(numeros, 1)',
      'sea datos = {"ciudad": "Juncos", "activo": verdadero}',
      'imprimir("largo=${largo(numeros)} minimo=${minimo(numeros)} maximo=${maximo(numeros)}")',
      'imprimir("claves=${claves(datos)} ciudad=${datos["ciudad"]}")',
      '',
      'sea hacerContador = funcion() {',
      '  sea n = 0',
      '  retorna funcion() { n += 1; retorna n }',
      '}',
      'sea contar = hacerContador()',
      'imprimir("contador: ${contar()}, ${contar()}")',
      '',
      'intenta { falla("ups") } captura e { imprimir("capturado: ${e}") }',
      'afirma(largo(numeros) == 4, "largo incorrecto")',
      'imprimir("tipo=${tipo(numeros)} texto=${texto(42)} entero=${entero("7") + 1} decimal=${decimal(7) / 2} absoluto=${absoluto(-5)}")'
    ].join('\n')
  },
  {
    id: 'en-loops',
    label: 'English — while, loop, break/continue, builtins',
    code: [
      '// brakvo:en',
      'let i = 0',
      'let seen = []',
      'while i < 6 {',
      '  i += 1',
      '  if i == 2 { continue }',
      '  if i == 5 { break }',
      '  push(seen, i)',
      '}',
      'print("seen=${seen} len=${len(seen)}")',
      '',
      'loop { print("loop once"); break }',
      '',
      'const limit = max(3, 9, 4)',
      'print("limit=${limit} min=${min(seen)} abs=${abs(-2)} type=${type(seen)}")',
      'print("str=${str(12)} int=${int("8") + 1} float=${float(7) / 2}")',
      '',
      'let person = {"name": "Ana"}',
      'print("keys=${keys(person)} name=${person.name}")',
      'assert(len(seen) == 3, "seen length")'
    ].join('\n')
  },
  {
    id: 'es-librerias',
    label: 'Español — librerías: usar "matematicas", "dinero", "estadistica"',
    code: [
      '// brakvo:es',
      'usar "matematicas", "dinero", "estadistica", "texto"',
      '',
      'sea precios = [10, 20, 30]',
      'imprimir("raíz de 81 = ${matematicas.raiz(81)}")',
      'imprimir("promedio = ${estadistica.promedio(precios)}")',
      'imprimir("total con impuesto = ${dinero.formatear(dinero.con_impuesto(100, 11.5))}")',
      'imprimir(texto.mayusculas("juncos, puerto rico"))'
    ].join('\n')
  },
  {
    id: 'en-libraries',
    label: 'English — libraries: use "math", "money", "stats"',
    code: [
      '// brakvo:en',
      'use "math", "money", "stats", "text"',
      '',
      'let prices = [10, 20, 30]',
      'print("sqrt of 81 = ${math.sqrt(81)}")',
      'print("mean = ${stats.mean(prices)}")',
      'print("total with tax = ${money.format(money.with_tax(100, 11.5))}")',
      'print(text.upper("juncos, puerto rico"))'
    ].join('\n')
  }
];

class BrakvoError extends Error {
  constructor(message, line, opts) {
    super(message);
    this.line = line || null;
    this.fatal = !!(opts && opts.fatal);
    this.isFail = !!(opts && opts.isFail);
    this.value = opts ? opts.value : undefined;
  }
}
class ReturnSignal { constructor(value) { this.value = value; } }
class BreakSignal {}
class ContinueSignal {}

function normWord(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function tr(lang, es, en) { return lang === 'en' ? en : es; }

/* ---------------- Tokenizer ---------------- */
function tokenize(src, lang) {
  const tokens = [];
  let i = 0, line = 1;
  const isDigit = c => c >= '0' && c <= '9';
  const isIdStart = c => /[A-Za-z_À-ÖØ-öø-ÿ]/.test(c);
  const isIdChar = c => /[A-Za-z0-9_À-ÖØ-öø-ÿ]/.test(c);
  const err = (es, en, atLine) => { throw new BrakvoError(tr(lang, es, en), atLine || line); };

  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const startLine = line;
      i += 2;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\n') line++;
        if (src[i] === '*' && src[i + 1] === '/') { i += 2; closed = true; break; }
        i++;
      }
      if (!closed) err('Comentario /* sin cerrar', 'Unterminated /* comment', startLine);
      continue;
    }
    if (c === '"' || c === "'") {
      const quote = c, startLine = line;
      i++;
      const parts = [];
      let buf = '';
      let closed = false;
      while (i < src.length) {
        const ch = src[i];
        if (ch === quote) { i++; closed = true; break; }
        if (ch === '\n') err('Texto sin cerrar en la misma línea', 'String not closed on the same line', startLine);
        if (ch === '\\') {
          const n = src[i + 1];
          if (n === 'n') buf += '\n';
          else if (n === 't') buf += '\t';
          else if (n === 'r') buf += '\r';
          else if (n === '\\') buf += '\\';
          else if (n === '"') buf += '"';
          else if (n === "'") buf += "'";
          else if (n === '$' && src[i + 2] === '{') { buf += '${'; i++; }
          else if (n === undefined) err('Texto sin cerrar', 'Unterminated string', startLine);
          else buf += n;
          i += 2;
          continue;
        }
        if (ch === '$' && src[i + 1] === '{') {
          if (buf) { parts.push({ lit: buf }); buf = ''; }
          let depth = 1, j = i + 2, inner = '';
          while (j < src.length && depth > 0) {
            const d = src[j];
            if (d === '"' || d === "'") {
              const q = d; inner += d; j++;
              while (j < src.length && src[j] !== q) {
                if (src[j] === '\\') { inner += src[j] + (src[j + 1] || ''); j += 2; }
                else { inner += src[j]; j++; }
              }
              if (j < src.length) { inner += src[j]; j++; }
              continue;
            }
            if (d === '{') depth++;
            if (d === '}') { depth--; if (depth === 0) { j++; break; } }
            if (d === '\n') line++;
            inner += d; j++;
          }
          if (depth !== 0) err('Interpolación ${...} sin cerrar', 'Unterminated ${...} interpolation', startLine);
          parts.push({ src: inner });
          i = j;
          continue;
        }
        buf += ch; i++;
      }
      if (!closed) err('Texto sin cerrar', 'Unterminated string', startLine);
      if (buf || parts.length === 0) parts.push({ lit: buf });
      tokens.push({ t: 'str', v: parts, line: startLine });
      continue;
    }
    if (isDigit(c)) {
      const startLine = line;
      let text = '';
      if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        i += 2;
        while (i < src.length && /[0-9a-fA-F_]/.test(src[i])) { text += src[i]; i++; }
        tokens.push({ t: 'num', v: parseInt(text.replace(/_/g, '') || '0', 16), line: startLine });
        continue;
      }
      while (i < src.length && (isDigit(src[i]) || src[i] === '_')) { text += src[i]; i++; }
      let isFloat = false;
      if (src[i] === '.' && isDigit(src[i + 1] || '')) {
        isFloat = true; text += '.'; i++;
        while (i < src.length && (isDigit(src[i]) || src[i] === '_')) { text += src[i]; i++; }
      }
      if (src[i] === 'e' || src[i] === 'E') {
        let j = i + 1;
        if (src[j] === '+' || src[j] === '-') j++;
        if (isDigit(src[j] || '')) {
          isFloat = true; text += src.slice(i, j); i = j;
          while (i < src.length && isDigit(src[i])) { text += src[i]; i++; }
        }
      }
      /* numeric type suffix such as 42u8 or 3.5f64: accepted and ignored */
      if (i < src.length && /[A-Za-z]/.test(src[i])) {
        while (i < src.length && /[A-Za-z0-9]/.test(src[i])) i++;
      }
      const value = isFloat ? parseFloat(text.replace(/_/g, '')) : parseInt(text.replace(/_/g, ''), 10);
      tokens.push({ t: 'num', v: value, line: startLine });
      continue;
    }
    if (isIdStart(c)) {
      const startLine = line;
      let text = '';
      while (i < src.length && isIdChar(src[i])) { text += src[i]; i++; }
      tokens.push({ t: 'id', v: text, line: startLine });
      continue;
    }
    const three = src.slice(i, i + 3), two = src.slice(i, i + 2);
    if (three === '..=') { tokens.push({ t: 'sym', v: '..=', line }); i += 3; continue; }
    if (['..', '=>', '->', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '++', '--', '**'].includes(two)) {
      tokens.push({ t: 'sym', v: two, line }); i += 2; continue;
    }
    if ('{}()[],:;.=<>+-*/%!@'.includes(c)) {
      tokens.push({ t: 'sym', v: c, line }); i++; continue;
    }
    err('Carácter no reconocido: ' + c, 'Unexpected character: ' + c);
  }
  tokens.push({ t: 'eof', v: '', line });
  return tokens;
}

/* ---------------- Parser ---------------- */
const KW = {
  func: ['funcion', 'fn', 'function'],
  let: ['sea', 'let', 'var'],
  const: ['constante', 'const'],
  ret: ['retorna', 'return', 'devuelve'],
  if: ['si', 'if'],
  else: ['sino', 'else'],
  while: ['mientras', 'while'],
  for: ['para', 'for'],
  in: ['en', 'in'],
  loop: ['bucle', 'loop'],
  break: ['romper', 'break'],
  continue: ['continua', 'continue'],
  match: ['segun', 'match'],
  case: ['cuando', 'case'],
  def: ['sino', 'default', 'otro'],
  struct: ['estructura', 'struct'],
  try: ['intenta', 'try'],
  catch: ['captura', 'catch'],
  finally: ['finalmente', 'finally'],
  fail: ['falla', 'fail'],
  assert: ['afirma', 'assert'],
  and: ['y', 'and'],
  or: ['o', 'or'],
  not: ['no', 'not'],
  pub: ['publico', 'public', 'pub', 'privado', 'private']
};
/* Soft words: falla/afirma work as builtin calls, and y/o/en/in can be
   variable names because they only act as operators in operator position. */
const SOFT_KW = new Set(['falla', 'fail', 'afirma', 'assert', 'y', 'o', 'en', 'in']);
const ALL_KW = new Set(Object.values(KW).flat().filter(w => !SOFT_KW.has(w)));

function makeParser(tokens, lang) {
  let pos = 0;
  let noBraceLiteral = false;
  const peek = (ahead) => tokens[Math.min(pos + (ahead || 0), tokens.length - 1)];
  const next = () => tokens[pos++];
  const describe = tok => tok.t === 'eof'
    ? tr(lang, 'el final del código', 'end of code')
    : tok.t === 'str' ? tr(lang, 'un texto', 'a string') : "'" + tok.v + "'";
  const perr = (tok, es, en) => { throw new BrakvoError(tr(lang, es, en), tok.line); };
  const isSym = (tok, s) => tok.t === 'sym' && tok.v === s;
  const matchSym = s => { if (isSym(peek(), s)) { pos++; return true; } return false; };
  const expectSym = s => {
    if (!matchSym(s)) perr(peek(), "Se esperaba '" + s + "' pero se encontró " + describe(peek()),
      "Expected '" + s + "' but found " + describe(peek()));
  };
  const isKw = (tok, list) => tok.t === 'id' && list.includes(normWord(tok.v));
  const peekKw = list => isKw(peek(), list);
  const matchKw = list => { if (peekKw(list)) { pos++; return true; } return false; };
  const expectId = (es, en) => {
    const tok = peek();
    if (tok.t !== 'id' || ALL_KW.has(normWord(tok.v))) {
      perr(tok, (es || 'Se esperaba un nombre') + ', pero se encontró ' + describe(tok),
        (en || 'Expected a name') + ', but found ' + describe(tok));
    }
    pos++;
    return tok;
  };

  function skipType() {
    if (peek().t === 'id') pos++;
    for (;;) {
      if (isSym(peek(), '[') && isSym(peek(1), ']')) { pos += 2; continue; }
      if (isSym(peek(), '<')) {
        let depth = 0;
        while (peek().t !== 'eof') {
          const tok = next();
          if (isSym(tok, '<')) depth++;
          if (isSym(tok, '>')) { depth--; if (depth === 0) break; }
        }
        continue;
      }
      break;
    }
  }

  function parseProgram() {
    const stmts = [];
    while (peek().t !== 'eof') {
      if (matchSym(';')) continue;
      stmts.push(parseStatement());
    }
    return stmts;
  }

  function parseBlock() {
    const open = peek();
    expectSym('{');
    const stmts = [];
    while (!isSym(peek(), '}')) {
      if (peek().t === 'eof') perr(open, "Falta cerrar '}'", "Missing closing '}'");
      if (matchSym(';')) continue;
      stmts.push(parseStatement());
    }
    pos++; /* } */
    return { kind: 'block', stmts, line: open.line };
  }

  function parseBody() {
    if (isSym(peek(), '{')) return parseBlock();
    const stmt = parseStatement();
    return { kind: 'block', stmts: [stmt], line: stmt.line };
  }

  function parseCondition() {
    const saved = noBraceLiteral;
    noBraceLiteral = true;
    try { return parseExpr(); } finally { noBraceLiteral = saved; }
  }

  function parseParams() {
    expectSym('(');
    const params = [];
    if (!isSym(peek(), ')')) {
      for (;;) {
        const nameTok = expectId('Se esperaba el nombre de un parámetro', 'Expected a parameter name');
        let def = null;
        if (matchSym(':')) skipType();
        if (matchSym('=')) def = parseExpr();
        params.push({ name: nameTok.v, def, line: nameTok.line });
        if (!matchSym(',')) break;
        if (isSym(peek(), ')')) break;
      }
    }
    expectSym(')');
    if (matchSym('->')) skipType();
    return params;
  }

  function parseFunctionRest(name, line) {
    const params = parseParams();
    const body = parseBlock();
    return { kind: 'func', name: name || null, params, body, line };
  }

  function parseStatement() {
    const tok = peek();
    if (isSym(tok, '@')) { /* annotation such as @export("x"): skipped */
      pos++;
      if (peek().t === 'id') pos++;
      if (isSym(peek(), '(')) {
        let depth = 0;
        while (peek().t !== 'eof') {
          const t = next();
          if (isSym(t, '(')) depth++;
          if (isSym(t, ')')) { depth--; if (depth === 0) break; }
        }
      }
      return parseStatement();
    }
    if (peekKw(KW.pub)) { pos++; return parseStatement(); }
    if (isSym(tok, '{')) return parseBlock();

    if (peekKw(KW.func) && peek(1).t === 'id' && isSym(peek(2), '(')) {
      pos++;
      const nameTok = next();
      const fn = parseFunctionRest(nameTok.v, tok.line);
      return { kind: 'funcDecl', fn, line: tok.line };
    }
    if (peekKw(KW.struct)) {
      pos++;
      const nameTok = expectId('Se esperaba el nombre de la estructura', 'Expected a struct name');
      expectSym('{');
      const fields = [];
      while (!isSym(peek(), '}')) {
        if (peek().t === 'eof') perr(tok, "Falta cerrar '}' en la estructura", "Missing closing '}' in struct");
        if (matchSym(',') || matchSym(';')) continue;
        const fieldTok = peek();
        if (fieldTok.t !== 'id') perr(fieldTok, 'Se esperaba el nombre de un campo, pero se encontró ' + describe(fieldTok),
          'Expected a field name, but found ' + describe(fieldTok));
        pos++;
        if (matchSym(':')) skipType();
        let def = null;
        if (matchSym('=')) def = parseExpr();
        fields.push({ name: fieldTok.v, def, line: fieldTok.line });
        matchSym(','); matchSym(';');
      }
      pos++; /* } */
      return { kind: 'structDecl', name: nameTok.v, fields, line: tok.line };
    }
    if (peekKw(KW.let) || peekKw(KW.const)) {
      const isConst = peekKw(KW.const);
      pos++;
      const decls = [];
      for (;;) {
        const nameTok = expectId('Se esperaba el nombre de una variable', 'Expected a variable name');
        if (matchSym(':')) skipType();
        let init = null;
        if (matchSym('=')) init = parseExpr();
        else if (isConst) perr(nameTok, "La constante '" + nameTok.v + "' necesita un valor inicial",
          "Constant '" + nameTok.v + "' needs an initial value");
        decls.push({ name: nameTok.v, init, line: nameTok.line });
        if (!matchSym(',')) break;
      }
      matchSym(';');
      return { kind: 'decl', isConst, decls, line: tok.line };
    }
    if (peekKw(KW.ret)) {
      pos++;
      let value = null;
      if (!isSym(peek(), '}') && !isSym(peek(), ';') && peek().t !== 'eof') value = parseExpr();
      matchSym(';');
      return { kind: 'return', value, line: tok.line };
    }
    if (peekKw(KW.if)) {
      pos++;
      const cond = parseCondition();
      const thenBody = parseBody();
      let elseBody = null;
      if (peekKw(KW.else)) {
        pos++;
        elseBody = peekKw(KW.if) ? { kind: 'block', stmts: [parseStatement()], line: tok.line } : parseBody();
      }
      return { kind: 'if', cond, thenBody, elseBody, line: tok.line };
    }
    if (peekKw(KW.while)) {
      pos++;
      const cond = parseCondition();
      return { kind: 'while', cond, body: parseBody(), line: tok.line };
    }
    if (peekKw(KW.loop)) {
      pos++;
      return { kind: 'loop', body: parseBody(), line: tok.line };
    }
    if (peekKw(KW.for)) {
      pos++;
      const first = expectId('Se esperaba la variable del bucle', 'Expected the loop variable');
      let second = null;
      if (matchSym(',')) second = expectId('Se esperaba la segunda variable del bucle', 'Expected the second loop variable');
      if (!matchKw(KW.in)) perr(peek(), "Se esperaba 'en'/'in' en el bucle para/for, pero se encontró " + describe(peek()),
        "Expected 'en'/'in' in the for loop, but found " + describe(peek()));
      const iterable = parseCondition();
      return { kind: 'for', first: first.v, second: second ? second.v : null, iterable, body: parseBody(), line: tok.line };
    }
    if (peekKw(KW.break)) { pos++; matchSym(';'); return { kind: 'break', line: tok.line }; }
    if (peekKw(KW.continue)) { pos++; matchSym(';'); return { kind: 'continue', line: tok.line }; }
    if (peekKw(KW.match)) return parseMatch();
    if (peekKw(KW.try)) {
      pos++;
      const body = parseBody();
      let catchVar = null, catchBody = null, finallyBody = null;
      if (peekKw(KW.catch)) {
        pos++;
        if (matchSym('(')) {
          catchVar = expectId('Se esperaba el nombre del error capturado', 'Expected the caught error name').v;
          expectSym(')');
        } else if (peek().t === 'id' && !isSym(peek(1), '{') || (peek().t === 'id' && peek(1).t === 'sym' && peek(1).v === '{' && !ALL_KW.has(normWord(peek().v)))) {
          catchVar = next().v;
        }
        catchBody = parseBody();
      }
      if (peekKw(KW.finally)) { pos++; finallyBody = parseBody(); }
      if (!catchBody && !finallyBody) perr(tok, "Falta 'captura'/'catch' después de 'intenta'/'try'",
        "Missing 'captura'/'catch' after 'intenta'/'try'");
      return { kind: 'try', body, catchVar, catchBody, finallyBody, line: tok.line };
    }
    if ((peekKw(KW.fail) || peekKw(KW.assert)) && !isSym(peek(1), '(')) {
      const isFail = peekKw(KW.fail);
      pos++;
      const args = [parseExpr()];
      if (!isFail && matchSym(',')) args.push(parseExpr());
      matchSym(';');
      return { kind: 'exprStmt', expr: { kind: 'call', callee: { kind: 'id', name: isFail ? 'falla' : 'afirma', line: tok.line }, args, line: tok.line }, line: tok.line };
    }
    if (tok.t === 'id' && ['usar', 'use', 'importar', 'import'].includes(normWord(tok.v)) &&
        (peek(1).t === 'str' || peek(1).t === 'id' || peek(1).t === 'num' ||
         (peek(1).t === 'sym' && ['{', '[', '-'].includes(peek(1).v)))) {
      pos++;
      const modules = [];
      for (;;) {
        const nameTok = peek();
        let name = null;
        if (nameTok.t === 'str' && nameTok.v.length === 1 && nameTok.v[0].lit !== undefined) {
          name = nameTok.v[0].lit; pos++;
        } else if (nameTok.t === 'id') { name = nameTok.v; pos++; }
        else perr(nameTok, 'Se esperaba el nombre del módulo entre comillas, ej. usar "matematicas"',
          'Expected the module name in quotes, e.g. use "math"');
        let alias = null;
        if (peek().t === 'id' && ['como', 'as'].includes(normWord(peek().v)) && peek(1).t === 'id') {
          pos++;
          alias = next().v;
        }
        modules.push({ name, alias, line: nameTok.line });
        if (!matchSym(',')) break;
      }
      matchSym(';');
      return { kind: 'use', modules, line: tok.line };
    }
    const expr = parseExpr();
    matchSym(';');
    return { kind: 'exprStmt', expr, line: expr.line };
  }

  function parseMatch() {
    const tok = next(); /* segun / match */
    const subject = parseCondition();
    expectSym('{');
    const cases = [];
    let defaultBody = null;
    while (!isSym(peek(), '}')) {
      if (peek().t === 'eof') perr(tok, "Falta cerrar '}' en segun/match", "Missing closing '}' in segun/match");
      if (matchSym(';')) continue;
      let patterns = null;
      if (peekKw(KW.case)) {
        pos++;
        patterns = [parseExpr()];
        while (matchSym(',')) patterns.push(parseExpr());
      } else if (peekKw(KW.def)) {
        pos++;
      } else {
        perr(peek(), "Se esperaba 'cuando'/'case' o 'sino'/'default', pero se encontró " + describe(peek()),
          "Expected 'cuando'/'case' or 'sino'/'default', but found " + describe(peek()));
      }
      if (!matchSym('=>')) matchSym(':');
      let body;
      if (isSym(peek(), '{')) body = parseBlock();
      else {
        const stmts = [];
        while (!isSym(peek(), '}') && !peekKw(KW.case) && !peekKw(KW.def) && peek().t !== 'eof') {
          if (matchSym(';')) continue;
          stmts.push(parseStatement());
        }
        body = { kind: 'block', stmts, line: tok.line };
      }
      if (patterns) cases.push({ patterns, body });
      else defaultBody = body;
    }
    pos++; /* } */
    return { kind: 'match', subject, cases, defaultBody, line: tok.line };
  }

  function parseExpr() { return parseAssign(); }

  function parseAssign() {
    const left = parseOr();
    const tok = peek();
    if (tok.t === 'sym' && ['=', '+=', '-=', '*=', '/=', '%='].includes(tok.v)) {
      if (!['id', 'index', 'member'].includes(left.kind)) {
        perr(tok, 'El lado izquierdo de la asignación no es válido', 'Invalid assignment target');
      }
      pos++;
      const value = parseAssign();
      return { kind: 'assign', op: tok.v, target: left, value, line: tok.line };
    }
    return left;
  }

  function binaryLevel(parseOperand, syms, kwList, kind) {
    let left = parseOperand();
    for (;;) {
      const tok = peek();
      let op = null;
      if (tok.t === 'sym' && syms.includes(tok.v)) op = tok.v;
      else if (kwList && isKw(tok, kwList)) op = kind;
      if (!op) break;
      pos++;
      const right = parseOperand();
      left = { kind: 'binary', op, left, right, line: tok.line };
    }
    return left;
  }
  const parseOr = () => binaryLevel(parseAnd, ['||'], KW.or, '||');
  const parseAnd = () => binaryLevel(parseEquality, ['&&'], KW.and, '&&');
  const parseEquality = () => binaryLevel(parseComparison, ['==', '!='], null);
  const parseComparison = () => binaryLevel(parseRange, ['<', '<=', '>', '>='], null);
  function parseRange() {
    const left = parseAdditive();
    const tok = peek();
    if (isSym(tok, '..') || isSym(tok, '..=')) {
      pos++;
      const right = parseAdditive();
      return { kind: 'range', start: left, end: right, inclusive: tok.v === '..=', line: tok.line };
    }
    return left;
  }
  const parseAdditive = () => binaryLevel(parseMultiplicative, ['+', '-'], null);
  const parseMultiplicative = () => binaryLevel(parseUnary, ['*', '/', '%'], null);

  function parseUnary() {
    const tok = peek();
    if (isSym(tok, '-') || isSym(tok, '+') || isSym(tok, '!') || peekKw(KW.not)) {
      pos++;
      const op = isKw(tok, KW.not) ? '!' : tok.v;
      return { kind: 'unary', op, operand: parseUnary(), line: tok.line };
    }
    if (isSym(tok, '++') || isSym(tok, '--')) {
      pos++;
      const target = parseUnary();
      if (!['id', 'index', 'member'].includes(target.kind)) perr(tok, 'Se esperaba una variable después de ' + tok.v, 'Expected a variable after ' + tok.v);
      return { kind: 'incdec', op: tok.v, target, prefix: true, line: tok.line };
    }
    return parsePower();
  }
  function parsePower() {
    const left = parsePostfix();
    const tok = peek();
    if (isSym(tok, '**')) {
      pos++;
      return { kind: 'binary', op: '**', left, right: parseUnary(), line: tok.line };
    }
    return left;
  }

  function looksLikeStructLiteral(name) {
    if (!isSym(peek(), '{')) return false;
    const a = peek(1), b = peek(2);
    if (isSym(a, '}')) return /^[A-ZÀ-ÖØ-Þ]/.test(name);
    const fieldLike = (a.t === 'id' || a.t === 'str') && isSym(b, ':');
    if (!fieldLike) return false;
    return !noBraceLiteral || /^[A-ZÀ-ÖØ-Þ]/.test(name);
  }

  function parsePostfix() {
    let expr = parsePrimary();
    for (;;) {
      const tok = peek();
      if (isSym(tok, '(')) {
        pos++;
        const args = [];
        if (!isSym(peek(), ')')) {
          for (;;) {
            args.push(parseExpr());
            if (!matchSym(',')) break;
            if (isSym(peek(), ')')) break;
          }
        }
        expectSym(')');
        expr = { kind: 'call', callee: expr, args, line: tok.line };
        continue;
      }
      if (isSym(tok, '[')) {
        pos++;
        const index = parseExpr();
        expectSym(']');
        expr = { kind: 'index', object: expr, index, line: tok.line };
        continue;
      }
      if (isSym(tok, '.')) {
        pos++;
        const nameTok = peek();
        if (nameTok.t !== 'id') perr(nameTok, 'Se esperaba el nombre de un campo después del punto', 'Expected a field name after the dot');
        pos++;
        expr = { kind: 'member', object: expr, name: nameTok.v, line: tok.line };
        continue;
      }
      if (expr.kind === 'id' && looksLikeStructLiteral(expr.name)) {
        pos++; /* { */
        const entries = [];
        while (!isSym(peek(), '}')) {
          if (peek().t === 'eof') perr(tok, "Falta cerrar '}' en el constructor", "Missing closing '}' in constructor");
          const keyTok = peek();
          let key;
          if (keyTok.t === 'id') key = keyTok.v;
          else if (keyTok.t === 'str' && keyTok.v.length === 1 && keyTok.v[0].lit !== undefined) key = keyTok.v[0].lit;
          else perr(keyTok, 'Se esperaba el nombre de un campo', 'Expected a field name');
          pos++;
          expectSym(':');
          entries.push({ key, value: parseExpr(), line: keyTok.line });
          if (!matchSym(',')) break;
          if (isSym(peek(), '}')) break;
        }
        expectSym('}');
        expr = { kind: 'structLit', name: expr.name, entries, line: expr.line };
        continue;
      }
      if (isSym(tok, '++') || isSym(tok, '--')) {
        if (!['id', 'index', 'member'].includes(expr.kind)) perr(tok, 'Se esperaba una variable antes de ' + tok.v, 'Expected a variable before ' + tok.v);
        pos++;
        expr = { kind: 'incdec', op: tok.v, target: expr, prefix: false, line: tok.line };
        continue;
      }
      break;
    }
    return expr;
  }

  function parsePrimary() {
    const tok = peek();
    if (tok.t === 'num') { pos++; return { kind: 'num', value: tok.v, line: tok.line }; }
    if (tok.t === 'str') {
      pos++;
      const parts = tok.v.map(part => {
        if (part.lit !== undefined) return { lit: part.lit };
        const sub = makeParser(tokenize(part.src, lang), lang);
        const expr = sub.parseExprOnly();
        return { expr };
      });
      return { kind: 'str', parts, line: tok.line };
    }
    if (peekKw(KW.func)) {
      pos++;
      let name = null;
      if (peek().t === 'id' && isSym(peek(1), '(')) name = next().v;
      return parseFunctionRest(name, tok.line);
    }
    if (tok.t === 'id') {
      const word = normWord(tok.v);
      if (['verdadero', 'true'].includes(word)) { pos++; return { kind: 'bool', value: true, line: tok.line }; }
      if (['falso', 'false'].includes(word)) { pos++; return { kind: 'bool', value: false, line: tok.line }; }
      if (['nulo', 'null', 'nada', 'none'].includes(word)) { pos++; return { kind: 'null', line: tok.line }; }
      if (ALL_KW.has(word)) perr(tok, "Palabra reservada inesperada: '" + tok.v + "'", "Unexpected reserved word: '" + tok.v + "'");
      pos++;
      return { kind: 'id', name: tok.v, line: tok.line };
    }
    if (matchSym('(')) {
      const expr = parseExpr();
      expectSym(')');
      return expr;
    }
    if (isSym(tok, '[')) {
      pos++;
      const items = [];
      if (!isSym(peek(), ']')) {
        for (;;) {
          items.push(parseExpr());
          if (!matchSym(',')) break;
          if (isSym(peek(), ']')) break;
        }
      }
      expectSym(']');
      return { kind: 'list', items, line: tok.line };
    }
    if (isSym(tok, '{')) {
      pos++;
      const entries = [];
      if (!isSym(peek(), '}')) {
        for (;;) {
          const keyTok = peek();
          let key = null, shorthand = null;
          if (keyTok.t === 'str' && keyTok.v.length === 1 && keyTok.v[0].lit !== undefined) { key = keyTok.v[0].lit; pos++; }
          else if (keyTok.t === 'num') { key = keyTok.v; pos++; }
          else if (keyTok.t === 'id') { key = keyTok.v; shorthand = keyTok.v; pos++; }
          else perr(keyTok, 'Se esperaba una clave del mapa', 'Expected a map key');
          let value;
          if (matchSym(':')) value = parseExpr();
          else if (shorthand) value = { kind: 'id', name: shorthand, line: keyTok.line };
          else perr(peek(), "Se esperaba ':' en el mapa", "Expected ':' in map");
          entries.push({ key, value, line: keyTok.line });
          if (!matchSym(',')) break;
          if (isSym(peek(), '}')) break;
        }
      }
      expectSym('}');
      return { kind: 'map', entries, line: tok.line };
    }
    perr(tok, 'Expresión inesperada: ' + describe(tok), 'Unexpected expression: ' + describe(tok));
  }

  return {
    parseProgram,
    parseExprOnly() {
      const expr = parseExpr();
      if (peek().t !== 'eof') perr(peek(), 'Sobra texto en la interpolación: ' + describe(peek()), 'Extra text in interpolation: ' + describe(peek()));
      return expr;
    }
  };
}

/* ---------------- Runtime values ---------------- */
function isMap(v) { return !!v && typeof v === 'object' && v.__brakvoMap === true; }
function isStruct(v) { return !!v && typeof v === 'object' && v.__brakvoStruct === true; }
function isRange(v) { return !!v && typeof v === 'object' && v.__brakvoRange === true; }
function isFn(v) { return !!v && typeof v === 'object' && (v.__brakvoFn === true || v.__brakvoBuiltin === true || v.__brakvoCtor === true); }

function truthy(v) {
  if (v === null || v === undefined || v === false) return false;
  if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (isMap(v)) return v.m.size > 0;
  return true;
}

function formatNumber(n) {
  if (Object.is(n, -0)) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(parseFloat(n.toPrecision(12)));
}

function formatValue(ctx, v, nested) {
  if (v === null || v === undefined) return tr(ctx.lang, 'nulo', 'null');
  if (typeof v === 'boolean') return v ? tr(ctx.lang, 'verdadero', 'true') : tr(ctx.lang, 'falso', 'false');
  if (typeof v === 'number') return formatNumber(v);
  if (typeof v === 'string') return nested ? JSON.stringify(v) : v;
  if (Array.isArray(v)) return '[' + v.map(x => formatValue(ctx, x, true)).join(', ') + ']';
  if (isMap(v) && v.__brakvoModule) {
    return '<' + tr(ctx.lang, 'librería ', 'library ') +
      (ctx.lang === 'en' ? v.__brakvoModuleEn : v.__brakvoModule) + '>';
  }
  if (isMap(v)) {
    const parts = [];
    for (const [k, val] of v.m) {
      const keyText = typeof k === 'string' ? JSON.stringify(k) : formatValue(ctx, k, true);
      parts.push(keyText + ': ' + formatValue(ctx, val, true));
    }
    return '{' + parts.join(', ') + '}';
  }
  if (isStruct(v)) {
    const parts = Object.keys(v.fields).map(k => k + ': ' + formatValue(ctx, v.fields[k], true));
    return v.type + '{' + parts.join(', ') + '}';
  }
  if (isRange(v)) return formatNumber(v.start) + (v.inclusive ? '..=' : '..') + formatNumber(v.end);
  if (isFn(v)) return '<' + tr(ctx.lang, 'funcion', 'function') + (v.name ? ' ' + v.name : '') + '>';
  return String(v);
}

function typeName(ctx, v) {
  const es = ctx.lang !== 'en';
  if (v === null || v === undefined) return es ? 'nulo' : 'null';
  if (typeof v === 'boolean') return es ? 'booleano' : 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? (es ? 'entero' : 'int') : (es ? 'decimal' : 'float');
  if (typeof v === 'string') return es ? 'texto' : 'string';
  if (Array.isArray(v)) return es ? 'lista' : 'list';
  if (isMap(v)) return v.__brakvoModule ? (es ? 'librería' : 'library') : (es ? 'mapa' : 'map');
  if (isStruct(v)) return v.type;
  if (isRange(v)) return es ? 'rango' : 'range';
  if (isFn(v)) return es ? 'funcion' : 'function';
  return es ? 'desconocido' : 'unknown';
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, idx) => deepEqual(x, b[idx]));
  }
  if (isMap(a) && isMap(b)) {
    if (a.m.size !== b.m.size) return false;
    for (const [k, val] of a.m) if (!b.m.has(k) || !deepEqual(val, b.m.get(k))) return false;
    return true;
  }
  if (isStruct(a) && isStruct(b)) {
    if (a.type !== b.type) return false;
    const keys = Object.keys(a.fields);
    return keys.length === Object.keys(b.fields).length && keys.every(k => deepEqual(a.fields[k], b.fields[k]));
  }
  if (isRange(a) && isRange(b)) return a.start === b.start && a.end === b.end && a.inclusive === b.inclusive;
  return false;
}

class Env {
  constructor(parent) {
    this.parent = parent || null;
    this.vars = new Map();
    this.consts = new Set();
  }
  find(name) {
    let env = this;
    while (env) {
      if (env.vars.has(name)) return env;
      env = env.parent;
    }
    return null;
  }
  define(ctx, name, value, isConst, line) {
    if (this.consts.has(name)) {
      throw new BrakvoError(tr(ctx.lang,
        "No se puede redefinir la constante '" + name + "'",
        "Cannot redefine constant '" + name + "'"), line);
    }
    this.vars.set(name, value);
    if (isConst) this.consts.add(name); else this.consts.delete(name);
  }
  assign(ctx, name, value, line) {
    const owner = this.find(name);
    if (!owner) {
      throw new BrakvoError(tr(ctx.lang,
        "Variable no definida: '" + name + "' (declárala con sea/let)",
        "Undefined variable: '" + name + "' (declare it with sea/let)"), line);
    }
    if (owner.consts.has(name)) {
      throw new BrakvoError(tr(ctx.lang,
        "No se puede cambiar la constante '" + name + "'",
        "Cannot change constant '" + name + "'"), line);
    }
    owner.vars.set(name, value);
    return value;
  }
}

/* ---------------- Interpreter ---------------- */
const LIMITS = { steps: 250000, depth: 400, source: 60000, output: 20000, list: 10000 };

function tick(ctx, line) {
  ctx.steps++;
  if (ctx.steps > LIMITS.steps) {
    throw new BrakvoError(tr(ctx.lang,
      'Límite de pasos alcanzado (' + LIMITS.steps + '): posible bucle infinito',
      'Step limit reached (' + LIMITS.steps + '): possible infinite loop'), line, { fatal: true });
  }
}
function runtimeErr(ctx, line, es, en) { throw new BrakvoError(tr(ctx.lang, es, en), line); }

function rangeValues(ctx, range, line) {
  const out = [];
  const step = range.start <= range.end ? 1 : -1;
  let n = range.start;
  for (;;) {
    const inside = step > 0
      ? (range.inclusive ? n <= range.end : n < range.end)
      : (range.inclusive ? n >= range.end : n > range.end);
    if (!inside) break;
    out.push(n);
    if (out.length > LIMITS.list) runtimeErr(ctx, line, 'Rango demasiado grande', 'Range too large');
    n += step;
  }
  return out;
}

function constructStruct(ctx, name, provided, line) {
  const decl = ctx.structs.get(name);
  if (!decl) runtimeErr(ctx, line, "Estructura no definida: '" + name + "'", "Undefined struct: '" + name + "'");
  const fields = {};
  for (const field of decl.fields) {
    if (Object.prototype.hasOwnProperty.call(provided, field.name)) fields[field.name] = provided[field.name];
    else if (field.def) fields[field.name] = exprValue(ctx, field.def, decl.env);
    else fields[field.name] = null;
  }
  for (const key of Object.keys(provided)) {
    if (!decl.fields.some(f => f.name === key)) {
      runtimeErr(ctx, line, "La estructura " + name + " no tiene el campo '" + key + "'",
        'Struct ' + name + " has no field '" + key + "'");
    }
  }
  return { __brakvoStruct: true, type: name, fields };
}

function callValue(ctx, callee, args, line) {
  tick(ctx, line);
  if (callee && callee.__brakvoCall) return callee.__brakvoCall(ctx, args, line);
  if (callee && callee.__brakvoCtor) {
    const decl = ctx.structs.get(callee.name);
    if (!decl) runtimeErr(ctx, line, "Estructura no definida: '" + callee.name + "'", "Undefined struct: '" + callee.name + "'");
    if (args.length === 1 && isMap(args[0])) {
      const provided = {};
      for (const [k, v] of args[0].m) provided[String(k)] = v;
      return constructStruct(ctx, callee.name, provided, line);
    }
    if (args.length === 1 && isStruct(args[0]) && args[0].type === callee.name) {
      return constructStruct(ctx, callee.name, Object.assign({}, args[0].fields), line);
    }
    if (args.length > decl.fields.length) {
      runtimeErr(ctx, line, callee.name + ' recibe ' + decl.fields.length + ' campos pero llegaron ' + args.length,
        callee.name + ' takes ' + decl.fields.length + ' fields but got ' + args.length);
    }
    const provided = {};
    decl.fields.forEach((field, idx) => { if (idx < args.length) provided[field.name] = args[idx]; });
    return constructStruct(ctx, callee.name, provided, line);
  }
  if (callee && callee.__brakvoBuiltin) return callee.fn(ctx, args, line);
  if (callee && callee.__brakvoFn) {
    if (callee.name === 'main') ctx.calledMain = true;
    if (ctx.depth >= LIMITS.depth) {
      throw new BrakvoError(tr(ctx.lang,
        'Límite de recursión alcanzado (' + LIMITS.depth + ' llamadas)',
        'Recursion limit reached (' + LIMITS.depth + ' calls)'), line, { fatal: true });
    }
    const required = callee.params.filter(p => !p.def).length;
    if (args.length < required || args.length > callee.params.length) {
      runtimeErr(ctx, line,
        "La función '" + (callee.name || 'anónima') + "' espera " +
          (required === callee.params.length ? required : required + '..' + callee.params.length) +
          ' argumentos pero recibió ' + args.length,
        "Function '" + (callee.name || 'anonymous') + "' expects " +
          (required === callee.params.length ? required : required + '..' + callee.params.length) +
          ' arguments but got ' + args.length);
    }
    const env = new Env(callee.env);
    callee.params.forEach((param, idx) => {
      const value = idx < args.length ? args[idx] : exprValue(ctx, param.def, env);
      env.define(ctx, param.name, value, false, param.line);
    });
    ctx.depth++;
    try {
      execBlock(ctx, callee.body, env, false);
      return null;
    } catch (signal) {
      if (signal instanceof ReturnSignal) return signal.value;
      throw signal;
    } finally {
      ctx.depth--;
    }
  }
  runtimeErr(ctx, line, 'Eso no se puede llamar como función (es ' + typeName(ctx, callee) + ')',
    'That cannot be called as a function (it is ' + typeName(ctx, callee) + ')');
}

function needArgs(ctx, name, args, min, max, line) {
  if (args.length < min || args.length > max) {
    runtimeErr(ctx, line, name + ' espera ' + (min === max ? min : min + '..' + (max === Infinity ? 'n' : max)) +
      ' argumentos pero recibió ' + args.length,
      name + ' expects ' + (min === max ? min : min + '..' + (max === Infinity ? 'n' : max)) +
      ' arguments but got ' + args.length);
  }
}
function needNumber(ctx, name, value, line) {
  if (typeof value !== 'number') {
    runtimeErr(ctx, line, name + ' espera un número pero recibió ' + typeName(ctx, value),
      name + ' expects a number but got ' + typeName(ctx, value));
  }
  return value;
}

function makeBuiltins() {
  const print = (ctx, args) => {
    const text = args.map(a => formatValue(ctx, a, false)).join(' ') + '\n';
    if (ctx.outputLength + text.length > LIMITS.output) {
      throw new BrakvoError(tr(ctx.lang, 'Salida demasiado larga (límite ' + LIMITS.output + ' caracteres)',
        'Output too long (limit ' + LIMITS.output + ' characters)'), null, { fatal: true });
    }
    ctx.output.push(text);
    ctx.outputLength += text.length;
    return null;
  };
  const len = (ctx, args, line) => {
    needArgs(ctx, 'largo/len', args, 1, 1, line);
    const v = args[0];
    if (typeof v === 'string' || Array.isArray(v)) return v.length;
    if (isMap(v)) return v.m.size;
    if (isStruct(v)) return Object.keys(v.fields).length;
    if (isRange(v)) return rangeValues(ctx, v, line).length;
    runtimeErr(ctx, line, 'largo/len no aplica a ' + typeName(ctx, v), 'largo/len does not apply to ' + typeName(ctx, v));
  };
  const toInt = (ctx, args, line) => {
    needArgs(ctx, 'entero/int', args, 1, 1, line);
    const v = args[0];
    if (typeof v === 'number') return Math.trunc(v);
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const n = Number(v.trim());
      if (v.trim() !== '' && !Number.isNaN(n)) return Math.trunc(n);
    }
    runtimeErr(ctx, line, 'No se puede convertir a entero: ' + formatValue(ctx, v, true),
      'Cannot convert to int: ' + formatValue(ctx, v, true));
  };
  const toFloat = (ctx, args, line) => {
    needArgs(ctx, 'decimal/float', args, 1, 1, line);
    const v = args[0];
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const n = Number(v.trim());
      if (v.trim() !== '' && !Number.isNaN(n)) return n;
    }
    runtimeErr(ctx, line, 'No se puede convertir a decimal: ' + formatValue(ctx, v, true),
      'Cannot convert to float: ' + formatValue(ctx, v, true));
  };
  const minMax = isMin => (ctx, args, line) => {
    needArgs(ctx, isMin ? 'minimo/min' : 'maximo/max', args, 1, Infinity, line);
    const values = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (values.length === 0) runtimeErr(ctx, line, 'minimo/maximo de una lista vacía', 'min/max of an empty list');
    values.forEach(v => needNumber(ctx, isMin ? 'minimo/min' : 'maximo/max', v, line));
    return isMin ? Math.min.apply(null, values) : Math.max.apply(null, values);
  };
  const table = {
    imprimir: print, print: print,
    largo: len, len: len,
    texto: (ctx, args, line) => { needArgs(ctx, 'texto/str', args, 1, 1, line); return formatValue(ctx, args[0], false); },
    str: (ctx, args, line) => { needArgs(ctx, 'texto/str', args, 1, 1, line); return formatValue(ctx, args[0], false); },
    entero: toInt, int: toInt,
    decimal: toFloat, float: toFloat,
    tipo: (ctx, args, line) => { needArgs(ctx, 'tipo/type', args, 1, 1, line); return typeName(ctx, args[0]); },
    type: (ctx, args, line) => { needArgs(ctx, 'tipo/type', args, 1, 1, line); return typeName(ctx, args[0]); },
    agregar: null, push: null,
    claves: null, keys: null,
    valores: null, values: null,
    absoluto: (ctx, args, line) => { needArgs(ctx, 'absoluto/abs', args, 1, 1, line); return Math.abs(needNumber(ctx, 'absoluto/abs', args[0], line)); },
    abs: (ctx, args, line) => { needArgs(ctx, 'absoluto/abs', args, 1, 1, line); return Math.abs(needNumber(ctx, 'absoluto/abs', args[0], line)); },
    minimo: minMax(true), min: minMax(true),
    maximo: minMax(false), max: minMax(false),
    falla: (ctx, args, line) => {
      const value = args.length ? args[0] : tr(ctx.lang, 'falla sin mensaje', 'failure without a message');
      throw new BrakvoError(typeof value === 'string' ? value : formatValue(ctx, value, false), line, { isFail: true, value });
    },
    fail: null,
    afirma: (ctx, args, line) => {
      needArgs(ctx, 'afirma/assert', args, 1, 2, line);
      if (!truthy(args[0])) {
        const message = args.length > 1 ? formatValue(ctx, args[1], false)
          : tr(ctx.lang, 'Afirmación falló', 'Assertion failed');
        throw new BrakvoError(message, line, { isFail: true, value: message });
      }
      return true;
    },
    assert: null,
    seno: (ctx, args, line) => { needArgs(ctx, 'seno', args, 1, 1, line); return Math.sin(needNumber(ctx, 'seno', args[0], line)); },
    coseno: (ctx, args, line) => { needArgs(ctx, 'coseno', args, 1, 1, line); return Math.cos(needNumber(ctx, 'coseno', args[0], line)); },
    raiz: (ctx, args, line) => { needArgs(ctx, 'raiz', args, 1, 1, line); return Math.sqrt(needNumber(ctx, 'raiz', args[0], line)); },
    redondear: (ctx, args, line) => { needArgs(ctx, 'redondear', args, 1, 1, line); return Math.round(needNumber(ctx, 'redondear', args[0], line)); },
    booleano: (ctx, args, line) => { needArgs(ctx, 'booleano/bool', args, 1, 1, line); return truthy(args[0]); },
    bool: (ctx, args, line) => { needArgs(ctx, 'booleano/bool', args, 1, 1, line); return truthy(args[0]); }
  };
  const push = (ctx, args, line) => {
    needArgs(ctx, 'agregar/push', args, 2, Infinity, line);
    if (!Array.isArray(args[0])) runtimeErr(ctx, line, 'agregar/push espera una lista pero recibió ' + typeName(ctx, args[0]),
      'agregar/push expects a list but got ' + typeName(ctx, args[0]));
    for (let k = 1; k < args.length; k++) args[0].push(args[k]);
    if (args[0].length > LIMITS.list) runtimeErr(ctx, line, 'Lista demasiado grande', 'List too large');
    return args[0];
  };
  const keys = (ctx, args, line) => {
    needArgs(ctx, 'claves/keys', args, 1, 1, line);
    if (isMap(args[0])) return Array.from(args[0].m.keys());
    if (isStruct(args[0])) return Object.keys(args[0].fields);
    runtimeErr(ctx, line, 'claves/keys espera un mapa o estructura pero recibió ' + typeName(ctx, args[0]),
      'claves/keys expects a map or struct but got ' + typeName(ctx, args[0]));
  };
  const values = (ctx, args, line) => {
    needArgs(ctx, 'valores/values', args, 1, 1, line);
    if (isMap(args[0])) return Array.from(args[0].m.values());
    if (isStruct(args[0])) return Object.values(args[0].fields);
    runtimeErr(ctx, line, 'valores/values espera un mapa o estructura pero recibió ' + typeName(ctx, args[0]),
      'valores/values expects a map or struct but got ' + typeName(ctx, args[0]));
  };
  table.agregar = push; table.push = push;
  table.claves = keys; table.keys = keys;
  table.valores = values; table.values = values;
  table.fail = table.falla;
  table.assert = table.afirma;
  return table;
}
const BUILTINS = makeBuiltins();

/* ---------------- Librerías estándar v1 (módulos) ----------------
   Importación (sentencia, en cualquier bloque):
     usar "matematicas"          use "math"
     usar "texto", "listas"      use "text", "lists"
     usar "aleatorio" como azar  use "random" as rand
   También se aceptan importar/import y el nombre sin comillas.
   Tras importar, las funciones viven bajo el namespace del módulo en
   español Y en inglés: matematicas.raiz(9) == math.sqrt(9). Nada se
   agrega a los globales: sin importar, el namespace no existe.
   Todo es puro y seguro para playground, sesión de juegos y Cloud:
   sin red, sin archivos, sin DOM y sin ejecución dinámica de código.
   Fechas como texto ISO "AAAA-MM-DD"; aleatorio con semilla
   reproducible (sembrar(n) para cambiarla). */
function libErr(ctx, line, es, en) { runtimeErr(ctx, line, es, en); }
function needStr(ctx, name, value, line) {
  if (typeof value !== 'string') {
    libErr(ctx, line, name + ' espera un texto pero recibió ' + typeName(ctx, value),
      name + ' expects a string but got ' + typeName(ctx, value));
  }
  return value;
}
function needList(ctx, name, value, line) {
  if (!Array.isArray(value)) {
    libErr(ctx, line, name + ' espera una lista pero recibió ' + typeName(ctx, value),
      name + ' expects a list but got ' + typeName(ctx, value));
  }
  return value;
}
function needMap(ctx, name, value, line) {
  if (!isMap(value) && !isStruct(value)) {
    libErr(ctx, line, name + ' espera un mapa pero recibió ' + typeName(ctx, value),
      name + ' expects a map but got ' + typeName(ctx, value));
  }
  return value;
}
function needFn(ctx, name, value, line) {
  if (!isFn(value)) {
    libErr(ctx, line, name + ' espera una función pero recibió ' + typeName(ctx, value),
      name + ' expects a function but got ' + typeName(ctx, value));
  }
  return value;
}
/* Llama una función Brakvo pasada como callback recortando los
   argumentos extra (índice/clave) a los parámetros que declara. */
function callCallback(ctx, fn, args, line) {
  const recortados = fn && fn.__brakvoFn ? args.slice(0, fn.params.length) : args;
  return callValue(ctx, fn, recortados, line);
}
function numList(ctx, name, value, line) {
  const list = needList(ctx, name, value, line);
  list.forEach(v => needNumber(ctx, name, v, line));
  return list;
}
function cloneValue(v, seen) {
  if (Array.isArray(v)) {
    seen = seen || new Set();
    if (seen.has(v)) return v;
    seen.add(v);
    return v.map(x => cloneValue(x, seen));
  }
  if (isMap(v)) {
    seen = seen || new Set();
    if (seen.has(v)) return v;
    seen.add(v);
    const m = new Map();
    for (const entry of v.m) m.set(entry[0], cloneValue(entry[1], seen));
    return { __brakvoMap: true, m };
  }
  if (isStruct(v)) {
    const fields = {};
    for (const k of Object.keys(v.fields)) fields[k] = cloneValue(v.fields[k], seen);
    return { __brakvoStruct: true, type: v.type, fields };
  }
  return v;
}
function compareValues(ctx, name, a, b, line) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);
  libErr(ctx, line, name + ' solo ordena números, textos o booleanos del mismo tipo',
    name + ' only sorts numbers, strings or booleans of the same type');
}
function seededRng(seed) {
  let state = (Math.trunc(Number(seed)) >>> 0) || 0x9e3779b9;
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffleCopy(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}
const LIB_ONE = (name, fn) => (ctx, args, line) => {
  needArgs(ctx, name, args, 1, 1, line);
  return fn(ctx, args[0], line);
};
const LIB_NUM1 = (name, fn) => LIB_ONE(name, (ctx, v, line) => fn(needNumber(ctx, name, v, line), ctx, line));
const LIB_STR1 = (name, fn) => LIB_ONE(name, (ctx, v, line) => fn(needStr(ctx, name, v, line), ctx, line));

const LIB_MATH = [
  ['absoluto', 'abs', LIB_NUM1('absoluto/abs', Math.abs)],
  ['raiz', 'sqrt', (ctx, args, line) => {
    needArgs(ctx, 'raiz/sqrt', args, 1, 2, line);
    const x = needNumber(ctx, 'raiz/sqrt', args[0], line);
    if (args.length === 2) return Math.pow(x, 1 / needNumber(ctx, 'raiz/sqrt', args[1], line));
    if (x < 0) libErr(ctx, line, 'raiz de un número negativo', 'sqrt of a negative number');
    return Math.sqrt(x);
  }],
  ['raiz_cuadrada', 'square_root', LIB_NUM1('raiz_cuadrada/square_root', (x, ctx, line) => {
    if (x < 0) libErr(ctx, line, 'raiz_cuadrada de un número negativo', 'square_root of a negative number');
    return Math.sqrt(x);
  })],
  ['potencia', 'power', (ctx, args, line) => {
    needArgs(ctx, 'potencia/power', args, 2, 2, line);
    return Math.pow(needNumber(ctx, 'potencia/power', args[0], line),
      needNumber(ctx, 'potencia/power', args[1], line));
  }],
  ['redondear', 'round', (ctx, args, line) => {
    needArgs(ctx, 'redondear/round', args, 1, 2, line);
    const x = needNumber(ctx, 'redondear/round', args[0], line);
    const dec = args.length === 2 ? Math.trunc(needNumber(ctx, 'redondear/round', args[1], line)) : 0;
    const f = Math.pow(10, dec);
    return Math.round(x * f) / f;
  }],
  ['piso', 'floor', LIB_NUM1('piso/floor', Math.floor)],
  ['techo', 'ceil', LIB_NUM1('techo/ceil', Math.ceil)],
  ['truncar', 'trunc', LIB_NUM1('truncar/trunc', Math.trunc)],
  ['minimo', 'min', (ctx, args, line) => BUILTINS.minimo(ctx, args, line)],
  ['maximo', 'max', (ctx, args, line) => BUILTINS.maximo(ctx, args, line)],
  ['limitar', 'clamp', (ctx, args, line) => {
    needArgs(ctx, 'limitar/clamp', args, 3, 3, line);
    const x = needNumber(ctx, 'limitar/clamp', args[0], line);
    const lo = needNumber(ctx, 'limitar/clamp', args[1], line);
    const hi = needNumber(ctx, 'limitar/clamp', args[2], line);
    return Math.min(hi, Math.max(lo, x));
  }],
  ['signo', 'sign', LIB_NUM1('signo/sign', Math.sign)],
  ['es_par', 'is_even', LIB_NUM1('es_par/is_even', x => Number.isInteger(x) && x % 2 === 0)],
  ['es_impar', 'is_odd', LIB_NUM1('es_impar/is_odd', x => Number.isInteger(x) && Math.abs(x % 2) === 1)],
  ['factorial', 'factorial', LIB_NUM1('factorial', (x, ctx, line) => {
    if (!Number.isInteger(x) || x < 0 || x > 170) {
      libErr(ctx, line, 'factorial espera un entero entre 0 y 170', 'factorial expects an integer from 0 to 170');
    }
    let out = 1;
    for (let i = 2; i <= x; i++) out *= i;
    return out;
  })],
  ['mcd', 'gcd', (ctx, args, line) => {
    needArgs(ctx, 'mcd/gcd', args, 2, 2, line);
    let a = Math.abs(Math.trunc(needNumber(ctx, 'mcd/gcd', args[0], line)));
    let b = Math.abs(Math.trunc(needNumber(ctx, 'mcd/gcd', args[1], line)));
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }],
  ['mcm', 'lcm', (ctx, args, line) => {
    needArgs(ctx, 'mcm/lcm', args, 2, 2, line);
    const a = Math.abs(Math.trunc(needNumber(ctx, 'mcm/lcm', args[0], line)));
    const b = Math.abs(Math.trunc(needNumber(ctx, 'mcm/lcm', args[1], line)));
    if (a === 0 || b === 0) return 0;
    let x = a, y = b;
    while (y) { const t = x % y; x = y; y = t; }
    return (a / x) * b;
  }],
  ['porcentaje', 'percent', (ctx, args, line) => {
    needArgs(ctx, 'porcentaje/percent', args, 2, 2, line);
    const parte = needNumber(ctx, 'porcentaje/percent', args[0], line);
    const total = needNumber(ctx, 'porcentaje/percent', args[1], line);
    if (total === 0) libErr(ctx, line, 'porcentaje con total cero', 'percent with zero total');
    return (parte / total) * 100;
  }],
  ['hipotenusa', 'hypot', (ctx, args, line) => {
    needArgs(ctx, 'hipotenusa/hypot', args, 2, 2, line);
    return Math.hypot(needNumber(ctx, 'hipotenusa/hypot', args[0], line),
      needNumber(ctx, 'hipotenusa/hypot', args[1], line));
  }],
  ['seno', 'sin', LIB_NUM1('seno/sin', Math.sin)],
  ['coseno', 'cos', LIB_NUM1('coseno/cos', Math.cos)],
  ['tangente', 'tan', LIB_NUM1('tangente/tan', Math.tan)],
  ['logaritmo', 'log', (ctx, args, line) => {
    needArgs(ctx, 'logaritmo/log', args, 1, 2, line);
    const x = needNumber(ctx, 'logaritmo/log', args[0], line);
    if (x <= 0) libErr(ctx, line, 'logaritmo de un número no positivo', 'log of a non-positive number');
    if (args.length === 2) {
      const base = needNumber(ctx, 'logaritmo/log', args[1], line);
      if (base <= 0 || base === 1) libErr(ctx, line, 'Base de logaritmo inválida', 'Invalid log base');
      return Math.log(x) / Math.log(base);
    }
    return Math.log(x);
  }],
  ['exponencial', 'exp', LIB_NUM1('exponencial/exp', Math.exp)],
  ['grados_a_radianes', 'degrees_to_radians', LIB_NUM1('grados_a_radianes/degrees_to_radians', x => x * Math.PI / 180)],
  ['radianes_a_grados', 'radians_to_degrees', LIB_NUM1('radianes_a_grados/radians_to_degrees', x => x * 180 / Math.PI)]
];

const LIB_TEXT = [
  ['mayusculas', 'upper', LIB_STR1('mayusculas/upper', s => s.toUpperCase())],
  ['minusculas', 'lower', LIB_STR1('minusculas/lower', s => s.toLowerCase())],
  ['capitalizar', 'capitalize', LIB_STR1('capitalizar/capitalize',
    s => s.length ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s)],
  ['titulo', 'title', LIB_STR1('titulo/title',
    s => s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()))],
  ['recortar', 'trim', LIB_STR1('recortar/trim', s => s.trim())],
  ['contiene', 'contains', (ctx, args, line) => {
    needArgs(ctx, 'contiene/contains', args, 2, 2, line);
    return needStr(ctx, 'contiene/contains', args[0], line)
      .includes(needStr(ctx, 'contiene/contains', args[1], line));
  }],
  ['empieza_con', 'starts_with', (ctx, args, line) => {
    needArgs(ctx, 'empieza_con/starts_with', args, 2, 2, line);
    return needStr(ctx, 'empieza_con/starts_with', args[0], line)
      .startsWith(needStr(ctx, 'empieza_con/starts_with', args[1], line));
  }],
  ['termina_con', 'ends_with', (ctx, args, line) => {
    needArgs(ctx, 'termina_con/ends_with', args, 2, 2, line);
    return needStr(ctx, 'termina_con/ends_with', args[0], line)
      .endsWith(needStr(ctx, 'termina_con/ends_with', args[1], line));
  }],
  ['reemplazar', 'replace', (ctx, args, line) => {
    needArgs(ctx, 'reemplazar/replace', args, 3, 3, line);
    const s = needStr(ctx, 'reemplazar/replace', args[0], line);
    const busca = needStr(ctx, 'reemplazar/replace', args[1], line);
    const nuevo = needStr(ctx, 'reemplazar/replace', args[2], line);
    return busca === '' ? s : s.split(busca).join(nuevo);
  }],
  ['dividir', 'split', (ctx, args, line) => {
    needArgs(ctx, 'dividir/split', args, 1, 2, line);
    const s = needStr(ctx, 'dividir/split', args[0], line);
    const sep = args.length === 2 ? needStr(ctx, 'dividir/split', args[1], line) : ' ';
    const out = sep === '' ? Array.from(s) : s.split(sep);
    if (out.length > LIMITS.list) libErr(ctx, line, 'Resultado demasiado grande', 'Result too large');
    return out;
  }],
  ['unir', 'join', (ctx, args, line) => {
    needArgs(ctx, 'unir/join', args, 1, 2, line);
    const list = needList(ctx, 'unir/join', args[0], line);
    const sep = args.length === 2 ? needStr(ctx, 'unir/join', args[1], line) : '';
    return list.map(v => formatValue(ctx, v, false)).join(sep);
  }],
  ['repetir', 'repeat', (ctx, args, line) => {
    needArgs(ctx, 'repetir/repeat', args, 2, 2, line);
    const s = needStr(ctx, 'repetir/repeat', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'repetir/repeat', args[1], line));
    if (n < 0 || s.length * n > LIMITS.output) libErr(ctx, line, 'Repetición demasiado grande', 'Repeat too large');
    return s.repeat(n);
  }],
  ['invertir', 'reverse', LIB_STR1('invertir/reverse', s => Array.from(s).reverse().join(''))],
  ['largo', 'length', LIB_STR1('largo/length', s => Array.from(s).length)],
  ['rellenar_izquierda', 'pad_left', (ctx, args, line) => {
    needArgs(ctx, 'rellenar_izquierda/pad_left', args, 2, 3, line);
    const s = needStr(ctx, 'rellenar_izquierda/pad_left', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'rellenar_izquierda/pad_left', args[1], line));
    const fill = args.length === 3 ? needStr(ctx, 'rellenar_izquierda/pad_left', args[2], line) : ' ';
    if (n > LIMITS.output) libErr(ctx, line, 'Texto demasiado largo', 'String too long');
    return s.padStart(n, fill || ' ');
  }],
  ['rellenar_derecha', 'pad_right', (ctx, args, line) => {
    needArgs(ctx, 'rellenar_derecha/pad_right', args, 2, 3, line);
    const s = needStr(ctx, 'rellenar_derecha/pad_right', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'rellenar_derecha/pad_right', args[1], line));
    const fill = args.length === 3 ? needStr(ctx, 'rellenar_derecha/pad_right', args[2], line) : ' ';
    if (n > LIMITS.output) libErr(ctx, line, 'Texto demasiado largo', 'String too long');
    return s.padEnd(n, fill || ' ');
  }],
  ['subtexto', 'substring', (ctx, args, line) => {
    needArgs(ctx, 'subtexto/substring', args, 2, 3, line);
    const chars = Array.from(needStr(ctx, 'subtexto/substring', args[0], line));
    let start = Math.trunc(needNumber(ctx, 'subtexto/substring', args[1], line));
    if (start < 0) start = Math.max(0, chars.length + start);
    if (args.length === 3) {
      const len = Math.trunc(needNumber(ctx, 'subtexto/substring', args[2], line));
      return chars.slice(start, start + Math.max(0, len)).join('');
    }
    return chars.slice(start).join('');
  }],
  ['indice_de', 'index_of', (ctx, args, line) => {
    needArgs(ctx, 'indice_de/index_of', args, 2, 2, line);
    return needStr(ctx, 'indice_de/index_of', args[0], line)
      .indexOf(needStr(ctx, 'indice_de/index_of', args[1], line));
  }],
  ['contar', 'count', (ctx, args, line) => {
    needArgs(ctx, 'contar/count', args, 2, 2, line);
    const s = needStr(ctx, 'contar/count', args[0], line);
    const busca = needStr(ctx, 'contar/count', args[1], line);
    return busca === '' ? 0 : s.split(busca).length - 1;
  }],
  ['quitar_acentos', 'remove_accents', LIB_STR1('quitar_acentos/remove_accents',
    s => s.normalize('NFD').replace(/[̀-ͯ]/g, ''))],
  ['es_vacio', 'is_empty', LIB_ONE('es_vacio/is_empty', (ctx, v, line) =>
    v === null || v === undefined || (typeof v === 'string' && v.trim() === ''))],
  ['a_lista', 'to_list', LIB_STR1('a_lista/to_list', s => Array.from(s))]
];

const LIB_LISTS = [
  ['largo', 'length', LIB_ONE('largo/length', (ctx, v, line) => needList(ctx, 'largo/length', v, line).length)],
  ['agregar', 'push', (ctx, args, line) => BUILTINS.agregar(ctx, args, line)],
  ['primero', 'first', LIB_ONE('primero/first', (ctx, v, line) => {
    const list = needList(ctx, 'primero/first', v, line);
    return list.length ? list[0] : null;
  })],
  ['ultimo', 'last', LIB_ONE('ultimo/last', (ctx, v, line) => {
    const list = needList(ctx, 'ultimo/last', v, line);
    return list.length ? list[list.length - 1] : null;
  })],
  ['sacar', 'pop', LIB_ONE('sacar/pop', (ctx, v, line) => {
    const list = needList(ctx, 'sacar/pop', v, line);
    return list.length ? list.pop() : null;
  })],
  ['invertir', 'reverse', LIB_ONE('invertir/reverse', (ctx, v, line) =>
    needList(ctx, 'invertir/reverse', v, line).slice().reverse())],
  ['ordenar', 'sort', (ctx, args, line) => {
    needArgs(ctx, 'ordenar/sort', args, 1, 2, line);
    const list = needList(ctx, 'ordenar/sort', args[0], line).slice();
    const desc = args.length === 2 && truthy(args[1]);
    list.sort((a, b) => compareValues(ctx, 'ordenar/sort', a, b, line));
    return desc ? list.reverse() : list;
  }],
  ['contiene', 'contains', (ctx, args, line) => {
    needArgs(ctx, 'contiene/contains', args, 2, 2, line);
    return needList(ctx, 'contiene/contains', args[0], line).some(v => deepEqual(v, args[1]));
  }],
  ['indice_de', 'index_of', (ctx, args, line) => {
    needArgs(ctx, 'indice_de/index_of', args, 2, 2, line);
    const list = needList(ctx, 'indice_de/index_of', args[0], line);
    for (let i = 0; i < list.length; i++) if (deepEqual(list[i], args[1])) return i;
    return -1;
  }],
  ['unir', 'join', (ctx, args, line) => {
    needArgs(ctx, 'unir/join', args, 1, 2, line);
    const list = needList(ctx, 'unir/join', args[0], line);
    const sep = args.length === 2 ? needStr(ctx, 'unir/join', args[1], line) : '';
    return list.map(v => formatValue(ctx, v, false)).join(sep);
  }],
  ['sumar', 'sum', LIB_ONE('sumar/sum', (ctx, v, line) =>
    numList(ctx, 'sumar/sum', v, line).reduce((a, b) => a + b, 0))],
  ['filtrar', 'filter', (ctx, args, line) => {
    needArgs(ctx, 'filtrar/filter', args, 2, 2, line);
    const list = needList(ctx, 'filtrar/filter', args[0], line);
    const fn = needFn(ctx, 'filtrar/filter', args[1], line);
    return list.filter((v, i) => truthy(callCallback(ctx, fn, [v, i], line)));
  }],
  ['mapear', 'map', (ctx, args, line) => {
    needArgs(ctx, 'mapear/map', args, 2, 2, line);
    const list = needList(ctx, 'mapear/map', args[0], line);
    const fn = needFn(ctx, 'mapear/map', args[1], line);
    return list.map((v, i) => callCallback(ctx, fn, [v, i], line));
  }],
  ['reducir', 'reduce', (ctx, args, line) => {
    needArgs(ctx, 'reducir/reduce', args, 2, 3, line);
    const list = needList(ctx, 'reducir/reduce', args[0], line);
    const fn = needFn(ctx, 'reducir/reduce', args[1], line);
    let acc = args.length === 3 ? args[2] : null;
    let start = 0;
    if (args.length === 2) {
      if (!list.length) libErr(ctx, line, 'reducir de una lista vacía sin valor inicial',
        'reduce of an empty list without an initial value');
      acc = list[0]; start = 1;
    }
    for (let i = start; i < list.length; i++) acc = callCallback(ctx, fn, [acc, list[i], i], line);
    return acc;
  }],
  ['para_cada', 'each', (ctx, args, line) => {
    needArgs(ctx, 'para_cada/each', args, 2, 2, line);
    const list = needList(ctx, 'para_cada/each', args[0], line);
    const fn = needFn(ctx, 'para_cada/each', args[1], line);
    list.forEach((v, i) => callCallback(ctx, fn, [v, i], line));
    return list;
  }],
  ['unicos', 'unique', LIB_ONE('unicos/unique', (ctx, v, line) => {
    const out = [];
    for (const item of needList(ctx, 'unicos/unique', v, line)) {
      if (!out.some(x => deepEqual(x, item))) out.push(item);
    }
    return out;
  })],
  ['aplanar', 'flatten', LIB_ONE('aplanar/flatten', (ctx, v, line) => {
    const out = [];
    for (const item of needList(ctx, 'aplanar/flatten', v, line)) {
      if (Array.isArray(item)) out.push.apply(out, item); else out.push(item);
    }
    if (out.length > LIMITS.list) libErr(ctx, line, 'Lista demasiado grande', 'List too large');
    return out;
  })],
  ['trozos', 'chunk', (ctx, args, line) => {
    needArgs(ctx, 'trozos/chunk', args, 2, 2, line);
    const list = needList(ctx, 'trozos/chunk', args[0], line);
    const size = Math.trunc(needNumber(ctx, 'trozos/chunk', args[1], line));
    if (size < 1) libErr(ctx, line, 'trozos espera un tamaño de 1 o más', 'chunk expects a size of 1 or more');
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  }],
  ['rango', 'range', (ctx, args, line) => {
    needArgs(ctx, 'rango/range', args, 1, 3, line);
    let start = 0, end, step = 1;
    if (args.length === 1) { end = needNumber(ctx, 'rango/range', args[0], line); }
    else {
      start = needNumber(ctx, 'rango/range', args[0], line);
      end = needNumber(ctx, 'rango/range', args[1], line);
      if (args.length === 3) step = needNumber(ctx, 'rango/range', args[2], line);
    }
    if (step === 0) libErr(ctx, line, 'rango con paso cero', 'range with zero step');
    const out = [];
    for (let n = start; step > 0 ? n < end : n > end; n += step) {
      out.push(n);
      if (out.length > LIMITS.list) libErr(ctx, line, 'Rango demasiado grande', 'Range too large');
    }
    return out;
  }],
  ['copiar', 'copy', LIB_ONE('copiar/copy', (ctx, v, line) => cloneValue(needList(ctx, 'copiar/copy', v, line)))],
  ['es_vacia', 'is_empty', LIB_ONE('es_vacia/is_empty', (ctx, v, line) =>
    needList(ctx, 'es_vacia/is_empty', v, line).length === 0)],
  ['mezclar', 'shuffle', (ctx, args, line) => {
    needArgs(ctx, 'mezclar/shuffle', args, 1, 2, line);
    const list = needList(ctx, 'mezclar/shuffle', args[0], line);
    const seed = args.length === 2 ? needNumber(ctx, 'mezclar/shuffle', args[1], line) : 123456789;
    return shuffleCopy(list, seededRng(seed));
  }],
  ['tomar', 'take', (ctx, args, line) => {
    needArgs(ctx, 'tomar/take', args, 2, 2, line);
    const list = needList(ctx, 'tomar/take', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'tomar/take', args[1], line));
    return list.slice(0, Math.max(0, n));
  }],
  ['saltar', 'drop', (ctx, args, line) => {
    needArgs(ctx, 'saltar/drop', args, 2, 2, line);
    const list = needList(ctx, 'saltar/drop', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'saltar/drop', args[1], line));
    return list.slice(Math.max(0, n));
  }],
  ['rebanar', 'slice', (ctx, args, line) => {
    needArgs(ctx, 'rebanar/slice', args, 2, 3, line);
    const list = needList(ctx, 'rebanar/slice', args[0], line);
    const start = Math.trunc(needNumber(ctx, 'rebanar/slice', args[1], line));
    if (args.length === 3) {
      return list.slice(start, Math.trunc(needNumber(ctx, 'rebanar/slice', args[2], line)));
    }
    return list.slice(start);
  }]
];

function mapEntriesOf(value) {
  if (isMap(value)) return Array.from(value.m.entries());
  return Object.entries(value.fields);
}
const LIB_MAPS = [
  ['claves', 'keys', LIB_ONE('claves/keys', (ctx, v, line) =>
    mapEntriesOf(needMap(ctx, 'claves/keys', v, line)).map(e => e[0]))],
  ['valores', 'values', LIB_ONE('valores/values', (ctx, v, line) =>
    mapEntriesOf(needMap(ctx, 'valores/values', v, line)).map(e => e[1]))],
  ['tiene', 'has', (ctx, args, line) => {
    needArgs(ctx, 'tiene/has', args, 2, 2, line);
    const m = needMap(ctx, 'tiene/has', args[0], line);
    return isMap(m) ? m.m.has(args[1]) : Object.prototype.hasOwnProperty.call(m.fields, String(args[1]));
  }],
  ['obtener', 'get', (ctx, args, line) => {
    needArgs(ctx, 'obtener/get', args, 2, 3, line);
    const m = needMap(ctx, 'obtener/get', args[0], line);
    const defecto = args.length === 3 ? args[2] : null;
    if (isMap(m)) return m.m.has(args[1]) ? m.m.get(args[1]) : defecto;
    const key = String(args[1]);
    return Object.prototype.hasOwnProperty.call(m.fields, key) ? m.fields[key] : defecto;
  }],
  ['poner', 'set', (ctx, args, line) => {
    needArgs(ctx, 'poner/set', args, 3, 3, line);
    const m = needMap(ctx, 'poner/set', args[0], line);
    if (m.__brakvoModule) libErr(ctx, line, 'Las librerías no se pueden modificar', 'Libraries cannot be modified');
    if (isMap(m)) m.m.set(args[1], args[2]);
    else {
      const key = String(args[1]);
      if (!Object.prototype.hasOwnProperty.call(m.fields, key)) {
        libErr(ctx, line, 'La estructura ' + m.type + " no tiene el campo '" + key + "'",
          'Struct ' + m.type + " has no field '" + key + "'");
      }
      m.fields[key] = args[2];
    }
    return m;
  }],
  ['quitar', 'remove', (ctx, args, line) => {
    needArgs(ctx, 'quitar/remove', args, 2, 2, line);
    const m = needMap(ctx, 'quitar/remove', args[0], line);
    if (m.__brakvoModule) libErr(ctx, line, 'Las librerías no se pueden modificar', 'Libraries cannot be modified');
    if (!isMap(m)) libErr(ctx, line, 'quitar/remove no aplica a estructuras', 'quitar/remove does not apply to structs');
    return m.m.delete(args[1]);
  }],
  ['fusionar', 'merge', (ctx, args, line) => {
    needArgs(ctx, 'fusionar/merge', args, 2, 2, line);
    const out = new Map(mapEntriesOf(needMap(ctx, 'fusionar/merge', args[0], line)));
    for (const e of mapEntriesOf(needMap(ctx, 'fusionar/merge', args[1], line))) out.set(e[0], e[1]);
    return { __brakvoMap: true, m: out };
  }],
  ['copiar', 'copy', LIB_ONE('copiar/copy', (ctx, v, line) => {
    const m = needMap(ctx, 'copiar/copy', v, line);
    return { __brakvoMap: true, m: new Map(mapEntriesOf(m).map(e => [e[0], cloneValue(e[1])])) };
  })],
  ['largo', 'size', LIB_ONE('largo/size', (ctx, v, line) =>
    mapEntriesOf(needMap(ctx, 'largo/size', v, line)).length)],
  ['es_vacio', 'is_empty', LIB_ONE('es_vacio/is_empty', (ctx, v, line) =>
    mapEntriesOf(needMap(ctx, 'es_vacio/is_empty', v, line)).length === 0)],
  ['entradas', 'entries', LIB_ONE('entradas/entries', (ctx, v, line) =>
    mapEntriesOf(needMap(ctx, 'entradas/entries', v, line)).map(e => [e[0], e[1]]))],
  ['de_pares', 'from_pairs', LIB_ONE('de_pares/from_pairs', (ctx, v, line) => {
    const list = needList(ctx, 'de_pares/from_pairs', v, line);
    const m = new Map();
    for (const par of list) {
      if (!Array.isArray(par) || par.length !== 2) {
        libErr(ctx, line, 'de_pares/from_pairs espera una lista de pares [clave, valor]',
          'from_pairs expects a list of [key, value] pairs');
      }
      m.set(par[0], par[1]);
    }
    return { __brakvoMap: true, m };
  })],
  ['invertir', 'invert', LIB_ONE('invertir/invert', (ctx, v, line) => {
    const m = new Map();
    for (const e of mapEntriesOf(needMap(ctx, 'invertir/invert', v, line))) {
      m.set(typeof e[1] === 'string' || typeof e[1] === 'number' ? e[1] : formatValue(ctx, e[1], false), e[0]);
    }
    return { __brakvoMap: true, m };
  })],
  ['mapear_valores', 'map_values', (ctx, args, line) => {
    needArgs(ctx, 'mapear_valores/map_values', args, 2, 2, line);
    const m = needMap(ctx, 'mapear_valores/map_values', args[0], line);
    const fn = needFn(ctx, 'mapear_valores/map_values', args[1], line);
    const out = new Map();
    for (const e of mapEntriesOf(m)) out.set(e[0], callCallback(ctx, fn, [e[1], e[0]], line));
    return { __brakvoMap: true, m: out };
  }]
];

/* Fechas: texto ISO "AAAA-MM-DD", matemática en UTC (sin depender de
   la zona horaria). hoy()/ahora() son las únicas que miran el reloj. */
function parseFecha(ctx, name, value, line) {
  const s = needStr(ctx, name, value, line);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) {
    libErr(ctx, line, name + ' espera una fecha "AAAA-MM-DD" pero recibió "' + s + '"',
      name + ' expects a date "YYYY-MM-DD" but got "' + s + '"');
  }
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    libErr(ctx, line, 'Fecha inválida: "' + s + '"', 'Invalid date: "' + s + '"');
  }
  return { y, mo, d, ms };
}
function fechaISO(y, mo, d) {
  return String(y).padStart(4, '0') + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
function fechaDeMs(ms) {
  const dt = new Date(ms);
  return fechaISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}
const DIAS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const LIB_DATES = [
  ['hoy', 'today', (ctx, args, line) => {
    needArgs(ctx, 'hoy/today', args, 0, 0, line);
    const now = new Date();
    return fechaISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }],
  ['ahora', 'now', (ctx, args, line) => {
    needArgs(ctx, 'ahora/now', args, 0, 0, line);
    return new Date().toISOString();
  }],
  ['fecha', 'date', (ctx, args, line) => {
    needArgs(ctx, 'fecha/date', args, 3, 3, line);
    const y = Math.trunc(needNumber(ctx, 'fecha/date', args[0], line));
    const mo = Math.trunc(needNumber(ctx, 'fecha/date', args[1], line));
    const d = Math.trunc(needNumber(ctx, 'fecha/date', args[2], line));
    return fechaDeMs(parseFecha(ctx, 'fecha/date', fechaISO(y, mo, d), line).ms);
  }],
  ['anio', 'year', LIB_ONE('anio/year', (ctx, v, line) => parseFecha(ctx, 'anio/year', v, line).y)],
  ['mes', 'month', LIB_ONE('mes/month', (ctx, v, line) => parseFecha(ctx, 'mes/month', v, line).mo)],
  ['dia', 'day', LIB_ONE('dia/day', (ctx, v, line) => parseFecha(ctx, 'dia/day', v, line).d)],
  ['dia_semana', 'weekday', LIB_ONE('dia_semana/weekday', (ctx, v, line) =>
    new Date(parseFecha(ctx, 'dia_semana/weekday', v, line).ms).getUTCDay())],
  ['nombre_dia', 'day_name', LIB_ONE('nombre_dia/day_name', (ctx, v, line) => {
    const idx = new Date(parseFecha(ctx, 'nombre_dia/day_name', v, line).ms).getUTCDay();
    return ctx.lang === 'en' ? DAYS_EN[idx] : DIAS_ES[idx];
  })],
  ['nombre_mes', 'month_name', LIB_ONE('nombre_mes/month_name', (ctx, v, line) => {
    const mo = parseFecha(ctx, 'nombre_mes/month_name', v, line).mo;
    return ctx.lang === 'en' ? MONTHS_EN[mo - 1] : MESES_ES[mo - 1];
  })],
  ['sumar_dias', 'add_days', (ctx, args, line) => {
    needArgs(ctx, 'sumar_dias/add_days', args, 2, 2, line);
    const f = parseFecha(ctx, 'sumar_dias/add_days', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'sumar_dias/add_days', args[1], line));
    return fechaDeMs(f.ms + n * 86400000);
  }],
  ['sumar_meses', 'add_months', (ctx, args, line) => {
    needArgs(ctx, 'sumar_meses/add_months', args, 2, 2, line);
    const f = parseFecha(ctx, 'sumar_meses/add_months', args[0], line);
    const n = Math.trunc(needNumber(ctx, 'sumar_meses/add_months', args[1], line));
    const total = (f.y * 12 + (f.mo - 1)) + n;
    const y = Math.floor(total / 12), mo = total - y * 12 + 1;
    const ultimo = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return fechaISO(y, mo, Math.min(f.d, ultimo));
  }],
  ['diferencia_dias', 'diff_days', (ctx, args, line) => {
    needArgs(ctx, 'diferencia_dias/diff_days', args, 2, 2, line);
    const a = parseFecha(ctx, 'diferencia_dias/diff_days', args[0], line);
    const b = parseFecha(ctx, 'diferencia_dias/diff_days', args[1], line);
    return Math.round((b.ms - a.ms) / 86400000);
  }],
  ['es_bisiesto', 'is_leap_year', (ctx, args, line) => {
    needArgs(ctx, 'es_bisiesto/is_leap_year', args, 1, 1, line);
    const y = typeof args[0] === 'string'
      ? parseFecha(ctx, 'es_bisiesto/is_leap_year', args[0], line).y
      : Math.trunc(needNumber(ctx, 'es_bisiesto/is_leap_year', args[0], line));
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }],
  ['dias_en_mes', 'days_in_month', (ctx, args, line) => {
    needArgs(ctx, 'dias_en_mes/days_in_month', args, 1, 2, line);
    if (args.length === 1 && typeof args[0] === 'string') {
      const f = parseFecha(ctx, 'dias_en_mes/days_in_month', args[0], line);
      return new Date(Date.UTC(f.y, f.mo, 0)).getUTCDate();
    }
    needArgs(ctx, 'dias_en_mes/days_in_month', args, 2, 2, line);
    const y = Math.trunc(needNumber(ctx, 'dias_en_mes/days_in_month', args[0], line));
    const mo = Math.trunc(needNumber(ctx, 'dias_en_mes/days_in_month', args[1], line));
    if (mo < 1 || mo > 12) libErr(ctx, line, 'Mes fuera de rango: ' + mo, 'Month out of range: ' + mo);
    return new Date(Date.UTC(y, mo, 0)).getUTCDate();
  }],
  ['es_valida', 'is_valid', LIB_ONE('es_valida/is_valid', (ctx, v, line) => {
    try { parseFecha(ctx, 'es_valida/is_valid', v, line); return true; }
    catch (e) { if (e instanceof BrakvoError) return false; throw e; }
  })],
  ['formatear', 'format', (ctx, args, line) => {
    needArgs(ctx, 'formatear/format', args, 1, 2, line);
    const f = parseFecha(ctx, 'formatear/format', args[0], line);
    const patron = args.length === 2
      ? needStr(ctx, 'formatear/format', args[1], line)
      : (ctx.lang === 'en' ? 'MM/DD/YYYY' : 'DD/MM/AAAA');
    return patron
      .replace(/AAAA|YYYY/g, String(f.y).padStart(4, '0'))
      .replace(/MM/g, String(f.mo).padStart(2, '0'))
      .replace(/DD/g, String(f.d).padStart(2, '0'));
  }],
  ['comparar', 'compare', (ctx, args, line) => {
    needArgs(ctx, 'comparar/compare', args, 2, 2, line);
    const a = parseFecha(ctx, 'comparar/compare', args[0], line).ms;
    const b = parseFecha(ctx, 'comparar/compare', args[1], line).ms;
    return a < b ? -1 : a > b ? 1 : 0;
  }],
  ['antes', 'before', (ctx, args, line) => {
    needArgs(ctx, 'antes/before', args, 2, 2, line);
    return parseFecha(ctx, 'antes/before', args[0], line).ms <
      parseFecha(ctx, 'antes/before', args[1], line).ms;
  }],
  ['despues', 'after', (ctx, args, line) => {
    needArgs(ctx, 'despues/after', args, 2, 2, line);
    return parseFecha(ctx, 'despues/after', args[0], line).ms >
      parseFecha(ctx, 'despues/after', args[1], line).ms;
  }],
  ['edad', 'age', (ctx, args, line) => {
    needArgs(ctx, 'edad/age', args, 1, 2, line);
    const nacimiento = parseFecha(ctx, 'edad/age', args[0], line);
    let ref;
    if (args.length === 2) ref = parseFecha(ctx, 'edad/age', args[1], line);
    else {
      const now = new Date();
      ref = { y: now.getFullYear(), mo: now.getMonth() + 1, d: now.getDate() };
    }
    let edad = ref.y - nacimiento.y;
    if (ref.mo < nacimiento.mo || (ref.mo === nacimiento.mo && ref.d < nacimiento.d)) edad--;
    return edad;
  }]
];

/* JSON seguro: solo datos. Sin ejecución dinámica; las funciones dan
   error claro y los ciclos se detectan. */
function toPlain(ctx, value, line, seen) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) libErr(ctx, line, 'JSON no acepta números infinitos ni NaN', 'JSON does not accept infinite numbers or NaN');
    return value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  seen = seen || new Set();
  if (seen.has(value)) libErr(ctx, line, 'JSON no acepta valores con ciclos', 'JSON does not accept cyclic values');
  if (Array.isArray(value) || isRange(value)) {
    const list = Array.isArray(value) ? value : rangeValues(ctx, value, line);
    seen.add(value);
    const out = list.map(v => toPlain(ctx, v, line, seen));
    seen.delete(value);
    return out;
  }
  if (isMap(value) || isStruct(value)) {
    if (value.__brakvoModule) {
      libErr(ctx, line, 'Una librería no se puede convertir a JSON', 'A library cannot be converted to JSON');
    }
    seen.add(value);
    const out = {};
    for (const e of mapEntriesOf(value)) out[String(e[0])] = toPlain(ctx, e[1], line, seen);
    seen.delete(value);
    return out;
  }
  libErr(ctx, line, 'JSON no acepta valores de tipo ' + typeName(ctx, value),
    'JSON does not accept values of type ' + typeName(ctx, value));
}
function fromPlain(value) {
  if (Array.isArray(value)) return value.map(fromPlain);
  if (value && typeof value === 'object') {
    const m = new Map();
    for (const k of Object.keys(value)) m.set(k, fromPlain(value[k]));
    return { __brakvoMap: true, m };
  }
  return value === undefined ? null : value;
}
const LIB_JSON = [
  ['a_json', 'to_json', (ctx, args, line) => {
    needArgs(ctx, 'a_json/to_json', args, 1, 2, line);
    const bonito = args.length === 2 && truthy(args[1]);
    const text = JSON.stringify(toPlain(ctx, args[0], line), null, bonito ? 2 : 0);
    if (text.length > LIMITS.output) libErr(ctx, line, 'JSON demasiado largo', 'JSON too long');
    return text;
  }],
  ['desde_json', 'from_json', (ctx, args, line) => {
    needArgs(ctx, 'desde_json/from_json', args, 1, 1, line);
    const s = needStr(ctx, 'desde_json/from_json', args[0], line);
    let parsed;
    try { parsed = JSON.parse(s); }
    catch (e) {
      libErr(ctx, line, 'JSON inválido: ' + (e && e.message ? e.message : e),
        'Invalid JSON: ' + (e && e.message ? e.message : e));
    }
    return fromPlain(parsed);
  }],
  ['es_valido', 'is_valid', LIB_ONE('es_valido/is_valid', (ctx, v) => {
    if (typeof v !== 'string') return false;
    try { JSON.parse(v); return true; } catch (e) { return false; }
  })]
];
LIB_JSON.push(['codificar', 'stringify', LIB_JSON[0][2]]);
LIB_JSON.push(['decodificar', 'parse', LIB_JSON[1][2]]);

/* Aleatorio: cada importación crea su propia secuencia con semilla
   fija por defecto (reproducible en Cloud y en pruebas). */
function makeRandomModule() {
  let rng = seededRng(123456789);
  const entre = (ctx, args, line) => {
    needArgs(ctx, 'entre/between', args, 2, 2, line);
    let lo = Math.ceil(needNumber(ctx, 'entre/between', args[0], line));
    let hi = Math.floor(needNumber(ctx, 'entre/between', args[1], line));
    if (hi < lo) { const t = lo; lo = hi; hi = t; }
    return lo + Math.floor(rng() * (hi - lo + 1));
  };
  const numero = (ctx, args, line) => {
    needArgs(ctx, 'numero/number', args, 0, 0, line);
    return rng();
  };
  const entradas = [
    ['sembrar', 'seed', (ctx, args, line) => {
      needArgs(ctx, 'sembrar/seed', args, 1, 1, line);
      rng = seededRng(needNumber(ctx, 'sembrar/seed', args[0], line));
      return null;
    }],
    ['numero', 'number', numero],
    ['entre', 'between', entre],
    ['decimal_entre', 'float_between', (ctx, args, line) => {
      needArgs(ctx, 'decimal_entre/float_between', args, 2, 2, line);
      const lo = needNumber(ctx, 'decimal_entre/float_between', args[0], line);
      const hi = needNumber(ctx, 'decimal_entre/float_between', args[1], line);
      return lo + rng() * (hi - lo);
    }],
    ['elegir', 'choice', (ctx, args, line) => {
      needArgs(ctx, 'elegir/choice', args, 1, 1, line);
      const list = needList(ctx, 'elegir/choice', args[0], line);
      if (!list.length) libErr(ctx, line, 'elegir de una lista vacía', 'choice from an empty list');
      return list[Math.floor(rng() * list.length)];
    }],
    ['mezclar', 'shuffle', (ctx, args, line) => {
      needArgs(ctx, 'mezclar/shuffle', args, 1, 1, line);
      return shuffleCopy(needList(ctx, 'mezclar/shuffle', args[0], line), rng);
    }],
    ['moneda', 'coin', (ctx, args, line) => {
      needArgs(ctx, 'moneda/coin', args, 0, 0, line);
      return rng() < 0.5;
    }],
    ['dado', 'dice', (ctx, args, line) => {
      needArgs(ctx, 'dado/dice', args, 0, 1, line);
      const caras = args.length === 1 ? Math.trunc(needNumber(ctx, 'dado/dice', args[0], line)) : 6;
      if (caras < 1) libErr(ctx, line, 'dado espera 1 cara o más', 'dice expects 1 side or more');
      return 1 + Math.floor(rng() * caras);
    }],
    ['muestra', 'sample', (ctx, args, line) => {
      needArgs(ctx, 'muestra/sample', args, 2, 2, line);
      const list = needList(ctx, 'muestra/sample', args[0], line);
      const n = Math.trunc(needNumber(ctx, 'muestra/sample', args[1], line));
      if (n < 0 || n > list.length) {
        libErr(ctx, line, 'muestra pide entre 0 y ' + list.length + ' elementos',
          'sample asks for between 0 and ' + list.length + ' items');
      }
      return shuffleCopy(list, rng).slice(0, n);
    }]
  ];
  /* aleatorio(a, b) / random(a, b) del host de juegos sigue mandando
     si existe; si no, el namespace se puede llamar como entre/numero. */
  const llamar = (ctx, args, line) => {
    const hostFn = ctx.host && (ctx.host.aleatorio || ctx.host.random);
    if (hostFn) {
      let value;
      try { value = hostFn.apply(null, args); }
      catch (e) { libErr(ctx, line, 'Error del juego en aleatorio: ' + (e && e.message ? e.message : e), 'Host error in random'); }
      return value === undefined ? null : value;
    }
    if (args.length === 0) return numero(ctx, args, line);
    return entre(ctx, args, line);
  };
  return { entradas, llamar };
}
const LIB_RANDOM_CATALOG = [
  ['sembrar', 'seed', null], ['numero', 'number', null], ['entre', 'between', null],
  ['decimal_entre', 'float_between', null], ['elegir', 'choice', null],
  ['mezclar', 'shuffle', null], ['moneda', 'coin', null], ['dado', 'dice', null],
  ['muestra', 'sample', null]
];

function statsList(ctx, name, value, line) {
  const list = numList(ctx, name, value, line);
  if (!list.length) libErr(ctx, line, name + ' de una lista vacía', name + ' of an empty list');
  return list;
}
const LIB_STATS = [
  ['suma', 'sum', LIB_ONE('suma/sum', (ctx, v, line) =>
    numList(ctx, 'suma/sum', v, line).reduce((a, b) => a + b, 0))],
  ['promedio', 'mean', LIB_ONE('promedio/mean', (ctx, v, line) => {
    const list = statsList(ctx, 'promedio/mean', v, line);
    return list.reduce((a, b) => a + b, 0) / list.length;
  })],
  ['mediana', 'median', LIB_ONE('mediana/median', (ctx, v, line) => {
    const list = statsList(ctx, 'mediana/median', v, line).slice().sort((a, b) => a - b);
    const mid = Math.floor(list.length / 2);
    return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2;
  })],
  ['moda', 'mode', LIB_ONE('moda/mode', (ctx, v, line) => {
    const list = needList(ctx, 'moda/mode', v, line);
    if (!list.length) libErr(ctx, line, 'moda de una lista vacía', 'mode of an empty list');
    let mejor = list[0], mejorN = 0;
    for (const item of list) {
      const n = list.filter(x => deepEqual(x, item)).length;
      if (n > mejorN) { mejorN = n; mejor = item; }
    }
    return mejor;
  })],
  ['minimo', 'min', LIB_ONE('minimo/min', (ctx, v, line) =>
    Math.min.apply(null, statsList(ctx, 'minimo/min', v, line)))],
  ['maximo', 'max', LIB_ONE('maximo/max', (ctx, v, line) =>
    Math.max.apply(null, statsList(ctx, 'maximo/max', v, line)))],
  ['rango', 'range', LIB_ONE('rango/range', (ctx, v, line) => {
    const list = statsList(ctx, 'rango/range', v, line);
    return Math.max.apply(null, list) - Math.min.apply(null, list);
  })],
  ['varianza', 'variance', LIB_ONE('varianza/variance', (ctx, v, line) => {
    const list = statsList(ctx, 'varianza/variance', v, line);
    const media = list.reduce((a, b) => a + b, 0) / list.length;
    return list.reduce((a, x) => a + (x - media) * (x - media), 0) / list.length;
  })],
  ['desviacion_estandar', 'stddev', LIB_ONE('desviacion_estandar/stddev', (ctx, v, line) => {
    const list = statsList(ctx, 'desviacion_estandar/stddev', v, line);
    const media = list.reduce((a, b) => a + b, 0) / list.length;
    return Math.sqrt(list.reduce((a, x) => a + (x - media) * (x - media), 0) / list.length);
  })],
  ['percentil', 'percentile', (ctx, args, line) => {
    needArgs(ctx, 'percentil/percentile', args, 2, 2, line);
    const list = statsList(ctx, 'percentil/percentile', args[0], line).slice().sort((a, b) => a - b);
    const p = needNumber(ctx, 'percentil/percentile', args[1], line);
    if (p < 0 || p > 100) libErr(ctx, line, 'percentil espera un valor entre 0 y 100', 'percentile expects a value from 0 to 100');
    if (list.length === 1) return list[0];
    const pos = (p / 100) * (list.length - 1);
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return list[lo] + (list[hi] - list[lo]) * (pos - lo);
  }],
  ['conteo', 'count', LIB_ONE('conteo/count', (ctx, v, line) =>
    needList(ctx, 'conteo/count', v, line).length)],
  ['frecuencias', 'frequencies', LIB_ONE('frecuencias/frequencies', (ctx, v, line) => {
    const list = needList(ctx, 'frecuencias/frequencies', v, line);
    const m = new Map();
    for (const item of list) {
      const key = (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean')
        ? item : formatValue(ctx, item, false);
      m.set(key, (m.get(key) || 0) + 1);
    }
    return { __brakvoMap: true, m };
  })],
  ['resumen', 'summary', LIB_ONE('resumen/summary', (ctx, v, line) => {
    const list = statsList(ctx, 'resumen/summary', v, line);
    const suma = list.reduce((a, b) => a + b, 0);
    const media = suma / list.length;
    const ordenada = list.slice().sort((a, b) => a - b);
    const mid = Math.floor(list.length / 2);
    const mediana = list.length % 2 ? ordenada[mid] : (ordenada[mid - 1] + ordenada[mid]) / 2;
    const desviacion = Math.sqrt(
      list.reduce((a, x) => a + (x - media) * (x - media), 0) / list.length);
    const es = ctx.lang !== 'en';
    const m = new Map();
    m.set(es ? 'conteo' : 'count', list.length);
    m.set(es ? 'suma' : 'sum', suma);
    m.set(es ? 'promedio' : 'mean', media);
    m.set(es ? 'mediana' : 'median', mediana);
    m.set(es ? 'minimo' : 'min', ordenada[0]);
    m.set(es ? 'maximo' : 'max', ordenada[ordenada.length - 1]);
    m.set(es ? 'desviacion' : 'stddev', desviacion);
    return { __brakvoMap: true, m };
  })]
];
LIB_STATS.push(['desviacion', 'standard_deviation', LIB_STATS[8][2]]);
LIB_STATS.push(['promedio', 'average', LIB_STATS[1][2]]);

function moneyRound(x) {
  return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 100) / 100;
}
const LIB_MONEY = [
  ['formatear', 'format', (ctx, args, line) => {
    needArgs(ctx, 'formatear/format', args, 1, 2, line);
    const x = moneyRound(needNumber(ctx, 'formatear/format', args[0], line));
    const simbolo = args.length === 2 ? needStr(ctx, 'formatear/format', args[1], line) : '$';
    const negativo = x < 0;
    const partes = Math.abs(x).toFixed(2).split('.');
    partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (negativo ? '-' : '') + simbolo + partes.join('.');
  }],
  ['redondear', 'round', LIB_NUM1('redondear/round', moneyRound)],
  ['impuesto', 'tax', (ctx, args, line) => {
    needArgs(ctx, 'impuesto/tax', args, 2, 2, line);
    return moneyRound(needNumber(ctx, 'impuesto/tax', args[0], line) *
      needNumber(ctx, 'impuesto/tax', args[1], line) / 100);
  }],
  ['con_impuesto', 'with_tax', (ctx, args, line) => {
    needArgs(ctx, 'con_impuesto/with_tax', args, 2, 2, line);
    const base = needNumber(ctx, 'con_impuesto/with_tax', args[0], line);
    return moneyRound(base + base * needNumber(ctx, 'con_impuesto/with_tax', args[1], line) / 100);
  }],
  ['monto_descuento', 'discount_amount', (ctx, args, line) => {
    needArgs(ctx, 'monto_descuento/discount_amount', args, 2, 2, line);
    return moneyRound(needNumber(ctx, 'monto_descuento/discount_amount', args[0], line) *
      needNumber(ctx, 'monto_descuento/discount_amount', args[1], line) / 100);
  }],
  ['precio_con_descuento', 'price_after_discount', (ctx, args, line) => {
    needArgs(ctx, 'precio_con_descuento/price_after_discount', args, 2, 2, line);
    const base = needNumber(ctx, 'precio_con_descuento/price_after_discount', args[0], line);
    return moneyRound(base - base *
      needNumber(ctx, 'precio_con_descuento/price_after_discount', args[1], line) / 100);
  }],
  ['propina', 'tip', (ctx, args, line) => {
    needArgs(ctx, 'propina/tip', args, 2, 2, line);
    return moneyRound(needNumber(ctx, 'propina/tip', args[0], line) *
      needNumber(ctx, 'propina/tip', args[1], line) / 100);
  }],
  ['total_con_propina', 'total_with_tip', (ctx, args, line) => {
    needArgs(ctx, 'total_con_propina/total_with_tip', args, 2, 2, line);
    const base = needNumber(ctx, 'total_con_propina/total_with_tip', args[0], line);
    return moneyRound(base + base * needNumber(ctx, 'total_con_propina/total_with_tip', args[1], line) / 100);
  }],
  ['dividir_entre', 'split', (ctx, args, line) => {
    needArgs(ctx, 'dividir_entre/split', args, 2, 2, line);
    const total = needNumber(ctx, 'dividir_entre/split', args[0], line);
    const personas = Math.trunc(needNumber(ctx, 'dividir_entre/split', args[1], line));
    if (personas < 1) libErr(ctx, line, 'dividir_entre espera 1 persona o más', 'split expects 1 person or more');
    const centavos = Math.round(total * 100);
    const base = Math.trunc(centavos / personas);
    let resto = centavos - base * personas;
    const out = [];
    for (let i = 0; i < personas; i++) {
      let parte = base;
      if (resto > 0) { parte++; resto--; }
      else if (resto < 0) { parte--; resto++; }
      out.push(parte / 100);
    }
    return out;
  }],
  ['a_centavos', 'to_cents', LIB_NUM1('a_centavos/to_cents', x => Math.round(x * 100))],
  ['desde_centavos', 'from_cents', LIB_NUM1('desde_centavos/from_cents',
    x => moneyRound(Math.trunc(x) / 100))],
  ['porcentaje_de', 'percent_of', (ctx, args, line) => {
    needArgs(ctx, 'porcentaje_de/percent_of', args, 2, 2, line);
    return moneyRound(needNumber(ctx, 'porcentaje_de/percent_of', args[0], line) *
      needNumber(ctx, 'porcentaje_de/percent_of', args[1], line) / 100);
  }],
  ['cambio', 'change', (ctx, args, line) => {
    needArgs(ctx, 'cambio/change', args, 2, 2, line);
    return moneyRound(needNumber(ctx, 'cambio/change', args[0], line) -
      needNumber(ctx, 'cambio/change', args[1], line));
  }]
];

const LIB_VALIDATION = [
  ['es_correo', 'is_email', LIB_ONE('es_correo/is_email', (ctx, v) =>
    typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()))],
  ['es_telefono', 'is_phone', LIB_ONE('es_telefono/is_phone', (ctx, v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return false;
    const digitos = String(v).replace(/\D/g, '');
    return digitos.length >= 7 && digitos.length <= 15 &&
      /^[+()\-.\s\d]+$/.test(String(v).trim());
  })],
  ['es_numero', 'is_number', LIB_ONE('es_numero/is_number', (ctx, v) =>
    (typeof v === 'number' && Number.isFinite(v)) ||
    (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v.trim()))))],
  ['es_entero', 'is_integer', LIB_ONE('es_entero/is_integer', (ctx, v) =>
    (typeof v === 'number' && Number.isInteger(v)) ||
    (typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())))],
  ['es_texto', 'is_string', LIB_ONE('es_texto/is_string', (ctx, v) => typeof v === 'string')],
  ['es_lista', 'is_list', LIB_ONE('es_lista/is_list', (ctx, v) => Array.isArray(v))],
  ['es_mapa', 'is_map', LIB_ONE('es_mapa/is_map', (ctx, v) => isMap(v) || isStruct(v))],
  ['es_booleano', 'is_boolean', LIB_ONE('es_booleano/is_boolean', (ctx, v) => typeof v === 'boolean')],
  ['no_vacio', 'not_empty', LIB_ONE('no_vacio/not_empty', (ctx, v) => {
    if (v === null || v === undefined) return false;
    if (typeof v === 'string') return v.trim() !== '';
    if (Array.isArray(v)) return v.length > 0;
    if (isMap(v)) return v.m.size > 0;
    return true;
  })],
  ['largo_entre', 'length_between', (ctx, args, line) => {
    needArgs(ctx, 'largo_entre/length_between', args, 3, 3, line);
    const v = args[0];
    let largo = null;
    if (typeof v === 'string') largo = Array.from(v).length;
    else if (Array.isArray(v)) largo = v.length;
    else if (isMap(v)) largo = v.m.size;
    if (largo === null) return false;
    return largo >= needNumber(ctx, 'largo_entre/length_between', args[1], line) &&
      largo <= needNumber(ctx, 'largo_entre/length_between', args[2], line);
  }],
  ['entre', 'between', (ctx, args, line) => {
    needArgs(ctx, 'entre/between', args, 3, 3, line);
    if (typeof args[0] !== 'number') return false;
    return args[0] >= needNumber(ctx, 'entre/between', args[1], line) &&
      args[0] <= needNumber(ctx, 'entre/between', args[2], line);
  }],
  ['es_url', 'is_url', LIB_ONE('es_url/is_url', (ctx, v) =>
    typeof v === 'string' && /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v.trim()))],
  ['es_fecha', 'is_date', LIB_ONE('es_fecha/is_date', (ctx, v, line) => {
    try { parseFecha(ctx, 'es_fecha/is_date', v, line); return true; }
    catch (e) { if (e instanceof BrakvoError) return false; throw e; }
  })],
  ['es_codigo_postal', 'is_zip', LIB_ONE('es_codigo_postal/is_zip', (ctx, v) =>
    /^\d{5}(-\d{4})?$/.test(String(v).trim()))],
  ['solo_letras', 'is_alpha', LIB_ONE('solo_letras/is_alpha', (ctx, v) =>
    typeof v === 'string' && /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/.test(v) && /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(v))],
  ['solo_digitos', 'is_digits', LIB_ONE('solo_digitos/is_digits', (ctx, v) =>
    /^\d+$/.test(String(v).trim()))],
  ['contrasena_fuerte', 'is_strong_password', LIB_ONE('contrasena_fuerte/is_strong_password', (ctx, v) =>
    typeof v === 'string' && v.length >= 8 && /[a-zà-öø-ÿ]/.test(v) &&
    /[A-ZÀ-ÖØ-Þ]/.test(v) && /\d/.test(v))]
];

function parseHexColor(ctx, name, value, line) {
  const s = needStr(ctx, name, value, line).trim();
  let m = /^#?([0-9a-fA-F]{6})$/.exec(s);
  if (m) {
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  m = /^#?([0-9a-fA-F]{3})$/.exec(s);
  if (m) return m[1].split('').map(c => parseInt(c + c, 16));
  libErr(ctx, line, name + ' espera un color "#rrggbb" pero recibió "' + s + '"',
    name + ' expects a "#rrggbb" color but got "' + s + '"');
}
function hexColor(rgb) {
  return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v)))
    .toString(16).padStart(2, '0')).join('');
}
const LIB_COLORS = [
  ['rgb', 'rgb', (ctx, args, line) => {
    needArgs(ctx, 'rgb', args, 3, 3, line);
    return hexColor(args.map(a => needNumber(ctx, 'rgb', a, line)));
  }],
  ['rgba', 'rgba', (ctx, args, line) => {
    needArgs(ctx, 'rgba', args, 4, 4, line);
    const rgb = args.slice(0, 3).map(a =>
      Math.max(0, Math.min(255, Math.round(needNumber(ctx, 'rgba', a, line)))));
    const alpha = Math.max(0, Math.min(1, needNumber(ctx, 'rgba', args[3], line)));
    return 'rgba(' + rgb.join(', ') + ', ' + alpha + ')';
  }],
  ['desde_hex', 'from_hex', LIB_ONE('desde_hex/from_hex', (ctx, v, line) =>
    parseHexColor(ctx, 'desde_hex/from_hex', v, line))],
  ['mezclar', 'mix', (ctx, args, line) => {
    needArgs(ctx, 'mezclar/mix', args, 2, 3, line);
    const a = parseHexColor(ctx, 'mezclar/mix', args[0], line);
    const b = parseHexColor(ctx, 'mezclar/mix', args[1], line);
    const t = args.length === 3
      ? Math.max(0, Math.min(1, needNumber(ctx, 'mezclar/mix', args[2], line))) : 0.5;
    return hexColor(a.map((v, i) => v + (b[i] - v) * t));
  }],
  ['aclarar', 'lighten', (ctx, args, line) => {
    needArgs(ctx, 'aclarar/lighten', args, 2, 2, line);
    const rgb = parseHexColor(ctx, 'aclarar/lighten', args[0], line);
    const t = Math.max(0, Math.min(1, needNumber(ctx, 'aclarar/lighten', args[1], line)));
    return hexColor(rgb.map(v => v + (255 - v) * t));
  }],
  ['oscurecer', 'darken', (ctx, args, line) => {
    needArgs(ctx, 'oscurecer/darken', args, 2, 2, line);
    const rgb = parseHexColor(ctx, 'oscurecer/darken', args[0], line);
    const t = Math.max(0, Math.min(1, needNumber(ctx, 'oscurecer/darken', args[1], line)));
    return hexColor(rgb.map(v => v * (1 - t)));
  }],
  ['invertir', 'invert', LIB_ONE('invertir/invert', (ctx, v, line) =>
    hexColor(parseHexColor(ctx, 'invertir/invert', v, line).map(x => 255 - x)))],
  ['es_claro', 'is_light', LIB_ONE('es_claro/is_light', (ctx, v, line) => {
    const rgb = parseHexColor(ctx, 'es_claro/is_light', v, line);
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.6;
  })],
  ['contraste', 'contrast', LIB_ONE('contraste/contrast', (ctx, v, line) => {
    const rgb = parseHexColor(ctx, 'contraste/contrast', v, line);
    const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    return lum > 0.6 ? '#000000' : '#ffffff';
  })],
  ['aleatorio', 'random_color', (ctx, args, line) => {
    needArgs(ctx, 'aleatorio/random_color', args, 0, 1, line);
    const seed = args.length === 1 ? needNumber(ctx, 'aleatorio/random_color', args[0], line) : 123456789;
    const rng = seededRng(seed);
    return hexColor([rng() * 256, rng() * 256, rng() * 256]);
  }],
  ['hsl_a_hex', 'hsl_to_hex', (ctx, args, line) => {
    needArgs(ctx, 'hsl_a_hex/hsl_to_hex', args, 3, 3, line);
    let h = needNumber(ctx, 'hsl_a_hex/hsl_to_hex', args[0], line) % 360;
    if (h < 0) h += 360;
    const s = Math.max(0, Math.min(100, needNumber(ctx, 'hsl_a_hex/hsl_to_hex', args[1], line))) / 100;
    const l = Math.max(0, Math.min(100, needNumber(ctx, 'hsl_a_hex/hsl_to_hex', args[2], line))) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0]; else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x]; else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c]; else rgb = [c, 0, x];
    return hexColor(rgb.map(v => (v + m) * 255));
  }]
];
const LIB_COLOR_CONSTANTS = [
  ['rojo', 'red', '#e03131'], ['verde', 'green', '#2f9e44'], ['azul', 'blue', '#1971c2'],
  ['amarillo', 'yellow', '#f5b921'], ['dorado', 'gold', '#f5b921'], ['negro', 'black', '#000000'],
  ['blanco', 'white', '#ffffff'], ['morado', 'purple', '#7048e8'], ['rosado', 'pink', '#e64980'],
  ['naranja', 'orange', '#f08c00'], ['gris', 'gray', '#868e96'], ['turquesa', 'teal', '#0ca678'],
  ['marron', 'brown', '#8d5524'], ['celeste', 'sky', '#35d3ff']
];

const LIB_UTILS = [
  ['es_nulo', 'is_null', LIB_ONE('es_nulo/is_null', (ctx, v) => v === null || v === undefined)],
  ['por_defecto', 'default_to', (ctx, args, line) => {
    needArgs(ctx, 'por_defecto/default_to', args, 2, 2, line);
    return args[0] === null || args[0] === undefined ? args[1] : args[0];
  }],
  ['tipo', 'type', (ctx, args, line) => BUILTINS.tipo(ctx, args, line)],
  ['copiar', 'copy', LIB_ONE('copiar/copy', (ctx, v) => cloneValue(v))],
  ['igual', 'equals', (ctx, args, line) => {
    needArgs(ctx, 'igual/equals', args, 2, 2, line);
    return deepEqual(args[0], args[1]);
  }],
  ['es_vacio', 'is_empty', LIB_ONE('es_vacio/is_empty', (ctx, v) => {
    if (v === null || v === undefined) return true;
    if (typeof v === 'string') return v.trim() === '';
    if (Array.isArray(v)) return v.length === 0;
    if (isMap(v)) return v.m.size === 0;
    return false;
  })],
  ['a_lista', 'to_list', LIB_ONE('a_lista/to_list', (ctx, v, line) => {
    if (Array.isArray(v)) return v.slice();
    if (typeof v === 'string') return Array.from(v);
    if (isRange(v)) return rangeValues(ctx, v, line);
    if (isMap(v) || isStruct(v)) return mapEntriesOf(v).map(e => [e[0], e[1]]);
    if (v === null || v === undefined) return [];
    return [v];
  })],
  ['a_texto', 'to_string', (ctx, args, line) => BUILTINS.texto(ctx, args, line)],
  ['a_numero', 'to_number', (ctx, args, line) => BUILTINS.decimal(ctx, args, line)],
  ['rango', 'range', (ctx, args, line) => {
    const entrada = LIB_LISTS.find(e => e[0] === 'rango');
    return entrada[2](ctx, args, line);
  }],
  ['repetir_veces', 'times', (ctx, args, line) => {
    needArgs(ctx, 'repetir_veces/times', args, 2, 2, line);
    const n = Math.trunc(needNumber(ctx, 'repetir_veces/times', args[0], line));
    const fn = needFn(ctx, 'repetir_veces/times', args[1], line);
    if (n < 0 || n > LIMITS.list) libErr(ctx, line, 'repetir_veces pide entre 0 y ' + LIMITS.list, 'times asks for 0 to ' + LIMITS.list);
    const out = [];
    for (let i = 0; i < n; i++) out.push(callCallback(ctx, fn, [i], line));
    return out;
  }],
  ['intentar', 'try_call', (ctx, args, line) => {
    needArgs(ctx, 'intentar/try_call', args, 1, 2, line);
    const fn = needFn(ctx, 'intentar/try_call', args[0], line);
    try { return callCallback(ctx, fn, [], line); }
    catch (e) {
      if (e instanceof BrakvoError && !e.fatal) return args.length === 2 ? args[1] : null;
      throw e;
    }
  }],
  ['listar_modulos', 'list_modules', (ctx, args, line) => {
    needArgs(ctx, 'listar_modulos/list_modules', args, 0, 0, line);
    return MODULE_DEFS.map(d => ctx.lang === 'en' ? d.en : d.es);
  }],
  ['version_librerias', 'library_version', (ctx, args, line) => {
    needArgs(ctx, 'version_librerias/library_version', args, 0, 0, line);
    return '1.0';
  }]
];

const MODULE_DEFS = [
  { es: 'matematicas', en: 'math', alias: ['matematica', 'maths'],
    funciones: LIB_MATH, constantes: [['pi', 'pi', Math.PI], ['e', 'e', Math.E], ['tau', 'tau', Math.PI * 2]] },
  { es: 'texto', en: 'text', alias: ['textos', 'string', 'strings'],
    funciones: LIB_TEXT, llamar: (ctx, args, line) => BUILTINS.texto(ctx, args, line) },
  { es: 'listas', en: 'lists', alias: ['lista', 'list', 'arreglos', 'arrays'],
    funciones: LIB_LISTS },
  { es: 'mapas', en: 'maps', alias: ['mapa', 'map', 'diccionarios', 'dictionaries'],
    funciones: LIB_MAPS },
  { es: 'fechas', en: 'dates', alias: ['fecha', 'date', 'tiempo', 'time'],
    funciones: LIB_DATES },
  { es: 'json', en: 'json', alias: [], funciones: LIB_JSON },
  { es: 'aleatorio', en: 'random', alias: ['azar', 'aleatorios'],
    funciones: LIB_RANDOM_CATALOG, crear: makeRandomModule },
  { es: 'estadistica', en: 'stats', alias: ['estadisticas', 'statistics'],
    funciones: LIB_STATS },
  { es: 'dinero', en: 'money', alias: ['finanzas', 'finance'],
    funciones: LIB_MONEY },
  { es: 'validacion', en: 'validation', alias: ['validar', 'validate'],
    funciones: LIB_VALIDATION },
  { es: 'colores', en: 'colors', alias: ['color', 'colours'],
    funciones: LIB_COLORS, constantes: LIB_COLOR_CONSTANTS },
  { es: 'utilidades', en: 'utils', alias: ['utilidad', 'utilities', 'util'],
    funciones: LIB_UTILS }
];
const MODULE_BY_NAME = new Map();
for (const def of MODULE_DEFS) {
  for (const nombre of [def.es, def.en].concat(def.alias || [])) {
    MODULE_BY_NAME.set(normWord(nombre), def);
  }
}
function moduleCatalog() {
  return MODULE_DEFS.map(def => ({
    es: def.es, en: def.en,
    nombre: def.es, name: def.en,
    funciones: def.funciones.map(f => f[0]),
    functions: def.funciones.map(f => f[1]),
    constantes: (def.constantes || []).map(c => c[0]),
    constants: (def.constantes || []).map(c => c[1])
  }));
}
function makeModuleNamespace(def) {
  const m = new Map();
  const namespace = { __brakvoMap: true, __brakvoModule: def.es, __brakvoModuleEn: def.en, m };
  for (const c of def.constantes || []) { m.set(c[0], c[2]); m.set(c[1], c[2]); }
  for (const f of def.funciones) {
    if (!f[2]) continue;
    const fn = { __brakvoBuiltin: true, name: f[0] + '/' + f[1], fn: f[2] };
    m.set(f[0], fn);
    m.set(f[1], fn);
  }
  if (def.crear) {
    const creado = def.crear();
    for (const entrada of creado.entradas) {
      const fn = { __brakvoBuiltin: true, name: entrada[0] + '/' + entrada[1], fn: entrada[2] };
      m.set(entrada[0], fn);
      m.set(entrada[1], fn);
    }
    if (creado.llamar) namespace.__brakvoCall = creado.llamar;
  }
  if (def.llamar) namespace.__brakvoCall = def.llamar;
  return namespace;
}
function importModule(ctx, env, rawName, alias, line) {
  const key = normWord(String(rawName)).replace(/^brakvo\//, '');
  const def = MODULE_BY_NAME.get(key);
  if (!def) {
    const disponibles = MODULE_DEFS.map(d => ctx.lang === 'en' ? d.en : d.es).join(', ');
    libErr(ctx, line,
      'Módulo desconocido: "' + rawName + '". Módulos disponibles: ' + disponibles +
        '. Ejemplo: usar "matematicas"',
      'Unknown module: "' + rawName + '". Available modules: ' + disponibles +
        '. Example: use "math"');
  }
  const nombres = alias ? [alias] : Array.from(new Set([def.es, def.en]));
  for (const nombre of nombres) {
    const owner = env.find(nombre);
    if (owner && owner.vars.get(nombre) &&
        owner.vars.get(nombre).__brakvoModule === def.es) {
      return owner.vars.get(nombre); /* ya importado: misma instancia */
    }
    if (env.vars.has(nombre)) {
      libErr(ctx, line,
        'Ya existe el nombre "' + nombre + '"; importa con otro nombre: usar "' +
          def.es + '" como ' + nombre + '2',
        'The name "' + nombre + '" already exists; import with another name: use "' +
          def.en + '" as ' + nombre + '2');
    }
  }
  const namespace = makeModuleNamespace(def);
  for (const nombre of nombres) env.define(ctx, nombre, namespace, true, line);
  return namespace;
}


function lookupId(ctx, env, name, line) {
  const owner = env.find(name);
  if (owner) return owner.vars.get(name);
  if (ctx.structs.has(name)) return { __brakvoCtor: true, name };
  if (ctx.host && Object.prototype.hasOwnProperty.call(ctx.host, normWord(name))) {
    const hostFn = ctx.host[normWord(name)];
    return { __brakvoBuiltin: true, name, fn: (c, args, line) => {
      let value;
      try { value = hostFn.apply(null, args); }
      catch (e) { runtimeErr(c, line, 'Error del juego en ' + name + ': ' + (e && e.message ? e.message : e), 'Host error in ' + name); }
      return value === undefined ? null : value;
    } };
  }
  const builtin = BUILTINS[normWord(name)];
  if (builtin) return { __brakvoBuiltin: true, name, fn: builtin };
  const modulo = MODULE_BY_NAME.get(normWord(name));
  if (modulo) {
    runtimeErr(ctx, line,
      "Nombre no definido: '" + name + "'. Esa librería se importa primero: usar \"" + modulo.es + "\"",
      "Undefined name: '" + name + "'. Import that library first: use \"" + modulo.en + "\"");
  }
  runtimeErr(ctx, line, "Nombre no definido: '" + name + "'", "Undefined name: '" + name + "'");
}

function indexValue(ctx, object, index, line) {
  if (Array.isArray(object) || typeof object === 'string') {
    if (typeof index !== 'number' || !Number.isInteger(index)) {
      runtimeErr(ctx, line, 'El índice debe ser un entero', 'Index must be an integer');
    }
    const idx = index < 0 ? object.length + index : index;
    if (idx < 0 || idx >= object.length) {
      runtimeErr(ctx, line, 'Índice fuera de rango: ' + index + ' (largo ' + object.length + ')',
        'Index out of range: ' + index + ' (length ' + object.length + ')');
    }
    return object[idx];
  }
  if (isMap(object)) {
    if (object.m.has(index)) return object.m.get(index);
    if (object.__brakvoModule && typeof index === 'string') {
      for (const key of object.m.keys()) {
        if (typeof key === 'string' && normWord(key) === normWord(index)) return object.m.get(key);
      }
      runtimeErr(ctx, line,
        "La librería '" + object.__brakvoModule + "' no tiene '" + index + "'",
        "Library '" + object.__brakvoModuleEn + "' has no '" + index + "'");
    }
    runtimeErr(ctx, line, 'Clave no existe en el mapa: ' + formatValue(ctx, index, true),
      'Key does not exist in map: ' + formatValue(ctx, index, true));
  }
  if (isStruct(object)) {
    const key = String(index);
    if (!Object.prototype.hasOwnProperty.call(object.fields, key)) {
      runtimeErr(ctx, line, 'La estructura ' + object.type + " no tiene el campo '" + key + "'",
        'Struct ' + object.type + " has no field '" + key + "'");
    }
    return object.fields[key];
  }
  if (isRange(object)) return indexValue(ctx, rangeValues(ctx, object, line), index, line);
  runtimeErr(ctx, line, 'No se puede indexar un valor de tipo ' + typeName(ctx, object),
    'Cannot index a value of type ' + typeName(ctx, object));
}

function memberValue(ctx, object, name, line) {
  if (isStruct(object)) {
    if (!Object.prototype.hasOwnProperty.call(object.fields, name)) {
      runtimeErr(ctx, line, 'La estructura ' + object.type + " no tiene el campo '" + name + "'",
        'Struct ' + object.type + " has no field '" + name + "'");
    }
    return object.fields[name];
  }
  if (isMap(object)) {
    if (object.m.has(name)) return object.m.get(name);
    if (object.__brakvoModule) {
      for (const key of object.m.keys()) {
        if (typeof key === 'string' && normWord(key) === normWord(name)) return object.m.get(key);
      }
      runtimeErr(ctx, line,
        "La librería '" + object.__brakvoModule + "' no tiene '" + name + "'",
        "Library '" + object.__brakvoModuleEn + "' has no '" + name + "'");
    }
    runtimeErr(ctx, line, "Clave no existe en el mapa: '" + name + "'", "Key does not exist in map: '" + name + "'");
  }
  if ((Array.isArray(object) || typeof object === 'string') && ['largo', 'len', 'length'].includes(normWord(name))) {
    return object.length;
  }
  runtimeErr(ctx, line, 'Un valor de tipo ' + typeName(ctx, object) + " no tiene el campo '" + name + "'",
    'A value of type ' + typeName(ctx, object) + " has no field '" + name + "'");
}

function setIndex(ctx, object, index, value, line) {
  if (Array.isArray(object)) {
    if (typeof index !== 'number' || !Number.isInteger(index)) runtimeErr(ctx, line, 'El índice debe ser un entero', 'Index must be an integer');
    const idx = index < 0 ? object.length + index : index;
    if (idx === object.length) { object.push(value); return value; }
    if (idx < 0 || idx > object.length) runtimeErr(ctx, line, 'Índice fuera de rango: ' + index, 'Index out of range: ' + index);
    object[idx] = value;
    return value;
  }
  if (isMap(object)) {
    if (object.__brakvoModule) runtimeErr(ctx, line, 'Las librerías no se pueden modificar', 'Libraries cannot be modified');
    object.m.set(index, value); return value;
  }
  if (isStruct(object)) {
    const key = String(index);
    if (!Object.prototype.hasOwnProperty.call(object.fields, key)) {
      runtimeErr(ctx, line, 'La estructura ' + object.type + " no tiene el campo '" + key + "'",
        'Struct ' + object.type + " has no field '" + key + "'");
    }
    object.fields[key] = value;
    return value;
  }
  runtimeErr(ctx, line, 'No se puede asignar por índice en un valor de tipo ' + typeName(ctx, object),
    'Cannot assign by index into a value of type ' + typeName(ctx, object));
}

function setMember(ctx, object, name, value, line) {
  if (isStruct(object)) {
    if (!Object.prototype.hasOwnProperty.call(object.fields, name)) {
      runtimeErr(ctx, line, 'La estructura ' + object.type + " no tiene el campo '" + name + "'",
        'Struct ' + object.type + " has no field '" + name + "'");
    }
    object.fields[name] = value;
    return value;
  }
  if (isMap(object)) {
    if (object.__brakvoModule) runtimeErr(ctx, line, 'Las librerías no se pueden modificar', 'Libraries cannot be modified');
    object.m.set(name, value); return value;
  }
  runtimeErr(ctx, line, 'No se puede asignar el campo ' + name + ' en un valor de tipo ' + typeName(ctx, object),
    'Cannot assign field ' + name + ' on a value of type ' + typeName(ctx, object));
}

function binaryOp(ctx, op, left, right, line) {
  if (op === '==') return deepEqual(left, right);
  if (op === '!=') return !deepEqual(left, right);
  if (['<', '<=', '>', '>='].includes(op)) {
    const bothNumbers = typeof left === 'number' && typeof right === 'number';
    const bothStrings = typeof left === 'string' && typeof right === 'string';
    if (!bothNumbers && !bothStrings) {
      runtimeErr(ctx, line, 'No se puede comparar ' + typeName(ctx, left) + ' con ' + typeName(ctx, right),
        'Cannot compare ' + typeName(ctx, left) + ' with ' + typeName(ctx, right));
    }
    if (op === '<') return left < right;
    if (op === '<=') return left <= right;
    if (op === '>') return left > right;
    return left >= right;
  }
  if (op === '+') {
    if (typeof left === 'string' || typeof right === 'string') {
      return formatValue(ctx, left, false) + formatValue(ctx, right, false);
    }
    if (Array.isArray(left) && Array.isArray(right)) {
      const joined = left.concat(right);
      if (joined.length > LIMITS.list) runtimeErr(ctx, line, 'Lista demasiado grande', 'List too large');
      return joined;
    }
    if (typeof left === 'number' && typeof right === 'number') return left + right;
    runtimeErr(ctx, line, 'No se puede sumar ' + typeName(ctx, left) + ' + ' + typeName(ctx, right),
      'Cannot add ' + typeName(ctx, left) + ' + ' + typeName(ctx, right));
  }
  if (op === '*' && typeof left === 'string' && typeof right === 'number' && Number.isInteger(right)) {
    if (right < 0 || left.length * right > LIMITS.output) runtimeErr(ctx, line, 'Repetición de texto demasiado grande', 'String repeat too large');
    return left.repeat(right);
  }
  if (typeof left !== 'number' || typeof right !== 'number') {
    runtimeErr(ctx, line, 'El operador ' + op + ' espera números, no ' + typeName(ctx, left) + ' y ' + typeName(ctx, right),
      'Operator ' + op + ' expects numbers, not ' + typeName(ctx, left) + ' and ' + typeName(ctx, right));
  }
  if (op === '-') return left - right;
  if (op === '*') return left * right;
  if (op === '**') return Math.pow(left, right);
  if (op === '/') {
    if (right === 0) runtimeErr(ctx, line, 'División por cero', 'Division by zero');
    /* No static types here, so / always yields a decimal: 7/2 = 3.5.
       Use entero(7/2) to truncate. The Go CLI keeps typed division. */
    return left / right;
  }
  if (op === '%') {
    if (right === 0) runtimeErr(ctx, line, 'Módulo por cero', 'Modulo by zero');
    return left % right;
  }
  runtimeErr(ctx, line, 'Operador no soportado: ' + op, 'Unsupported operator: ' + op);
}

function targetValue(ctx, env, target) {
  if (target.kind === 'id') return lookupId(ctx, env, target.name, target.line);
  if (target.kind === 'index') return indexValue(ctx, exprValue(ctx, target.object, env), exprValue(ctx, target.index, env), target.line);
  return memberValue(ctx, exprValue(ctx, target.object, env), target.name, target.line);
}
function setTarget(ctx, env, target, value) {
  if (target.kind === 'id') return env.assign(ctx, target.name, value, target.line);
  if (target.kind === 'index') return setIndex(ctx, exprValue(ctx, target.object, env), exprValue(ctx, target.index, env), value, target.line);
  return setMember(ctx, exprValue(ctx, target.object, env), target.name, value, target.line);
}

function exprValue(ctx, node, env) {
  tick(ctx, node.line);
  switch (node.kind) {
    case 'num': return node.value;
    case 'bool': return node.value;
    case 'null': return null;
    case 'str': return node.parts.map(part => part.lit !== undefined ? part.lit : formatValue(ctx, exprValue(ctx, part.expr, env), false)).join('');
    case 'id': return lookupId(ctx, env, node.name, node.line);
    case 'list': {
      if (node.items.length > LIMITS.list) runtimeErr(ctx, node.line, 'Lista demasiado grande', 'List too large');
      return node.items.map(item => exprValue(ctx, item, env));
    }
    case 'map': {
      const m = new Map();
      for (const entry of node.entries) m.set(entry.key, exprValue(ctx, entry.value, env));
      return { __brakvoMap: true, m };
    }
    case 'range': {
      const start = exprValue(ctx, node.start, env);
      const end = exprValue(ctx, node.end, env);
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        runtimeErr(ctx, node.line, 'Los extremos del rango deben ser enteros', 'Range bounds must be integers');
      }
      return { __brakvoRange: true, start, end, inclusive: node.inclusive };
    }
    case 'func': {
      const fn = { __brakvoFn: true, name: node.name, params: node.params, body: node.body, env };
      if (node.name) {
        const namedEnv = new Env(env);
        namedEnv.define(ctx, node.name, fn, false, node.line);
        fn.env = namedEnv;
      }
      return fn;
    }
    case 'structLit': {
      const provided = {};
      for (const entry of node.entries) provided[entry.key] = exprValue(ctx, entry.value, env);
      return constructStruct(ctx, node.name, provided, node.line);
    }
    case 'call': {
      const callee = exprValue(ctx, node.callee, env);
      const args = node.args.map(arg => exprValue(ctx, arg, env));
      return callValue(ctx, callee, args, node.line);
    }
    case 'index': return indexValue(ctx, exprValue(ctx, node.object, env), exprValue(ctx, node.index, env), node.line);
    case 'member': return memberValue(ctx, exprValue(ctx, node.object, env), node.name, node.line);
    case 'unary': {
      const value = exprValue(ctx, node.operand, env);
      if (node.op === '!') return !truthy(value);
      if (typeof value !== 'number') runtimeErr(ctx, node.line, 'El operador ' + node.op + ' espera un número', 'Operator ' + node.op + ' expects a number');
      return node.op === '-' ? -value : value;
    }
    case 'binary': {
      if (node.op === '&&') return truthy(exprValue(ctx, node.left, env)) && truthy(exprValue(ctx, node.right, env));
      if (node.op === '||') return truthy(exprValue(ctx, node.left, env)) || truthy(exprValue(ctx, node.right, env));
      return binaryOp(ctx, node.op, exprValue(ctx, node.left, env), exprValue(ctx, node.right, env), node.line);
    }
    case 'assign': {
      let value = exprValue(ctx, node.value, env);
      if (node.op !== '=') {
        const current = targetValue(ctx, env, node.target);
        value = binaryOp(ctx, node.op[0], current, value, node.line);
      }
      return setTarget(ctx, env, node.target, value);
    }
    case 'incdec': {
      const current = targetValue(ctx, env, node.target);
      if (typeof current !== 'number') runtimeErr(ctx, node.line, node.op + ' espera un número', node.op + ' expects a number');
      const updated = current + (node.op === '++' ? 1 : -1);
      setTarget(ctx, env, node.target, updated);
      return node.prefix ? updated : current;
    }
    default:
      runtimeErr(ctx, node.line, 'Expresión no soportada en el playground: ' + node.kind,
        'Expression not supported in the playground: ' + node.kind);
  }
}

function execBlock(ctx, block, env, newScope) {
  const scope = newScope === false ? env : new Env(env);
  /* Hoist function and struct declarations so order does not matter. */
  for (const stmt of block.stmts) {
    if (stmt.kind === 'funcDecl') {
      scope.define(ctx, stmt.fn.name,
        { __brakvoFn: true, name: stmt.fn.name, params: stmt.fn.params, body: stmt.fn.body, env: scope },
        false, stmt.line);
    } else if (stmt.kind === 'structDecl') {
      ctx.structs.set(stmt.name, { fields: stmt.fields, env: scope });
    }
  }
  for (const stmt of block.stmts) execStmt(ctx, stmt, scope);
}

function execLoopBody(ctx, body, env) {
  try {
    execBlock(ctx, body, env, true);
    return 'normal';
  } catch (signal) {
    if (signal instanceof BreakSignal) return 'break';
    if (signal instanceof ContinueSignal) return 'continue';
    throw signal;
  }
}

function execStmt(ctx, node, env) {
  tick(ctx, node.line);
  switch (node.kind) {
    case 'block': execBlock(ctx, node, env, true); return;
    case 'funcDecl': case 'structDecl': return; /* already hoisted */
    case 'decl': {
      for (const decl of node.decls) {
        const value = decl.init ? exprValue(ctx, decl.init, env) : null;
        env.define(ctx, decl.name, value, node.isConst, decl.line);
      }
      return;
    }
    case 'exprStmt': exprValue(ctx, node.expr, env); return;
    case 'use': {
      for (const mod of node.modules) importModule(ctx, env, mod.name, mod.alias, mod.line);
      return;
    }
    case 'return': throw new ReturnSignal(node.value ? exprValue(ctx, node.value, env) : null);
    case 'if': {
      if (truthy(exprValue(ctx, node.cond, env))) execBlock(ctx, node.thenBody, env, true);
      else if (node.elseBody) execBlock(ctx, node.elseBody, env, true);
      return;
    }
    case 'while': {
      while (truthy(exprValue(ctx, node.cond, env))) {
        tick(ctx, node.line);
        if (execLoopBody(ctx, node.body, env) === 'break') break;
      }
      return;
    }
    case 'loop': {
      for (;;) {
        tick(ctx, node.line);
        if (execLoopBody(ctx, node.body, env) === 'break') break;
      }
      return;
    }
    case 'for': {
      const iterable = exprValue(ctx, node.iterable, env);
      let entries;
      if (isRange(iterable)) entries = rangeValues(ctx, iterable, node.line).map((v, idx) => [idx, v]);
      else if (Array.isArray(iterable)) entries = iterable.slice().map((v, idx) => [idx, v]);
      else if (typeof iterable === 'string') entries = Array.from(iterable).map((v, idx) => [idx, v]);
      else if (isMap(iterable)) entries = Array.from(iterable.m.entries());
      else if (isStruct(iterable)) entries = Object.entries(iterable.fields);
      else runtimeErr(ctx, node.line, 'No se puede recorrer un valor de tipo ' + typeName(ctx, iterable),
        'Cannot iterate over a value of type ' + typeName(ctx, iterable));
      for (const entry of entries) {
        tick(ctx, node.line);
        const scope = new Env(env);
        if (node.second) {
          scope.define(ctx, node.first, entry[0], false, node.line);
          scope.define(ctx, node.second, entry[1], false, node.line);
        } else {
          /* One variable: the value, except maps/structs give the key. */
          const single = (isMap(iterable) || isStruct(iterable)) ? entry[0] : entry[1];
          scope.define(ctx, node.first, single, false, node.line);
        }
        if (execLoopBody(ctx, node.body, scope) === 'break') break;
      }
      return;
    }
    case 'break': throw new BreakSignal();
    case 'continue': throw new ContinueSignal();
    case 'match': {
      const subject = exprValue(ctx, node.subject, env);
      for (const branch of node.cases) {
        let matched = false;
        for (const pattern of branch.patterns) {
          const patternValue = exprValue(ctx, pattern, env);
          if (isRange(patternValue)) {
            if (typeof subject === 'number' && rangeValues(ctx, patternValue, node.line).includes(subject)) matched = true;
          } else if (deepEqual(subject, patternValue)) matched = true;
          if (matched) break;
        }
        if (matched) { execBlock(ctx, branch.body, env, true); return; }
      }
      if (node.defaultBody) execBlock(ctx, node.defaultBody, env, true);
      return;
    }
    case 'try': {
      let pending = null;
      try {
        execBlock(ctx, node.body, env, true);
      } catch (signal) {
        if (signal instanceof BrakvoError && !signal.fatal && node.catchBody) {
          const scope = new Env(env);
          if (node.catchVar) {
            scope.define(ctx, node.catchVar, signal.isFail ? signal.value : signal.message, false, node.line);
          }
          try { execBlock(ctx, node.catchBody, scope, false); }
          catch (inner) { pending = inner; }
        } else {
          pending = signal;
        }
      }
      if (node.finallyBody) execBlock(ctx, node.finallyBody, env, true);
      if (pending) throw pending;
      return;
    }
    default:
      runtimeErr(ctx, node.line, 'Instrucción no soportada en el playground: ' + node.kind,
        'Statement not supported in the playground: ' + node.kind);
  }
}

function runBrakvo(source) {
  const src = String(source == null ? '' : source);
  const lang = /brakvo\s*:\s*en\b/i.test(src) ? 'en' : 'es';
  const ctx = {
    lang, steps: 0, depth: 0, output: [], outputLength: 0,
    structs: new Map(), calledMain: false
  };
  try {
    if (src.length > LIMITS.source) {
      throw new BrakvoError(tr(lang, 'Código demasiado largo (límite ' + LIMITS.source + ' caracteres)',
        'Code too long (limit ' + LIMITS.source + ' characters)'), null, { fatal: true });
    }
    const program = makeParser(tokenize(src, lang), lang).parseProgram();
    const globalEnv = new Env(null);
    execBlock(ctx, { kind: 'block', stmts: program, line: 1 }, globalEnv, false);
    const mainOwner = globalEnv.find('main');
    if (mainOwner && !ctx.calledMain) {
      const main = mainOwner.vars.get('main');
      if (main && main.__brakvoFn && main.params.length === 0) callValue(ctx, main, [], 1);
    }
    return { output: ctx.output.join(''), error: null };
  } catch (signal) {
    let error;
    if (signal instanceof BrakvoError) {
      error = signal.line
        ? tr(lang, 'Línea ', 'Line ') + signal.line + ': ' + signal.message
        : signal.message;
    } else if (signal instanceof ReturnSignal) {
      error = tr(lang, "'retorna' fuera de una función", "'return' outside a function");
    } else if (signal instanceof BreakSignal || signal instanceof ContinueSignal) {
      error = tr(lang, "'romper'/'continua' fuera de un bucle", "'break'/'continue' outside a loop");
    } else {
      error = tr(lang, 'Error interno del playground: ', 'Playground internal error: ') +
        (signal && signal.message ? signal.message : String(signal));
    }
    return { output: ctx.output.join(''), error };
  }
}

/* Sesión persistente con host opcional (juegos): parsea una vez, ejecuta el
   nivel superior una vez y permite llamar funciones Brakvo cada frame con
   globals vivos. Sin host, ninguna función externa existe: el sandbox de
   Cloud/playground queda intacto. El host solo recibe valores simples
   (números, texto, booleanos, listas) y devuelve valores simples o ids. */
function formatSessionError(lang, signal) {
  if (signal instanceof BrakvoError) {
    return signal.line ? tr(lang, 'Línea ', 'Line ') + signal.line + ': ' + signal.message : signal.message;
  }
  if (signal instanceof ReturnSignal) return tr(lang, "'retorna' fuera de una función", "'return' outside a function");
  if (signal instanceof BreakSignal || signal instanceof ContinueSignal) {
    return tr(lang, "'romper'/'continua' fuera de un bucle", "'break'/'continue' outside a loop");
  }
  return tr(lang, 'Error interno: ', 'Internal error: ') + (signal && signal.message ? signal.message : String(signal));
}
function createSession(source, host) {
  const src = String(source == null ? '' : source);
  const lang = /brakvo\s*:\s*en\b/i.test(src) ? 'en' : 'es';
  const hostTable = {};
  if (host && typeof host === 'object') {
    for (const key of Object.keys(host)) {
      if (typeof host[key] === 'function') hostTable[normWord(key)] = host[key];
    }
  }
  const ctx = {
    lang, steps: 0, depth: 0, output: [], outputLength: 0,
    structs: new Map(), calledMain: false,
    host: Object.keys(hostTable).length ? hostTable : null
  };
  const globalEnv = new Env(null);
  let sessionError = null;
  try {
    if (src.length > LIMITS.source) {
      throw new BrakvoError(tr(lang, 'Código demasiado largo (límite ' + LIMITS.source + ' caracteres)',
        'Code too long (limit ' + LIMITS.source + ' characters)'), null, { fatal: true });
    }
    const program = makeParser(tokenize(src, lang), lang).parseProgram();
    execBlock(ctx, { kind: 'block', stmts: program, line: 1 }, globalEnv, false);
  } catch (signal) {
    sessionError = formatSessionError(lang, signal);
  }
  function drain() {
    const out = ctx.output.join('');
    ctx.output = []; ctx.outputLength = 0;
    return out;
  }
  return {
    error: sessionError,
    output: drain(),
    tiene(nombre) {
      const owner = globalEnv.find(nombre);
      return !!(owner && owner.vars.get(nombre) && owner.vars.get(nombre).__brakvoFn);
    },
    variable(nombre) {
      const owner = globalEnv.find(nombre);
      return owner ? owner.vars.get(nombre) : null;
    },
    ponerVariable(nombre, valor) {
      const owner = globalEnv.find(nombre) || globalEnv;
      owner.vars.set(nombre, valor === undefined ? null : valor);
      return valor;
    },
    llamar(nombre, args) {
      if (sessionError) return { output: '', error: sessionError, valor: null };
      const owner = globalEnv.find(nombre);
      const fn = owner ? owner.vars.get(nombre) : null;
      if (!fn || !fn.__brakvoFn) {
        return { output: '', error: tr(lang, "No existe la función '" + nombre + "' en tu código",
          "Function '" + nombre + "' does not exist in your code"), valor: null };
      }
      ctx.steps = 0; ctx.depth = 0;
      try {
        const valor = callValue(ctx, fn, Array.isArray(args) ? args : [], 1);
        return { output: drain(), error: null, valor: valor === undefined ? null : valor };
      } catch (signal) {
        return { output: drain(), error: formatSessionError(lang, signal), valor: null };
      }
    }
  };
}

globalThis.BrakvoPlayground = { runBrakvo, createSession, examples: BRAKVO_EXAMPLES, modules: moduleCatalog(), librerias: moduleCatalog() };
