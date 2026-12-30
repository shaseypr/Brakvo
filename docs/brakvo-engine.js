/* Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   © 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.
   Engine compartido: playground web (docs/index.html) y Brakvo Cloud (cloud/worker.mjs).
   Sandbox puro: sin red, sin archivos, sin shell, sin eval de texto del usuario
   (el compilador genera JS solo desde el AST, nombres renombrados). */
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
/* Terminaciones sin lanzar excepción: retorna/romper/continua viajan como
   valor de retorno (objeto chico), no como throw. Lanzar en cada llamada
   capturaba la pila entera y frenaba las funciones ~5x. */
const ROMPER = { __brakvoFin: 'break' };
const CONTINUA = { __brakvoFin: 'continue' };
function esFin(v) { return !!v && typeof v === 'object' && v.__brakvoFin !== undefined; }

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
    if (['..', '=>', '->', '?.', '?:', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '++', '--', '**', '|>'].includes(two)) {
      tokens.push({ t: 'sym', v: two, line }); i += 2; continue;
    }
    if ('{}()[],:;.=<>+-*/%!@?'.includes(c)) {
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
  let: ['sea', 'let', 'var', 'mutable', 'mut'],
  const: ['constante', 'const', 'inmutable', 'immutable'],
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
  pub: ['publico', 'public', 'pub', 'privado', 'private'],
  async: ['asincrono', 'async'],
  await: ['esperar', 'await'],
  spawn: ['lanzar', 'spawn']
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
    let typ = '';
    if (peek().t === 'id') typ = next().v;
    for (;;) {
      if (isSym(peek(), '[') && isSym(peek(1), ']')) { pos += 2; typ = 'lista'; continue; }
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
    if (matchSym('?')) typ += '?';
    else if (matchSym('!')) typ += '!';
    return typ;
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
        let ptyp = '';
        if (matchSym(':')) ptyp = skipType();
        if (matchSym('=')) def = parseExpr();
        params.push({ name: nameTok.v, def, typ: ptyp, line: nameTok.line });
        if (!matchSym(',')) break;
        if (isSym(peek(), ')')) break;
      }
    }
    expectSym(')');
    params.retType = matchSym('->') ? skipType() : '';
    return params;
  }

  function parseFunctionRest(name, line, isAsync) {
    const params = parseParams();
    const body = parseBlock();
    return { kind: 'func', name: name || null, params, retType: params.retType || '', body, line, async: !!isAsync };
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

    if (peekKw(KW.async) && isKw(peek(1), KW.func) && peek(2).t === 'id' && isSym(peek(3), '(')) {
      pos += 2;
      const nameTok = next();
      const fn = parseFunctionRest(nameTok.v, tok.line, true);
      return { kind: 'funcDecl', fn, line: tok.line };
    }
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
        let ftyp = '';
        if (matchSym(':')) ftyp = skipType();
        let def = null;
        if (matchSym('=')) def = parseExpr();
        fields.push({ name: fieldTok.v, def, typ: ftyp, line: fieldTok.line });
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
        let dtyp = '';
        if (matchSym(':')) dtyp = skipType();
        let init = null;
        if (matchSym('=')) init = parseExpr();
        else if (isConst) perr(nameTok, "La constante '" + nameTok.v + "' necesita un valor inicial",
          "Constant '" + nameTok.v + "' needs an initial value");
        decls.push({ name: nameTok.v, init, typ: dtyp, line: nameTok.line });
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

  /* Desestructuración (Etapa 2): cuando Persona{nombre, edad} { ... }
     cuando Persona{nombre: n} { ... } / cuando {nombre, edad} { ... }.
     Solo consume si calza entero; si no, el caso es un valor de siempre. */
  function tryParsePattern() {
    let ahead = 0, name = null;
    if (peek(0).t === 'id' && isSym(peek(1), '{')) { name = peek(0).v; ahead = 2; }
    else if (isSym(peek(0), '{')) ahead = 1;
    else return null;
    const fields = [];
    let renamed = false;
    for (;;) {
      const ft = peek(ahead);
      if (ft.t !== 'id' || ALL_KW.has(normWord(ft.v))) return null;
      let bind = ft.v;
      ahead++;
      if (isSym(peek(ahead), ':') && peek(ahead + 1).t === 'id') {
        bind = peek(ahead + 1).v; renamed = true; ahead += 2;
      }
      fields.push({ field: ft.v, bind });
      if (isSym(peek(ahead), ',')) {
        ahead++;
        if (isSym(peek(ahead), '}')) break;
        continue;
      }
      break;
    }
    if (!fields.length || !isSym(peek(ahead), '}')) return null;
    ahead++;
    if (renamed && name && !/^[A-ZÀ-ÖØ-Þ]/.test(name)) return null;
    if (!isSym(peek(ahead), '{') && !isSym(peek(ahead), '=>') && !isSym(peek(ahead), ':')) return null;
    pos += ahead;
    return { name, fields };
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
      let patterns = null, pattern = null;
      if (peekKw(KW.case)) {
        pos++;
        pattern = tryParsePattern();
        if (!pattern) {
          patterns = [parseExpr()];
          while (matchSym(',')) patterns.push(parseExpr());
        }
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
      if (patterns || pattern) cases.push({ patterns, pattern, body });
      else defaultBody = body;
    }
    pos++; /* } */
    return { kind: 'match', subject, cases, defaultBody, line: tok.line };
  }

  function parseExpr() { return parseAssign(); }

  function parseElvis() {
    const left = parseOr();
    const tok = peek();
    if (isSym(tok, '?:')) {
      pos++;
      return { kind: 'binary', op: '?:', left, right: parseElvis(), line: tok.line };
    }
    return left;
  }
  /* Encadenar (Etapa 2): lista |> filtrar(f) es filtrar(lista, f);
     lista |> suma es suma(lista). Se desazucara al parsear. */
  function parsePipe() {
    let left = parseElvis();
    while (isSym(peek(), '|>')) {
      const tok = next();
      const right = parsePostfix();
      if (right.kind === 'call') {
        right.args.unshift(left);
        left = right;
      } else if (right.kind === 'id' || right.kind === 'member') {
        left = { kind: 'call', callee: right, args: [left], line: tok.line };
      } else {
        perr(tok, 'Después de |> va una función, ej. lista |> filtrar(esPar) |> suma',
          'After |> comes a function, e.g. list |> filter(isEven) |> sum');
      }
    }
    return left;
  }

  function parseAssign() {
    const left = parsePipe();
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
  const parseComparison = () => binaryLevel(parseRange, ['<', '<=', '>', '>='], KW.in, 'in');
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
    if (peekKw(KW.await)) {
      pos++;
      return { kind: 'await', operand: parseUnary(), line: tok.line };
    }
    if (peekKw(KW.spawn)) {
      pos++;
      if (isSym(peek(), '{')) return { kind: 'spawn', body: parseBlock(), call: null, line: tok.line };
      return { kind: 'spawn', body: null, call: parsePostfix(), line: tok.line };
    }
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
      if (isSym(tok, '.') || isSym(tok, '?.')) {
        const safe = tok.v === '?.';
        pos++;
        if (safe && isSym(peek(), '[')) {
          pos++;
          const index = parseExpr();
          expectSym(']');
          expr = { kind: 'index', object: expr, index, safe: true, line: tok.line };
          continue;
        }
        const nameTok = peek();
        if (nameTok.t !== 'id') perr(nameTok, 'Se esperaba el nombre de un campo después del punto', 'Expected a field name after the dot');
        pos++;
        expr = { kind: 'member', object: expr, name: nameTok.v, safe, line: tok.line };
        continue;
      }
      if (isSym(tok, '?')) {
        pos++;
        expr = { kind: 'try', operand: expr, line: tok.line };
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
    if (peekKw(KW.async) && isKw(peek(1), KW.func)) {
      pos += 2;
      let name = null;
      if (peek().t === 'id' && isSym(peek(1), '(')) name = next().v;
      return parseFunctionRest(name, tok.line, true);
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
        const first = parseExpr();
        if (peekKw(KW.for)) {
          /* Comprensión (Etapa 2): [x * 2 para x en lista si x > 0] */
          pos++;
          const nameTok = expectId('Se esperaba la variable de la comprensión', 'Expected the comprehension variable');
          if (!matchKw(KW.in)) perr(peek(), "Se esperaba 'en'/'in' en la comprensión, pero se encontró " + describe(peek()),
            "Expected 'en'/'in' in the comprehension, but found " + describe(peek()));
          const iterable = parsePipe();
          let cond = null;
          if (peekKw(KW.if)) { pos++; cond = parseExpr(); }
          expectSym(']');
          return { kind: 'compr', elem: first, name: nameTok.v, iterable, cond, line: tok.line };
        }
        items.push(first);
        while (matchSym(',')) {
          if (isSym(peek(), ']')) break;
          items.push(parseExpr());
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
function isResult(v) { return !!v && typeof v === 'object' && v.__brakvoResult === true; }
function isFn(v) { return !!v && typeof v === 'object' && (v.__brakvoFn === true || v.__brakvoBuiltin === true || v.__brakvoCtor === true); }
function isTarea(v) { return !!v && typeof v === 'object' && v.__brakvoTarea === true; }
function isCanal(v) { return !!v && typeof v === 'object' && v.__brakvoCanal === true; }

/* Etapa 3 — concurrencia cooperativa en el playground: el navegador es de
   un solo hilo, así que las tareas corren cuando el programa espera
   (esperar/recibir) o al terminar. Mismos resultados que la CLI para
   programas que se comunican por canales; la CLI sí corre en paralelo. */
function encolarTarea(ctx, run) {
  if (!ctx.tareas) ctx.tareas = [];
  if (ctx.tareas.length >= 256) {
    throw new BrakvoError(tr(ctx.lang, 'Demasiadas tareas vivas a la vez (límite 256); espera algunas con esperar',
      'Too many live tasks at once (limit 256); await some first'), null);
  }
  const tarea = { __brakvoTarea: true, done: false, value: null, error: null, run };
  ctx.tareas.push(tarea);
  return tarea;
}
function correrUnaTarea(ctx) {
  if (!ctx.tareas || !ctx.tareas.length) return false;
  const tarea = ctx.tareas.shift();
  try { tarea.value = tarea.run(); }
  catch (e) { tarea.error = e; }
  tarea.done = true;
  return true;
}
function drenarTareas(ctx) {
  let primerError = null;
  while (ctx.tareas && ctx.tareas.length) {
    const tarea = ctx.tareas[0];
    correrUnaTarea(ctx);
    if (!primerError && tarea.error) primerError = tarea.error;
  }
  if (primerError) throw primerError;
}
function esperarTarea(ctx, v, line) {
  if (!isTarea(v)) return v;
  while (!v.done) {
    if (!correrUnaTarea(ctx)) {
      runtimeErr(ctx, line, 'La tarea quedó bloqueada: nadie envía/recibe lo que espera (en el playground usa canal con búfer, ej. canal(1))',
        'The task is blocked: nobody sends/receives what it waits for (in the playground use a buffered channel, e.g. channel(1))');
    }
  }
  if (v.error) throw v.error;
  return v.value;
}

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
  if (isResult(v)) return v.error ? tr(ctx.lang, 'fallo(', 'fail(') + (v.error.message || v.error) + ')' : 'ok(' + formatValue(ctx, v.value, true) + ')';
  if (isRange(v)) return formatNumber(v.start) + (v.inclusive ? '..=' : '..') + formatNumber(v.end);
  if (isTarea(v)) return '<' + tr(ctx.lang, 'tarea', 'task') + '>';
  if (isCanal(v)) return '<' + tr(ctx.lang, 'canal', 'channel') + '>';
  if (isFn(v)) return '<' + tr(ctx.lang, 'funcion', 'function') + (v.name ? ' ' + v.name : '') + '>';
  return String(v);
}

function typeName(ctx, v) {
  const es = ctx.lang !== 'en';
  if (v === null || v === undefined) return es ? 'nulo' : 'null';
  if (typeof v === 'boolean') return es ? 'booleano' : 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? (es ? 'entero' : 'int') : (es ? 'decimal' : 'float');
  if (typeof v === 'function') return es ? 'funcion' : 'function';
  if (typeof v === 'string') return es ? 'texto' : 'string';
  if (Array.isArray(v)) return v.__brakvoArreglo ? (es ? 'arreglo' : 'array') : (es ? 'lista' : 'list');
  if (isMap(v)) return v.__brakvoModule ? (es ? 'librería' : 'library') : (es ? 'mapa' : 'map');
  if (isStruct(v)) return v.type;
  if (isResult(v)) return es ? 'resultado' : 'result';
  if (isRange(v)) return es ? 'rango' : 'range';
  if (isTarea(v)) return es ? 'tarea' : 'task';
  if (isCanal(v)) return es ? 'canal' : 'channel';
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
    this.vars = Object.create(null); // objeto plano: más rápido que Map en ámbitos chicos
    this.consts = null; // perezoso: la mayoría de ámbitos no tiene constantes
  }
  find(name) {
    let env = this;
    while (env) {
      if (name in env.vars) return env;
      env = env.parent;
    }
    return null;
  }
  define(ctx, name, value, isConst, line) {
    if (this.consts && this.consts.has(name)) {
      throw new BrakvoError(tr(ctx.lang,
        "No se puede redefinir la constante '" + name + "'",
        "Cannot redefine constant '" + name + "'"), line);
    }
    this.vars[name] = value;
    if (isConst) { if (!this.consts) this.consts = new Set(); this.consts.add(name); }
    else if (this.consts) this.consts.delete(name);
  }
  assign(ctx, name, value, line) {
    const owner = this.find(name);
    if (!owner) {
      throw new BrakvoError(tr(ctx.lang,
        "Variable no definida: '" + name + "' (declárala con sea/let)",
        "Undefined variable: '" + name + "' (declare it with sea/let)"), line);
    }
    if (owner.consts && owner.consts.has(name)) {
      throw new BrakvoError(tr(ctx.lang,
        "No se puede cambiar la constante '" + name + "'",
        "Cannot change constant '" + name + "'"), line);
    }
    owner.vars[name] = value;
    return value;
  }
}

/* ---------------- Interpreter ---------------- */
/* source/list altos: un sprite convertido en números ES código largo
   y tiene que caber; la seguridad la ponen steps/depth/output. */
const LIMITS = { steps: 1000000, depth: 400, source: 4000000, output: 20000, list: 1000000 };

function limitePasos(ctx, line) {
  throw new BrakvoError(tr(ctx.lang,
    'Límite de pasos alcanzado (' + LIMITS.steps + '): posible bucle infinito',
    'Step limit reached (' + LIMITS.steps + '): possible infinite loop'), line, { fatal: true });
}
function tick(ctx, line) {
  if (++ctx.steps > LIMITS.steps) limitePasos(ctx, line);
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

function checkDeclaredType(ctx, typ, value, line, name) {
  if (!typ) return;
  const optional = typ.endsWith('?');
  const base = typ.replace(/[?!]$/, '');
  const norm = { texto: 'texto', string: 'texto', str: 'texto', entero: 'entero', int: 'entero', decimal: 'decimal', float: 'decimal', booleano: 'booleano', bool: 'booleano', lista: 'lista', array: 'lista', mapa: 'mapa', map: 'mapa' }[normWord(base)];
  if (value === null || value === undefined) {
    if (!optional && base !== 'nulo' && normWord(base) !== 'cualquiera' && normWord(base) !== 'any') {
      runtimeErr(ctx, line, "'" + name + "' se declaró " + typ + ' pero el valor es nulo; si puede faltar, declara ' + base + '?',
        "'" + name + "' was declared " + typ + ' but the value is null; if it may be missing, declare ' + base + '?');
    }
    return;
  }
  if (!norm) return; /* estructura u otro tipo: gradual */
  const actual = typeName(ctx, value);
  const actualNorm = { texto: 'texto', string: 'texto', entero: 'entero', int: 'entero', decimal: 'decimal', float: 'decimal', booleano: 'booleano', bool: 'booleano', lista: 'lista', list: 'lista', mapa: 'mapa', map: 'mapa' }[actual];
  if (actualNorm && actualNorm !== norm && !(norm === 'decimal' && actualNorm === 'entero')) {
    runtimeErr(ctx, line, "'" + name + "' se declaró " + typ + ' pero el valor es ' + actual,
      "'" + name + "' was declared " + typ + ' but the value is ' + actual);
  }
}
function constructStruct(ctx, name, provided, line) {
  const decl = ctx.structs.get(name);
  if (!decl) runtimeErr(ctx, line, "Estructura no definida: '" + name + "'", "Undefined struct: '" + name + "'");
  const fields = {};
  for (const field of decl.fields) {
    if (Object.prototype.hasOwnProperty.call(provided, field.name)) { checkDeclaredType(ctx, field.typ, provided[field.name], line, field.name); fields[field.name] = provided[field.name]; }
    else if (field.def) fields[field.name] = exprValue(ctx, field.def, decl.env);
    else runtimeErr(ctx, line, 'a ' + name + ' le falta el campo "' + field.name + '"', name + ' is missing field "' + field.name + '"');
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
  if (callee && callee.__brakvoFn && callee.retType && callee.retType.endsWith('!')) {
    try {
      const v = callValueInner(ctx, callee, args, line);
      return isResult(v) ? v : { __brakvoResult: true, value: v, error: null };
    } catch (e) {
      if (e === ROMPER || e === CONTINUA || e instanceof BreakSignal || e instanceof ContinueSignal || (e && e.fatal)) throw e;
      return { __brakvoResult: true, value: null, error: e };
    }
  }
  return callValueInner(ctx, callee, args, line);
}
function callValueInner(ctx, callee, args, line) {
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
  if (callee && callee.__brakvoFn && callee.async) {
    const sincrona = Object.assign({}, callee, { async: false });
    const copiaArgs = args.slice();
    return encolarTarea(ctx, () => callValueInner(ctx, sincrona, copiaArgs, line));
  }
  if (callee && callee.__brakvoFn) {
    if (callee.name === 'main') ctx.calledMain = true;
    if (ctx.depth >= LIMITS.depth) {
      throw new BrakvoError(tr(ctx.lang,
        'Límite de recursión alcanzado (' + LIMITS.depth + ' llamadas)',
        'Recursion limit reached (' + LIMITS.depth + ' calls)'), line, { fatal: true });
    }
    const required = callee._required !== undefined ? callee._required
      : (callee._required = callee.params.reduce((n, p) => n + (p.def ? 0 : 1), 0));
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
    for (let idx = 0; idx < callee.params.length; idx++) {
      const param = callee.params[idx];
      env.vars[param.name] = idx < args.length ? args[idx] : exprValue(ctx, param.def, env);
    }
    ctx.depth++;
    try {
      /* Vía directa: cuerpo de un solo retorna, sin pasar por execBlock. */
      if (callee._retornoSolo === undefined) {
        callee._retornoSolo = callee.body.stmts.length === 1 &&
          callee.body.stmts[0].kind === 'return' ? callee.body.stmts[0] : null;
      }
      if (callee._retornoSolo) {
        const nodo = callee._retornoSolo;
        return nodo.value ? exprValue(ctx, nodo.value, env) : null;
      }
      const fin = execBlock(ctx, callee.body, env, false);
      if (fin && fin.__brakvoFin === 'return') return fin.value;
      if (fin) throw fin === ROMPER ? new BreakSignal() : new ContinueSignal();
      return null;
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

/* Largo en puntos de código sin construir arreglo: sin pares
   sustitutos (casi todo texto) es s.length directo; el escaneo nativo
   de la regex sobre la cuerda es órdenes más rápido que Array.from. */
const RE_SUSTITUTO = /[\uD800-\uDFFF]/;
function largoTexto(s) {
  return RE_SUSTITUTO.test(s) ? Array.from(s).length : s.length;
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
    if (typeof v === 'string') return largoTexto(v);
    if (Array.isArray(v)) return v.length;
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
  const enteroFijo = (nombre, min, max) => (ctx, args, line) => {
    needArgs(ctx, nombre, args, 1, 1, line);
    const x = needNumber(ctx, nombre, args[0], line);
    if (!Number.isInteger(x) || x < min || x > max) runtimeErr(ctx, line,
      x + ' no cabe en ' + nombre + ' (rango ' + min + ' a ' + max + '); usa un tipo más grande',
      x + ' does not fit in ' + nombre + ' (range ' + min + ' to ' + max + '); use a bigger type');
    return x;
  };
  const decimalFijo = (nombre, es32) => (ctx, args, line) => {
    needArgs(ctx, nombre, args, 1, 1, line);
    const x = needNumber(ctx, nombre, args[0], line);
    if (es32 && Math.abs(x) > 3.4028235e38) runtimeErr(ctx, line,
      x + ' no cabe en ' + nombre, x + ' does not fit in ' + nombre);
    return es32 ? Math.fround(x) : x;
  };
  const table = {
    imprimir: print, print: print,
    largo: len, len: len,
    texto: (ctx, args, line) => { needArgs(ctx, 'texto/str', args, 1, 1, line); return formatValue(ctx, args[0], false); },
    str: (ctx, args, line) => { needArgs(ctx, 'texto/str', args, 1, 1, line); return formatValue(ctx, args[0], false); },
    entero: toInt, int: toInt,
    decimal: toFloat, float: toFloat,
    /* Etapa 5: tipos con tamaño fijo comprobados + arreglo contiguo
       (en JS es una lista marcada; suma/índice/largo ya corren directo). */
    entero8: enteroFijo('entero8', -128, 127), int8: null,
    entero16: enteroFijo('entero16', -32768, 32767), int16: null,
    entero32: enteroFijo('entero32', -2147483648, 2147483647), int32: null,
    entero64: enteroFijo('entero64', -9007199254740991, 9007199254740991), int64: null,
    decimal32: decimalFijo('decimal32', true), float32: null,
    decimal64: decimalFijo('decimal64', false), float64: null,
    arreglo: (ctx, args, line) => { needArgs(ctx, 'arreglo/array', args, 1, 1, line);
      const lista = needList(ctx, 'arreglo/array', args[0], line);
      lista.forEach((v, i) => { if (typeof v !== 'number') runtimeErr(ctx, line,
        'arreglo solo guarda números; el elemento ' + i + ' es ' + typeName(ctx, v),
        'array only holds numbers; element ' + i + ' is ' + typeName(ctx, v)); });
      const a = lista.slice();
      Object.defineProperty(a, '__brakvoArreglo', { value: true });
      return a; },
    array: null,
    tipo: (ctx, args, line) => { needArgs(ctx, 'tipo/type', args, 1, 1, line); return typeName(ctx, args[0]); },
    type: (ctx, args, line) => { needArgs(ctx, 'tipo/type', args, 1, 1, line); return typeName(ctx, args[0]); },
    agregar: null, push: null,
    rango: (ctx, args, line) => { needArgs(ctx, 'rango/range', args, 1, 2, line);
      const lo = args.length === 1 ? 0 : needNumber(ctx, 'rango/range', args[0], line);
      const hi = needNumber(ctx, 'rango/range', args[args.length - 1], line);
      return rangeValues(ctx, { start: lo, end: hi, inclusive: false }, line); },
    range: null,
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
    filtrar: (ctx, args, line) => { needArgs(ctx, 'filtrar/filter', args, 2, 2, line);
      const list = needList(ctx, 'filtrar/filter', args[0], line);
      const fn = needFn(ctx, 'filtrar/filter', args[1], line);
      return list.filter((v, i) => truthy(callCallback(ctx, fn, [v, i], line))); },
    filter: null,
    mapear: (ctx, args, line) => { needArgs(ctx, 'mapear/map', args, 2, 2, line);
      const list = needList(ctx, 'mapear/map', args[0], line);
      const fn = needFn(ctx, 'mapear/map', args[1], line);
      return list.map((v, i) => callCallback(ctx, fn, [v, i], line)); },
    map: null,
    reducir: (ctx, args, line) => { needArgs(ctx, 'reducir/reduce', args, 2, 3, line);
      const list = needList(ctx, 'reducir/reduce', args[0], line);
      const fn = needFn(ctx, 'reducir/reduce', args[1], line);
      let acc = args.length === 3 ? args[2] : null, start = 0;
      if (args.length === 2) {
        if (!list.length) runtimeErr(ctx, line, 'reducir de una lista vacía sin valor inicial', 'reduce of an empty list without an initial value');
        acc = list[0]; start = 1;
      }
      for (let i = start; i < list.length; i++) acc = callCallback(ctx, fn, [acc, list[i], i], line);
      return acc; },
    reduce: null,
    suma: (ctx, args, line) => { needArgs(ctx, 'suma/sum', args, 1, 1, line);
      return numList(ctx, 'suma/sum', args[0], line).reduce((a, b) => a + b, 0); },
    sumar: null, sum: null,
    booleano: (ctx, args, line) => { needArgs(ctx, 'booleano/bool', args, 1, 1, line); return truthy(args[0]); },
    bool: (ctx, args, line) => { needArgs(ctx, 'booleano/bool', args, 1, 1, line); return truthy(args[0]); },
    canal: (ctx, args, line) => { needArgs(ctx, 'canal/channel', args, 0, 1, line);
      const bufer = args.length ? needNumber(ctx, 'canal/channel', args[0], line) : 0;
      if (!Number.isInteger(bufer) || bufer < 0 || bufer > 100000) {
        runtimeErr(ctx, line, 'El tamaño del canal debe ser un entero entre 0 y 100000', 'Channel size must be an integer between 0 and 100000');
      }
      return { __brakvoCanal: true, cola: [], bufer, cerrado: false }; },
    channel: null,
    enviar: (ctx, args, line) => { needArgs(ctx, 'enviar/send', args, 2, 2, line);
      const c = args[0];
      if (!isCanal(c)) runtimeErr(ctx, line, 'enviar espera un canal primero, ej. enviar(c, 42)', 'send expects a channel first, e.g. send(c, 42)');
      if (c.cerrado) runtimeErr(ctx, line, 'No se puede enviar a un canal cerrado', 'Cannot send on a closed channel');
      if (ctx.receptorCanal === c) { ctx.receptorValor = args[1]; ctx.receptorCanal = null; return null; }
      if (c.cola.length < c.bufer) { c.cola.push(args[1]); return null; }
      while (c.cola.length >= c.bufer && correrUnaTarea(ctx)) {
        if (ctx.receptorCanal === c) { ctx.receptorValor = args[1]; ctx.receptorCanal = null; return null; }
        if (c.cerrado) runtimeErr(ctx, line, 'No se puede enviar a un canal cerrado', 'Cannot send on a closed channel');
      }
      if (c.cola.length < c.bufer) { c.cola.push(args[1]); return null; }
      runtimeErr(ctx, line, 'enviar quedó bloqueado: nadie recibe del canal (en el playground usa canal con búfer, ej. canal(1), o lanzar primero)',
        'send is blocked: nobody is receiving (in the playground use a buffered channel, e.g. channel(1), or spawn first)'); },
    send: null,
    recibir: (ctx, args, line) => { needArgs(ctx, 'recibir/receive', args, 1, 1, line);
      const c = args[0];
      if (!isCanal(c)) runtimeErr(ctx, line, 'recibir espera un canal, ej. recibir(c)', 'receive expects a channel, e.g. receive(c)');
      for (;;) {
        if (c.cola.length) return c.cola.shift();
        if (c.cerrado) return null;
        ctx.receptorCanal = c; ctx.receptorValor = undefined;
        const corrio = correrUnaTarea(ctx);
        if (ctx.receptorCanal === null && ctx.receptorValor !== undefined) return ctx.receptorValor;
        ctx.receptorCanal = null;
        if (!corrio) {
          runtimeErr(ctx, line, 'recibir quedó bloqueado: nadie envía al canal (¿falta un enviar o un lanzar?)',
            'receive is blocked: nobody is sending (is a send or spawn missing?)');
        }
      } },
    receive: null, recv: null,
    cerrar: (ctx, args, line) => { needArgs(ctx, 'cerrar/close', args, 1, 1, line);
      if (!isCanal(args[0])) runtimeErr(ctx, line, 'cerrar espera un canal, ej. cerrar(c)', 'close expects a channel, e.g. close(c)');
      args[0].cerrado = true; return null; },
    close: null,
    dormir: (ctx, args, line) => { needArgs(ctx, 'dormir/sleep', args, 1, 1, line);
      needNumber(ctx, 'dormir/sleep', args[0], line);
      return null; },
    sleep: null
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
  table.range = table.rango;
  table.claves = keys; table.keys = keys;
  table.valores = values; table.values = values;
  table.fail = table.falla;
  table.assert = table.afirma;
  table.filter = table.filtrar;
  table.map = table.mapear;
  table.reduce = table.reducir;
  table.sumar = table.suma;
  table.sum = table.suma;
  table.channel = table.canal;
  table.send = table.enviar;
  table.receive = table.recibir; table.recv = table.recibir;
  table.close = table.cerrar;
  table.sleep = table.dormir;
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
  if (!isFn(value) && typeof value !== 'function') {
    libErr(ctx, line, name + ' espera una función pero recibió ' + typeName(ctx, value),
      name + ' expects a function but got ' + typeName(ctx, value));
  }
  return value;
}
/* Llama una función Brakvo pasada como callback recortando los
   argumentos extra (índice/clave) a los parámetros que declara. */
function callCallback(ctx, fn, args, line) {
  if (typeof fn === 'function') return fn.apply(null, args.slice(0, fn.length));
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
  ['largo', 'length', LIB_STR1('largo/length', s => largoTexto(s))],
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

function ordenarListaImpl(ctx, valor, desc, line) {
    const original = needList(ctx, 'ordenar/sort', valor, line);
    let tipo = null, homogeneo = original.length > 0;
    let enteros = original.length > 1, maximo = 0;
    for (const x of original) {
      const t = typeof x;
      if (t !== 'number' && t !== 'string') { homogeneo = false; enteros = false; break; }
      if (tipo === null) tipo = t;
      else if (t !== tipo) { homogeneo = false; enteros = false; break; }
      if (t === 'number') {
        if (!Number.isInteger(x) || x < 0 || x > 4294967295) enteros = false;
        else if (x > maximo) maximo = x;
      } else enteros = false;
    }
    if (homogeneo && tipo === 'number' && enteros) {
      /* Enteros no-negativos < 2^32: radix base 2^11, solo las pasadas
         que el máximo necesita (sin comparador por par). */
      let a = original.slice(), b = new Array(a.length);
      const pasadas = Math.max(1, Math.ceil((32 - Math.clz32(maximo)) / 11));
      for (let pasada = 0; pasada < pasadas; pasada++) {
        const cuenta = new Uint32Array(2048), desp = pasada * 11;
        for (let i = 0; i < a.length; i++) cuenta[(a[i] >>> desp) & 2047]++;
        let suma = 0;
        for (let i = 0; i < 2048; i++) { const c = cuenta[i]; cuenta[i] = suma; suma += c; }
        for (let i = 0; i < a.length; i++) b[cuenta[(a[i] >>> desp) & 2047]++] = a[i];
        const tmp = a; a = b; b = tmp;
      }
      return desc ? a.reverse() : a;
    }
    const list = original.slice();
    if (homogeneo && tipo === 'number') list.sort((a, b) => a - b);
    else if (homogeneo && tipo === 'string') list.sort();
    else list.sort((a, b) => compareValues(ctx, 'ordenar/sort', a, b, line));
    return desc ? list.reverse() : list;
}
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
    return ordenarListaImpl(ctx, args[0],
      args.length === 2 && truthy(args[1]), line);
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
    if (typeof v === 'string') largo = largoTexto(v);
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


/* ---------- creacion / creation ----------
   Recetas vivas: una semilla (un número) crea nombre, paleta, personaje,
   enemigo, mundo, historia, melodía y nivel. Misma semilla = mismo
   resultado, en español o inglés, sin archivos ni assets: el número ES
   la receta y cada aparato la materializa igual. */
function mapaDe(obj) { return { __brakvoMap: true, m: new Map(Object.entries(obj)) }; }
function hslAHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0]; else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x]; else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c]; else rgb = [c, 0, x];
  return hexColor(rgb.map(v => (v + m) * 255));
}
const CREACION_SILABAS = {
  ini: ['Ka', 'Mi', 'Ta', 'Lu', 'Ra', 'Se', 'Ni', 'Va', 'Yo', 'Zu', 'Bre', 'Co', 'Dra', 'Fen', 'Gal', 'Hor'],
  mid: ['la', 'ri', 'me', 'ta', 'sol', 'na', 'ki', 'ver', 'du', 'sha', 'lo', 'mi'],
  fin: ['n', 'ra', 'th', 's', 'mar', 'lia', 'dor', 'x', 'na', 'bel', 'ron', 'mia']
};
function nombreDeSemilla(seed) {
  const rng = seededRng(seed);
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  return pick(CREACION_SILABAS.ini) + pick(CREACION_SILABAS.mid) + pick(CREACION_SILABAS.fin);
}
function paletaDeSemilla(seed, n) {
  const rng = seededRng(seed);
  const base = rng() * 360;
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(hslAHex(base + i * 137.508, 60 + ((i * 17) % 30), 45 + ((i * 23) % 25)));
  }
  return out;
}
function semillaDe(ctx, nombre, args, line, max) {
  needArgs(ctx, nombre, args, 0, max, line);
  return args.length >= 1 ? needNumber(ctx, nombre, args[0], line) : 123456789;
}
const LIB_CREACION = [
  ['nombre', 'name', (ctx, args, line) =>
    nombreDeSemilla(semillaDe(ctx, 'nombre/name', args, line, 1))],
  ['paleta', 'palette', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'paleta/palette', args, line, 2);
    let n = 5;
    if (args.length === 2) {
      n = Math.trunc(needNumber(ctx, 'paleta/palette', args[1], line));
      if (n < 1 || n > 64) libErr(ctx, line, 'paleta pide entre 1 y 64 colores', 'palette asks for 1 to 64 colors');
    }
    return paletaDeSemilla(seed, n);
  }],
  ['personaje', 'character', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'personaje/character', args, line, 1);
    const rng = seededRng(seed + 101);
    const clases = ctx.lang === 'en'
      ? ['explorer', 'warrior', 'mage', 'healer', 'ranger', 'bard', 'guardian', 'inventor']
      : ['exploradora', 'guerrero', 'maga', 'curandera', 'arquera', 'bardo', 'guardiana', 'inventor'];
    const nivel = 1 + Math.floor(rng() * 20);
    const clase = clases[Math.floor(rng() * clases.length)];
    const vida = 80 + nivel * 12 + Math.floor(rng() * 40);
    const ataque = 8 + nivel * 2 + Math.floor(rng() * 10);
    const defensa = 4 + nivel + Math.floor(rng() * 8);
    const velocidad = 5 + Math.floor(rng() * 6);
    const color = paletaDeSemilla(seed, 1)[0];
    const nombre = nombreDeSemilla(seed);
    return ctx.lang === 'en'
      ? mapaDe({ name: nombre, class: clase, level: nivel, health: vida, attack: ataque, defense: defensa, speed: velocidad, color })
      : mapaDe({ nombre, clase, nivel, vida, ataque, defensa, velocidad, color });
  }],
  ['enemigo', 'enemy', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'enemigo/enemy', args, line, 1);
    const rng = seededRng(seed + 202);
    const tipos = ctx.lang === 'en'
      ? ['shadow', 'skeleton', 'swamp beast', 'rogue robot', 'cave bat', 'stone golem', 'pirate ghost', 'lava slime']
      : ['sombra', 'esqueleto', 'bestia del pantano', 'robot rebelde', 'murciélago de cueva', 'gólem de piedra', 'fantasma pirata', 'baba de lava'];
    const debilidades = ctx.lang === 'en'
      ? ['light', 'fire', 'water', 'music', 'ice', 'lightning']
      : ['luz', 'fuego', 'agua', 'música', 'hielo', 'rayo'];
    const tipo = tipos[Math.floor(rng() * tipos.length)];
    const nivel = 1 + Math.floor(rng() * 20);
    const vida = 40 + nivel * 15 + Math.floor(rng() * 60);
    const ataque = 6 + nivel * 2 + Math.floor(rng() * 12);
    const recompensa = 10 + nivel * 7 + Math.floor(rng() * 50);
    const debilidad = debilidades[Math.floor(rng() * debilidades.length)];
    const nombre = nombreDeSemilla(seed);
    return ctx.lang === 'en'
      ? mapaDe({ name: nombre, type: tipo, level: nivel, health: vida, attack: ataque, reward: recompensa, weakness: debilidad })
      : mapaDe({ nombre, tipo, nivel, vida, ataque, recompensa, debilidad });
  }],
  ['mundo', 'world', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'mundo/world', args, line, 1);
    const rng = seededRng(seed + 303);
    const biomas = ctx.lang === 'en'
      ? ['jungle', 'desert', 'snowy peaks', 'coral coast', 'volcano', 'cloud city', 'crystal cave', 'golden savanna']
      : ['jungla', 'desierto', 'picos de nieve', 'costa de coral', 'volcán', 'ciudad de nubes', 'cueva de cristal', 'sabana dorada'];
    const climas = ctx.lang === 'en'
      ? ['sunny', 'rainy', 'foggy', 'windy', 'starry night', 'golden sunset']
      : ['soleado', 'lluvioso', 'con niebla', 'ventoso', 'noche estrellada', 'atardecer dorado'];
    const tesoros = ctx.lang === 'en'
      ? ['golden coin', 'ancient key', 'star crystal', 'treasure map', 'magic seed', 'singing shell']
      : ['moneda dorada', 'llave antigua', 'cristal de estrella', 'mapa del tesoro', 'semilla mágica', 'caracola que canta'];
    const bioma = biomas[Math.floor(rng() * biomas.length)];
    const clima = climas[Math.floor(rng() * climas.length)];
    const peligro = 1 + Math.floor(rng() * 10);
    const tesoro = tesoros[Math.floor(rng() * tesoros.length)];
    const nombre = nombreDeSemilla(seed);
    const jefe = nombreDeSemilla(seed + 7);
    return ctx.lang === 'en'
      ? mapaDe({ name: nombre, biome: bioma, weather: clima, danger: peligro, treasure: tesoro, boss: jefe })
      : mapaDe({ nombre, bioma, clima, peligro, tesoro, jefe });
  }],
  ['historia', 'story', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'historia/story', args, line, 1);
    const rng = seededRng(seed + 404);
    const en = ctx.lang === 'en';
    const objetos = en
      ? ['the last lighthouse', 'the singing coin', 'the clock without hands', 'the seed of dawn', 'the map of echoes']
      : ['el último faro', 'la moneda que canta', 'el reloj sin agujas', 'la semilla del amanecer', 'el mapa de los ecos'];
    const conflictos = en
      ? ['the tide is stealing the colors', 'nobody remembers the way home', 'the mountain keeps the rain', 'the stars are going out one by one']
      : ['la marea se está robando los colores', 'nadie recuerda el camino a casa', 'la montaña guarda la lluvia', 'las estrellas se apagan una a una'];
    const lugares = en
      ? ['a village by the sea', 'the rooftops of the old city', 'a train that never stops', 'the forest of fireflies']
      : ['un pueblo junto al mar', 'los techos de la ciudad vieja', 'un tren que nunca para', 'el bosque de las luciérnagas'];
    const finales = en
      ? ['and the dawn came back singing', 'and everyone found the way home', 'and the rain fell like music', 'and a new star was born']
      : ['y el amanecer volvió cantando', 'y todos encontraron el camino a casa', 'y la lluvia cayó como música', 'y nació una estrella nueva'];
    const objeto = objetos[Math.floor(rng() * objetos.length)];
    const conflicto = conflictos[Math.floor(rng() * conflictos.length)];
    const lugar = lugares[Math.floor(rng() * lugares.length)];
    const final = finales[Math.floor(rng() * finales.length)];
    const heroe = nombreDeSemilla(seed);
    const titulo = (en ? 'The tale of ' : 'El cuento de ') + heroe + (en ? ' and ' : ' y ') + objeto;
    return en
      ? mapaDe({ title: titulo, hero: heroe, conflict: conflicto, place: lugar, ending: final })
      : mapaDe({ titulo, heroe, conflicto, lugar, final });
  }],
  ['melodia', 'melody', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'melodia/melody', args, line, 2);
    let n = 8;
    if (args.length === 2) {
      n = Math.trunc(needNumber(ctx, 'melodia/melody', args[1], line));
      if (n < 1 || n > 128) libErr(ctx, line, 'melodia pide entre 1 y 128 notas', 'melody asks for 1 to 128 notes');
    }
    const rng = seededRng(seed + 505);
    const notas = ctx.lang === 'en'
      ? ['C', 'D', 'E', 'G', 'A'] : ['do', 're', 'mi', 'sol', 'la'];
    const out = [];
    let paso = Math.floor(rng() * notas.length);
    for (let i = 0; i < n; i++) {
      out.push(notas[paso] + (rng() < 0.25 ? '5' : '4'));
      paso = Math.max(0, Math.min(notas.length - 1, paso + Math.floor(rng() * 5) - 2));
    }
    return out;
  }],
  ['nivel', 'level', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'nivel/level', args, line, 1);
    const rng = seededRng(seed + 606);
    const tipos = ctx.lang === 'en'
      ? ['ground', 'wood', 'stone', 'cloud', 'ice', 'gold']
      : ['tierra', 'madera', 'piedra', 'nube', 'hielo', 'oro'];
    const out = [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < 8; i++) {
      const ancho = 3 + Math.floor(rng() * 5);
      const tipo = tipos[Math.floor(rng() * tipos.length)];
      out.push(ctx.lang === 'en'
        ? mapaDe({ x, y, width: ancho, type: tipo })
        : mapaDe({ x, y, ancho, tipo }));
      x += ancho + 1 + Math.floor(rng() * 3);
      y = Math.max(-3, Math.min(3, y + Math.floor(rng() * 3) - 1));
    }
    return out;
  }],
  /* Páginas, plataformas, apps y juegos VIVOS: la receta completa en el
     lenguaje; el Studio la materializa interactiva con arte a tu estilo. */
  ['plataforma', 'platform', (ctx, args, line) => {
    needArgs(ctx, 'plataforma/platform', args, 0, 2, line);
    const nombre = args.length >= 1 ? String(args[0]) : 'Mi Plataforma';
    const estilo = args.length >= 2 ? String(args[1]) : 'neon';
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { name: nombre, style: estilo, sections: ['hero-art', 'stats', 'publish', 'filters', 'search', 'feed', 'likes', 'comments', 'trending', 'profile', 'mobile-nav'], interactive: true, assets: 0 }
      : { nombre, estilo, secciones: ['hero-arte', 'estadisticas', 'publicar', 'filtros', 'busqueda', 'feed', 'likes', 'comentarios', 'tendencias', 'perfil', 'nav-movil'], interactiva: true, assets: 0 });
  }],
  ['pagina_viva', 'live_page', (ctx, args, line) => {
    needArgs(ctx, 'pagina_viva/live_page', args, 0, 2, line);
    const nombre = args.length >= 1 ? String(args[0]) : 'Mi Negocio';
    const estilo = args.length >= 2 ? String(args[1]) : 'oro';
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { name: nombre, style: estilo, sections: ['hero-art', 'stats', 'search', 'services', 'pricing', 'reviews', 'contact'], interactive: true, assets: 0 }
      : { nombre, estilo, secciones: ['hero-arte', 'estadisticas', 'busqueda', 'servicios', 'precios', 'opiniones', 'contacto'], interactiva: true, assets: 0 });
  }],
  ['app_viva', 'live_app', (ctx, args, line) => {
    needArgs(ctx, 'app_viva/live_app', args, 0, 2, line);
    const nombre = args.length >= 1 ? String(args[0]) : 'Mi App';
    const estilo = args.length >= 2 ? String(args[1]) : 'aurora';
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { name: nombre, style: estilo, sections: ['dashboard', 'stats', 'tabs', 'chart', 'tasks', 'progress', 'settings', 'mobile-nav'], interactive: true, assets: 0 }
      : { nombre, estilo, secciones: ['panel', 'estadisticas', 'pestanas', 'grafica', 'tareas', 'progreso', 'ajustes', 'nav-movil'], interactiva: true, assets: 0 });
  }],
  ['juego_vivo', 'live_game', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'juego_vivo/live_game', args, line, 1);
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { seed, world: nombreDeSemilla(seed), levels: 5, boss: nombreDeSemilla(seed + 7), features: ['parallax', 'particles', 'enemies', 'coins', 'boss', 'formula-sound', 'touch-controls'], assets: 0 }
      : { semilla: seed, mundo: nombreDeSemilla(seed), niveles: 5, jefe: nombreDeSemilla(seed + 7), rasgos: ['parallax', 'particulas', 'enemigos', 'monedas', 'jefe', 'sonido-formula', 'controles-tactiles'], assets: 0 });
  }],
  ['arte', 'art', (ctx, args, line) => {
    needArgs(ctx, 'arte/art', args, 0, 2, line);
    const motivo = args.length >= 1 ? String(args[0]) : 'montañas';
    const estilo = args.length >= 2 ? String(args[1]) : 'neon';
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { motif: motivo, style: estilo, madeOf: 'numbers', assets: 0 }
      : { motivo, estilo, hechoDe: 'números', assets: 0 });
  }],
  /* Persona humana descrita en palabras: piel, edad, ojos, cabello,
     barba, nariz, labios, cejas, sonrisa y pecas se convierten en
     números; el Studio la materializa a puro código, cero assets. */
  ['persona_humana', 'human_person', (ctx, args, line) => {
    needArgs(ctx, 'persona_humana/human_person', args, 0, 1, line);
    const descripcion = args.length >= 1 ? String(args[0])
      : 'persona trigueña, ojos marrones, cabello negro corto, sonrisa leve, 35 años';
    const d = descripcion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tiene = (...ws) => ws.some(w => d.includes(w));
    const edadM = d.match(/(\d{1,3})\s*(anos|years|year)/);
    const piel = tiene('piel oscura', 'moreno oscuro', 'dark skin') ? 'oscura'
      : tiene('triguen', 'moreno', 'morena', 'canela', 'brown skin', 'tan') ? 'trigueña'
      : tiene('piel clara', 'blanco', 'blanca', 'fair', 'light skin') ? 'clara' : 'trigueña';
    const ojos = tiene('ojos verdes', 'green eyes') ? 'verdes' : tiene('ojos azules', 'blue eyes') ? 'azules'
      : tiene('ojos grises', 'gray eyes', 'grey eyes') ? 'grises' : tiene('ojos miel', 'hazel') ? 'miel' : 'marrones';
    const cabelloColor = tiene('cabello rubio', 'pelo rubio', 'blond', 'blonde') ? 'rubio'
      : tiene('cabello castano', 'pelo castano', 'brown hair') ? 'castaño'
      : tiene('cabello rojo', 'pelirroj', 'red hair', 'rojo', 'roja', 'red') ? 'rojo'
      : tiene('cabello gris', 'canoso', 'canosa', 'gray hair', 'grey hair') ? 'gris' : 'negro';
    const cabelloLargo = tiene('cabello largo', 'pelo largo', 'long hair', 'largo', 'larga', 'long') ? 'largo'
      : tiene('cabello mediano', 'pelo mediano', 'medium hair', 'mediano', 'mediana', 'medium') ? 'mediano'
      : tiene('calvo', 'calva', 'bald') ? 'calvo' : 'corto';
    const cabelloTipo = tiene('rizado', 'rizada', 'curly', 'afro') ? 'rizado'
      : tiene('ondulado', 'ondulada', 'wavy') ? 'ondulado' : 'lacio';
    const en = ctx.lang === 'en';
    const rasgos = ['venas', 'poros', 'cabello hebra a hebra', 'ojos con iris y pestañas',
      'nariz modelada', 'boca con volumen', 'orejas', 'quijada marcada', 'cejas perfectas', 'pelo natural', 'cuello con manzana de Adán', 'piel con luz y sombra'];
    return mapaDe(en
      ? { description: descripcion, gender: tiene('mujer', 'woman', 'female') ? 'woman' : 'man',
          age: edadM ? Math.max(5, Math.min(95, +edadM[1])) : 35, skin: piel, eyes: ojos,
          hair: cabelloColor + ' ' + cabelloLargo + ' ' + cabelloTipo,
          beard: tiene('barba', 'beard') && !tiene('sin barba', 'no beard'),
          smile: tiene('sonrisa amplia', 'big smile') ? 'wide' : tiene('serio', 'seria', 'serious') ? 'serious' : 'slight',
          freckles: tiene('pecas', 'freckles'), jaw: 'marcada', adamApple: !tiene('mujer', 'woman', 'female'), details: rasgos, madeOf: 'numbers', assets: 0 }
      : { descripcion, genero: tiene('mujer', 'woman', 'female') ? 'mujer' : 'hombre',
          edad: edadM ? Math.max(5, Math.min(95, +edadM[1])) : 35, piel, ojos,
          cabello: cabelloColor + ' ' + cabelloLargo + ' ' + cabelloTipo,
          barba: tiene('barba', 'beard') && !tiene('sin barba', 'no beard'),
          sonrisa: tiene('sonrisa amplia', 'big smile') ? 'amplia' : tiene('serio', 'seria', 'serious') ? 'seria' : 'leve',
          pecas: tiene('pecas', 'freckles'), quijada: 'marcada', manzana_adam: !tiene('mujer', 'woman', 'female'), rasgos, hechoDe: 'números', assets: 0 });
  }]
];

/* ---------- assets / assets ----------
   Sprites y assets como números: subes tu sprite en el Studio, Brakvo
   lo convierte en números y aquí, pidiéndolo en el lenguaje, se
   reconstruye idéntico. Y de números (una semilla) nace un asset nuevo.
   El único lenguaje que crea, no que carga. */
function assetEntero(ctx, nombre, v, line, min, max) {
  const n = Math.trunc(needNumber(ctx, nombre, v, line));
  if (n < min || n > max) libErr(ctx, line,
    nombre + ' pide un número entre ' + min + ' y ' + max,
    nombre + ' asks for a number between ' + min + ' and ' + max);
  return n;
}
function assetNumeros(ctx, nombre, v, line) {
  const lista = needList(ctx, nombre, v, line);
  return lista.map(x => Math.trunc(needNumber(ctx, nombre, x, line)));
}
const LIB_ASSETS = [
  ['sprite', 'sprite', (ctx, args, line) => {
    /* De números nace un asset: assets.sprite(7) crea un sprite nuevo. */
    const seed = semillaDe(ctx, 'sprite', args, line, 3);
    const ancho = args.length >= 2 ? assetEntero(ctx, 'sprite', args[1], line, 4, 128) : 24;
    const alto = args.length >= 3 ? assetEntero(ctx, 'sprite', args[2], line, 4, 128) : 24;
    const rng = seededRng(seed);
    const tono = Math.floor(rng() * 360);
    const paleta = [0,
      parseInt(hslAHex(tono, 70, 45).slice(1), 16) * 256 + 255,
      parseInt(hslAHex(tono + 137.508, 75, 55).slice(1), 16) * 256 + 255,
      parseInt(hslAHex(tono + 275.016, 65, 35).slice(1), 16) * 256 + 255,
      parseInt(hslAHex(tono, 85, 75).slice(1), 16) * 256 + 255,
      0x1a1a2eff];
    const mitad = Math.ceil(ancho / 2);
    const celdas = [];
    let pixeles = 0;
    for (let y = 0; y < alto; y++) {
      const fila = [];
      for (let x = 0; x < mitad; x++) {
        const borde = (x === 0 || y === 0 || y === alto - 1);
        fila.push(borde || rng() < 0.42 ? 0 : 1 + Math.floor(rng() * 4));
      }
      for (let x = ancho - mitad - 1; x >= 0; x--) fila.push(fila[x]);
      celdas.push(fila);
    }
    const oy = Math.floor(alto * 0.38), ox = Math.max(1, Math.floor(ancho * 0.3));
    if (celdas[oy]) { celdas[oy][ox] = 5; celdas[oy][ancho - 1 - ox] = 5; }
    const corridas = [];
    for (const fila of celdas) {
      let actual = -1, cuenta = 0;
      for (const c of fila) {
        if (c !== 0) pixeles++;
        if (c === actual) cuenta++;
        else { if (cuenta) corridas.push(cuenta, actual); actual = c; cuenta = 1; }
      }
      if (cuenta) corridas.push(cuenta, actual);
    }
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { seed, width: ancho, height: alto, colors: paleta.length, pixels: pixeles, palette: paleta, runs: corridas }
      : { semilla: seed, ancho, alto, colores: paleta.length, pixeles, paleta, corridas });
  }],
  ['sprite_desde_numeros', 'sprite_from_numbers', (ctx, args, line) => {
    /* Tu sprite subido, convertido en números, reconstruido aquí. */
    needArgs(ctx, 'sprite_desde_numeros/sprite_from_numbers', args, 5, 7, line);
    const ancho = assetEntero(ctx, 'sprite_desde_numeros', args[0], line, 1, 8192);
    const alto = assetEntero(ctx, 'sprite_desde_numeros', args[1], line, 1, 8192);
    const modo = assetEntero(ctx, 'sprite_desde_numeros', args[2], line, 0, 1);
    const paleta = assetNumeros(ctx, 'sprite_desde_numeros', args[3], line);
    const corridas = assetNumeros(ctx, 'sprite_desde_numeros', args[4], line);
    if (!paleta.length || corridas.length % 2)
      libErr(ctx, line, 'sprite_desde_numeros: paleta vacía o corridas incompletas',
        'sprite_from_numbers: empty palette or incomplete runs');
    let pixeles = 0;
    if (modo === 0) {
      for (let i = 0; i < corridas.length; i += 2) pixeles += corridas[i];
    } else {
      const largos = assetNumeros(ctx, 'sprite_desde_numeros', args[5], line);
      const orden = assetNumeros(ctx, 'sprite_desde_numeros', args[6], line);
      const anchos = []; let c = 0;
      for (const largo of largos) {
        let suma = 0;
        for (let j = 0; j < largo; j++, c += 2) suma += corridas[c] || 0;
        anchos.push(suma);
      }
      for (const id of orden) pixeles += anchos[id] || 0;
    }
    if (pixeles !== ancho * alto)
      libErr(ctx, line,
        'sprite_desde_numeros: los números dan ' + pixeles + ' pixeles, no ' + (ancho * alto),
        'sprite_from_numbers: numbers give ' + pixeles + ' pixels, not ' + (ancho * alto));
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { width: ancho, height: alto, colors: paleta.length, pixels: pixeles, identical: true }
      : { ancho, alto, colores: paleta.length, pixeles, identico: true });
  }],
  ['malla_desde_numeros', 'mesh_from_numbers', (ctx, args, line) => {
    needArgs(ctx, 'malla_desde_numeros/mesh_from_numbers', args, 4, 4, line);
    const escala = assetEntero(ctx, 'malla_desde_numeros', args[0], line, 1, 1000000);
    const lados = assetEntero(ctx, 'malla_desde_numeros', args[1], line, 3, 64);
    const puntos = assetNumeros(ctx, 'malla_desde_numeros', args[2], line);
    const indices = assetNumeros(ctx, 'malla_desde_numeros', args[3], line);
    if (puntos.length % 3 || indices.length % lados)
      libErr(ctx, line, 'malla_desde_numeros: puntos o caras incompletos',
        'mesh_from_numbers: incomplete points or faces');
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { scale: escala, sides: lados, vertices: puntos.length / 3, faces: indices.length / lados, identical: true }
      : { escala, lados, vertices: puntos.length / 3, caras: indices.length / lados, identico: true });
  }],
  ['malla', 'mesh', (ctx, args, line) => {
    /* De números nace un asset 3D: assets.malla(7) crea su geometría. */
    const seed = semillaDe(ctx, 'malla/mesh', args, line, 2);
    const lados = args.length >= 2 ? assetEntero(ctx, 'malla/mesh', args[1], line, 3, 64) : 12;
    const rng = seededRng(seed + 707);
    const puntos = [], indices = [];
    for (let i = 0; i < lados; i++) {
      const a = (i / lados) * Math.PI * 2, r = 0.7 + rng() * 0.5;
      puntos.push(Math.round(Math.cos(a) * r * 1000), Math.round(Math.sin(a) * r * 1000), Math.round((rng() - 0.5) * 600));
    }
    puntos.push(0, 0, 1000, 0, 0, -1000);
    for (let i = 0; i < lados; i++) {
      const j = (i + 1) % lados;
      indices.push(lados, i, j, lados + 1, j, i);
    }
    const en = ctx.lang === 'en';
    return mapaDe(en
      ? { seed, sides: lados, vertices: lados + 2, faces: lados * 2, points: puntos, indices }
      : { semilla: seed, lados, vertices: lados + 2, caras: lados * 2, puntos, indices });
  }],
  ['codigo_sprite', 'sprite_code', (ctx, args, line) => {
    /* Pide el código: assets.codigo_sprite(7) te da el .brakvo en números. */
    const seed = semillaDe(ctx, 'codigo_sprite/sprite_code', args, line, 1);
    const s = LIB_ASSETS[0][2](ctx, [seed], line);
    const g = k => s.m.get(k);
    const en = ctx.lang === 'en';
    const ancho = en ? g('width') : g('ancho'), alto = en ? g('height') : g('alto');
    const paleta = en ? g('palette') : g('paleta'), corridas = en ? g('runs') : g('corridas');
    return '// brakvo:es\nusar "assets"\nsea sprite_ancho = ' + ancho +
      '\nsea sprite_alto = ' + alto + '\nsea sprite_modo = 0' +
      '\nsea sprite_paleta = [' + paleta.join(',') + ']' +
      '\nsea sprite_corridas = [' + corridas.join(',') + ']' +
      '\nsea mi_sprite = assets.sprite_desde_numeros(sprite_ancho, sprite_alto, sprite_modo, sprite_paleta, sprite_corridas)';
  }]
];

/* ---- Áreas organizadas: juegos 3D, apps, voz, pagos, nube, comunidad ----
   Recetas de números ES/EN: una semilla crea, sin cargar archivos. */
function numDe(ctx, nombre, args, line, idx, def) {
  return args.length > idx ? needNumber(ctx, nombre, args[idx], line) : def;
}
function textoDe(ctx, nombre, args, line, idx, def) {
  if (args.length <= idx) return def;
  if (typeof args[idx] !== 'string') libErr(ctx, line, nombre + ' espera texto', nombre + ' expects text');
  return args[idx];
}
const LIB_JUEGOS3D = [
  ['camara', 'camera', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'camara/camera', args, line, 1);
    const rng = seededRng(seed + 404);
    const distancia = 6 + Math.floor(rng() * 10);
    const angulo = Math.floor(rng() * 360);
    const altura = 2 + Math.floor(rng() * 6);
    return ctx.lang === 'en'
      ? mapaDe({ distance: distancia, angle: angulo, height: altura, fov: 60 })
      : mapaDe({ distancia, angulo, altura, fov: 60 });
  }],
  ['distancia3d', 'distance3d', (ctx, args, line) => {
    needArgs(ctx, 'distancia3d/distance3d', args, 6, 6, line);
    const v = args.map(a => needNumber(ctx, 'distancia3d/distance3d', a, line));
    return Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]);
  }],
  ['colision', 'collision', (ctx, args, line) => {
    needArgs(ctx, 'colision/collision', args, 8, 8, line);
    const v = args.map(a => needNumber(ctx, 'colision/collision', a, line));
    return Math.hypot(v[4] - v[0], v[5] - v[1], v[6] - v[2]) <= v[3] + v[7];
  }],
  ['salto', 'jump', (ctx, args, line) => {
    needArgs(ctx, 'salto/jump', args, 0, 2, line);
    const fuerza = numDe(ctx, 'salto/jump', args, line, 0, 8);
    const gravedad = numDe(ctx, 'salto/jump', args, line, 1, 20);
    const altura = fuerza * fuerza / (2 * gravedad);
    const tiempo = 2 * fuerza / gravedad;
    return ctx.lang === 'en'
      ? mapaDe({ height: altura, air_time: tiempo })
      : mapaDe({ altura, tiempo_aire: tiempo });
  }],
  ['nivel', 'level', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'nivel/level', args, line, 1);
    const rng = seededRng(seed + 505);
    const plataformas = [];
    let x = 0, y = 0;
    for (let i = 0; i < 8; i++) {
      plataformas.push([x, y, Math.floor(rng() * 5)]);
      x += 3 + Math.floor(rng() * 4);
      y = Math.max(0, y + Math.floor(rng() * 5) - 2);
    }
    const nombre = nombreDeSemilla(seed);
    return ctx.lang === 'en'
      ? mapaDe({ name: nombre, platforms: plataformas, goal: [x, y, 0] })
      : mapaDe({ nombre, plataformas, meta: [x, y, 0] });
  }],
  ['luz', 'light', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'luz/light', args, line, 1);
    const color = paletaDeSemilla(seed, 1)[0];
    const rng = seededRng(seed + 606);
    const intensidad = Math.round((0.6 + rng() * 0.8) * 100) / 100;
    return ctx.lang === 'en'
      ? mapaDe({ color, intensity: intensidad, shadows: true })
      : mapaDe({ color, intensidad, sombras: true });
  }]
];
const LIB_APPS = [
  ['tema', 'theme', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'tema/theme', args, line, 1);
    const p = paletaDeSemilla(seed, 4);
    return ctx.lang === 'en'
      ? mapaDe({ primary: p[0], accent: p[1], background: p[2], text: p[3], radius: 14 })
      : mapaDe({ primario: p[0], acento: p[1], fondo: p[2], texto: p[3], radio: 14 });
  }],
  ['pantalla', 'screen', (ctx, args, line) => {
    needArgs(ctx, 'pantalla/screen', args, 0, 2, line);
    const titulo = textoDe(ctx, 'pantalla/screen', args, line, 0, ctx.lang === 'en' ? 'My app' : 'Mi app');
    const seed = numDe(ctx, 'pantalla/screen', args, line, 1, 7);
    const tema = paletaDeSemilla(seed, 2);
    const botones = ctx.lang === 'en' ? ['Start', 'My account', 'Help'] : ['Empezar', 'Mi cuenta', 'Ayuda'];
    return ctx.lang === 'en'
      ? mapaDe({ title: titulo, buttons: botones, primary: tema[0], accent: tema[1] })
      : mapaDe({ titulo, botones, primario: tema[0], acento: tema[1] });
  }],
  ['formulario', 'form', (ctx, args, line) => {
    needArgs(ctx, 'formulario/form', args, 0, 1, line);
    const tipo = textoDe(ctx, 'formulario/form', args, line, 0, 'registro');
    const campos = /venta|sale/.test(tipo)
      ? (ctx.lang === 'en' ? ['name', 'email', 'price'] : ['nombre', 'correo', 'precio'])
      : (ctx.lang === 'en' ? ['name', 'email', 'password'] : ['nombre', 'correo', 'clave']);
    return ctx.lang === 'en'
      ? mapaDe({ type: tipo, fields: campos, button: 'Send' })
      : mapaDe({ tipo, campos, boton: 'Enviar' });
  }],
  ['navegacion', 'navigation', (ctx, args, line) => {
    needArgs(ctx, 'navegacion/navigation', args, 0, 0, line);
    return ctx.lang === 'en'
      ? ['Home', 'Create', 'Store', 'Community', 'Profile']
      : ['Inicio', 'Crear', 'Tienda', 'Comunidad', 'Perfil'];
  }],
  ['boton', 'button', (ctx, args, line) => {
    needArgs(ctx, 'boton/button', args, 0, 2, line);
    const texto = textoDe(ctx, 'boton/button', args, line, 0, ctx.lang === 'en' ? 'Start' : 'Empezar');
    const seed = numDe(ctx, 'boton/button', args, line, 1, 7);
    const color = paletaDeSemilla(seed, 1)[0];
    return ctx.lang === 'en'
      ? mapaDe({ text: texto, color, radius: 12 })
      : mapaDe({ texto, color, radio: 12 });
  }],
  ['lista', 'list_screen', (ctx, args, line) => {
    needArgs(ctx, 'lista/list_screen', args, 1, 1, line);
    if (!Array.isArray(args[0])) libErr(ctx, line, 'lista espera una lista', 'list_screen expects a list');
    return ctx.lang === 'en'
      ? mapaDe({ items: args[0], count: args[0].length })
      : mapaDe({ elementos: args[0], cantidad: args[0].length });
  }]
];
const LIB_VOZ = [
  ['melodia', 'melody', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'melodia/melody', args, line, 1);
    const rng = seededRng(seed + 707);
    const escala = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const notas = [];
    for (let i = 0; i < 8; i++) notas.push(escala[Math.floor(rng() * escala.length)]);
    return notas;
  }],
  ['ritmo', 'rhythm', (ctx, args, line) => {
    needArgs(ctx, 'ritmo/rhythm', args, 0, 1, line);
    const bpm = numDe(ctx, 'ritmo/rhythm', args, line, 0, 100);
    if (bpm < 30 || bpm > 240) libErr(ctx, line, 'ritmo pide 30 a 240 bpm', 'rhythm asks for 30 to 240 bpm');
    const golpe = Math.round(60000 / bpm);
    return ctx.lang === 'en'
      ? mapaDe({ bpm, beat_ms: golpe, bar_ms: golpe * 4 })
      : mapaDe({ bpm, golpe_ms: golpe, compas_ms: golpe * 4 });
  }],
  ['duracion_texto', 'text_duration', (ctx, args, line) => {
    needArgs(ctx, 'duracion_texto/text_duration', args, 1, 1, line);
    const texto = textoDe(ctx, 'duracion_texto/text_duration', args, line, 0, '');
    const palabras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
    return Math.round(palabras / 2.5 * 10) / 10; /* ~150 palabras/min */
  }],
  ['tono', 'tone', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'tono/tone', args, line, 1);
    const rng = seededRng(seed + 808);
    const base = 110 + Math.floor(rng() * 110);
    return ctx.lang === 'en'
      ? mapaDe({ base_hz: base, warmth: Math.round(rng() * 100) / 100 })
      : mapaDe({ base_hz: base, calidez: Math.round(rng() * 100) / 100 });
  }],
  ['nota', 'note', (ctx, args, line) => {
    needArgs(ctx, 'nota/note', args, 0, 1, line);
    const paso = Math.trunc(numDe(ctx, 'nota/note', args, line, 0, 0));
    const escala = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    return escala[((paso % 8) + 8) % 8];
  }]
];
const LIB_PAGOS = [
  ['reparto', 'split', (ctx, args, line) => {
    needArgs(ctx, 'reparto/split', args, 1, 1, line);
    const precio = needNumber(ctx, 'reparto/split', args[0], line);
    if (precio < 0 || precio > 500) libErr(ctx, line, 'reparto pide precio de $0 a $500', 'split asks for a price from $0 to $500');
    const fee = Math.round((precio * 0.029 + 0.30) * 100) / 100;
    const neto = Math.round((precio - fee) * 100) / 100;
    const creador = Math.round(neto * 0.85 * 100) / 100;
    const plataforma = Math.round((neto - creador) * 100) / 100;
    return ctx.lang === 'en'
      ? mapaDe({ price: precio, paypal_fee: fee, net: neto, creator_85: creador, platform_15: plataforma, claim_minimum: 10 })
      : mapaDe({ precio, fee_paypal: fee, neto, creador_85: creador, plataforma_15: plataforma, reclamo_minimo: 10 });
  }],
  ['puede_reclamar', 'can_claim', (ctx, args, line) => {
    needArgs(ctx, 'puede_reclamar/can_claim', args, 1, 1, line);
    return needNumber(ctx, 'puede_reclamar/can_claim', args[0], line) >= 10;
  }],
  ['con_ivu', 'with_tax', (ctx, args, line) => {
    needArgs(ctx, 'con_ivu/with_tax', args, 1, 1, line);
    const precio = needNumber(ctx, 'con_ivu/with_tax', args[0], line);
    return Math.round(precio * 1.115 * 100) / 100;
  }],
  ['cuotas', 'installments', (ctx, args, line) => {
    needArgs(ctx, 'cuotas/installments', args, 1, 2, line);
    const precio = needNumber(ctx, 'cuotas/installments', args[0], line);
    const n = Math.trunc(numDe(ctx, 'cuotas/installments', args, line, 1, 4));
    if (n < 1 || n > 24) libErr(ctx, line, 'cuotas pide 1 a 24 pagos', 'installments asks for 1 to 24 payments');
    return Math.round(precio / n * 100) / 100;
  }],
  ['descuento', 'discount', (ctx, args, line) => {
    needArgs(ctx, 'descuento/discount', args, 2, 2, line);
    const precio = needNumber(ctx, 'descuento/discount', args[0], line);
    const porciento = needNumber(ctx, 'descuento/discount', args[1], line);
    if (porciento < 0 || porciento > 100) libErr(ctx, line, 'descuento pide 0 a 100', 'discount asks for 0 to 100');
    return Math.round(precio * (1 - porciento / 100) * 100) / 100;
  }]
];
const LIB_NUBE = [
  ['plan', 'plan', (ctx, args, line) => {
    needArgs(ctx, 'plan/plan', args, 1, 1, line);
    const ejecuciones = needNumber(ctx, 'plan/plan', args[0], line);
    const elegido = ejecuciones <= 600 ? ['Gratis', 'Free', 0]
      : ejecuciones <= 10000 ? ['Inicial', 'Starter', 10] : ['Crecimiento', 'Growth', 50];
    return ctx.lang === 'en'
      ? mapaDe({ plan: elegido[1], price: elegido[2], executions: ejecuciones })
      : mapaDe({ plan: elegido[0], precio: elegido[2], ejecuciones });
  }],
  ['huella', 'fingerprint', (ctx, args, line) => {
    needArgs(ctx, 'huella/fingerprint', args, 1, 1, line);
    const texto = textoDe(ctx, 'huella/fingerprint', args, line, 0, '');
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }],
  ['ruta', 'route', (ctx, args, line) => {
    needArgs(ctx, 'ruta/route', args, 1, 1, line);
    const nombre = textoDe(ctx, 'ruta/route', args, line, 0, '');
    return '/' + normWord(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.html';
  }],
  ['respaldo', 'backup_name', (ctx, args, line) => {
    needArgs(ctx, 'respaldo/backup_name', args, 1, 2, line);
    const nombre = textoDe(ctx, 'respaldo/backup_name', args, line, 0, 'datos');
    const fecha = textoDe(ctx, 'respaldo/backup_name', args, line, 1, 'hoy');
    return nombre + '-' + fecha + '.bak';
  }],
  ['restantes', 'remaining', (ctx, args, line) => {
    needArgs(ctx, 'restantes/remaining', args, 2, 2, line);
    const limite = needNumber(ctx, 'restantes/remaining', args[0], line);
    const usadas = needNumber(ctx, 'restantes/remaining', args[1], line);
    return Math.max(0, limite - usadas);
  }]
];
const LIB_COMUNIDAD = [
  ['nivel', 'level', (ctx, args, line) => {
    needArgs(ctx, 'nivel/level', args, 1, 1, line);
    const puntos = Math.max(0, needNumber(ctx, 'nivel/level', args[0], line));
    return 1 + Math.floor(Math.sqrt(puntos / 100));
  }],
  ['insignia', 'badge', (ctx, args, line) => {
    needArgs(ctx, 'insignia/badge', args, 1, 1, line);
    const puntos = needNumber(ctx, 'insignia/badge', args[0], line);
    const es = puntos >= 10000 ? 'leyenda' : puntos >= 2500 ? 'maestro' : puntos >= 500 ? 'creador' : puntos >= 100 ? 'activo' : 'nuevo';
    const en = puntos >= 10000 ? 'legend' : puntos >= 2500 ? 'master' : puntos >= 500 ? 'creator' : puntos >= 100 ? 'active' : 'new';
    return ctx.lang === 'en' ? en : es;
  }],
  ['reto', 'challenge', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'reto/challenge', args, line, 1);
    const rng = seededRng(seed + 909);
    const retos = ctx.lang === 'en'
      ? ['create a character with one seed', 'build a 3-line game', 'publish a library', 'make a store page', 'compose an 8-note melody']
      : ['crea un personaje con una semilla', 'haz un juego en 3 líneas', 'publica una librería', 'crea la página de una tienda', 'compón una melodía de 8 notas'];
    return retos[Math.floor(rng() * retos.length)];
  }],
  ['perfil', 'profile', (ctx, args, line) => {
    const seed = semillaDe(ctx, 'perfil/profile', args, line, 1);
    const nombre = nombreDeSemilla(seed);
    const color = paletaDeSemilla(seed, 1)[0];
    return ctx.lang === 'en'
      ? mapaDe({ name: nombre, color, level: 1, badge: 'new' })
      : mapaDe({ nombre, color, nivel: 1, insignia: 'nuevo' });
  }],
  ['siguiente_nivel', 'next_level', (ctx, args, line) => {
    needArgs(ctx, 'siguiente_nivel/next_level', args, 1, 1, line);
    const puntos = Math.max(0, needNumber(ctx, 'siguiente_nivel/next_level', args[0], line));
    const nivel = 1 + Math.floor(Math.sqrt(puntos / 100));
    return nivel * nivel * 100 - puntos;
  }]
];

/* Etapa 4 — Bibliotecas propias: patrones, datos, vectores, csv, hash
   y fechas con zona. Mismo resultado que la CLI (cli/bibliotecas.go).
   Patrones en JS puede sufrir backtracking: límites de patrón/texto. */
function compilarPatron(ctx, name, patron, line, global) {
  if (patron.length > 1000) libErr(ctx, line, 'patrón demasiado largo (máx 1000 caracteres)', 'pattern too long (max 1000 characters)');
  try { return new RegExp(patron, global ? 'g' : ''); }
  catch (e) { libErr(ctx, line, 'patrón inválido: ' + e.message, 'invalid pattern: ' + e.message); }
}
function patronArgs(ctx, name, args, line, global) {
  needArgs(ctx, name, args, 2, 2, line);
  const patron = needStr(ctx, name, args[0], line);
  const texto = needStr(ctx, name, args[1], line);
  if (texto.length > 1000000) libErr(ctx, line, 'texto demasiado largo para patrones', 'text too long for patterns');
  return [compilarPatron(ctx, name, patron, line, global), texto];
}
const LIB_PATRONES = [
  ['coincide', 'matches', (ctx, args, line) => { const [re, t] = patronArgs(ctx, 'coincide/matches', args, line); return re.test(t); }],
  ['buscar', 'find', (ctx, args, line) => { const [re, t] = patronArgs(ctx, 'buscar/find', args, line); const m = t.match(re); return m ? m[0] : null; }],
  ['buscar_todos', 'find_all', (ctx, args, line) => { const [re, t] = patronArgs(ctx, 'buscar_todos/find_all', args, line, true); return t.match(re) || []; }],
  ['grupos', 'groups', (ctx, args, line) => { const [re, t] = patronArgs(ctx, 'grupos/groups', args, line); const m = t.match(re); return m ? Array.from(m) : null; }],
  ['reemplazar', 'replace', (ctx, args, line) => {
    needArgs(ctx, 'reemplazar/replace', args, 3, 3, line);
    const [re, t] = patronArgs(ctx, 'reemplazar/replace', args.slice(0, 2), line, true);
    return t.replace(re, needStr(ctx, 'reemplazar/replace', args[2], line));
  }],
  ['dividir', 'split', (ctx, args, line) => { const [re, t] = patronArgs(ctx, 'dividir/split', args, line); return t.split(re); }]
];
function campoDe(ctx, name, fila, campo, line) {
  if (isMap(fila)) {
    if (!fila.m.has(campo)) libErr(ctx, line, 'la fila no tiene el campo "' + campo + '"', 'row has no field "' + campo + '"');
    return fila.m.get(campo);
  }
  if (isStruct(fila) && campo in fila.fields) return fila.fields[campo];
  libErr(ctx, line, name + ' espera filas que sean mapas', name + ' expects rows that are maps');
}
const LIB_DATOS = [
  ['donde', 'where', (ctx, args, line) => {
    needArgs(ctx, 'donde/where', args, 2, 2, line);
    const lista = needList(ctx, 'donde/where', args[0], line);
    const fn = needFn(ctx, 'donde/where', args[1], line);
    return lista.filter((fila, i) => truthy(callCallback(ctx, fn, [fila, i], line)));
  }],
  ['seleccionar', 'select', (ctx, args, line) => {
    needArgs(ctx, 'seleccionar/select', args, 2, 64, line);
    const lista = needList(ctx, 'seleccionar/select', args[0], line);
    const campos = args.slice(1).map(a => needStr(ctx, 'seleccionar/select', a, line));
    return lista.map(fila => {
      const m = new Map();
      for (const c of campos) m.set(c, campoDe(ctx, 'seleccionar/select', fila, c, line));
      return { __brakvoMap: true, m };
    });
  }],
  ['ordenar_por', 'sort_by', (ctx, args, line) => {
    needArgs(ctx, 'ordenar_por/sort_by', args, 2, 3, line);
    const lista = needList(ctx, 'ordenar_por/sort_by', args[0], line).slice();
    const campo = needStr(ctx, 'ordenar_por/sort_by', args[1], line);
    const desc = args.length === 3 && truthy(args[2]);
    const claves = new Map(lista.map(f => [f, campoDe(ctx, 'ordenar_por/sort_by', f, campo, line)]));
    lista.sort((a, b) => (desc ? -1 : 1) * compareValues(ctx, 'ordenar_por/sort_by', claves.get(a), claves.get(b), line));
    return lista;
  }],
  ['agrupar', 'group_by', (ctx, args, line) => {
    needArgs(ctx, 'agrupar/group_by', args, 2, 2, line);
    const lista = needList(ctx, 'agrupar/group_by', args[0], line);
    const campo = needStr(ctx, 'agrupar/group_by', args[1], line);
    const m = new Map();
    for (const fila of lista) {
      const clave = formatValue(ctx, campoDe(ctx, 'agrupar/group_by', fila, campo, line));
      if (!m.has(clave)) m.set(clave, []);
      m.get(clave).push(fila);
    }
    return { __brakvoMap: true, m };
  }],
  ['contar_por', 'count_by', (ctx, args, line) => {
    needArgs(ctx, 'contar_por/count_by', args, 2, 2, line);
    const lista = needList(ctx, 'contar_por/count_by', args[0], line);
    const campo = needStr(ctx, 'contar_por/count_by', args[1], line);
    const m = new Map();
    for (const fila of lista) {
      const clave = formatValue(ctx, campoDe(ctx, 'contar_por/count_by', fila, campo, line));
      m.set(clave, (m.get(clave) || 0) + 1);
    }
    return { __brakvoMap: true, m };
  }],
  ['suma_por', 'sum_by', (ctx, args, line) => datosAgrega(ctx, 'suma_por/sum_by', args, line, false)],
  ['promedio_por', 'avg_by', (ctx, args, line) => datosAgrega(ctx, 'promedio_por/avg_by', args, line, true)],
  ['primero', 'first', (ctx, args, line) => {
    needArgs(ctx, 'primero/first', args, 1, 2, line);
    const lista = needList(ctx, 'primero/first', args[0], line);
    if (args.length === 1) return lista.length ? lista[0] : null;
    const fn = needFn(ctx, 'primero/first', args[1], line);
    for (let i = 0; i < lista.length; i++) if (truthy(callCallback(ctx, fn, [lista[i], i], line))) return lista[i];
    return null;
  }]
];
function datosAgrega(ctx, name, args, line, promedio) {
  needArgs(ctx, name, args, 2, 2, line);
  const lista = needList(ctx, name, args[0], line);
  const campo = needStr(ctx, name, args[1], line);
  let suma = 0;
  for (const fila of lista) suma += needNumber(ctx, name, campoDe(ctx, name, fila, campo, line), line);
  if (promedio) {
    if (!lista.length) libErr(ctx, line, 'promedio de una lista vacía', 'average of an empty list');
    return suma / lista.length;
  }
  return suma;
}
function vectorBinario(name, op) {
  return (ctx, args, line) => {
    needArgs(ctx, name, args, 2, 2, line);
    const a = numList(ctx, name, args[0], line);
    if (typeof args[1] === 'number') return a.map(x => op(x, args[1]));
    const b = numList(ctx, name, args[1], line);
    if (a.length !== b.length) libErr(ctx, line, name + ': los vectores tienen largos distintos (' + a.length + ' y ' + b.length + ')', name + ': vectors have different lengths');
    return a.map((x, i) => op(x, b[i]));
  };
}
const LIB_VECTORES = [
  ['sumar', 'add', vectorBinario('sumar/add', (a, b) => a + b)],
  ['restar', 'subtract', vectorBinario('restar/subtract', (a, b) => a - b)],
  ['multiplicar', 'multiply', vectorBinario('multiplicar/multiply', (a, b) => a * b)],
  ['escalar', 'scale', vectorBinario('escalar/scale', (a, b) => a * b)],
  ['punto', 'dot', (ctx, args, line) => {
    needArgs(ctx, 'punto/dot', args, 2, 2, line);
    const a = numList(ctx, 'punto/dot', args[0], line), b = numList(ctx, 'punto/dot', args[1], line);
    if (a.length !== b.length) libErr(ctx, line, 'punto: los vectores tienen largos distintos', 'dot: vectors have different lengths');
    return a.reduce((s, x, i) => s + x * b[i], 0);
  }],
  ['magnitud', 'magnitude', (ctx, args, line) => {
    needArgs(ctx, 'magnitud/magnitude', args, 1, 1, line);
    return Math.sqrt(numList(ctx, 'magnitud/magnitude', args[0], line).reduce((s, x) => s + x * x, 0));
  }],
  ['normalizar', 'normalize', (ctx, args, line) => {
    needArgs(ctx, 'normalizar/normalize', args, 1, 1, line);
    const a = numList(ctx, 'normalizar/normalize', args[0], line);
    const mag = Math.sqrt(a.reduce((s, x) => s + x * x, 0));
    if (mag === 0) libErr(ctx, line, 'no se puede normalizar el vector cero', 'cannot normalize the zero vector');
    return a.map(x => x / mag);
  }],
  ['distancia', 'distance', (ctx, args, line) => {
    needArgs(ctx, 'distancia/distance', args, 2, 2, line);
    const a = numList(ctx, 'distancia/distance', args[0], line), b = numList(ctx, 'distancia/distance', args[1], line);
    if (a.length !== b.length) libErr(ctx, line, 'distancia: los vectores tienen largos distintos', 'distance: vectors have different lengths');
    return Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) * (x - b[i]), 0));
  }]
];
function csvAnalizar(ctx, name, texto, line) {
  if (texto.length > 10000000) libErr(ctx, line, 'csv demasiado grande', 'csv too large');
  const filas = []; let fila = [], celda = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"') { if (texto[i + 1] === '"') { celda += '"'; i++; } else comillas = false; }
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda); celda = ''; filas.push(fila); fila = [];
    } else celda += c;
  }
  if (comillas) libErr(ctx, line, 'csv inválido: comillas sin cerrar', 'invalid csv: unclosed quotes');
  if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
}
function csvCelda(ctx, v) {
  const s = formatValue(ctx, v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const LIB_CSV = [
  ['analizar', 'parse', (ctx, args, line) => {
    needArgs(ctx, 'analizar/parse', args, 1, 1, line);
    return csvAnalizar(ctx, 'analizar/parse', needStr(ctx, 'analizar/parse', args[0], line), line);
  }],
  ['a_mapas', 'to_maps', (ctx, args, line) => {
    needArgs(ctx, 'a_mapas/to_maps', args, 1, 1, line);
    const filas = csvAnalizar(ctx, 'a_mapas/to_maps', needStr(ctx, 'a_mapas/to_maps', args[0], line), line);
    if (!filas.length) return [];
    const enc = filas[0];
    return filas.slice(1).map(reg => {
      const m = new Map();
      enc.forEach((clave, i) => m.set(clave, i < reg.length ? reg[i] : ''));
      return { __brakvoMap: true, m };
    });
  }],
  ['generar', 'generate', (ctx, args, line) => {
    needArgs(ctx, 'generar/generate', args, 1, 1, line);
    return needList(ctx, 'generar/generate', args[0], line)
      .map(fila => needList(ctx, 'generar/generate', fila, line).map(c => csvCelda(ctx, c)).join(',')).join('\n');
  }],
  ['columnas', 'columns', (ctx, args, line) => {
    needArgs(ctx, 'columnas/columns', args, 1, 1, line);
    const filas = csvAnalizar(ctx, 'columnas/columns', needStr(ctx, 'columnas/columns', args[0], line), line);
    return filas.length ? filas[0] : [];
  }],
  ['de_mapas', 'from_maps', (ctx, args, line) => {
    needArgs(ctx, 'de_mapas/from_maps', args, 1, 1, line);
    const lista = needList(ctx, 'de_mapas/from_maps', args[0], line);
    if (!lista.length) return '';
    if (!isMap(lista[0])) libErr(ctx, line, 'de_mapas espera una lista de mapas', 'from_maps expects a list of maps');
    const claves = Array.from(lista[0].m.keys()).sort();
    const filas = [claves.map(c => csvCelda(ctx, c)).join(',')];
    for (const fila of lista) {
      if (!isMap(fila)) libErr(ctx, line, 'de_mapas espera una lista de mapas', 'from_maps expects a list of maps');
      filas.push(claves.map(k => csvCelda(ctx, fila.m.has(k) ? fila.m.get(k) : '')).join(','));
    }
    return filas.join('\n');
  }]
];
/* SHA-256 puro (síncrono, sin dependencias), mismo resultado que Go. */
function sha256Bytes(bytes) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const msg = Array.from(bytes);
  const bitLen = bytes.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  for (let i = 7; i >= 0; i--) msg.push(Math.floor(bitLen / Math.pow(2, i * 8)) % 256);
  const w = new Array(64);
  for (let bloque = 0; bloque < msg.length; bloque += 64) {
    for (let i = 0; i < 16; i++) w[i] = (msg[bloque + i * 4] << 24) | (msg[bloque + i * 4 + 1] << 16) | (msg[bloque + i * 4 + 2] << 8) | msg[bloque + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]) | 0);
  }
  const out = [];
  for (const v of h) for (let i = 3; i >= 0; i--) out.push((v >>> (i * 8)) & 255);
  return out;
}
function textoBytes(s) {
  if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(s));
  const out = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 128) out.push(cp);
    else if (cp < 2048) out.push(192 | (cp >> 6), 128 | (cp & 63));
    else if (cp < 65536) out.push(224 | (cp >> 12), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
    else out.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
  }
  return out;
}
function hexDe(bytes) { return bytes.map(b => b.toString(16).padStart(2, '0')).join(''); }
/* SHA-512 puro con BigInt, mismo resultado que Go. */
function sha512Bytes(bytes) {
  const K = ['428a2f98d728ae22','7137449123ef65cd','b5c0fbcfec4d3b2f','e9b5dba58189dbbc','3956c25bf348b538','59f111f1b605d019','923f82a4af194f9b','ab1c5ed5da6d8118','d807aa98a3030242','12835b0145706fbe','243185be4ee4b28c','550c7dc3d5ffb4e2','72be5d74f27b896f','80deb1fe3b1696b1','9bdc06a725c71235','c19bf174cf692694','e49b69c19ef14ad2','efbe4786384f25e3','0fc19dc68b8cd5b5','240ca1cc77ac9c65','2de92c6f592b0275','4a7484aa6ea6e483','5cb0a9dcbd41fbd4','76f988da831153b5','983e5152ee66dfab','a831c66d2db43210','b00327c898fb213f','bf597fc7beef0ee4','c6e00bf33da88fc2','d5a79147930aa725','06ca6351e003826f','142929670a0e6e70','27b70a8546d22ffc','2e1b21385c26c926','4d2c6dfc5ac42aed','53380d139d95b3df','650a73548baf63de','766a0abb3c77b2a8','81c2c92e47edaee6','92722c851482353b','a2bfe8a14cf10364','a81a664bbc423001','c24b8b70d0f89791','c76c51a30654be30','d192e819d6ef5218','d69906245565a910','f40e35855771202a','106aa07032bbd1b8','19a4c116b8d2d0c8','1e376c085141ab53','2748774cdf8eeb99','34b0bcb5e19b48a8','391c0cb3c5c95a63','4ed8aa4ae3418acb','5b9cca4f7763e373','682e6ff3d6b2b8a3','748f82ee5defb2fc','78a5636f43172f60','84c87814a1f0ab72','8cc702081a6439ec','90befffa23631e28','a4506cebde82bde9','bef9a3f7b2c67915','c67178f2e372532b','ca273eceea26619c','d186b8c721c0c207','eada7dd6cde0eb1e','f57d4f7fee6ed178','06f067aa72176fba','0a637dc5a2c898a6','113f9804bef90dae','1b710b35131c471b','28db77f523047d84','32caab7b40c72493','3c9ebe0a15c9bebc','431d67c49c100d4c','4cc5d4becb3e42b6','597f299cfc657e2a','5fcb6fab3ad6faec','6c44198c4a475817'].map(x => BigInt('0x' + x));
  let h = ['6a09e667f3bcc908','bb67ae8584caa73b','3c6ef372fe94f82b','a54ff53a5f1d36f1','510e527fade682d1','9b05688c2b3e6c1f','1f83d9abfb41bd6b','5be0cd19137e2179'].map(x => BigInt('0x' + x));
  const M = (1n << 64n) - 1n;
  const rotr = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M;
  const msg = Array.from(bytes);
  const bitLen = BigInt(bytes.length) * 8n;
  msg.push(0x80);
  while (msg.length % 128 !== 112) msg.push(0);
  for (let i = 15; i >= 0; i--) msg.push(Number((bitLen >> BigInt(i * 8)) & 255n));
  const w = new Array(80);
  for (let bloque = 0; bloque < msg.length; bloque += 128) {
    for (let i = 0; i < 16; i++) {
      let v = 0n;
      for (let j = 0; j < 8; j++) v = (v << 8n) | BigInt(msg[bloque + i * 8 + j]);
      w[i] = v;
    }
    for (let i = 16; i < 80; i++) {
      const s0 = rotr(w[i - 15], 1) ^ rotr(w[i - 15], 8) ^ (w[i - 15] >> 7n);
      const s1 = rotr(w[i - 2], 19) ^ rotr(w[i - 2], 61) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & M;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 80; i++) {
      const S1 = rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) & M;
      const S0 = rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) & M;
      hh = g; g = f; f = e; e = (d + t1) & M; d = c; c = b; b = a; a = (t1 + t2) & M;
    }
    h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]) & M);
  }
  const out = [];
  for (const v of h) for (let i = 7; i >= 0; i--) out.push(Number((v >> BigInt(i * 8)) & 255n));
  return out;
}
const LIB_HASH = [
  ['sha256', 'sha256', (ctx, args, line) => {
    needArgs(ctx, 'sha256', args, 1, 1, line);
    return hexDe(sha256Bytes(textoBytes(needStr(ctx, 'sha256', args[0], line))));
  }],
  ['sha512', 'sha512', (ctx, args, line) => {
    needArgs(ctx, 'sha512', args, 1, 1, line);
    return hexDe(sha512Bytes(textoBytes(needStr(ctx, 'sha512', args[0], line))));
  }],
  ['hmac_sha256', 'hmac_sha256', (ctx, args, line) => {
    needArgs(ctx, 'hmac_sha256', args, 2, 2, line);
    let clave = textoBytes(needStr(ctx, 'hmac_sha256', args[0], line));
    const texto = textoBytes(needStr(ctx, 'hmac_sha256', args[1], line));
    if (clave.length > 64) clave = sha256Bytes(clave);
    while (clave.length < 64) clave.push(0);
    const interno = sha256Bytes(clave.map(b => b ^ 0x36).concat(texto));
    return hexDe(sha256Bytes(clave.map(b => b ^ 0x5c).concat(interno)));
  }],
  ['base64', 'base64', (ctx, args, line) => {
    needArgs(ctx, 'base64', args, 1, 1, line);
    const bytes = textoBytes(needStr(ctx, 'base64', args[0], line));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  }],
  ['de_base64', 'from_base64', (ctx, args, line) => {
    needArgs(ctx, 'de_base64/from_base64', args, 1, 1, line);
    let bin;
    try { bin = atob(needStr(ctx, 'de_base64/from_base64', args[0], line)); }
    catch (e) { libErr(ctx, line, 'base64 inválido', 'invalid base64'); }
    const bytes = Array.from(bin, c => c.charCodeAt(0));
    return new TextDecoder().decode(new Uint8Array(bytes));
  }],
  ['igual_seguro', 'secure_equal', (ctx, args, line) => {
    needArgs(ctx, 'igual_seguro/secure_equal', args, 2, 2, line);
    const a = needStr(ctx, 'igual_seguro/secure_equal', args[0], line);
    const b = needStr(ctx, 'igual_seguro/secure_equal', args[1], line);
    let dif = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) dif |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return dif === 0;
  }]
];
function zonaOffsetMin(ctx, zona, line) {
  const z = normWord(zona);
  if (z === 'america/puerto_rico' || z === 'puerto rico' || z === 'ast' || z === 'pr') return -240;
  if (z === 'utc' || z === 'gmt' || z === 'z') return 0;
  try {
    const parte = new Intl.DateTimeFormat('en-US', { timeZone: zona, timeZoneName: 'longOffset' })
      .formatToParts(new Date()).find(p => p.type === 'timeZoneName').value;
    const m = parte.match(/GMT([+-])(\d{2}):(\d{2})/);
    if (m) return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
  } catch (e) { /* cae al error claro */ }
  libErr(ctx, line, 'zona horaria desconocida: "' + zona + '" (ej. "America/Puerto_Rico")', 'unknown time zone: "' + zona + '" (e.g. "America/Puerto_Rico")');
}
function isoEnZona(ms, offsetMin) {
  const d = new Date(ms + offsetMin * 60000);
  const pad = (n, l) => String(n).padStart(l || 2, '0');
  const signo = offsetMin < 0 ? '-' : '+';
  const abs = Math.abs(offsetMin);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' +
    pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + '.' +
    pad(d.getUTCMilliseconds(), 3) + signo + pad(Math.floor(abs / 60)) + ':' + pad(abs % 60);
}
const LIB_ZONA = [
  ['en_zona', 'in_zone', (ctx, args, line) => {
    needArgs(ctx, 'en_zona/in_zone', args, 2, 2, line);
    const iso = needStr(ctx, 'en_zona/in_zone', args[0], line);
    const zona = needStr(ctx, 'en_zona/in_zone', args[1], line);
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) libErr(ctx, line, 'fecha/hora ISO inválida: "' + iso + '"', 'invalid ISO date/time: "' + iso + '"');
    return isoEnZona(ms, zonaOffsetMin(ctx, zona, line));
  }],
  ['ahora_en', 'now_in', (ctx, args, line) => {
    needArgs(ctx, 'ahora_en/now_in', args, 1, 1, line);
    return isoEnZona(Date.now(), zonaOffsetMin(ctx, needStr(ctx, 'ahora_en/now_in', args[0], line), line));
  }]
];

/* Librerías escritas en el propio Brakvo (librerias/tanda-02/*.brakvo),
   embebidas tal cual: misma fuente en web, CLI y compilado. Generado por
   librerias/tanda-02/generar-embebido.mjs — no editar a mano. */
// <tanda2-defs>
const TANDA2_DEFS = [
  { es: "graficas-matematicas", en: "math-graphics", alias: ["graficas_matematicas","math_graphics"],
    funciones: [["altura_terreno","terrain_height"],["punto_arbol","tree_point"],["radio_roca","rock_radius"],["punto_tubo","tube_point"],["cuerpo_revolucion","revolution_body"]],
    fuente: "// brakvo:es\n// modulo: graficas-matematicas | math-graphics | funciones: altura_terreno=terrain_height, punto_arbol=tree_point, radio_roca=rock_radius, punto_tubo=tube_point, cuerpo_revolucion=revolution_body\n// Graficas por formula: terreno, arboles, rocas, tubos y cuerpos de revolucion\n// creados desde numeros (semilla y angulos), sin cargar modelos ni texturas.\nusar \"matematicas\"\n\nfuncion _hash(semilla, i) {\n    sea h = absoluto(semilla * 31 + i * 17 + 7)\n    h = (h * 73 + 41) % 1000\n    retorna (h * h + h * 13) % 1000\n}\n\nfuncion _unidad(semilla, i) {\n    retorna _hash(semilla, i) / 1000\n}\n\n// Altura del terreno en (x, z): tres ondas senoidales, la semilla mueve la fase.\nfuncion altura_terreno(semilla, x, z) {\n    retorna matematicas.seno(x * 0.15 + semilla) * 3 + matematicas.coseno(z * 0.15) * 2 + matematicas.seno((x + z) * 0.05)\n}\n\n// Posicion y altura del arbol i de un bosque sembrado: x/z en -50..50, altura 3..8.\nfuncion punto_arbol(semilla, i) {\n    retorna {\n        \"x\": _unidad(semilla, i * 3) * 100 - 50,\n        \"z\": _unidad(semilla, i * 3 + 1) * 100 - 50,\n        \"altura\": 3 + _unidad(semilla, i * 3 + 2) * 5\n    }\n}\n\n// Radio de la roca i: entre 0.5 y 3, siempre el mismo para la misma semilla.\nfuncion radio_roca(semilla, i) {\n    retorna 0.5 + _unidad(semilla, i) * 2.5\n}\n\n// Punto sobre un tubo vertical: angulo en radianes, radio y altura dados.\nfuncion punto_tubo(angulo, radio, altura) {\n    retorna {\n        \"x\": matematicas.coseno(angulo) * radio,\n        \"y\": altura,\n        \"z\": matematicas.seno(angulo) * radio\n    }\n}\n\n// Cuerpo de revolucion (jarron/torre): segmentos+1 puntos que suben de 0 a\n// altura girando una vuelta completa, el radio se estrecha a la mitad arriba.\nfuncion cuerpo_revolucion(radio, altura, segmentos) {\n    sea puntos = []\n    si segmentos <= 0 { retorna puntos }\n    para i en 0..segmentos + 1 {\n        sea fraccion = i / segmentos\n        sea angulo = 2 * matematicas.pi * fraccion\n        sea r = radio * (1 - 0.5 * fraccion)\n        agregar(puntos, punto_tubo(angulo, r, altura * fraccion))\n    }\n    retorna puntos\n}\n\nsea terrain_height = altura_terreno\nsea tree_point = punto_arbol\nsea rock_radius = radio_roca\nsea tube_point = punto_tubo\nsea revolution_body = cuerpo_revolucion\n" },
  { es: "motor-juegos", en: "game-engine", alias: ["motor_juegos","game_engine"],
    funciones: [["crear_entidad","create_entity"],["mover_entidad","move_entity"],["paso_escena","step_scene"],["colisionan","collide"],["plantilla_nivel","level_template"]],
    fuente: "// brakvo:es\n// modulo: motor-juegos | game-engine | funciones: crear_entidad=create_entity, mover_entidad=move_entity, paso_escena=step_scene, colisionan=collide, plantilla_nivel=level_template\n// Motor de juegos minimo: entidades con posicion/velocidad/vida, paso de\n// escena por dt, colision circular y niveles generados desde una semilla.\nusar \"matematicas\"\n\nfuncion _hash(semilla, i) {\n    sea h = absoluto(semilla * 31 + i * 17 + 7)\n    h = (h * 73 + 41) % 1000\n    retorna (h * h + h * 13) % 1000\n}\n\n// Entidad nueva quieta (vx/vy en 0) y activa, lista para paso_escena.\nfuncion crear_entidad(nombre, x, y, vida) {\n    retorna {\n        \"nombre\": nombre,\n        \"x\": x,\n        \"y\": y,\n        \"vx\": 0,\n        \"vy\": 0,\n        \"vida\": vida,\n        \"activa\": verdadero\n    }\n}\n\n// Mueve la entidad dx/dy al instante (sin velocidad) y la retorna.\nfuncion mover_entidad(e, dx, dy) {\n    e[\"x\"] = e[\"x\"] + dx\n    e[\"y\"] = e[\"y\"] + dy\n    retorna e\n}\n\n// Avanza dt segundos: cada entidad activa se mueve segun su vx/vy.\nfuncion paso_escena(entidades, dt) {\n    para e en entidades {\n        si e[\"activa\"] {\n            e[\"x\"] = e[\"x\"] + e[\"vx\"] * dt\n            e[\"y\"] = e[\"y\"] + e[\"vy\"] * dt\n        }\n    }\n    retorna entidades\n}\n\n// Verdadero si la distancia entre a y b no pasa del radio de choque.\nfuncion colisionan(a, b, radio) {\n    sea dx = a[\"x\"] - b[\"x\"]\n    sea dy = a[\"y\"] - b[\"y\"]\n    retorna matematicas.raiz_cuadrada(dx * dx + dy * dy) <= radio\n}\n\n// Plantilla de nivel desde semilla: enemigos 3..7, monedas 10..29,\n// plataformas 5..12 y jefe final si/no, siempre igual para la misma semilla.\nfuncion plantilla_nivel(semilla) {\n    retorna {\n        \"semilla\": semilla,\n        \"enemigos\": 3 + _hash(semilla, 0) % 5,\n        \"monedas\": 10 + _hash(semilla, 1) % 20,\n        \"plataformas\": 5 + _hash(semilla, 2) % 8,\n        \"jefe\": _hash(semilla, 3) % 2 == 0\n    }\n}\n\nsea create_entity = crear_entidad\nsea move_entity = mover_entidad\nsea step_scene = paso_escena\nsea collide = colisionan\nsea level_template = plantilla_nivel\n" },
  { es: "ultra", en: "ultra", alias: [],
    funciones: [["niebla","fog"],["luz_puntual","point_light"],["particula","particle"],["clima","weather"],["sombra_suave","soft_shadow"]],
    fuente: "// brakvo:es\n// modulo: ultra | ultra | funciones: niebla=fog, luz_puntual=point_light, particula=particle, clima=weather, sombra_suave=soft_shadow\n// Efectos visuales ultra por formula: niebla, luz puntual, particulas, clima\n// y sombra suave calculados con numeros, sin shaders ni texturas cargadas.\nusar \"matematicas\"\n\nfuncion _hash(semilla, i) {\n    sea h = absoluto(semilla * 31 + i * 17 + 7)\n    h = (h * 73 + 41) % 1000\n    retorna (h * h + h * 13) % 1000\n}\n\nfuncion _unidad(semilla, i) {\n    retorna _hash(semilla, i) / 1000\n}\n\n// Factor de niebla 0..1: 0 pegado a la camara, se acerca a 1 con la distancia.\nfuncion niebla(distancia, densidad) {\n    sea d = absoluto(distancia) * absoluto(densidad)\n    retorna d / (1 + d)\n}\n\n// Luz de un foco puntual: intensidad que cae con el cuadrado de la distancia.\nfuncion luz_puntual(distancia, intensidad) {\n    sea d = absoluto(distancia)\n    retorna intensidad / (1 + d * d)\n}\n\n// Particula i en el tiempo dado: sube en ciclo de 10, se mece con seno y\n// su vida baja de 1 a 0; x sembrada entre -5 y 5, y entre 0 y 10.\nfuncion particula(semilla, i, tiempo) {\n    sea ciclo = tiempo - matematicas.piso(tiempo / 10) * 10\n    retorna {\n        \"x\": (_unidad(semilla, i) - 0.5) * 10 + matematicas.seno(tiempo + i) * 0.5,\n        \"y\": ciclo,\n        \"vida\": 1 - ciclo / 10\n    }\n}\n\n// Clima del minuto actual segun semilla: viento -10..10, lluvia y niebla\n// 0..1, temperatura 18..32; cambia solo al pasar de minuto.\nfuncion clima(semilla, tiempo) {\n    sea minuto = matematicas.piso(tiempo / 60)\n    retorna {\n        \"viento\": (_unidad(semilla, minuto * 3) - 0.5) * 20,\n        \"lluvia\": _unidad(semilla, minuto * 3 + 1),\n        \"niebla\": _unidad(semilla, minuto * 3 + 2),\n        \"temperatura\": 18 + _unidad(semilla, minuto * 3 + 1) * 14\n    }\n}\n\n// Sombra suave bajo un objeto: radio que crece con altura y luz (0..1) y\n// opacidad que baja con la altura; pegado al suelo es radio 0, opacidad 1.\nfuncion sombra_suave(altura, luz) {\n    sea h = absoluto(altura)\n    retorna {\n        \"radio\": h * (0.5 + absoluto(luz)),\n        \"opacidad\": 1 / (1 + h)\n    }\n}\n\nsea fog = niebla\nsea point_light = luz_puntual\nsea particle = particula\nsea weather = clima\nsea soft_shadow = sombra_suave\n" },
  { es: "fisica", en: "physics", alias: [],
    funciones: [["gravedad_paso","gravity_step"],["cuerpo_paso","body_step"],["rebote","bounce"],["friccion","friction"],["impulso","momentum"]],
    fuente: "// brakvo:es\n// modulo: fisica | physics | funciones: gravedad_paso=gravity_step, cuerpo_paso=body_step, rebote=bounce, friccion=friction, impulso=momentum\n// Fisica de juego por formula: gravedad, paso de un cuerpo con suelo en y=0,\n// rebote elastico, friccion que frena sin cruzar el cero e impulso (masa*vel).\nusar \"matematicas\"\n\nfuncion _limitar_elasticidad(elasticidad) {\n    retorna matematicas.limitar(elasticidad, 0, 1)\n}\n\n// Velocidad vertical tras dt segundos de gravedad (9.8 hacia abajo).\nfuncion gravedad_paso(vy, dt) {\n    retorna vy - 9.8 * dt\n}\n\n// Velocidad tras rebotar: se invierte y se escala por elasticidad 0..1.\nfuncion rebote(v, elasticidad) {\n    retorna -v * _limitar_elasticidad(elasticidad)\n}\n\n// Avanza un cuerpo {x, y, vx, vy} dt segundos: gravedad, movimiento y\n// rebote contra el suelo y=0 con elasticidad 0.5 si lo cruza.\nfuncion cuerpo_paso(c, dt) {\n    c[\"vy\"] = gravedad_paso(c[\"vy\"], dt)\n    c[\"x\"] = c[\"x\"] + c[\"vx\"] * dt\n    c[\"y\"] = c[\"y\"] + c[\"vy\"] * dt\n    si c[\"y\"] < 0 {\n        c[\"y\"] = 0\n        c[\"vy\"] = rebote(c[\"vy\"], 0.5)\n    }\n    retorna c\n}\n\n// Friccion: acerca la velocidad a 0 en coef*dt, nunca cambia de signo.\nfuncion friccion(v, coef, dt) {\n    sea freno = absoluto(coef) * absoluto(dt)\n    si v > 0 { retorna maximo(0, v - freno) }\n    retorna minimo(0, v + freno)\n}\n\n// Impulso o cantidad de movimiento: masa por velocidad.\nfuncion impulso(masa, velocidad) {\n    retorna masa * velocidad\n}\n\nsea gravity_step = gravedad_paso\nsea body_step = cuerpo_paso\nsea bounce = rebote\nsea friction = friccion\nsea momentum = impulso\n" },
  { es: "sonido", en: "sound", alias: [],
    funciones: [["frecuencia_nota","note_frequency"],["envolvente","envelope"],["melodia_semilla","seed_melody"],["ritmo","rhythm"],["efecto","effect"]],
    fuente: "// brakvo:es\n// modulo: sonido | sound | funciones: frecuencia_nota=note_frequency, envolvente=envelope, melodia_semilla=seed_melody, ritmo=rhythm, efecto=effect\n// Sonido por formula: frecuencia de notas MIDI, envolvente ataque/decaimiento,\n// melodias pentatonicas desde semilla, ritmo en bpm y efectos parametrizados.\nusar \"matematicas\"\n\nfuncion _hash(semilla, i) {\n    sea h = absoluto(semilla * 31 + i * 17 + 7)\n    h = (h * 73 + 41) % 1000\n    retorna (h * h + h * 13) % 1000\n}\n\nfuncion _unidad(semilla, i) {\n    retorna _hash(semilla, i) / 1000\n}\n\n// Frecuencia en Hz de una nota MIDI: 69 = La 440, cada 12 notas duplica.\nfuncion frecuencia_nota(midi) {\n    retorna 440 * matematicas.potencia(2, (midi - 69) / 12)\n}\n\n// Envolvente 0..1 en el tiempo t: sube lineal en ataque, baja en decaimiento.\nfuncion envolvente(t, ataque, decaimiento) {\n    si t < 0 { retorna 0 }\n    si ataque > 0 && t < ataque { retorna t / ataque }\n    si decaimiento <= 0 { retorna 0 }\n    retorna maximo(0, 1 - (t - ataque) / decaimiento)\n}\n\n// Melodia de cantidad notas MIDI en escala pentatonica de Do (60..72),\n// siempre la misma para la misma semilla.\nfuncion melodia_semilla(semilla, cantidad) {\n    sea escala = [60, 62, 64, 67, 69, 72]\n    sea notas = []\n    para i en 0..cantidad {\n        agregar(notas, escala[_hash(semilla, i) % 6])\n    }\n    retorna notas\n}\n\n// Segundos en que cae el paso dado (negra = 1 paso) a los bpm indicados.\nfuncion ritmo(bpm, paso) {\n    si bpm <= 0 { retorna 0 }\n    retorna 60 / bpm * paso\n}\n\n// Parametros de un efecto (\"eco\", \"reverb\" o \"distorsion\") con variacion\n// sembrada: retraso en segundos, mezcla 0..1 y ganancia; otro tipo da seco.\nfuncion efecto(semilla, tipo) {\n    si tipo == \"eco\" {\n        retorna {\"tipo\": tipo, \"retraso\": 0.2 + _unidad(semilla, 0) * 0.3, \"mezcla\": 0.2 + _unidad(semilla, 1) * 0.3, \"ganancia\": 0.8}\n    }\n    sino si tipo == \"reverb\" {\n        retorna {\"tipo\": tipo, \"retraso\": 0.05 + _unidad(semilla, 0) * 0.1, \"mezcla\": 0.3 + _unidad(semilla, 1) * 0.4, \"ganancia\": 0.7}\n    }\n    sino si tipo == \"distorsion\" {\n        retorna {\"tipo\": tipo, \"retraso\": 0, \"mezcla\": 0.5 + _unidad(semilla, 1) * 0.5, \"ganancia\": 1 + _unidad(semilla, 0)}\n    }\n    retorna {\"tipo\": tipo, \"retraso\": 0, \"mezcla\": 0, \"ganancia\": 1}\n}\n\nsea note_frequency = frecuencia_nota\nsea envelope = envolvente\nsea seed_melody = melodia_semilla\nsea rhythm = ritmo\nsea effect = efecto\n" },
  { es: "formularios", en: "forms", alias: [],
    funciones: [["campo","field"],["validar_formulario","validate_form"],["es_correo_simple","is_simple_email"],["resumen_errores","error_summary"]],
    fuente: "// brakvo:es\n// modulo: formularios | forms | funciones: campo=field, validar_formulario=validate_form, es_correo_simple=is_simple_email, resumen_errores=error_summary\n// Formularios puros: campos, validación y errores. Sin puentes, solo Brakvo.\n\nfuncion _vacio(valor) {\n    si valor == nulo {\n        retorna verdadero\n    }\n    retorna texto(valor) == \"\"\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) {\n        si t[i] == buscado {\n            retorna i\n        }\n    }\n    retorna 0 - 1\n}\n\nfuncion campo(nombre, etiqueta, requerido) {\n    retorna {\"nombre\": nombre, \"etiqueta\": etiqueta, \"requerido\": requerido}\n}\n\nfuncion es_correo_simple(t) {\n    sea s = texto(t)\n    sea arroba = _posicion(s, \"@\")\n    si arroba <= 0 || arroba >= largo(s) - 1 {\n        retorna falso\n    }\n    si _posicion(s, \" \") >= 0 {\n        retorna falso\n    }\n    sea punto = 0 - 1\n    para i en 0..largo(s) {\n        si s[i] == \"@\" && i != arroba {\n            retorna falso\n        }\n        si s[i] == \".\" && i > arroba {\n            punto = i\n        }\n    }\n    retorna punto > arroba + 1 && punto < largo(s) - 1\n}\n\nfuncion validar_formulario(campos, valores) {\n    sea errores = []\n    para c en campos {\n        sea nombre = c[\"nombre\"]\n        sea presente = nombre en valores && !_vacio(valores[nombre])\n        si c[\"requerido\"] && !presente {\n            agregar(errores, \"Falta: \" + c[\"etiqueta\"])\n        } sino {\n            si presente && nombre == \"correo\" && !es_correo_simple(valores[nombre]) {\n                agregar(errores, \"Correo inválido: \" + c[\"etiqueta\"])\n            }\n        }\n    }\n    retorna errores\n}\n\nfuncion resumen_errores(errores) {\n    si largo(errores) == 0 {\n        retorna \"Sin errores\"\n    }\n    sea r = texto(largo(errores)) + \" error(es): \"\n    para i en 0..largo(errores) {\n        si i > 0 {\n            r = r + \"; \"\n        }\n        r = r + errores[i]\n    }\n    retorna r\n}\n\nsea field = campo\nsea validate_form = validar_formulario\nsea is_simple_email = es_correo_simple\nsea error_summary = resumen_errores\n" },
  { es: "base-datos", en: "database", alias: ["base_datos"],
    funciones: [["tabla_nueva","new_table"],["insertar","insert"],["buscar","search"],["contar","count_rows"],["borrar","delete_rows"]],
    fuente: "// brakvo:es\n// modulo: base-datos | database | funciones: tabla_nueva=new_table, insertar=insert, buscar=search, contar=count_rows, borrar=delete_rows\n// Base de datos en memoria pura: tablas como mapas con lista de filas.\n\nfuncion _coincide(fila, campo, valor) {\n    retorna campo en fila && fila[campo] == valor\n}\n\nfuncion tabla_nueva(nombre) {\n    retorna {\"nombre\": nombre, \"filas\": []}\n}\n\nfuncion insertar(tabla, fila) {\n    sea filas = tabla[\"filas\"]\n    agregar(filas, fila)\n    tabla[\"filas\"] = filas\n    retorna tabla\n}\n\nfuncion buscar(tabla, campo, valor) {\n    sea halladas = []\n    para fila en tabla[\"filas\"] {\n        si _coincide(fila, campo, valor) {\n            agregar(halladas, fila)\n        }\n    }\n    retorna halladas\n}\n\nfuncion contar(tabla) {\n    retorna largo(tabla[\"filas\"])\n}\n\nfuncion borrar(tabla, campo, valor) {\n    sea quedan = []\n    para fila en tabla[\"filas\"] {\n        si !_coincide(fila, campo, valor) {\n            agregar(quedan, fila)\n        }\n    }\n    retorna {\"nombre\": tabla[\"nombre\"], \"filas\": quedan}\n}\n\nsea new_table = tabla_nueva\nsea insert = insertar\nsea search = buscar\nsea count_rows = contar\nsea delete_rows = borrar\n" },
  { es: "mapas-lugares", en: "places", alias: ["mapas_lugares"],
    funciones: [["distancia_km","distance_km"],["rumbo_grados","bearing_degrees"],["cerca","nearby"],["punto_medio","midpoint"]],
    fuente: "// brakvo:es\n// modulo: mapas-lugares | places | funciones: distancia_km=distance_km, rumbo_grados=bearing_degrees, cerca=nearby, punto_medio=midpoint\n// Lugares puros: haversine, rumbo, cercanía yy punto medio. Solo Brakvo.\nusar \"matematicas\"\n\nfuncion _rad(grados) {\n    retorna grados * matematicas.pi / 180\n}\n\nfuncion _arco_tangente(x) {\n    si x < 0 {\n        retorna 0 - _arco_tangente(0 - x)\n    }\n    si x > 1 {\n        retorna matematicas.pi / 2 - _arco_tangente(1 / x)\n    }\n    sea yy = x\n    para i en 0..3 {\n        yy = yy / (1 + matematicas.raiz(1 + yy * yy))\n    }\n    sea termino = yy\n    sea suma = yy\n    sea signo = 0 - 1\n    para n en 1..12 {\n        termino = termino * yy * yy\n        suma = suma + signo * termino / (2 * n + 1)\n        signo = 0 - signo\n    }\n    retorna suma * 8\n}\n\nfuncion _arco_tangente2(yy, x) {\n    si x > 0 {\n        retorna _arco_tangente(yy / x)\n    }\n    si x < 0 && yy >= 0 {\n        retorna _arco_tangente(yy / x) + matematicas.pi\n    }\n    si x < 0 {\n        retorna _arco_tangente(yy / x) - matematicas.pi\n    }\n    si yy > 0 {\n        retorna matematicas.pi / 2\n    }\n    si yy < 0 {\n        retorna 0 - matematicas.pi / 2\n    }\n    retorna 0\n}\n\nfuncion _arco_seno(x) {\n    sea v = minimo(1, maximo(0 - 1, x))\n    si v == 1 {\n        retorna matematicas.pi / 2\n    }\n    si v == 0 - 1 {\n        retorna 0 - matematicas.pi / 2\n    }\n    retorna _arco_tangente(v / matematicas.raiz(1 - v * v))\n}\n\nfuncion distancia_km(lat1, lon1, lat2, lon2) {\n    sea dlat = _rad(lat2 - lat1)\n    sea dlon = _rad(lon2 - lon1)\n    sea a = matematicas.seno(dlat / 2) * matematicas.seno(dlat / 2)\n        + matematicas.coseno(_rad(lat1)) * matematicas.coseno(_rad(lat2))\n        * matematicas.seno(dlon / 2) * matematicas.seno(dlon / 2)\n    retorna 6371 * 2 * _arco_seno(matematicas.raiz(a))\n}\n\nfuncion rumbo_grados(lat1, lon1, lat2, lon2) {\n    sea dlon = _rad(lon2 - lon1)\n    sea yy = matematicas.seno(dlon) * matematicas.coseno(_rad(lat2))\n    sea x = matematicas.coseno(_rad(lat1)) * matematicas.seno(_rad(lat2))\n        - matematicas.seno(_rad(lat1)) * matematicas.coseno(_rad(lat2)) * matematicas.coseno(dlon)\n    sea grados = _arco_tangente2(yy, x) * 180 / matematicas.pi\n    mientras grados < 0 {\n        grados = grados + 360\n    }\n    mientras grados >= 360 {\n        grados = grados - 360\n    }\n    retorna grados\n}\n\nfuncion cerca(lugares, lat, lon, radio) {\n    sea dentro = []\n    para lugar en lugares {\n        si distancia_km(lat, lon, lugar[\"lat\"], lugar[\"lon\"]) <= radio {\n            agregar(dentro, lugar)\n        }\n    }\n    retorna dentro\n}\n\nfuncion punto_medio(lat1, lon1, lat2, lon2) {\n    retorna {\"lat\": (lat1 + lat2) / 2, \"lon\": (lon1 + lon2) / 2}\n}\n\nsea distance_km = distancia_km\nsea bearing_degrees = rumbo_grados\nsea nearby = cerca\nsea midpoint = punto_medio\n" },
  { es: "nube-funciones", en: "cloud-functions", alias: ["nube_funciones","cloud_functions"],
    funciones: [["ruta","route"],["despachar","dispatch"],["reintento_espera","retry_wait"],["limite_ok","limit_ok"]],
    fuente: "// brakvo:es\n// modulo: nube-funciones | cloud-functions | funciones: ruta=route, despachar=dispatch, reintento_espera=retry_wait, limite_ok=limit_ok\n// Funciones nube puras: rutas con :parámetro y *, reintentos y límites.\n\nfuncion _partes(t) {\n    sea partes = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"/\" {\n            si largo(actual) > 0 {\n                agregar(partes, actual)\n            }\n            actual = \"\"\n        } sino {\n            actual = actual + t[i]\n        }\n    }\n    si largo(actual) > 0 {\n        agregar(partes, actual)\n    }\n    retorna partes\n}\n\nfuncion _coincide_patron(patron, camino) {\n    sea p = _partes(patron)\n    sea c = _partes(camino)\n    para i en 0..largo(p) {\n        si p[i] == \"*\" {\n            retorna verdadero\n        }\n        si i >= largo(c) {\n            retorna falso\n        }\n        si largo(p[i]) > 0 && p[i][0] == \":\" {\n            si largo(c[i]) == 0 {\n                retorna falso\n            }\n        } sino {\n            si p[i] != c[i] {\n                retorna falso\n            }\n        }\n    }\n    retorna largo(p) == largo(c)\n}\n\nfuncion ruta(metodo, patron) {\n    retorna {\"metodo\": metodo, \"patron\": patron, \"nombre\": patron}\n}\n\nfuncion despachar(rutas, metodo, camino) {\n    para r en rutas {\n        si r[\"metodo\"] == metodo && _coincide_patron(r[\"patron\"], camino) {\n            retorna r[\"nombre\"]\n        }\n    }\n    retorna nulo\n}\n\nfuncion reintento_espera(intento) {\n    sea espera = 1\n    sea n = maximo(0, intento)\n    para i en 0..n {\n        espera = espera * 2\n    }\n    retorna minimo(60, espera)\n}\n\nfuncion limite_ok(usadas, limite) {\n    retorna usadas < limite\n}\n\nsea route = ruta\nsea dispatch = despachar\nsea retry_wait = reintento_espera\nsea limit_ok = limite_ok\n" },
  { es: "malla-continua", en: "continuous-mesh", alias: ["malla_continua","continuous_mesh"],
    funciones: [["huesos","bones"],["posicion_hueso","bone_position"],["peso_piel","skin_weight"],["pose","pose"]],
    fuente: "// brakvo:es\n// modulo: malla-continua | continuous-mesh | funciones: huesos=bones, posicion_hueso=bone_position, peso_piel=skin_weight, pose=pose\n// Malla continua pura: 17 huesos, posición por fórmula y peso de piel.\nusar \"matematicas\"\n\nfuncion _indice(nombre) {\n    sea lista = huesos()\n    para i en 0..largo(lista) {\n        si lista[i] == nombre {\n            retorna i\n        }\n    }\n    retorna 0 - 1\n}\n\nfuncion huesos() {\n    retorna [\"cadera\", \"columna\", \"pecho\", \"cuello\", \"cabeza\",\n        \"hombro_izq\", \"codo_izq\", \"muneca_izq\",\n        \"hombro_der\", \"codo_der\", \"muneca_der\",\n        \"rodilla_izq\", \"tobillo_izq\", \"pie_izq\",\n        \"rodilla_der\", \"tobillo_der\", \"pie_der\"]\n}\n\nfuncion posicion_hueso(nombre, tiempo) {\n    sea i = _indice(nombre)\n    si i < 0 {\n        retorna nulo\n    }\n    sea fase = tiempo + i * 0.37\n    retorna {\n        \"x\": matematicas.seno(fase) * (0.1 + i * 0.01),\n        \"y\": i * 0.09 + matematicas.coseno(fase) * 0.02,\n        \"z\": matematicas.coseno(fase * 0.5) * 0.05\n    }\n}\n\nfuncion peso_piel(distancia) {\n    sea d = maximo(0, distancia)\n    retorna 1 / (1 + d * d)\n}\n\nfuncion pose(tiempo) {\n    sea p = {}\n    para nombre en huesos() {\n        p[nombre] = posicion_hueso(nombre, tiempo)\n    }\n    retorna p\n}\n\nsea bones = huesos\nsea bone_position = posicion_hueso\nsea skin_weight = peso_piel\nsea pose = pose\n" },
  { es: "animacion-huesos", en: "bone-animation", alias: ["animacion_huesos","bone_animation"],
    funciones: [["pose_caminar","walk_pose"],["pose_apuntar","aim_pose"],["respiracion","breathing"],["mezclar_poses","blend_poses"]],
    fuente: "// brakvo:es\n// modulo: animacion-huesos | bone-animation | funciones: pose_caminar=walk_pose, pose_apuntar=aim_pose, respiracion=breathing, mezclar_poses=blend_poses\n// Poses deterministas por fórmula: un tiempo crea la pose, sin cargar animaciones.\n// Ángulos en radianes. Cada pose es un mapa hueso -> ángulo (cadera = altura).\nusar \"matematicas\"\n\nfuncion _limitar(valor, minimo_v, maximo_v) {\n    retorna minimo(maximo(valor, minimo_v), maximo_v)\n}\n\nfuncion _mezclar(a, b, peso) {\n    retorna a + (b - a) * peso\n}\n\n// Ciclo de caminar: piernas y brazos opuestos, rodillas que doblan al avanzar.\nfuncion pose_caminar(tiempo, fase) {\n    sea a = tiempo * 6.0 + fase\n    sea pi = matematicas.pi\n    retorna {\n        \"cadera\": absoluto(matematicas.seno(a)) * 0.05,\n        \"pierna_izq\": matematicas.seno(a) * 0.6,\n        \"pierna_der\": matematicas.seno(a + pi) * 0.6,\n        \"rodilla_izq\": maximo(0, matematicas.seno(a - pi / 2)) * 0.8,\n        \"rodilla_der\": maximo(0, matematicas.seno(a + pi / 2)) * 0.8,\n        \"brazo_izq\": matematicas.seno(a + pi) * 0.45,\n        \"brazo_der\": matematicas.seno(a) * 0.45,\n        \"inclinacion\": 0.08 + matematicas.seno(a * 2) * 0.02\n    }\n}\n\n// Apuntar con el brazo hacia un ángulo; cabeza y torso siguen una parte.\nfuncion pose_apuntar(angulo) {\n    sea a = _limitar(angulo, -matematicas.pi / 2, matematicas.pi / 2)\n    retorna {\n        \"hombro\": a,\n        \"codo\": 0.15,\n        \"muneca\": -a * 0.2,\n        \"cabeza\": a * 0.6,\n        \"torso\": a * 0.25,\n        \"brazo_libre\": -0.2,\n        \"cadera\": 0\n    }\n}\n\n// Respiración en reposo: pecho y hombros suben y bajan suave.\nfuncion respiracion(tiempo) {\n    sea a = tiempo * 1.6\n    retorna {\n        \"pecho\": matematicas.seno(a) * 0.03,\n        \"hombros\": matematicas.seno(a - 0.4) * 0.02,\n        \"cabeza\": matematicas.seno(a) * 0.01,\n        \"cadera\": 0\n    }\n}\n\n// Mezcla dos poses hueso a hueso; peso 0 = a, peso 1 = b.\nfuncion mezclar_poses(a, b, peso) {\n    sea p = _limitar(peso, 0, 1)\n    sea resultado = {}\n    para hueso en claves(a) {\n        si hueso en b {\n            resultado[hueso] = _mezclar(a[hueso], b[hueso], p)\n        } sino {\n            resultado[hueso] = a[hueso]\n        }\n    }\n    para hueso en claves(b) {\n        si !(hueso en a) {\n            resultado[hueso] = b[hueso]\n        }\n    }\n    retorna resultado\n}\n\nsea walk_pose = pose_caminar\nsea aim_pose = pose_apuntar\nsea breathing = respiracion\nsea blend_poses = mezclar_poses\n" },
  { es: "ik", en: "inverse-kinematics", alias: ["inverse_kinematics"],
    funciones: [["angulo_codo","elbow_angle"],["angulo_hombro","shoulder_angle"],["resolver_dos_huesos","solve_two_bones"],["alcance","reach"],["limitar_objetivo","clamp_target"]],
    fuente: "// brakvo:es\n// modulo: ik | inverse-kinematics | funciones: angulo_codo=elbow_angle, angulo_hombro=shoulder_angle, resolver_dos_huesos=solve_two_bones, alcance=reach, limitar_objetivo=clamp_target\n// Cinemática inversa de dos huesos por ley de cosenos. Determinista, sin puentes.\n// matematicas no trae arco-coseno: _arco_coseno lo aproxima por bisección con coseno.\nusar \"matematicas\"\n\nfuncion _limitar(valor, minimo_v, maximo_v) {\n    retorna minimo(maximo(valor, minimo_v), maximo_v)\n}\n\n// Arco-coseno propio: bisección sobre coseno (decreciente en 0..pi), 40 pasos.\nfuncion _arco_coseno(x) {\n    sea v = _limitar(x, -1, 1)\n    sea bajo = 0\n    sea alto = matematicas.pi\n    para i en 0..40 {\n        sea medio = (bajo + alto) / 2\n        si matematicas.coseno(medio) > v {\n            bajo = medio\n        } sino {\n            alto = medio\n        }\n    }\n    retorna (bajo + alto) / 2\n}\n\nfuncion _distancia_segura(l1, l2, distancia) {\n    retorna _limitar(distancia, absoluto(l1 - l2), l1 + l2)\n}\n\n// Ángulo interior del codo: pi = brazo recto, 0 = totalmente doblado.\nfuncion angulo_codo(l1, l2, distancia) {\n    si l1 <= 0 || l2 <= 0 {\n        retorna 0\n    }\n    sea d = _distancia_segura(l1, l2, distancia)\n    sea coseno_c = (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)\n    retorna _arco_coseno(coseno_c)\n}\n\n// Ángulo entre el primer hueso y la línea hacia el objetivo.\nfuncion angulo_hombro(l1, l2, distancia) {\n    si l1 <= 0 || distancia <= 0 {\n        retorna 0\n    }\n    sea d = _distancia_segura(l1, l2, distancia)\n    sea coseno_a = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)\n    retorna _arco_coseno(coseno_a)\n}\n\n// ¿El objetivo cae dentro del anillo que los dos huesos alcanzan?\nfuncion alcance(l1, l2, distancia) {\n    retorna distancia <= l1 + l2 && distancia >= absoluto(l1 - l2)\n}\n\n// Acerca el objetivo al alcance máximo/mínimo sin cambiar su dirección.\nfuncion limitar_objetivo(x, y, l1, l2) {\n    sea d = matematicas.raiz(x * x + y * y)\n    si d == 0 {\n        retorna {\"x\": (l1 + l2) / 2, \"y\": 0}\n    }\n    sea destino = _limitar(d, absoluto(l1 - l2) * 1.001, (l1 + l2) * 0.999)\n    sea escala = destino / d\n    retorna {\"x\": x * escala, \"y\": y * escala}\n}\n\n// Resuelve codo y mano para llegar a (x, y) desde el hombro en (0, 0).\n// El codo queda del lado izquierdo de la dirección (convención fija).\nfuncion resolver_dos_huesos(x, y, l1, l2) {\n    sea d_original = matematicas.raiz(x * x + y * y)\n    sea objetivo = limitar_objetivo(x, y, l1, l2)\n    sea d = matematicas.raiz(objetivo[\"x\"] * objetivo[\"x\"] + objetivo[\"y\"] * objetivo[\"y\"])\n    sea direccion = _arco_coseno(objetivo[\"x\"] / d)\n    si objetivo[\"y\"] < 0 {\n        direccion = -direccion\n    }\n    sea giro = direccion + angulo_hombro(l1, l2, d)\n    retorna {\n        \"codo\": {\"x\": l1 * matematicas.coseno(giro), \"y\": l1 * matematicas.seno(giro)},\n        \"mano\": objetivo,\n        \"angulo_codo\": angulo_codo(l1, l2, d),\n        \"alcanzable\": alcance(l1, l2, d_original)\n    }\n}\n\nsea elbow_angle = angulo_codo\nsea shoulder_angle = angulo_hombro\nsea solve_two_bones = resolver_dos_huesos\nsea reach = alcance\nsea clamp_target = limitar_objetivo\n" },
  { es: "cara-viva", en: "living-face", alias: ["cara_viva","living_face"],
    funciones: [["parpadeo","blink"],["mirada","gaze"],["sonrisa","smile"],["cejas","eyebrows"]],
    fuente: "// brakvo:es\n// modulo: cara-viva | living-face | funciones: parpadeo=blink, mirada=gaze, sonrisa=smile, cejas=eyebrows\n// Cara viva determinista: tiempo + semilla crean parpadeo, mirada y gesto.\n// La misma semilla siempre da la misma cara; otra semilla, otra personalidad.\nusar \"matematicas\"\n\nfuncion _limitar(valor, minimo_v, maximo_v) {\n    retorna minimo(maximo(valor, minimo_v), maximo_v)\n}\n\nfuncion _modulo(a, b) {\n    retorna a - b * matematicas.piso(a / b)\n}\n\n// Pseudo-azar determinista 0..1 desde semilla y paso (fórmula, no reloj).\nfuncion _azar(semilla, paso) {\n    sea x = matematicas.seno(semilla * 127.1 + paso * 311.7) * 43758.5453\n    retorna x - matematicas.piso(x)\n}\n\n// Parpadeo cada 2.4 a 4.8 s según semilla; cierra y abre en 0.12 s.\nfuncion parpadeo(tiempo, semilla) {\n    sea periodo = 2.4 + _azar(semilla, 1) * 2.4\n    sea fase = _modulo(tiempo, periodo)\n    si fase < 0.12 {\n        sea cierre = matematicas.seno(fase / 0.12 * matematicas.pi)\n        retorna {\"apertura\": 1 - cierre, \"cerrado\": cierre > 0.8}\n    }\n    retorna {\"apertura\": 1, \"cerrado\": falso}\n}\n\n// Mirada que salta a un punto nuevo cada 1.7 s y viaja suave hasta él.\nfuncion mirada(tiempo, semilla) {\n    sea paso = matematicas.piso(tiempo / 1.7)\n    sea f = _modulo(tiempo, 1.7) / 1.7\n    sea suave = f * f * (3 - 2 * f)\n    sea x1 = _azar(semilla, paso * 2) * 2 - 1\n    sea x2 = _azar(semilla, paso * 2 + 2) * 2 - 1\n    sea y1 = _azar(semilla, paso * 2 + 1) * 2 - 1\n    sea y2 = _azar(semilla, paso * 2 + 3) * 2 - 1\n    retorna {\n        \"x\": (x1 + (x2 - x1) * suave) * 0.8,\n        \"y\": (y1 + (y2 - y1) * suave) * 0.5\n    }\n}\n\n// Sonrisa que respira: curvatura de boca y mejillas, siempre positiva.\nfuncion sonrisa(tiempo) {\n    retorna {\n        \"curvatura\": _limitar(0.55 + matematicas.seno(tiempo * 0.9) * 0.15, 0, 1),\n        \"mejillas\": _limitar(0.4 + matematicas.seno(tiempo * 0.9 - 0.5) * 0.1, 0, 1)\n    }\n}\n\n// Cejas por emoción: altura e inclinación (-1..1). Desconocida = neutro.\nfuncion cejas(emocion) {\n    si emocion == \"enojo\" {\n        retorna {\"altura\": -0.3, \"inclinacion\": -0.6}\n    }\n    si emocion == \"tristeza\" {\n        retorna {\"altura\": 0.2, \"inclinacion\": 0.5}\n    }\n    si emocion == \"sorpresa\" {\n        retorna {\"altura\": 0.8, \"inclinacion\": 0.1}\n    }\n    si emocion == \"alegria\" {\n        retorna {\"altura\": 0.3, \"inclinacion\": 0.05}\n    }\n    retorna {\"altura\": 0, \"inclinacion\": 0}\n}\n\nsea blink = parpadeo\nsea gaze = mirada\nsea smile = sonrisa\nsea eyebrows = cejas\n" },
  { es: "fisica-secundaria", en: "secondary-physics", alias: ["fisica_secundaria","secondary_physics"],
    funciones: [["resorte_paso","spring_step"],["pelo_paso","hair_step"],["rebote_ropa","cloth_bounce"],["cadena_paso","chain_step"]],
    fuente: "// brakvo:es\n// modulo: fisica-secundaria | secondary-physics | funciones: resorte_paso=spring_step, pelo_paso=hair_step, rebote_ropa=cloth_bounce, cadena_paso=chain_step\n// Física secundaria determinista: resortes, pelo y ropa que siguen al cuerpo.\n// Cada paso devuelve estado nuevo; el estado que entra no se muta.\nusar \"matematicas\"\n\nfuncion _limitar(valor, minimo_v, maximo_v) {\n    retorna minimo(maximo(valor, minimo_v), maximo_v)\n}\n\nfuncion _dt_seguro(dt) {\n    retorna _limitar(dt, 0, 0.05)\n}\n\n// Un paso de resorte amortiguado hacia el objetivo (semi-implícito).\n// estado: {\"posicion\": n, \"velocidad\": n}; rigidez mayor = sigue más duro.\nfuncion resorte_paso(estado, objetivo, rigidez, dt) {\n    sea paso = _dt_seguro(dt)\n    sea amortiguacion = 2 * matematicas.raiz(maximo(rigidez, 0)) * 0.7\n    sea fuerza = (objetivo - estado[\"posicion\"]) * rigidez - estado[\"velocidad\"] * amortiguacion\n    sea velocidad = estado[\"velocidad\"] + fuerza * paso\n    retorna {\"posicion\": estado[\"posicion\"] + velocidad * paso, \"velocidad\": velocidad}\n}\n\n// Pelo como cadena de puntos {\"x\",\"y\"}: raíz fija, el resto cuelga y el\n// viento lo empuja más mientras más lejos de la raíz.\nfuncion pelo_paso(puntos, viento, dt) {\n    si largo(puntos) == 0 {\n        retorna []\n    }\n    sea paso = _dt_seguro(dt)\n    sea tiron = minimo(1, paso * 8)\n    sea resultado = [puntos[0]]\n    para i en 1..largo(puntos) {\n        sea previo = resultado[i - 1]\n        sea p = puntos[i]\n        sea meta_x = previo[\"x\"] + viento * 0.05 * i\n        sea meta_y = previo[\"y\"] + 0.25\n        agregar(resultado, {\n            \"x\": p[\"x\"] + (meta_x - p[\"x\"]) * tiron,\n            \"y\": p[\"y\"] + (meta_y - p[\"y\"]) * tiron\n        })\n    }\n    retorna resultado\n}\n\n// Rebote de ropa: cuánto se desplaza y cuánta velocidad le queda tras dt.\nfuncion rebote_ropa(velocidad, dt) {\n    sea paso = _dt_seguro(dt)\n    sea factor = maximo(0, 1 - paso * 4)\n    retorna {\n        \"velocidad\": velocidad * factor,\n        \"desplazamiento\": velocidad * paso,\n        \"rebote\": absoluto(velocidad) * paso * 0.5\n    }\n}\n\n// Cadena 2D que persigue un objetivo: cada punto resortea hacia el anterior.\n// puntos: [{\"x\",\"y\",\"vx\",\"vy\"}] (vx/vy opcionales, arrancan en 0).\nfuncion cadena_paso(puntos, objetivo, rigidez, dt) {\n    sea paso = _dt_seguro(dt)\n    sea amortiguacion = 2 * matematicas.raiz(maximo(rigidez, 0)) * 0.7\n    sea resultado = []\n    sea previo = objetivo\n    para p en puntos {\n        sea vx = 0\n        sea vy = 0\n        si \"vx\" en p {\n            vx = p[\"vx\"]\n        }\n        si \"vy\" en p {\n            vy = p[\"vy\"]\n        }\n        vx = vx + ((previo[\"x\"] - p[\"x\"]) * rigidez - vx * amortiguacion) * paso\n        vy = vy + ((previo[\"y\"] - p[\"y\"]) * rigidez - vy * amortiguacion) * paso\n        sea nuevo = {\"x\": p[\"x\"] + vx * paso, \"y\": p[\"y\"] + vy * paso, \"vx\": vx, \"vy\": vy}\n        agregar(resultado, nuevo)\n        previo = nuevo\n    }\n    retorna resultado\n}\n\nsea spring_step = resorte_paso\nsea hair_step = pelo_paso\nsea cloth_bounce = rebote_ropa\nsea chain_step = cadena_paso\n" },
  { es: "exportar", en: "export", alias: [],
    funciones: [["manifiesto","manifest"],["pagina_autonoma","standalone_page"],["plan_apk","apk_plan"],["nombre_archivo","file_name"]],
    fuente: "// brakvo:es\n// modulo: exportar | export | funciones: manifiesto=manifest, pagina_autonoma=standalone_page, plan_apk=apk_plan, nombre_archivo=file_name\n// Exportar determinista: manifiesto, página HTML autónoma, plan APK y nombres\n// de archivo limpios. Solo texto y mapas; nada se escribe ni se sube aquí.\n\nfuncion _minuscula(caracter) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    para i en 0..26 {\n        si caracter == mayusculas[i] {\n            retorna minusculas[i]\n        }\n    }\n    retorna caracter\n}\n\n// Deja solo a-z, 0-9 y guiones: \"Mi Juego!\" -> \"mi-juego\".\nfuncion _limpiar(nombre) {\n    sea resultado = \"\"\n    para i en 0..largo(nombre) {\n        sea c = _minuscula(nombre[i])\n        si (c >= \"a\" && c <= \"z\") || (c >= \"0\" && c <= \"9\") {\n            resultado = resultado + c\n        } sino si c == \" \" || c == \"_\" || c == \"-\" {\n            si largo(resultado) > 0 && resultado[largo(resultado) - 1] != \"-\" {\n                resultado = resultado + \"-\"\n            }\n        }\n    }\n    mientras largo(resultado) > 0 && resultado[largo(resultado) - 1] == \"-\" {\n        resultado = resultado[0..largo(resultado) - 1]\n    }\n    retorna resultado\n}\n\nfuncion _escapar_html(texto_crudo) {\n    sea resultado = \"\"\n    para i en 0..largo(texto_crudo) {\n        sea c = texto_crudo[i]\n        si c == \"<\" {\n            resultado = resultado + \"&lt;\"\n        } sino si c == \">\" {\n            resultado = resultado + \"&gt;\"\n        } sino si c == \"&\" {\n            resultado = resultado + \"&amp;\"\n        } sino si c == \"\\\"\" {\n            resultado = resultado + \"&quot;\"\n        } sino {\n            resultado = resultado + c\n        }\n    }\n    retorna resultado\n}\n\nfuncion _contiene(texto_crudo, buscado) {\n    si largo(buscado) == 0 {\n        retorna verdadero\n    }\n    para i en 0..(largo(texto_crudo) - largo(buscado) + 1) {\n        si texto_crudo[i..i + largo(buscado)] == buscado {\n            retorna verdadero\n        }\n    }\n    retorna falso\n}\n\n// Nombre de archivo seguro: nombre limpio + extensión limpia (con o sin punto).\nfuncion nombre_archivo(nombre, extension) {\n    sea base = _limpiar(nombre)\n    si largo(base) == 0 {\n        base = \"brakvo\"\n    }\n    sea ext = extension\n    si largo(ext) > 0 && ext[0] == \".\" {\n        ext = ext[1..largo(ext)]\n    }\n    ext = _limpiar(ext)\n    si largo(ext) == 0 {\n        ext = \"brakvo\"\n    }\n    retorna base + \".\" + ext\n}\n\n// Manifiesto del producto exportado, listo para guardar como datos.\nfuncion manifiesto(nombre, version) {\n    retorna {\n        \"nombre\": nombre,\n        \"version\": version,\n        \"plataforma\": \"brakvo\",\n        \"archivo\": nombre_archivo(nombre, \"brakvo\"),\n        \"autonomo\": verdadero\n    }\n}\n\n// Página HTML autónoma con el código visible y escapado (sin ejecutar nada).\nfuncion pagina_autonoma(titulo, codigo) {\n    retorna \"<!DOCTYPE html>\\n<html lang=\\\"es\\\">\\n<head>\\n<meta charset=\\\"utf-8\\\">\\n<title>\" + _escapar_html(titulo) + \"</title>\\n</head>\\n<body>\\n<h1>\" + _escapar_html(titulo) + \"</h1>\\n<pre>\" + _escapar_html(codigo) + \"</pre>\\n</body>\\n</html>\\n\"\n}\n\n// Plan de APK: datos y pasos; compilar/firmar lo hace la herramienta Brakvo.\nfuncion plan_apk(nombre, paquete) {\n    retorna {\n        \"nombre\": nombre,\n        \"paquete\": paquete,\n        \"archivo\": nombre_archivo(nombre, \"apk\"),\n        \"version\": \"1.0\",\n        \"pasos\": [\"compilar\", \"firmar\", \"instalar\"]\n    }\n}\n\nsea manifest = manifiesto\nsea standalone_page = pagina_autonoma\nsea apk_plan = plan_apk\nsea file_name = nombre_archivo\n" },
  { es: "conjuntos", en: "sets", alias: [],
    funciones: [["union","union"],["interseccion","intersection"],["diferencia","difference"],["es_subconjunto","is_subset"],["contiene_todos","contains_all"]],
    fuente: "// brakvo:es\n// modulo: conjuntos | sets | funciones: union=union,interseccion=intersection,diferencia=difference,es_subconjunto=is_subset,contiene_todos=contains_all\n// Conjuntos como listas sin duplicados.\n\nfuncion _contiene(lista, valor) {\n    para i en 0..largo(lista) {\n        si lista[i] == valor { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion _sin_duplicados(lista) {\n    sea salida = []\n    para i en 0..largo(lista) {\n        si !_contiene(salida, lista[i]) { agregar(salida, lista[i]) }\n    }\n    retorna salida\n}\n\nfuncion union(a, b) {\n    retorna _sin_duplicados(a + b)\n}\n\nfuncion interseccion(a, b) {\n    sea salida = []\n    para i en 0..largo(a) {\n        si _contiene(b, a[i]) && !_contiene(salida, a[i]) { agregar(salida, a[i]) }\n    }\n    retorna salida\n}\n\nfuncion diferencia(a, b) {\n    sea salida = []\n    para i en 0..largo(a) {\n        si !_contiene(b, a[i]) && !_contiene(salida, a[i]) { agregar(salida, a[i]) }\n    }\n    retorna salida\n}\n\nfuncion es_subconjunto(a, b) {\n    para i en 0..largo(a) {\n        si !_contiene(b, a[i]) { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion contiene_todos(a, b) {\n    retorna es_subconjunto(b, a)\n}\n\nsea intersection = interseccion\nsea difference = diferencia\nsea is_subset = es_subconjunto\nsea contains_all = contiene_todos\n" },
  { es: "colas", en: "queues", alias: [],
    funciones: [["cola_nueva","new_queue"],["encolar","enqueue"],["desencolar","dequeue"],["frente","front"],["tamano","size"]],
    fuente: "// brakvo:es\n// modulo: colas | queues | funciones: cola_nueva=new_queue,encolar=enqueue,desencolar=dequeue,frente=front,tamano=size\n// Cola como lista: el frente es el indice 0. Cada operacion devuelve cola nueva.\n\nfuncion _copia(cola) {\n    retorna cola + []\n}\n\nfuncion cola_nueva() {\n    retorna []\n}\n\nfuncion encolar(cola, valor) {\n    sea nueva = _copia(cola)\n    agregar(nueva, valor)\n    retorna nueva\n}\n\nfuncion desencolar(cola) {\n    si largo(cola) == 0 { retorna {\"valor\": nulo, \"cola\": []} }\n    retorna {\"valor\": cola[0], \"cola\": cola[1..largo(cola)]}\n}\n\nfuncion frente(cola) {\n    si largo(cola) == 0 { retorna nulo }\n    retorna cola[0]\n}\n\nfuncion tamano(cola) {\n    retorna largo(cola)\n}\n\nsea new_queue = cola_nueva\nsea enqueue = encolar\nsea dequeue = desencolar\nsea front = frente\nsea size = tamano\n" },
  { es: "pilas", en: "stacks", alias: [],
    funciones: [["pila_nueva","new_stack"],["apilar","push"],["desapilar","pop"],["cima","top"],["vacia","is_empty"]],
    fuente: "// brakvo:es\n// modulo: pilas | stacks | funciones: pila_nueva=new_stack,apilar=push,desapilar=pop,cima=top,vacia=is_empty\n// Pila como lista: la cima es el ultimo elemento. Cada operacion devuelve pila nueva.\n\nfuncion _copia(pila) {\n    retorna pila + []\n}\n\nfuncion pila_nueva() {\n    retorna []\n}\n\nfuncion apilar(pila, valor) {\n    sea nueva = _copia(pila)\n    agregar(nueva, valor)\n    retorna nueva\n}\n\nfuncion desapilar(pila) {\n    si largo(pila) == 0 { retorna {\"valor\": nulo, \"pila\": []} }\n    retorna {\"valor\": pila[largo(pila) - 1], \"pila\": pila[0..largo(pila) - 1]}\n}\n\nfuncion cima(pila) {\n    si largo(pila) == 0 { retorna nulo }\n    retorna pila[largo(pila) - 1]\n}\n\nfuncion vacia(pila) {\n    retorna largo(pila) == 0\n}\n\nsea new_stack = pila_nueva\nsea push = apilar\nsea pop = desapilar\nsea top = cima\nsea is_empty = vacia\n" },
  { es: "grafos", en: "graphs", alias: [],
    funciones: [["grafo_nuevo","new_graph"],["agregar_arista","add_edge"],["vecinos","neighbors"],["ruta_corta","shortest_path"],["grado","degree"]],
    fuente: "// brakvo:es\n// modulo: grafos | graphs | funciones: grafo_nuevo=new_graph,agregar_arista=add_edge,vecinos=neighbors,ruta_corta=shortest_path,grado=degree\n// Grafo no dirigido como mapa: clave texto(nodo) -> lista de vecinos.\n\nfuncion _clave(nodo) {\n    retorna texto(nodo)\n}\n\nfuncion _contiene(lista, valor) {\n    para i en 0..largo(lista) {\n        si lista[i] == valor { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion _asegurar(grafo, nodo) {\n    si !(_clave(nodo) en grafo) { grafo[_clave(nodo)] = [] }\n}\n\nfuncion _enlazar(grafo, desde, hasta) {\n    _asegurar(grafo, desde)\n    sea lista = grafo[_clave(desde)]\n    si !_contiene(lista, hasta) {\n        agregar(lista, hasta)\n        grafo[_clave(desde)] = lista\n    }\n}\n\nfuncion grafo_nuevo() {\n    retorna {}\n}\n\nfuncion agregar_arista(grafo, a, b) {\n    _enlazar(grafo, a, b)\n    si a != b { _enlazar(grafo, b, a) }\n    retorna grafo\n}\n\nfuncion vecinos(grafo, nodo) {\n    si !(_clave(nodo) en grafo) { retorna [] }\n    retorna grafo[_clave(nodo)] + []\n}\n\nfuncion grado(grafo, nodo) {\n    retorna largo(vecinos(grafo, nodo))\n}\n\nfuncion ruta_corta(grafo, inicio, meta) {\n    si inicio == meta { retorna [inicio] }\n    sea cola = [inicio]\n    sea visitados = {}\n    visitados[_clave(inicio)] = verdadero\n    sea padre = {}\n    sea original = {}\n    original[_clave(inicio)] = inicio\n    sea indice = 0\n    mientras indice < largo(cola) {\n        sea actual = cola[indice]\n        indice = indice + 1\n        sea lista = vecinos(grafo, actual)\n        para i en 0..largo(lista) {\n            sea vecino = lista[i]\n            si !(_clave(vecino) en visitados) {\n                visitados[_clave(vecino)] = verdadero\n                padre[_clave(vecino)] = _clave(actual)\n                original[_clave(vecino)] = vecino\n                si vecino == meta {\n                    sea ruta = [meta]\n                    sea paso = _clave(meta)\n                    mientras paso en padre {\n                        paso = padre[paso]\n                        ruta = [original[paso]] + ruta\n                    }\n                    retorna ruta\n                }\n                agregar(cola, vecino)\n            }\n        }\n    }\n    retorna nulo\n}\n\nsea new_graph = grafo_nuevo\nsea add_edge = agregar_arista\nsea neighbors = vecinos\nsea shortest_path = ruta_corta\nsea degree = grado\n" },
  { es: "busqueda", en: "searching", alias: [],
    funciones: [["binaria","binary_search"],["lineal","linear_search"],["contiene_texto","contains_text"],["posicion_texto","text_position"]],
    fuente: "// brakvo:es\n// modulo: busqueda | searching | funciones: binaria=binary_search,lineal=linear_search,contiene_texto=contains_text,posicion_texto=text_position\n// Indices desde 0; -1 cuando no aparece. Texto sin distinguir mayusculas simple.\n\nfuncion _minuscula(letra) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ\"\n    para i en 0..largo(mayusculas) {\n        si mayusculas[i] == letra { retorna minusculas[i] }\n    }\n    retorna letra\n}\n\nfuncion _normalizar(texto_entrada) {\n    sea salida = \"\"\n    para i en 0..largo(texto_entrada) {\n        salida = salida + _minuscula(texto_entrada[i])\n    }\n    retorna salida\n}\n\nfuncion binaria(lista_ordenada, valor) {\n    sea bajo = 0\n    sea alto = largo(lista_ordenada) - 1\n    mientras bajo <= alto {\n        sea suma = bajo + alto\n        sea medio = (suma - suma % 2) / 2\n        si lista_ordenada[medio] == valor { retorna medio }\n        si lista_ordenada[medio] < valor {\n            bajo = medio + 1\n        } sino {\n            alto = medio - 1\n        }\n    }\n    retorna -1\n}\n\nfuncion lineal(lista, valor) {\n    para i en 0..largo(lista) {\n        si lista[i] == valor { retorna i }\n    }\n    retorna -1\n}\n\nfuncion posicion_texto(texto_entrada, busca) {\n    sea grande = _normalizar(texto_entrada)\n    sea chico = _normalizar(busca)\n    si largo(chico) == 0 { retorna 0 }\n    sea limite = largo(grande) - largo(chico)\n    si limite < 0 { retorna -1 }\n    para i en 0..limite + 1 {\n        si grande[i..i + largo(chico)] == chico { retorna i }\n    }\n    retorna -1\n}\n\nfuncion contiene_texto(texto_entrada, busca) {\n    retorna posicion_texto(texto_entrada, busca) != -1\n}\n\nsea binary_search = binaria\nsea linear_search = lineal\nsea contains_text = contiene_texto\nsea text_position = posicion_texto\n" },
  { es: "geometria", en: "geometry", alias: [],
    funciones: [["area_circulo","circle_area"],["perimetro_rectangulo","rectangle_perimeter"],["area_triangulo","triangle_area"],["distancia","distance"],["hipotenusa","hypotenuse"]],
    fuente: "// brakvo:es\n// modulo: geometria | geometry | funciones: area_circulo=circle_area, perimetro_rectangulo=rectangle_perimeter, area_triangulo=triangle_area, distancia=distance, hipotenusa=hypotenuse\nusar \"matematicas\"\n\nfuncion _cerca(a, b) {\n    retorna absoluto(a - b) < 0.000001\n}\n\nfuncion area_circulo(r) {\n    retorna matematicas.pi * matematicas.potencia(r, 2)\n}\n\nfuncion perimetro_rectangulo(a, b) {\n    retorna 2 * (a + b)\n}\n\nfuncion area_triangulo(b, h) {\n    retorna b * h / 2\n}\n\nfuncion distancia(x1, y1, x2, y2) {\n    sea dx = x2 - x1\n    sea dy = y2 - y1\n    retorna matematicas.raiz(dx * dx + dy * dy)\n}\n\nfuncion hipotenusa(a, b) {\n    retorna matematicas.raiz(a * a + b * b)\n}\n\nsea circle_area = area_circulo\nsea rectangle_perimeter = perimetro_rectangulo\nsea triangle_area = area_triangulo\nsea distance = distancia\nsea hypotenuse = hipotenusa\n" },
  { es: "matrices", en: "matrix", alias: [],
    funciones: [["transponer","transpose"],["sumar","add"],["multiplicar","multiply"],["identidad","identity"],["escalar","scale"]],
    fuente: "// brakvo:es\n// modulo: matrices | matrix | funciones: transponer=transpose, sumar=add, multiplicar=multiply, identidad=identity, escalar=scale\n\nfuncion _filas(m) {\n    retorna largo(m)\n}\n\nfuncion _columnas(m) {\n    si largo(m) == 0 {\n        retorna 0\n    }\n    retorna largo(m[0])\n}\n\nfuncion transponer(m) {\n    sea resultado = []\n    para j en 0.._columnas(m) {\n        sea fila = []\n        para i en 0.._filas(m) {\n            agregar(fila, m[i][j])\n        }\n        agregar(resultado, fila)\n    }\n    retorna resultado\n}\n\nfuncion sumar(a, b) {\n    sea resultado = []\n    para i en 0.._filas(a) {\n        sea fila = []\n        para j en 0.._columnas(a) {\n            agregar(fila, a[i][j] + b[i][j])\n        }\n        agregar(resultado, fila)\n    }\n    retorna resultado\n}\n\nfuncion multiplicar(a, b) {\n    sea resultado = []\n    para i en 0.._filas(a) {\n        sea fila = []\n        para j en 0.._columnas(b) {\n            sea suma = 0\n            para k en 0.._columnas(a) {\n                suma = suma + a[i][k] * b[k][j]\n            }\n            agregar(fila, suma)\n        }\n        agregar(resultado, fila)\n    }\n    retorna resultado\n}\n\nfuncion identidad(n) {\n    sea resultado = []\n    para i en 0..n {\n        sea fila = []\n        para j en 0..n {\n            si i == j {\n                agregar(fila, 1)\n            } sino {\n                agregar(fila, 0)\n            }\n        }\n        agregar(resultado, fila)\n    }\n    retorna resultado\n}\n\nfuncion escalar(m, k) {\n    sea resultado = []\n    para i en 0.._filas(m) {\n        sea fila = []\n        para j en 0.._columnas(m) {\n            agregar(fila, m[i][j] * k)\n        }\n        agregar(resultado, fila)\n    }\n    retorna resultado\n}\n\nsea transpose = transponer\nsea add = sumar\nsea multiply = multiplicar\nsea identity = identidad\nsea scale = escalar\n" },
  { es: "fracciones", en: "fractions", alias: [],
    funciones: [["simplificar","simplify"],["sumar_fracciones","add_fractions"],["a_decimal","to_decimal"],["mcd_propio","gcd"]],
    fuente: "// brakvo:es\n// modulo: fracciones | fractions | funciones: simplificar=simplify, sumar_fracciones=add_fractions, a_decimal=to_decimal, mcd_propio=gcd\n// simplificar yy sumar_fracciones retornan {\"numerador\": n, \"denominador\": d}\n// con denominador positivo; denominador 0 retorna nulo.\n\nfuncion _cerca(a, b) {\n    retorna absoluto(a - b) < 0.000001\n}\n\nfuncion mcd_propio(a, b) {\n    sea x = absoluto(a)\n    sea yy = absoluto(b)\n    mientras yy != 0 {\n        sea resto = x % yy\n        x = yy\n        yy = resto\n    }\n    retorna x\n}\n\nfuncion simplificar(n, d) {\n    si d == 0 {\n        retorna nulo\n    }\n    si n == 0 {\n        retorna {\"numerador\": 0, \"denominador\": 1}\n    }\n    sea g = mcd_propio(n, d)\n    sea numerador = n / g\n    sea denominador = d / g\n    si denominador < 0 {\n        numerador = -numerador\n        denominador = -denominador\n    }\n    retorna {\"numerador\": numerador, \"denominador\": denominador}\n}\n\nfuncion sumar_fracciones(a, b, c, d) {\n    retorna simplificar(a * d + c * b, b * d)\n}\n\nfuncion a_decimal(n, d) {\n    si d == 0 {\n        retorna nulo\n    }\n    retorna n / d\n}\n\nsea simplify = simplificar\nsea add_fractions = sumar_fracciones\nsea to_decimal = a_decimal\nsea gcd = mcd_propio\n" },
  { es: "unidades", en: "units", alias: [],
    funciones: [["km_a_millas","km_to_miles"],["millas_a_km","miles_to_km"],["kg_a_lb","kg_to_lb"],["celsius_a_fahrenheit","celsius_to_fahrenheit"],["fahrenheit_a_celsius","fahrenheit_to_celsius"],["metros_a_pies","meters_to_feet"]],
    fuente: "// brakvo:es\n// modulo: unidades | units | funciones: km_a_millas=km_to_miles, millas_a_km=miles_to_km, kg_a_lb=kg_to_lb, celsius_a_fahrenheit=celsius_to_fahrenheit, fahrenheit_a_celsius=fahrenheit_to_celsius, metros_a_pies=meters_to_feet\n// Factores exactos: 1 milla = 1.609344 km, 1 lb = 0.45359237 kg,\n// 1 pie = 0.3048 m.\n\nfuncion _cerca(a, b) {\n    retorna absoluto(a - b) < 0.000001\n}\n\nfuncion km_a_millas(km) {\n    retorna km / 1.609344\n}\n\nfuncion millas_a_km(millas) {\n    retorna millas * 1.609344\n}\n\nfuncion kg_a_lb(kg) {\n    retorna kg / 0.45359237\n}\n\nfuncion celsius_a_fahrenheit(c) {\n    retorna c * 9 / 5 + 32\n}\n\nfuncion fahrenheit_a_celsius(f) {\n    retorna (f - 32) * 5 / 9\n}\n\nfuncion metros_a_pies(m) {\n    retorna m / 0.3048\n}\n\nsea km_to_miles = km_a_millas\nsea miles_to_km = millas_a_km\nsea kg_to_lb = kg_a_lb\nsea celsius_to_fahrenheit = celsius_a_fahrenheit\nsea fahrenheit_to_celsius = fahrenheit_a_celsius\nsea meters_to_feet = metros_a_pies\n" },
  { es: "duracion", en: "duration", alias: [],
    funciones: [["a_texto","to_text"],["a_minutos","to_minutes"],["formato_reloj","clock_format"],["sumar_duraciones","add_durations"]],
    fuente: "// brakvo:es\n// modulo: duracion | duration | funciones: a_texto=to_text, a_minutos=to_minutes, formato_reloj=clock_format, sumar_duraciones=add_durations\n// Todo entra y sale en segundos; a_texto y formato_reloj truncan la\n// fraccion de segundo y anteponen \"-\" si la duracion es negativa.\nusar \"matematicas\"\n\nfuncion _partes(segundos) {\n    sea total = matematicas.piso(absoluto(segundos))\n    sea h = matematicas.piso(total / 3600)\n    sea resto = total - h * 3600\n    sea m = matematicas.piso(resto / 60)\n    sea s = resto - m * 60\n    retorna {\"h\": h, \"m\": m, \"s\": s}\n}\n\nfuncion _dos_digitos(n) {\n    si n < 10 {\n        retorna \"0\" + texto(n)\n    }\n    retorna texto(n)\n}\n\nfuncion a_texto(segundos) {\n    si segundos < 0 {\n        retorna \"-\" + a_texto(-segundos)\n    }\n    sea p = _partes(segundos)\n    retorna texto(p[\"h\"]) + \"h \" + texto(p[\"m\"]) + \"m \" + texto(p[\"s\"]) + \"s\"\n}\n\nfuncion a_minutos(segundos) {\n    retorna segundos / 60\n}\n\nfuncion formato_reloj(segundos) {\n    si segundos < 0 {\n        retorna \"-\" + formato_reloj(-segundos)\n    }\n    sea p = _partes(segundos)\n    retorna _dos_digitos(p[\"h\"]) + \":\" + _dos_digitos(p[\"m\"]) + \":\" + _dos_digitos(p[\"s\"])\n}\n\nfuncion sumar_duraciones(a, b) {\n    retorna a + b\n}\n\nsea to_text = a_texto\nsea to_minutes = a_minutos\nsea clock_format = formato_reloj\nsea add_durations = sumar_duraciones\n" },
];
// </tanda2-defs>
/* Librerías tanda-03 en Brakvo puro: generado por
   librerias/tanda-03/generar-embebido.mjs — no editar a mano. */
// <tanda3-defs>
const TANDA3_DEFS = [
  { es: "expresiones", en: "regex", alias: [],
    funciones: [["probar","test"],["extraer","extract"],["reemplazar","replace"],["contar","count"]],
    fuente: "// brakvo:es\n// modulo: expresiones | regex | funciones: probar=test,extraer=extract,reemplazar=replace,contar=count\n// Expresiones regulares seguras hechas en Brakvo: literal, ., *, +, ?,\n// ^, $, clases [a-z] [^0-9] y escapes \\d \\w \\s. Sin retroceso infinito:\n// cada intento avanza o termina.\n\nfuncion _es_digito(c) {\n    retorna c >= \"0\" && c <= \"9\"\n}\n\nfuncion _es_palabra(c) {\n    retorna _es_digito(c) || (c >= \"a\" && c <= \"z\") || (c >= \"A\" && c <= \"Z\") || c == \"_\"\n}\n\nfuncion _fin_atomo(p, i) {\n    si p[i] == \"\\\\\" {\n        retorna i + 2\n    }\n    si p[i] == \"[\" {\n        sea j = i + 1\n        si j < largo(p) && p[j] == \"^\" { j = j + 1 }\n        mientras j < largo(p) && p[j] != \"]\" { j = j + 1 }\n        retorna j + 1\n    }\n    retorna i + 1\n}\n\nfuncion _atomo_ok(p, i, c) {\n    si p[i] == \".\" {\n        retorna verdadero\n    }\n    si p[i] == \"\\\\\" {\n        si i + 1 >= largo(p) { retorna c == \"\\\\\" }\n        si p[i + 1] == \"d\" { retorna _es_digito(c) }\n        si p[i + 1] == \"w\" { retorna _es_palabra(c) }\n        si p[i + 1] == \"s\" { retorna c == \" \" || c == \"\\t\" }\n        retorna c == p[i + 1]\n    }\n    si p[i] == \"[\" {\n        sea j = i + 1\n        sea negado = falso\n        si j < largo(p) && p[j] == \"^\" {\n            negado = verdadero\n            j = j + 1\n        }\n        sea dentro = falso\n        mientras j < largo(p) && p[j] != \"]\" {\n            si j + 2 < largo(p) && p[j + 1] == \"-\" && p[j + 2] != \"]\" {\n                si c >= p[j] && c <= p[j + 2] { dentro = verdadero }\n                j = j + 3\n            } sino {\n                si c == p[j] { dentro = verdadero }\n                j = j + 1\n            }\n        }\n        si negado { retorna !dentro }\n        retorna dentro\n    }\n    retorna c == p[i]\n}\n\n// Devuelve la posicion final en t si el patron casa desde pi/ti, o -1.\nfuncion _casa(p, pi, t, ti) {\n    si pi >= largo(p) {\n        retorna ti\n    }\n    si p[pi] == \"$\" && pi == largo(p) - 1 {\n        si ti == largo(t) { retorna ti }\n        retorna -1\n    }\n    sea fin = _fin_atomo(p, pi)\n    si fin < largo(p) && (p[fin] == \"*\" || p[fin] == \"+\" || p[fin] == \"?\") {\n        sea minimo = 0\n        si p[fin] == \"+\" { minimo = 1 }\n        sea maximo = 0\n        mientras ti + maximo < largo(t) && _atomo_ok(p, pi, t[ti + maximo]) {\n            maximo = maximo + 1\n            si p[fin] == \"?\" && maximo >= 1 { retorna _probar_cantidad(p, fin, t, ti, maximo, minimo) }\n        }\n        retorna _probar_cantidad(p, fin, t, ti, maximo, minimo)\n    }\n    si ti < largo(t) && _atomo_ok(p, pi, t[ti]) {\n        retorna _casa(p, fin, t, ti + 1)\n    }\n    retorna -1\n}\n\nfuncion _probar_cantidad(p, fin, t, ti, maximo, minimo) {\n    sea cantidad = maximo\n    mientras cantidad >= minimo {\n        sea r = _casa(p, fin + 1, t, ti + cantidad)\n        si r >= 0 { retorna r }\n        cantidad = cantidad - 1\n    }\n    retorna -1\n}\n\n// Primera coincidencia como mapa {\"inicio\",\"fin\",\"texto\"} o nulo.\nfuncion _buscar(p, t, desde) {\n    sea anclado = largo(p) > 0 && p[0] == \"^\"\n    sea patron = p\n    si anclado { patron = p[1..largo(p)] }\n    sea inicio = desde\n    mientras inicio <= largo(t) {\n        sea fin = _casa(patron, 0, t, inicio)\n        si fin >= 0 {\n            retorna {\"inicio\": inicio, \"fin\": fin, \"texto\": t[inicio..fin]}\n        }\n        si anclado { retorna nulo }\n        inicio = inicio + 1\n    }\n    retorna nulo\n}\n\nfuncion probar(patron, texto_entrada) {\n    retorna _buscar(patron, texto_entrada, 0) != nulo\n}\n\nfuncion extraer(patron, texto_entrada) {\n    sea m = _buscar(patron, texto_entrada, 0)\n    si m == nulo { retorna \"\" }\n    retorna m[\"texto\"]\n}\n\nfuncion contar(patron, texto_entrada) {\n    sea total = 0\n    sea desde = 0\n    mientras desde <= largo(texto_entrada) {\n        sea m = _buscar(patron, texto_entrada, desde)\n        si m == nulo { retorna total }\n        total = total + 1\n        si m[\"fin\"] > m[\"inicio\"] {\n            desde = m[\"fin\"]\n        } sino {\n            desde = m[\"fin\"] + 1\n        }\n    }\n    retorna total\n}\n\nfuncion reemplazar(patron, texto_entrada, nuevo) {\n    sea salida = \"\"\n    sea desde = 0\n    mientras desde <= largo(texto_entrada) {\n        sea m = _buscar(patron, texto_entrada, desde)\n        si m == nulo {\n            retorna salida + texto_entrada[desde..largo(texto_entrada)]\n        }\n        salida = salida + texto_entrada[desde..m[\"inicio\"]] + nuevo\n        si m[\"fin\"] > m[\"inicio\"] {\n            desde = m[\"fin\"]\n        } sino {\n            si m[\"fin\"] < largo(texto_entrada) {\n                salida = salida + texto_entrada[m[\"fin\"]]\n            }\n            desde = m[\"fin\"] + 1\n        }\n    }\n    retorna salida\n}\n\nsea test = probar\nsea extract = extraer\nsea replace = reemplazar\nsea count = contar\n" },
  { es: "xml", en: "xml", alias: [],
    funciones: [["escapar","escape"],["desescapar","unescape"],["etiqueta","tag"],["atributo","attribute"],["extraer_texto","extract_text"],["es_valido_simple","is_simple_valid"]],
    fuente: "// brakvo:es\n// modulo: xml | xml | funciones: escapar=escape,desescapar=unescape,etiqueta=tag,atributo=attribute,extraer_texto=extract_text,es_valido_simple=is_simple_valid\n// XML simple y seguro: escapar siempre antes de meter texto de usuario.\n\nfuncion escapar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino si t[i] == \"'\" { salida = salida + \"&apos;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion _empieza(t, i, prefijo) {\n    si i + largo(prefijo) > largo(t) { retorna falso }\n    retorna t[i..i + largo(prefijo)] == prefijo\n}\n\nfuncion desescapar(t) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(t) {\n        si _empieza(t, i, \"&lt;\") { salida = salida + \"<\"  i = i + 4 }\n        sino si _empieza(t, i, \"&gt;\") { salida = salida + \">\"  i = i + 4 }\n        sino si _empieza(t, i, \"&quot;\") { salida = salida + \"\\\"\"  i = i + 6 }\n        sino si _empieza(t, i, \"&apos;\") { salida = salida + \"'\"  i = i + 6 }\n        sino si _empieza(t, i, \"&amp;\") { salida = salida + \"&\"  i = i + 5 }\n        sino { salida = salida + t[i]  i = i + 1 }\n    }\n    retorna salida\n}\n\nfuncion atributo(nombre, valor) {\n    retorna nombre + \"=\\\"\" + escapar(texto(valor)) + \"\\\"\"\n}\n\nfuncion etiqueta(nombre, contenido) {\n    retorna \"<\" + nombre + \">\" + escapar(texto(contenido)) + \"</\" + nombre + \">\"\n}\n\nfuncion _posicion(t, buscado, desde) {\n    sea limite = largo(t) - largo(buscado)\n    sea i = desde\n    mientras i <= limite {\n        si t[i..i + largo(buscado)] == buscado { retorna i }\n        i = i + 1\n    }\n    retorna -1\n}\n\n// Texto dentro de la primera <nombre>...</nombre>, ya desescapado.\nfuncion extraer_texto(t, nombre) {\n    sea abre = _posicion(t, \"<\" + nombre + \">\", 0)\n    si abre < 0 { retorna \"\" }\n    sea inicio = abre + largo(nombre) + 2\n    sea cierra = _posicion(t, \"</\" + nombre + \">\", inicio)\n    si cierra < 0 { retorna \"\" }\n    retorna desescapar(t[inicio..cierra])\n}\n\n// Valido simple: una raiz <nombre>...</nombre> que cubre todo el texto.\nfuncion es_valido_simple(t, nombre) {\n    sea abre = \"<\" + nombre + \">\"\n    sea cierra = \"</\" + nombre + \">\"\n    si largo(t) < largo(abre) + largo(cierra) { retorna falso }\n    si t[0..largo(abre)] != abre { retorna falso }\n    retorna t[largo(t) - largo(cierra)..largo(t)] == cierra\n}\n\nsea escape = escapar\nsea unescape = desescapar\nsea tag = etiqueta\nsea attribute = atributo\nsea extract_text = extraer_texto\nsea is_simple_valid = es_valido_simple\n" },
  { es: "codificacion", en: "encoding", alias: [],
    funciones: [["base64","base64"],["de_base64","from_base64"],["hexadecimal","hex"],["de_hexadecimal","from_hex"],["url_codificar","url_encode"],["url_decodificar","url_decode"]],
    fuente: "// brakvo:es\n// modulo: codificacion | encoding | funciones: base64=base64,de_base64=from_base64,hexadecimal=hex,de_hexadecimal=from_hex,url_codificar=url_encode,url_decodificar=url_decode\n// Codificacion propia en Brakvo para texto ASCII imprimible y acentos\n// comunes (UTF-8 de dos bytes en URL). Sin puentes.\n\nfuncion _imprimibles() {\n    retorna \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n}\n\nfuncion _codigo(c) {\n    sea tabla = _imprimibles()\n    para i en 0..largo(tabla) {\n        si tabla[i] == c { retorna i + 32 }\n    }\n    retorna -1\n}\n\nfuncion _caracter(codigo) {\n    sea tabla = _imprimibles()\n    si codigo < 32 || codigo > 126 { retorna \"?\" }\n    retorna tabla[codigo - 32]\n}\n\nfuncion _alfabeto64() {\n    retorna \"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/\"\n}\n\nfuncion base64(t) {\n    sea alfa = _alfabeto64()\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(t) {\n        sea a = _codigo(t[i])\n        sea b = 0\n        sea c = 0\n        sea quedan = largo(t) - i\n        si quedan > 1 { b = _codigo(t[i + 1]) }\n        si quedan > 2 { c = _codigo(t[i + 2]) }\n        salida = salida + alfa[(a - a % 4) / 4]\n        salida = salida + alfa[(a % 4) * 16 + (b - b % 16) / 16]\n        si quedan > 1 {\n            salida = salida + alfa[(b % 16) * 4 + (c - c % 64) / 64]\n        } sino {\n            salida = salida + \"=\"\n        }\n        si quedan > 2 {\n            salida = salida + alfa[c % 64]\n        } sino {\n            salida = salida + \"=\"\n        }\n        i = i + 3\n    }\n    retorna salida\n}\n\nfuncion _valor64(c) {\n    sea alfa = _alfabeto64()\n    para i en 0..largo(alfa) {\n        si alfa[i] == c { retorna i }\n    }\n    retorna 0\n}\n\nfuncion de_base64(t) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i + 3 < largo(t) {\n        sea a = _valor64(t[i])\n        sea b = _valor64(t[i + 1])\n        sea c = _valor64(t[i + 2])\n        sea d = _valor64(t[i + 3])\n        salida = salida + _caracter(a * 4 + (b - b % 16) / 16)\n        si t[i + 2] != \"=\" {\n            salida = salida + _caracter((b % 16) * 16 + (c - c % 4) / 4)\n        }\n        si t[i + 3] != \"=\" {\n            salida = salida + _caracter((c % 4) * 64 + d)\n        }\n        i = i + 4\n    }\n    retorna salida\n}\n\nfuncion _digitos_hex() {\n    retorna \"0123456789ABCDEF\"\n}\n\nfuncion hexadecimal(t) {\n    sea digitos = _digitos_hex()\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea codigo = _codigo(t[i])\n        salida = salida + digitos[(codigo - codigo % 16) / 16] + digitos[codigo % 16]\n    }\n    retorna salida\n}\n\nfuncion _valor_hex(c) {\n    sea digitos = _digitos_hex()\n    para i en 0..largo(digitos) {\n        si digitos[i] == c { retorna i }\n    }\n    sea minusculas = \"abcdef\"\n    para i en 0..largo(minusculas) {\n        si minusculas[i] == c { retorna i + 10 }\n    }\n    retorna 0\n}\n\nfuncion de_hexadecimal(t) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i + 1 < largo(t) {\n        salida = salida + _caracter(_valor_hex(t[i]) * 16 + _valor_hex(t[i + 1]))\n        i = i + 2\n    }\n    retorna salida\n}\n\nfuncion _es_seguro_url(c) {\n    retorna (c >= \"a\" && c <= \"z\") || (c >= \"A\" && c <= \"Z\") ||\n        (c >= \"0\" && c <= \"9\") || c == \"-\" || c == \"_\" || c == \".\" || c == \"~\"\n}\n\nfuncion _byte_url(codigo) {\n    sea digitos = _digitos_hex()\n    retorna \"%\" + digitos[(codigo - codigo % 16) / 16] + digitos[codigo % 16]\n}\n\nfuncion url_codificar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        si _es_seguro_url(c) {\n            salida = salida + c\n        } sino si c == \"á\" { salida = salida + \"%C3%A1\" }\n        sino si c == \"é\" { salida = salida + \"%C3%A9\" }\n        sino si c == \"í\" { salida = salida + \"%C3%AD\" }\n        sino si c == \"ó\" { salida = salida + \"%C3%B3\" }\n        sino si c == \"ú\" { salida = salida + \"%C3%BA\" }\n        sino si c == \"ñ\" { salida = salida + \"%C3%B1\" }\n        sino {\n            sea codigo = _codigo(c)\n            si codigo >= 0 {\n                salida = salida + _byte_url(codigo)\n            } sino {\n                salida = salida + c\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion url_decodificar(t) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(t) {\n        si t[i] == \"%\" && i + 2 < largo(t) {\n            sea codigo = _valor_hex(t[i + 1]) * 16 + _valor_hex(t[i + 2])\n            si codigo == 195 && i + 5 < largo(t) && t[i + 3] == \"%\" {\n                sea segundo = _valor_hex(t[i + 4]) * 16 + _valor_hex(t[i + 5])\n                si segundo == 161 { salida = salida + \"á\" }\n                sino si segundo == 169 { salida = salida + \"é\" }\n                sino si segundo == 173 { salida = salida + \"í\" }\n                sino si segundo == 179 { salida = salida + \"ó\" }\n                sino si segundo == 186 { salida = salida + \"ú\" }\n                sino si segundo == 177 { salida = salida + \"ñ\" }\n                sino { salida = salida + \"?\" }\n                i = i + 6\n            } sino {\n                salida = salida + _caracter(codigo)\n                i = i + 3\n            }\n        } sino si t[i] == \"+\" {\n            salida = salida + \" \"\n            i = i + 1\n        } sino {\n            salida = salida + t[i]\n            i = i + 1\n        }\n    }\n    retorna salida\n}\n\nsea from_base64 = de_base64\nsea hex = hexadecimal\nsea from_hex = de_hexadecimal\nsea url_encode = url_codificar\nsea url_decode = url_decodificar\n" },
  { es: "compresion", en: "compression", alias: [],
    funciones: [["comprimir","compress"],["descomprimir","decompress"],["relacion","ratio"],["conviene","is_worthwhile"]],
    fuente: "// brakvo:es\n// modulo: compresion | compression | funciones: comprimir=compress,descomprimir=decompress,relacion=ratio,conviene=is_worthwhile\n// Compresion RLE propia: cada racha se guarda como cantidad#caracter,\n// asi el texto con digitos o # tambien viaja sin ambiguedad.\n\nfuncion comprimir(t) {\n    si largo(t) == 0 { retorna \"\" }\n    sea salida = \"\"\n    sea actual = t[0]\n    sea cantidad = 1\n    para i en 1..largo(t) {\n        si t[i] == actual {\n            cantidad = cantidad + 1\n        } sino {\n            salida = salida + texto(cantidad) + \"#\" + actual\n            actual = t[i]\n            cantidad = 1\n        }\n    }\n    retorna salida + texto(cantidad) + \"#\" + actual\n}\n\nfuncion descomprimir(t) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(t) {\n        sea numero_texto = \"\"\n        mientras i < largo(t) && t[i] >= \"0\" && t[i] <= \"9\" {\n            numero_texto = numero_texto + t[i]\n            i = i + 1\n        }\n        si i >= largo(t) || t[i] != \"#\" || numero_texto == \"\" {\n            retorna salida\n        }\n        i = i + 1\n        si i >= largo(t) { retorna salida }\n        sea caracter = t[i]\n        i = i + 1\n        sea cantidad = entero(numero_texto)\n        para j en 0..cantidad {\n            salida = salida + caracter\n        }\n    }\n    retorna salida\n}\n\nfuncion relacion(t) {\n    si largo(t) == 0 { retorna 1 }\n    retorna largo(comprimir(t)) / largo(t)\n}\n\nfuncion conviene(t) {\n    retorna largo(comprimir(t)) < largo(t)\n}\n\nsea compress = comprimir\nsea decompress = descomprimir\nsea ratio = relacion\nsea is_worthwhile = conviene\n" },
  { es: "cache", en: "cache", alias: [],
    funciones: [["cache_nueva","new_cache"],["poner","put"],["obtener","get"],["tiene","has"],["tamano","size"],["claves_orden","keys_in_order"]],
    fuente: "// brakvo:es\n// modulo: cache | cache | funciones: cache_nueva=new_cache,poner=put,obtener=get,tiene=has,tamano=size,claves_orden=keys_in_order\n// Cache LRU pequena: al pasar el limite sale la clave menos usada.\n\nfuncion cache_nueva(limite) {\n    sea maximo = limite\n    si maximo < 1 { maximo = 1 }\n    retorna {\"limite\": maximo, \"orden\": [], \"datos\": {}}\n}\n\nfuncion _sin_clave(lista, clave) {\n    sea salida = []\n    para x en lista {\n        si x != clave { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nfuncion poner(cache, clave, valor) {\n    sea datos = cache[\"datos\"]\n    datos[clave] = valor\n    sea orden = _sin_clave(cache[\"orden\"], clave)\n    agregar(orden, clave)\n    mientras largo(orden) > cache[\"limite\"] {\n        sea vieja = orden[0]\n        orden = orden[1..largo(orden)]\n        sea nuevos = {}\n        para k en claves(datos) {\n            si k != vieja { nuevos[k] = datos[k] }\n        }\n        datos = nuevos\n    }\n    cache[\"orden\"] = orden\n    cache[\"datos\"] = datos\n    retorna cache\n}\n\nfuncion obtener(cache, clave) {\n    si !(clave en cache[\"datos\"]) { retorna nulo }\n    sea orden = _sin_clave(cache[\"orden\"], clave)\n    agregar(orden, clave)\n    cache[\"orden\"] = orden\n    retorna cache[\"datos\"][clave]\n}\n\nfuncion tiene(cache, clave) {\n    retorna clave en cache[\"datos\"]\n}\n\nfuncion tamano(cache) {\n    retorna largo(cache[\"orden\"])\n}\n\nfuncion claves_orden(cache) {\n    retorna cache[\"orden\"]\n}\n\nsea new_cache = cache_nueva\nsea put = poner\nsea get = obtener\nsea has = tiene\nsea size = tamano\nsea keys_in_order = claves_orden\n" },
  { es: "indices", en: "indexes", alias: [],
    funciones: [["indice_nuevo","new_index"],["agregar_documento","add_document"],["buscar","search"],["contar_palabra","count_word"],["palabras","words"]],
    fuente: "// brakvo:es\n// modulo: indices | indexes | funciones: indice_nuevo=new_index,agregar_documento=add_document,buscar=search,contar_palabra=count_word,palabras=words\n// Indice invertido: palabra -> documentos donde aparece, sin acentos\n// ni mayusculas, pa buscar rapido sin recorrer todo.\n\nfuncion _normalizar(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ\"\n    sea sin_acento = \"aeiouun\"\n    sea con_acento = \"áéíóúüñ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..largo(mayusculas) {\n            si mayusculas[j] == c { c = minusculas[j] }\n        }\n        para j en 0..largo(con_acento) {\n            si con_acento[j] == c { c = sin_acento[j] }\n        }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion _es_letra(c) {\n    retorna (c >= \"a\" && c <= \"z\") || (c >= \"0\" && c <= \"9\")\n}\n\nfuncion _palabras_de(t) {\n    sea normal = _normalizar(t)\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(normal) {\n        si _es_letra(normal[i]) {\n            actual = actual + normal[i]\n        } sino {\n            si actual != \"\" {\n                agregar(salida, actual)\n                actual = \"\"\n            }\n        }\n    }\n    si actual != \"\" { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion indice_nuevo() {\n    retorna {\"mapa\": {}, \"documentos\": 0}\n}\n\nfuncion _contiene(lista, valor) {\n    para x en lista {\n        si x == valor { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion agregar_documento(indice, id, texto_entrada) {\n    sea mapa = indice[\"mapa\"]\n    para palabra en _palabras_de(texto_entrada) {\n        si !(palabra en mapa) { mapa[palabra] = [] }\n        sea ids = mapa[palabra]\n        si !_contiene(ids, id) {\n            agregar(ids, id)\n            mapa[palabra] = ids\n        }\n    }\n    indice[\"documentos\"] = indice[\"documentos\"] + 1\n    retorna indice\n}\n\nfuncion buscar(indice, palabra) {\n    sea clave = _normalizar(palabra)\n    si clave en indice[\"mapa\"] {\n        retorna indice[\"mapa\"][clave]\n    }\n    retorna []\n}\n\nfuncion contar_palabra(indice, palabra) {\n    retorna largo(buscar(indice, palabra))\n}\n\nfuncion palabras(indice) {\n    retorna claves(indice[\"mapa\"])\n}\n\nsea new_index = indice_nuevo\nsea add_document = agregar_documento\nsea search = buscar\nsea count_word = contar_palabra\nsea words = palabras\n" },
  { es: "limpieza", en: "data-cleaning", alias: ["data_cleaning"],
    funciones: [["sin_nulos","remove_nulls"],["recortar_todos","trim_all"],["a_numeros","to_numbers"],["sin_duplicados","remove_duplicates"],["limpiar_texto","clean_text"]],
    fuente: "// brakvo:es\n// modulo: limpieza | data-cleaning | funciones: sin_nulos=remove_nulls,recortar_todos=trim_all,a_numeros=to_numbers,sin_duplicados=remove_duplicates,limpiar_texto=clean_text\n// Limpiar datos sucios antes de usarlos: nulos, espacios y duplicados.\n\nfuncion sin_nulos(lista) {\n    sea salida = []\n    para x en lista {\n        si x != nulo { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nfuncion limpiar_texto(t) {\n    sea s = texto(t)\n    sea salida = \"\"\n    sea espacio_pendiente = falso\n    para i en 0..largo(s) {\n        si s[i] == \" \" || s[i] == \"\\t\" {\n            si largo(salida) > 0 { espacio_pendiente = verdadero }\n        } sino {\n            si espacio_pendiente {\n                salida = salida + \" \"\n                espacio_pendiente = falso\n            }\n            salida = salida + s[i]\n        }\n    }\n    retorna salida\n}\n\nfuncion recortar_todos(lista) {\n    sea salida = []\n    para x en lista {\n        agregar(salida, limpiar_texto(x))\n    }\n    retorna salida\n}\n\nfuncion _es_numero_texto(t) {\n    si largo(t) == 0 { retorna falso }\n    sea puntos = 0\n    sea digitos = 0\n    para i en 0..largo(t) {\n        si t[i] >= \"0\" && t[i] <= \"9\" {\n            digitos = digitos + 1\n        } sino si t[i] == \".\" {\n            puntos = puntos + 1\n            si puntos > 1 { retorna falso }\n        } sino si t[i] == \"-\" && i == 0 {\n            digitos = digitos\n        } sino {\n            retorna falso\n        }\n    }\n    retorna digitos > 0\n}\n\nfuncion _contiene_punto(t) {\n    para i en 0..largo(t) {\n        si t[i] == \".\" { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion a_numeros(lista) {\n    sea salida = []\n    para x en lista {\n        si tipo(x) == \"numero\" || tipo(x) == \"entero\" || tipo(x) == \"decimal\" {\n            agregar(salida, x)\n        } sino {\n            sea limpio = limpiar_texto(x)\n            si _es_numero_texto(limpio) {\n                si _contiene_punto(limpio) {\n                    agregar(salida, decimal(limpio))\n                } sino {\n                    agregar(salida, entero(limpio))\n                }\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion sin_duplicados(lista) {\n    sea salida = []\n    para x en lista {\n        sea visto = falso\n        para y en salida {\n            si y == x { visto = verdadero }\n        }\n        si !visto { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nsea remove_nulls = sin_nulos\nsea trim_all = recortar_todos\nsea to_numbers = a_numeros\nsea remove_duplicates = sin_duplicados\nsea clean_text = limpiar_texto\n" },
  { es: "series", en: "time-series", alias: ["time_series"],
    funciones: [["promedio_movil","moving_average"],["tendencia","trend"],["picos","peaks"],["cambio_porcentual","percent_change"],["suavizar","smooth"]],
    fuente: "// brakvo:es\n// modulo: series | time-series | funciones: promedio_movil=moving_average,tendencia=trend,picos=peaks,cambio_porcentual=percent_change,suavizar=smooth\n// Series de tiempo: promedios moviles, tendencia y picos.\n\nfuncion promedio_movil(serie, ventana) {\n    si ventana < 1 || ventana > largo(serie) { retorna [] }\n    sea salida = []\n    para i en 0..largo(serie) - ventana + 1 {\n        sea total = 0\n        para j en 0..ventana {\n            total = total + serie[i + j]\n        }\n        agregar(salida, total / ventana)\n    }\n    retorna salida\n}\n\nfuncion tendencia(serie) {\n    si largo(serie) < 2 { retorna \"plana\" }\n    sea primero = serie[0]\n    sea ultimo = serie[largo(serie) - 1]\n    si ultimo > primero { retorna \"sube\" }\n    si ultimo < primero { retorna \"baja\" }\n    retorna \"plana\"\n}\n\nfuncion picos(serie) {\n    sea salida = []\n    para i en 1..largo(serie) - 1 {\n        si serie[i] > serie[i - 1] && serie[i] > serie[i + 1] {\n            agregar(salida, i)\n        }\n    }\n    retorna salida\n}\n\nfuncion cambio_porcentual(serie) {\n    si largo(serie) < 2 || serie[0] == 0 { retorna 0 }\n    retorna (serie[largo(serie) - 1] - serie[0]) / absoluto(serie[0]) * 100\n}\n\nfuncion suavizar(serie) {\n    si largo(serie) < 3 { retorna serie }\n    sea salida = [serie[0]]\n    para i en 1..largo(serie) - 1 {\n        agregar(salida, (serie[i - 1] + serie[i] + serie[i + 1]) / 3)\n    }\n    agregar(salida, serie[largo(serie) - 1])\n    retorna salida\n}\n\nsea moving_average = promedio_movil\nsea trend = tendencia\nsea peaks = picos\nsea percent_change = cambio_porcentual\nsea smooth = suavizar\n" },
  { es: "consultas", en: "queries", alias: [],
    funciones: [["donde","where"],["ordenar_por","order_by"],["limitar","limit"],["agrupar_contar","group_count"],["seleccionar","select_fields"]],
    fuente: "// brakvo:es\n// modulo: consultas | queries | funciones: donde=where,ordenar_por=order_by,limitar=limit,agrupar_contar=group_count,seleccionar=select_fields\n// Consultas sobre listas de mapas: filtrar, ordenar, limitar, agrupar.\n\nfuncion donde(filas, campo, valor) {\n    sea salida = []\n    para fila en filas {\n        si campo en fila && fila[campo] == valor {\n            agregar(salida, fila)\n        }\n    }\n    retorna salida\n}\n\nfuncion ordenar_por(filas, campo) {\n    sea salida = []\n    para fila en filas { agregar(salida, fila) }\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..n - 1 - i {\n            si salida[j][campo] > salida[j + 1][campo] {\n                sea tmp = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = tmp\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion limitar(filas, cantidad) {\n    sea salida = []\n    sea tope = cantidad\n    si tope > largo(filas) { tope = largo(filas) }\n    para i en 0..tope {\n        agregar(salida, filas[i])\n    }\n    retorna salida\n}\n\nfuncion agrupar_contar(filas, campo) {\n    sea conteo = {}\n    para fila en filas {\n        si campo en fila {\n            sea clave = texto(fila[campo])\n            si clave en conteo {\n                conteo[clave] = conteo[clave] + 1\n            } sino {\n                conteo[clave] = 1\n            }\n        }\n    }\n    retorna conteo\n}\n\nfuncion seleccionar(filas, campo) {\n    sea salida = []\n    para fila en filas {\n        si campo en fila { agregar(salida, fila[campo]) }\n    }\n    retorna salida\n}\n\nsea where = donde\nsea order_by = ordenar_por\nsea limit = limitar\nsea group_count = agrupar_contar\nsea select_fields = seleccionar\n" },
  { es: "urls", en: "urls", alias: [],
    funciones: [["parametros","params"],["construir","build"],["dominio","domain"],["ruta","path"],["sin_consulta","without_query"]],
    fuente: "// brakvo:es\n// modulo: urls | urls | funciones: parametros=params,construir=build,dominio=domain,ruta=path,sin_consulta=without_query\n// URLs: leer parametros, construir con consulta y sacar dominio/ruta.\nusar \"codificacion\"\n\nfuncion _posicion(t, buscado, desde) {\n    sea limite = largo(t) - largo(buscado)\n    sea i = desde\n    mientras i <= limite {\n        si t[i..i + largo(buscado)] == buscado { retorna i }\n        i = i + 1\n    }\n    retorna -1\n}\n\nfuncion parametros(url) {\n    sea salida = {}\n    sea signo = _posicion(url, \"?\", 0)\n    si signo < 0 { retorna salida }\n    sea consulta = url[signo + 1..largo(url)]\n    sea almohadilla = _posicion(consulta, \"#\", 0)\n    si almohadilla >= 0 {\n        consulta = consulta[0..almohadilla]\n    }\n    sea pares = []\n    sea actual = \"\"\n    para i en 0..largo(consulta) {\n        si consulta[i] == \"&\" {\n            agregar(pares, actual)\n            actual = \"\"\n        } sino {\n            actual = actual + consulta[i]\n        }\n    }\n    si actual != \"\" { agregar(pares, actual) }\n    para par en pares {\n        sea igual = _posicion(par, \"=\", 0)\n        si igual >= 0 {\n            salida[codificacion.url_decodificar(par[0..igual])] =\n                codificacion.url_decodificar(par[igual + 1..largo(par)])\n        } sino {\n            salida[codificacion.url_decodificar(par)] = \"\"\n        }\n    }\n    retorna salida\n}\n\nfuncion construir(base, params) {\n    sea salida = base\n    sea primero = verdadero\n    para clave en claves(params) {\n        si primero {\n            salida = salida + \"?\"\n            primero = falso\n        } sino {\n            salida = salida + \"&\"\n        }\n        salida = salida + codificacion.url_codificar(clave) + \"=\" +\n            codificacion.url_codificar(texto(params[clave]))\n    }\n    retorna salida\n}\n\nfuncion dominio(url) {\n    sea inicio = _posicion(url, \"://\", 0)\n    si inicio >= 0 {\n        inicio = inicio + 3\n    } sino {\n        inicio = 0\n    }\n    sea resto = url[inicio..largo(url)]\n    sea barra = _posicion(resto, \"/\", 0)\n    si barra >= 0 {\n        retorna resto[0..barra]\n    }\n    retorna resto\n}\n\nfuncion ruta(url) {\n    sea inicio = _posicion(url, \"://\", 0)\n    si inicio >= 0 {\n        inicio = inicio + 3\n    } sino {\n        inicio = 0\n    }\n    sea resto = url[inicio..largo(url)]\n    sea barra = _posicion(resto, \"/\", 0)\n    si barra < 0 { retorna \"/\" }\n    sea camino = resto[barra..largo(resto)]\n    sea signo = _posicion(camino, \"?\", 0)\n    si signo >= 0 {\n        camino = camino[0..signo]\n    }\n    retorna camino\n}\n\nfuncion sin_consulta(url) {\n    sea signo = _posicion(url, \"?\", 0)\n    si signo < 0 { retorna url }\n    retorna url[0..signo]\n}\n\nsea params = parametros\nsea build = construir\nsea domain = dominio\nsea path = ruta\nsea without_query = sin_consulta\n" },
  { es: "html", en: "html-tools", alias: ["html_tools"],
    funciones: [["escapar","escape"],["etiqueta","tag"],["enlace","link"],["lista","list"],["imagen","image"]],
    fuente: "// brakvo:es\n// modulo: html | html-tools | funciones: escapar=escape,etiqueta=tag,enlace=link,lista=list,imagen=image\n// HTML seguro: todo texto de usuario se escapa antes de entrar.\nusar \"xml\"\n\nfuncion escapar(t) {\n    retorna xml.escapar(texto(t))\n}\n\nfuncion etiqueta(nombre, contenido) {\n    retorna \"<\" + nombre + \">\" + escapar(contenido) + \"</\" + nombre + \">\"\n}\n\nfuncion enlace(url, texto_enlace) {\n    retorna \"<a href=\\\"\" + escapar(url) + \"\\\">\" + escapar(texto_enlace) + \"</a>\"\n}\n\nfuncion lista(elementos) {\n    sea salida = \"<ul>\"\n    para elemento en elementos {\n        salida = salida + \"<li>\" + escapar(elemento) + \"</li>\"\n    }\n    retorna salida + \"</ul>\"\n}\n\nfuncion imagen(url, alternativo) {\n    retorna \"<img src=\\\"\" + escapar(url) + \"\\\" alt=\\\"\" + escapar(alternativo) + \"\\\">\"\n}\n\nsea escape = escapar\nsea tag = etiqueta\nsea link = enlace\nsea list = lista\nsea image = imagen\n" },
  { es: "markdown", en: "markdown", alias: [],
    funciones: [["a_html","to_html"],["titulo","heading"],["negrita","bold"],["enlace","link"]],
    fuente: "// brakvo:es\n// modulo: markdown | markdown | funciones: a_html=to_html,titulo=heading,negrita=bold,enlace=link\n// Markdown minimo a HTML seguro: titulos #, ##, negrita **, listas -\n// y parrafos. El texto se escapa primero; nada de HTML crudo.\nusar \"html\"\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" {\n            agregar(salida, actual)\n            actual = \"\"\n        } sino {\n            actual = actual + t[i]\n        }\n    }\n    agregar(salida, actual)\n    retorna salida\n}\n\nfuncion _negritas(linea) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(linea) {\n        si i + 1 < largo(linea) && linea[i] == \"*\" && linea[i + 1] == \"*\" {\n            sea cierre = -1\n            sea j = i + 2\n            mientras j + 1 < largo(linea) {\n                si linea[j] == \"*\" && linea[j + 1] == \"*\" {\n                    cierre = j\n                    j = largo(linea)\n                } sino {\n                    j = j + 1\n                }\n            }\n            si cierre > i + 2 {\n                salida = salida + \"<strong>\" + linea[i + 2..cierre] + \"</strong>\"\n                i = cierre + 2\n            } sino {\n                salida = salida + linea[i]\n                i = i + 1\n            }\n        } sino {\n            salida = salida + linea[i]\n            i = i + 1\n        }\n    }\n    retorna salida\n}\n\nfuncion titulo(nivel, texto_titulo) {\n    sea n = nivel\n    si n < 1 { n = 1 }\n    si n > 6 { n = 6 }\n    sea marca = \"h\" + texto(n)\n    retorna \"<\" + marca + \">\" + html.escapar(texto_titulo) + \"</\" + marca + \">\"\n}\n\nfuncion negrita(t) {\n    retorna \"**\" + t + \"**\"\n}\n\nfuncion enlace(texto_enlace, url) {\n    retorna \"[\" + texto_enlace + \"](\" + url + \")\"\n}\n\nfuncion a_html(t) {\n    sea salida = \"\"\n    sea en_lista = falso\n    para linea_cruda en _lineas(t) {\n        sea linea = html.escapar(linea_cruda)\n        si largo(linea) > 3 && linea[0..3] == \"## \" {\n            si en_lista { salida = salida + \"</ul>\"  en_lista = falso }\n            salida = salida + \"<h2>\" + _negritas(linea[3..largo(linea)]) + \"</h2>\"\n        } sino si largo(linea) > 2 && linea[0..2] == \"# \" {\n            si en_lista { salida = salida + \"</ul>\"  en_lista = falso }\n            salida = salida + \"<h1>\" + _negritas(linea[2..largo(linea)]) + \"</h1>\"\n        } sino si largo(linea) > 2 && linea[0..2] == \"- \" {\n            si !en_lista { salida = salida + \"<ul>\"  en_lista = verdadero }\n            salida = salida + \"<li>\" + _negritas(linea[2..largo(linea)]) + \"</li>\"\n        } sino si linea == \"\" {\n            si en_lista { salida = salida + \"</ul>\"  en_lista = falso }\n        } sino {\n            si en_lista { salida = salida + \"</ul>\"  en_lista = falso }\n            salida = salida + \"<p>\" + _negritas(linea) + \"</p>\"\n        }\n    }\n    si en_lista { salida = salida + \"</ul>\" }\n    retorna salida\n}\n\nsea to_html = a_html\nsea heading = titulo\nsea bold = negrita\nsea link = enlace\n" },
  { es: "rutas-web", en: "web-routes", alias: ["rutas_web","web_routes"],
    funciones: [["coincidir","matches"],["es_parametro","is_param"],["parametros_de","params_of"],["construir","build"]],
    fuente: "// brakvo:es\n// modulo: rutas-web | web-routes | funciones: coincidir=matches,es_parametro=is_param,parametros_de=params_of,construir=build\n// Rutas web con parametros: /usuario/:id casa con /usuario/7.\n\nfuncion _segmentos(ruta) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(ruta) {\n        si ruta[i] == \"/\" {\n            si actual != \"\" {\n                agregar(salida, actual)\n                actual = \"\"\n            }\n        } sino {\n            actual = actual + ruta[i]\n        }\n    }\n    si actual != \"\" { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion es_parametro(segmento) {\n    retorna largo(segmento) > 1 && segmento[0] == \":\"\n}\n\nfuncion parametros_de(patron, ruta) {\n    sea partes_patron = _segmentos(patron)\n    sea partes_ruta = _segmentos(ruta)\n    si largo(partes_patron) != largo(partes_ruta) { retorna nulo }\n    sea salida = {}\n    para i en 0..largo(partes_patron) {\n        si es_parametro(partes_patron[i]) {\n            salida[partes_patron[i][1..largo(partes_patron[i])]] = partes_ruta[i]\n        } sino si partes_patron[i] != partes_ruta[i] {\n            retorna nulo\n        }\n    }\n    retorna salida\n}\n\nfuncion coincidir(patron, ruta) {\n    retorna parametros_de(patron, ruta) != nulo\n}\n\nfuncion construir(patron, params) {\n    sea salida = \"\"\n    para segmento en _segmentos(patron) {\n        si es_parametro(segmento) {\n            sea nombre = segmento[1..largo(segmento)]\n            si nombre en params {\n                salida = salida + \"/\" + texto(params[nombre])\n            } sino {\n                salida = salida + \"/\" + segmento\n            }\n        } sino {\n            salida = salida + \"/\" + segmento\n        }\n    }\n    si salida == \"\" { retorna \"/\" }\n    retorna salida\n}\n\nsea matches = coincidir\nsea is_param = es_parametro\nsea params_of = parametros_de\nsea build = construir\n" },
  { es: "estado-web", en: "web-state", alias: ["estado_web","web_state"],
    funciones: [["estado_nuevo","new_state"],["obtener","get"],["poner","set"],["suscribir","subscribe"],["notificar","notify"]],
    fuente: "// brakvo:es\n// modulo: estado-web | web-state | funciones: estado_nuevo=new_state,obtener=get,poner=set,suscribir=subscribe,notificar=notify\n// Estado reactivo simple: al poner un valor nuevo avisa a suscriptores\n// (funciones tuyas que reciben el valor).\n\nfuncion estado_nuevo(inicial) {\n    retorna {\"valor\": inicial, \"suscriptores\": []}\n}\n\nfuncion obtener(estado) {\n    retorna estado[\"valor\"]\n}\n\nfuncion suscribir(estado, funcion_aviso) {\n    sea lista = estado[\"suscriptores\"]\n    agregar(lista, funcion_aviso)\n    estado[\"suscriptores\"] = lista\n    retorna largo(lista)\n}\n\nfuncion notificar(estado) {\n    sea avisados = 0\n    para aviso en estado[\"suscriptores\"] {\n        aviso(estado[\"valor\"])\n        avisados = avisados + 1\n    }\n    retorna avisados\n}\n\nfuncion poner(estado, nuevo) {\n    si estado[\"valor\"] == nuevo {\n        retorna 0\n    }\n    estado[\"valor\"] = nuevo\n    retorna notificar(estado)\n}\n\nsea new_state = estado_nuevo\nsea get = obtener\nsea set = poner\nsea subscribe = suscribir\nsea notify = notificar\n" },
  { es: "tablas", en: "tables", alias: [],
    funciones: [["tabla_html","html_table"],["encabezados","headers"],["fila_html","row_html"],["celda","cell"]],
    fuente: "// brakvo:es\n// modulo: tablas | tables | funciones: tabla_html=html_table,encabezados=headers,fila_html=row_html,celda=cell\n// Tablas HTML desde listas de mapas, con escape seguro.\nusar \"html\"\n\nfuncion encabezados(filas) {\n    si largo(filas) == 0 { retorna [] }\n    retorna claves(filas[0])\n}\n\nfuncion celda(valor) {\n    retorna \"<td>\" + html.escapar(valor) + \"</td>\"\n}\n\nfuncion fila_html(fila, columnas) {\n    sea salida = \"<tr>\"\n    para columna en columnas {\n        si columna en fila {\n            salida = salida + celda(fila[columna])\n        } sino {\n            salida = salida + \"<td></td>\"\n        }\n    }\n    retorna salida + \"</tr>\"\n}\n\nfuncion tabla_html(filas) {\n    si largo(filas) == 0 { retorna \"<table></table>\" }\n    sea columnas = encabezados(filas)\n    sea salida = \"<table><thead><tr>\"\n    para columna en columnas {\n        salida = salida + \"<th>\" + html.escapar(columna) + \"</th>\"\n    }\n    salida = salida + \"</tr></thead><tbody>\"\n    para fila en filas {\n        salida = salida + fila_html(fila, columnas)\n    }\n    retorna salida + \"</tbody></table>\"\n}\n\nsea html_table = tabla_html\nsea headers = encabezados\nsea row_html = fila_html\nsea cell = celda\n" },
  { es: "notificaciones", en: "notifications", alias: [],
    funciones: [["cola_nueva","new_queue"],["avisar","notify"],["sin_leer","unread"],["marcar_leidas","mark_read"],["resumen","summary"]],
    fuente: "// brakvo:es\n// modulo: notificaciones | notifications | funciones: cola_nueva=new_queue,avisar=notify,sin_leer=unread,marcar_leidas=mark_read,resumen=summary\n// Notificaciones en cola con tipo y estado de lectura.\n\nfuncion cola_nueva() {\n    retorna {\"avisos\": []}\n}\n\nfuncion avisar(cola, tipo, mensaje) {\n    sea lista = cola[\"avisos\"]\n    agregar(lista, {\"tipo\": tipo, \"mensaje\": mensaje, \"leida\": falso})\n    cola[\"avisos\"] = lista\n    retorna largo(lista)\n}\n\nfuncion sin_leer(cola) {\n    sea total = 0\n    para aviso en cola[\"avisos\"] {\n        si !aviso[\"leida\"] { total = total + 1 }\n    }\n    retorna total\n}\n\nfuncion marcar_leidas(cola) {\n    sea marcadas = 0\n    para aviso en cola[\"avisos\"] {\n        si !aviso[\"leida\"] {\n            aviso[\"leida\"] = verdadero\n            marcadas = marcadas + 1\n        }\n    }\n    retorna marcadas\n}\n\nfuncion resumen(cola) {\n    sea pendientes = sin_leer(cola)\n    si pendientes == 0 {\n        retorna \"Sin notificaciones nuevas\"\n    }\n    retorna texto(pendientes) + \" notificacion(es) sin leer\"\n}\n\nsea new_queue = cola_nueva\nsea notify = avisar\nsea unread = sin_leer\nsea mark_read = marcar_leidas\nsea summary = resumen\n" },
  { es: "accesibilidad", en: "accessibility", alias: [],
    funciones: [["luminancia","luminance"],["contraste","contrast"],["cumple_wcag","meets_wcag"],["texto_alternativo","alt_text"]],
    fuente: "// brakvo:es\n// modulo: accesibilidad | accessibility | funciones: luminancia=luminance,contraste=contrast,cumple_wcag=meets_wcag,texto_alternativo=alt_text\n// Accesibilidad: contraste WCAG entre colores #RRGGBB y texto\n// alternativo seguro.\nusar \"matematicas\"\n\nfuncion _valor_hex(c) {\n    sea digitos = \"0123456789abcdef\"\n    sea mayusculas = \"ABCDEF\"\n    para i en 0..largo(digitos) {\n        si digitos[i] == c { retorna i }\n    }\n    para i en 0..largo(mayusculas) {\n        si mayusculas[i] == c { retorna i + 10 }\n    }\n    retorna 0\n}\n\nfuncion _canal(hex, posicion) {\n    sea valor = _valor_hex(hex[posicion]) * 16 + _valor_hex(hex[posicion + 1])\n    sea s = valor / 255\n    si s <= 0.03928 {\n        retorna s / 12.92\n    }\n    retorna matematicas.potencia((s + 0.055) / 1.055, 2.4)\n}\n\nfuncion luminancia(hex) {\n    sea limpio = hex\n    si largo(limpio) > 0 && limpio[0] == \"#\" {\n        limpio = limpio[1..largo(limpio)]\n    }\n    si largo(limpio) != 6 { retorna 0 }\n    retorna 0.2126 * _canal(limpio, 0) + 0.7152 * _canal(limpio, 2) +\n        0.0722 * _canal(limpio, 4)\n}\n\nfuncion contraste(color_a, color_b) {\n    sea la = luminancia(color_a)\n    sea lb = luminancia(color_b)\n    sea mayor = la\n    sea menor = lb\n    si lb > la {\n        mayor = lb\n        menor = la\n    }\n    retorna (mayor + 0.05) / (menor + 0.05)\n}\n\nfuncion cumple_wcag(texto_color, fondo, texto_grande) {\n    sea minimo = 4.5\n    si texto_grande { minimo = 3 }\n    retorna contraste(texto_color, fondo) >= minimo\n}\n\nfuncion texto_alternativo(descripcion, decorativa) {\n    si decorativa { retorna \"\" }\n    si descripcion == \"\" { retorna \"Imagen sin descripcion\" }\n    retorna descripcion\n}\n\nsea luminance = luminancia\nsea contrast = contraste\nsea meets_wcag = cumple_wcag\nsea alt_text = texto_alternativo\n" },
  { es: "seo", en: "seo", alias: [],
    funciones: [["slug","slug"],["meta_descripcion","meta_description"],["meta_titulo","meta_title"],["recortar_descripcion","trim_description"]],
    fuente: "// brakvo:es\n// modulo: seo | seo | funciones: slug=slug,meta_descripcion=meta_description,meta_titulo=meta_title,recortar_descripcion=trim_description\n// SEO basico: slug limpio, meta tags seguros y descripcion recortada.\nusar \"html\"\n\nfuncion slug(titulo) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ\"\n    sea con_acento = \"áéíóúüñ\"\n    sea sin_acento = \"aeiouun\"\n    sea salida = \"\"\n    sea guion_pendiente = falso\n    para i en 0..largo(titulo) {\n        sea c = titulo[i]\n        para j en 0..largo(mayusculas) {\n            si mayusculas[j] == c { c = minusculas[j] }\n        }\n        para j en 0..largo(con_acento) {\n            si con_acento[j] == c { c = sin_acento[j] }\n        }\n        si (c >= \"a\" && c <= \"z\") || (c >= \"0\" && c <= \"9\") {\n            si guion_pendiente && largo(salida) > 0 {\n                salida = salida + \"-\"\n            }\n            guion_pendiente = falso\n            salida = salida + c\n        } sino {\n            guion_pendiente = verdadero\n        }\n    }\n    retorna salida\n}\n\nfuncion recortar_descripcion(texto_entrada, maximo) {\n    si largo(texto_entrada) <= maximo { retorna texto_entrada }\n    sea corte = maximo - 3\n    si corte < 0 { corte = 0 }\n    mientras corte > 0 && texto_entrada[corte] != \" \" {\n        corte = corte - 1\n    }\n    si corte == 0 { corte = maximo - 3 }\n    retorna texto_entrada[0..corte] + \"...\"\n}\n\nfuncion meta_descripcion(descripcion) {\n    retorna \"<meta name=\\\"description\\\" content=\\\"\" +\n        html.escapar(recortar_descripcion(descripcion, 160)) + \"\\\">\"\n}\n\nfuncion meta_titulo(titulo) {\n    retorna \"<title>\" + html.escapar(titulo) + \"</title>\"\n}\n\nsea meta_description = meta_descripcion\nsea meta_title = meta_titulo\nsea trim_description = recortar_descripcion\n" },
  { es: "almacenamiento", en: "storage", alias: [],
    funciones: [["almacen_nuevo","new_store"],["guardar","save"],["leer","load"],["borrar","remove"],["exportar_json","export_json"]],
    fuente: "// brakvo:es\n// modulo: almacenamiento | storage | funciones: almacen_nuevo=new_store,guardar=save,leer=load,borrar=remove,exportar_json=export_json\n// Almacenamiento en memoria con exportacion JSON segura: el mismo\n// codigo sirve en web, CLI y compilado sin tocar disco sin permiso.\nusar \"json\"\n\nfuncion almacen_nuevo() {\n    retorna {\"datos\": {}}\n}\n\nfuncion guardar(almacen, clave, valor) {\n    almacen[\"datos\"][clave] = valor\n    retorna almacen\n}\n\nfuncion leer(almacen, clave, defecto) {\n    si clave en almacen[\"datos\"] {\n        retorna almacen[\"datos\"][clave]\n    }\n    retorna defecto\n}\n\nfuncion borrar(almacen, clave) {\n    si !(clave en almacen[\"datos\"]) { retorna falso }\n    sea nuevos = {}\n    para k en claves(almacen[\"datos\"]) {\n        si k != clave { nuevos[k] = almacen[\"datos\"][k] }\n    }\n    almacen[\"datos\"] = nuevos\n    retorna verdadero\n}\n\nfuncion exportar_json(almacen) {\n    retorna json.codificar(almacen[\"datos\"])\n}\n\nsea new_store = almacen_nuevo\nsea save = guardar\nsea load = leer\nsea remove = borrar\nsea export_json = exportar_json\n" },
  { es: "facturas", en: "invoices", alias: [],
    funciones: [["subtotal","subtotal"],["impuesto","tax"],["total","total"],["numero_factura","invoice_number"],["resumen","summary"]],
    fuente: "// brakvo:es\n// modulo: facturas | invoices | funciones: subtotal=subtotal,impuesto=tax,total=total,numero_factura=invoice_number,resumen=summary\n// Facturas: lineas {\"descripcion\",\"cantidad\",\"precio\"}, impuesto en\n// porcentaje y total redondeado a centavos.\nusar \"matematicas\"\n\nfuncion _centavos(valor) {\n    retorna matematicas.redondear(valor, 2)\n}\n\nfuncion subtotal(lineas) {\n    sea total_lineas = 0\n    para linea en lineas {\n        total_lineas = total_lineas + linea[\"cantidad\"] * linea[\"precio\"]\n    }\n    retorna _centavos(total_lineas)\n}\n\nfuncion impuesto(lineas, porcentaje) {\n    retorna _centavos(subtotal(lineas) * porcentaje / 100)\n}\n\nfuncion total(lineas, porcentaje) {\n    retorna _centavos(subtotal(lineas) + impuesto(lineas, porcentaje))\n}\n\nfuncion numero_factura(serie, consecutivo) {\n    sea numero = texto(consecutivo)\n    mientras largo(numero) < 4 {\n        numero = \"0\" + numero\n    }\n    retorna serie + \"-\" + numero\n}\n\nfuncion resumen(lineas, porcentaje) {\n    retorna \"Subtotal $\" + texto(subtotal(lineas)) +\n        \" + impuesto $\" + texto(impuesto(lineas, porcentaje)) +\n        \" = $\" + texto(total(lineas, porcentaje))\n}\n\nsea tax = impuesto\nsea invoice_number = numero_factura\nsea summary = resumen\n" },
  { es: "clientes", en: "customers", alias: [],
    funciones: [["buscar","find"],["ordenar_por_compras","sort_by_purchases"],["nivel","level"],["total_compras","total_purchases"]],
    fuente: "// brakvo:es\n// modulo: clientes | customers | funciones: buscar=find,ordenar_por_compras=sort_by_purchases,nivel=level,total_compras=total_purchases\n// Clientes como mapas {\"nombre\",\"compras\"}: buscar y clasificar.\n\nfuncion _contiene_texto(t, busca) {\n    sea limite = largo(t) - largo(busca)\n    para i en 0..limite + 1 {\n        si t[i..i + largo(busca)] == busca { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion buscar(clientes, texto_busca) {\n    sea salida = []\n    para cliente en clientes {\n        si _contiene_texto(cliente[\"nombre\"], texto_busca) {\n            agregar(salida, cliente)\n        }\n    }\n    retorna salida\n}\n\nfuncion ordenar_por_compras(clientes) {\n    sea salida = []\n    para cliente en clientes { agregar(salida, cliente) }\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..n - 1 - i {\n            si salida[j][\"compras\"] < salida[j + 1][\"compras\"] {\n                sea tmp = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = tmp\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion nivel(cliente) {\n    si cliente[\"compras\"] >= 1000 { retorna \"oro\" }\n    si cliente[\"compras\"] >= 250 { retorna \"plata\" }\n    si cliente[\"compras\"] > 0 { retorna \"bronce\" }\n    retorna \"nuevo\"\n}\n\nfuncion total_compras(clientes) {\n    sea total = 0\n    para cliente en clientes {\n        total = total + cliente[\"compras\"]\n    }\n    retorna total\n}\n\nsea find = buscar\nsea sort_by_purchases = ordenar_por_compras\nsea level = nivel\nsea total_purchases = total_compras\n" },
  { es: "ventas", en: "sales", alias: [],
    funciones: [["total_dia","day_total"],["promedio","average"],["mejor_producto","best_product"],["por_producto","by_product"]],
    fuente: "// brakvo:es\n// modulo: ventas | sales | funciones: total_dia=day_total,promedio=average,mejor_producto=best_product,por_producto=by_product\n// Ventas como mapas {\"producto\",\"monto\"}: totales y mejor producto.\nusar \"matematicas\"\n\nfuncion total_dia(ventas) {\n    sea total = 0\n    para venta en ventas {\n        total = total + venta[\"monto\"]\n    }\n    retorna matematicas.redondear(total, 2)\n}\n\nfuncion promedio(ventas) {\n    si largo(ventas) == 0 { retorna 0 }\n    retorna matematicas.redondear(total_dia(ventas) / largo(ventas), 2)\n}\n\nfuncion por_producto(ventas) {\n    sea totales = {}\n    para venta en ventas {\n        sea producto = venta[\"producto\"]\n        si producto en totales {\n            totales[producto] = totales[producto] + venta[\"monto\"]\n        } sino {\n            totales[producto] = venta[\"monto\"]\n        }\n    }\n    retorna totales\n}\n\nfuncion mejor_producto(ventas) {\n    si largo(ventas) == 0 { retorna \"\" }\n    sea totales = por_producto(ventas)\n    sea mejor = \"\"\n    sea mayor = -1\n    para producto en claves(totales) {\n        si totales[producto] > mayor {\n            mayor = totales[producto]\n            mejor = producto\n        }\n    }\n    retorna mejor\n}\n\nsea day_total = total_dia\nsea average = promedio\nsea best_product = mejor_producto\nsea by_product = por_producto\n" },
  { es: "impuestos", en: "taxes", alias: [],
    funciones: [["ivu_pr","pr_sales_tax"],["con_impuesto","with_tax"],["sin_impuesto","without_tax"],["impuesto_de","tax_amount"]],
    fuente: "// brakvo:es\n// modulo: impuestos | taxes | funciones: ivu_pr=pr_sales_tax,con_impuesto=with_tax,sin_impuesto=without_tax,impuesto_de=tax_amount\n// Impuestos: IVU de Puerto Rico 11.5% y precio con/sin impuesto.\nusar \"matematicas\"\n\nfuncion ivu_pr() {\n    retorna 11.5\n}\n\nfuncion _centavos(valor) {\n    retorna matematicas.redondear(valor, 2)\n}\n\nfuncion impuesto_de(precio, porcentaje) {\n    retorna _centavos(precio * porcentaje / 100)\n}\n\nfuncion con_impuesto(precio, porcentaje) {\n    retorna _centavos(precio + impuesto_de(precio, porcentaje))\n}\n\nfuncion sin_impuesto(precio_con, porcentaje) {\n    retorna _centavos(precio_con / (1 + porcentaje / 100))\n}\n\nsea pr_sales_tax = ivu_pr\nsea with_tax = con_impuesto\nsea without_tax = sin_impuesto\nsea tax_amount = impuesto_de\n" },
  { es: "nomina", en: "payroll", alias: [],
    funciones: [["pago_bruto","gross_pay"],["horas_extra","overtime_hours"],["neto_simple","net_simple"],["pago_semanal","weekly_pay"]],
    fuente: "// brakvo:es\n// modulo: nomina | payroll | funciones: pago_bruto=gross_pay,horas_extra=overtime_hours,neto_simple=net_simple,pago_semanal=weekly_pay\n// Nomina simple: horas hasta 40 a tarifa normal, extra a tiempo y medio.\nusar \"matematicas\"\n\nfuncion _centavos(valor) {\n    retorna matematicas.redondear(valor, 2)\n}\n\nfuncion horas_extra(horas) {\n    si horas > 40 { retorna horas - 40 }\n    retorna 0\n}\n\nfuncion pago_bruto(horas, tarifa) {\n    sea normales = horas\n    si normales > 40 { normales = 40 }\n    retorna _centavos(normales * tarifa + horas_extra(horas) * tarifa * 1.5)\n}\n\nfuncion neto_simple(bruto, porcentaje_descuento) {\n    retorna _centavos(bruto * (1 - porcentaje_descuento / 100))\n}\n\nfuncion pago_semanal(horas, tarifa, porcentaje_descuento) {\n    retorna neto_simple(pago_bruto(horas, tarifa), porcentaje_descuento)\n}\n\nsea gross_pay = pago_bruto\nsea overtime_hours = horas_extra\nsea net_simple = neto_simple\nsea weekly_pay = pago_semanal\n" },
  { es: "prestamos", en: "loans", alias: [],
    funciones: [["cuota_mensual","monthly_payment"],["interes_total","total_interest"],["total_pagado","total_paid"],["tabla_corta","short_schedule"]],
    fuente: "// brakvo:es\n// modulo: prestamos | loans | funciones: cuota_mensual=monthly_payment,interes_total=total_interest,total_pagado=total_paid,tabla_corta=short_schedule\n// Prestamos: cuota mensual con interes anual y tabla corta de saldos.\nusar \"matematicas\"\n\nfuncion _centavos(valor) {\n    retorna matematicas.redondear(valor, 2)\n}\n\nfuncion cuota_mensual(principal, interes_anual, meses) {\n    si meses <= 0 { retorna 0 }\n    si interes_anual == 0 {\n        retorna _centavos(principal / meses)\n    }\n    sea r = interes_anual / 100 / 12\n    sea factor = matematicas.potencia(1 + r, meses)\n    retorna _centavos(principal * r * factor / (factor - 1))\n}\n\nfuncion total_pagado(principal, interes_anual, meses) {\n    retorna _centavos(cuota_mensual(principal, interes_anual, meses) * meses)\n}\n\nfuncion interes_total(principal, interes_anual, meses) {\n    retorna _centavos(total_pagado(principal, interes_anual, meses) - principal)\n}\n\nfuncion tabla_corta(principal, interes_anual, meses, filas) {\n    sea cuota = cuota_mensual(principal, interes_anual, meses)\n    sea r = interes_anual / 100 / 12\n    sea saldo = principal\n    sea salida = []\n    sea tope = filas\n    si tope > meses { tope = meses }\n    para mes en 1..tope + 1 {\n        sea interes = _centavos(saldo * r)\n        saldo = _centavos(saldo + interes - cuota)\n        si saldo < 0 { saldo = 0 }\n        agregar(salida, {\"mes\": mes, \"cuota\": cuota, \"interes\": interes, \"saldo\": saldo})\n    }\n    retorna salida\n}\n\nsea monthly_payment = cuota_mensual\nsea total_interest = interes_total\nsea total_paid = total_pagado\nsea short_schedule = tabla_corta\n" },
];
// </tanda3-defs>
/* Librerías tanda-04 en Brakvo puro: generado por
   librerias/tanda-04/generar-embebido.mjs — no editar a mano. */
// <tanda4-defs>
const TANDA4_DEFS = [
  { es: "presupuestos", en: "budgets", alias: [],
    funciones: [["restante","remaining"],["porcentaje","percent_used"],["alerta","alert"],["excedido","is_over"],["cuidado","is_warning"]],
    fuente: "// brakvo:es\n// modulo: presupuestos | budgets | funciones: restante=remaining,porcentaje=percent_used,alerta=alert,excedido=is_over,cuidado=is_warning\n// Presupuesto: cuanto queda, porcentaje usado y alerta al pasar el 80%.\n\nfuncion restante(total, gastado) {\n    retorna total - gastado\n}\n\nfuncion porcentaje(total, gastado) {\n    si total <= 0 { retorna 0 }\n    retorna gastado / total * 100\n}\n\nfuncion excedido(total, gastado) {\n    retorna gastado > total\n}\n\nfuncion cuidado(total, gastado) {\n    retorna porcentaje(total, gastado) >= 80 && !excedido(total, gastado)\n}\n\nfuncion alerta(total, gastado) {\n    si excedido(total, gastado) { retorna \"excedido\" }\n    si cuidado(total, gastado) { retorna \"cuidado\" }\n    retorna \"bien\"\n}\n\nsea remaining = restante\nsea percent_used = porcentaje\nsea alert = alerta\nsea is_over = excedido\nsea is_warning = cuidado\n" },
  { es: "citas", en: "appointments", alias: [],
    funciones: [["choca","conflicts"],["hay_choque","has_conflict"],["ordenar","sort"],["huecos","free_slots"]],
    fuente: "// brakvo:es\n// modulo: citas | appointments | funciones: choca=conflicts,hay_choque=has_conflict,ordenar=sort,huecos=free_slots\n// Citas con inicio/fin en horas: choque de horarios y huecos libres.\n\nfuncion choca(a, b) {\n    retorna a[\"inicio\"] < b[\"fin\"] && b[\"inicio\"] < a[\"fin\"]\n}\n\nfuncion hay_choque(citas, nueva) {\n    para c en citas {\n        si choca(c, nueva) { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion ordenar(citas) {\n    sea salida = []\n    para c en citas { agregar(salida, c) }\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..n - 1 {\n            si salida[j][\"inicio\"] > salida[j + 1][\"inicio\"] {\n                sea tmp = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = tmp\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion huecos(citas, dia_inicio, dia_fin) {\n    sea ordenadas = ordenar(citas)\n    sea salida = []\n    sea cursor = dia_inicio\n    para c en ordenadas {\n        si c[\"inicio\"] > cursor {\n            agregar(salida, {\"inicio\": cursor, \"fin\": minimo(c[\"inicio\"], dia_fin)})\n        }\n        si c[\"fin\"] > cursor { cursor = c[\"fin\"] }\n    }\n    si cursor < dia_fin {\n        agregar(salida, {\"inicio\": cursor, \"fin\": dia_fin})\n    }\n    retorna salida\n}\n\nsea conflicts = choca\nsea has_conflict = hay_choque\nsea sort = ordenar\nsea free_slots = huecos\n" },
  { es: "envios", en: "shipping", alias: [],
    funciones: [["costo","cost"],["dias","days"],["gratis","free_over"],["estimado","estimate"]],
    fuente: "// brakvo:es\n// modulo: envios | shipping | funciones: costo=cost,dias=days,gratis=free_over,estimado=estimate\n// Envios: costo por peso y zona, dias estimados y envio gratis desde un minimo.\n\nfuncion _tarifas(zona) {\n    si zona == \"local\" { retorna [3.99, 2] }\n    si zona == \"pr\" { retorna [5.99, 3] }\n    si zona == \"us\" { retorna [9.99, 5] }\n    retorna [24.99, 12]\n}\n\nfuncion costo(peso_kg, zona) {\n    sea t = _tarifas(zona)\n    sea peso = maximo(peso_kg, 0)\n    retorna t[0] + peso * t[1]\n}\n\nfuncion dias(zona) {\n    si zona == \"local\" { retorna 1 }\n    si zona == \"pr\" { retorna 3 }\n    si zona == \"us\" { retorna 5 }\n    retorna 12\n}\n\nfuncion gratis(total_compra, minimo_compra) {\n    retorna total_compra >= minimo_compra\n}\n\nfuncion estimado(peso_kg, zona) {\n    retorna {\"costo\": costo(peso_kg, zona), \"dias\": dias(zona), \"zona\": zona}\n}\n\nsea cost = costo\nsea days = dias\nsea free_over = gratis\nsea estimate = estimado\n" },
  { es: "inventario", en: "inventory", alias: [],
    funciones: [["bajo_stock","low_stock"],["valor","value"],["reordenar","reorder_qty"],["total_unidades","total_units"]],
    fuente: "// brakvo:es\n// modulo: inventario | inventory | funciones: bajo_stock=low_stock,valor=value,reordenar=reorder_qty,total_unidades=total_units\n// Inventario: productos bajo el minimo, valor total y cantidad a reordenar.\n\nfuncion bajo_stock(productos) {\n    sea salida = []\n    para p en productos {\n        si p[\"cantidad\"] <= p[\"minimo\"] { agregar(salida, p[\"nombre\"]) }\n    }\n    retorna salida\n}\n\nfuncion valor(productos) {\n    sea total = 0\n    para p en productos {\n        total = total + p[\"cantidad\"] * p[\"precio\"]\n    }\n    retorna total\n}\n\nfuncion reordenar(producto) {\n    si producto[\"cantidad\"] > producto[\"minimo\"] { retorna 0 }\n    retorna producto[\"minimo\"] * 2 - producto[\"cantidad\"]\n}\n\nfuncion total_unidades(productos) {\n    sea total = 0\n    para p en productos { total = total + p[\"cantidad\"] }\n    retorna total\n}\n\nsea low_stock = bajo_stock\nsea value = valor\nsea reorder_qty = reordenar\nsea total_units = total_unidades\n" },
  { es: "animacion", en: "animation", alias: [],
    funciones: [["interpolar","lerp"],["suave","ease_in_out"],["fotograma","frame"],["rebote","bounce_out"]],
    fuente: "// brakvo:es\n// modulo: animacion | animation | funciones: interpolar=lerp,suave=ease_in_out,fotograma=frame,rebote=bounce_out\n// Animacion: interpolacion lineal, easing suave, fotogramas y rebote.\n\nfuncion _limitar01(t) {\n    retorna minimo(1, maximo(0, t))\n}\n\nfuncion interpolar(a, b, t) {\n    retorna a + (b - a) * _limitar01(t)\n}\n\nfuncion suave(t) {\n    sea x = _limitar01(t)\n    retorna x * x * (3 - 2 * x)\n}\n\nfuncion fotograma(tiempo, fps, total) {\n    si total <= 0 || fps <= 0 { retorna 0 }\n    sea paso = tiempo * fps\n    sea entero = paso - paso % 1\n    si paso < 0 { entero = 0 }\n    retorna entero % total\n}\n\nfuncion rebote(t) {\n    sea x = _limitar01(t)\n    si x < 1 / 2.75 { retorna 7.5625 * x * x }\n    si x < 2 / 2.75 {\n        sea y = x - 1.5 / 2.75\n        retorna 7.5625 * y * y + 0.75\n    }\n    si x < 2.5 / 2.75 {\n        sea y = x - 2.25 / 2.75\n        retorna 7.5625 * y * y + 0.9375\n    }\n    sea y = x - 2.625 / 2.75\n    retorna 7.5625 * y * y + 0.984375\n}\n\nsea lerp = interpolar\nsea ease_in_out = suave\nsea frame = fotograma\nsea bounce_out = rebote\n" },
  { es: "particulas", en: "particles", alias: [],
    funciones: [["crear","create"],["paso","step"],["vivas","alive_count"],["paso_todas","step_all"]],
    fuente: "// brakvo:es\n// modulo: particulas | particles | funciones: crear=create,paso=step,vivas=alive_count,paso_todas=step_all\n// Particulas por formulas: crear, avanzar con gravedad y contar las vivas.\n\nfuncion crear(x, y, vx, vy, vida) {\n    retorna {\"x\": x, \"y\": y, \"vx\": vx, \"vy\": vy, \"vida\": vida}\n}\n\nfuncion paso(particula, dt, gravedad) {\n    sea vy = particula[\"vy\"] + gravedad * dt\n    retorna {\n        \"x\": particula[\"x\"] + particula[\"vx\"] * dt,\n        \"y\": particula[\"y\"] + vy * dt,\n        \"vx\": particula[\"vx\"],\n        \"vy\": vy,\n        \"vida\": particula[\"vida\"] - dt\n    }\n}\n\nfuncion vivas(particulas) {\n    sea total = 0\n    para p en particulas {\n        si p[\"vida\"] > 0 { total = total + 1 }\n    }\n    retorna total\n}\n\nfuncion paso_todas(particulas, dt, gravedad) {\n    sea salida = []\n    para p en particulas {\n        sea nueva = paso(p, dt, gravedad)\n        si nueva[\"vida\"] > 0 { agregar(salida, nueva) }\n    }\n    retorna salida\n}\n\nsea create = crear\nsea step = paso\nsea alive_count = vivas\nsea step_all = paso_todas\n" },
  { es: "camara", en: "camera", alias: [],
    funciones: [["orbital","orbit"],["zoom","zoom"],["fov","fov"],["mirar_a","look_at"]],
    fuente: "// brakvo:es\n// modulo: camara | camera | funciones: orbital=orbit,zoom=zoom,fov=fov,mirar_a=look_at\n// Camara orbital: posicion alrededor de un centro, zoom, campo de vision y direccion al objetivo.\nusar \"matematicas\"\n\nfuncion orbital(centro_x, centro_y, radio, angulo_grados) {\n    sea rad = angulo_grados * matematicas.pi / 180\n    retorna {\n        \"x\": centro_x + radio * matematicas.coseno(rad),\n        \"y\": centro_y + radio * matematicas.seno(rad)\n    }\n}\n\nfuncion zoom(distancia, factor) {\n    si factor <= 0 { retorna distancia }\n    retorna minimo(100, maximo(1, distancia / factor))\n}\n\nfuncion fov(base, factor_zoom) {\n    si factor_zoom <= 0 { retorna base }\n    retorna minimo(120, maximo(10, base / factor_zoom))\n}\n\nfuncion mirar_a(cam_x, cam_y, obj_x, obj_y) {\n    sea dx = obj_x - cam_x\n    sea dy = obj_y - cam_y\n    sea d = matematicas.raiz(dx * dx + dy * dy)\n    si d == 0 { retorna {\"dx\": 0, \"dy\": 0} }\n    retorna {\"dx\": dx / d, \"dy\": dy / d}\n}\n\nsea orbit = orbital\nsea look_at = mirar_a\n" },
  { es: "iluminacion", en: "lighting", alias: [],
    funciones: [["intensidad","intensity"],["mezclar","blend"],["sombra","shadow_alpha"],["luz_total","total_light"]],
    fuente: "// brakvo:es\n// modulo: iluminacion | lighting | funciones: intensidad=intensity,mezclar=blend,sombra=shadow_alpha,luz_total=total_light\n// Luz: intensidad que cae con la distancia, mezcla de canales y sombra suave.\n\nfuncion _limitar01(v) {\n    retorna minimo(1, maximo(0, v))\n}\n\nfuncion intensidad(base, distancia) {\n    sea d = maximo(distancia, 0)\n    retorna maximo(base, 0) / (1 + d * d)\n}\n\nfuncion mezclar(a, b, t) {\n    retorna a + (b - a) * _limitar01(t)\n}\n\nfuncion sombra(altura) {\n    retorna minimo(0.8, maximo(0, 0.8 - maximo(altura, 0) * 0.05))\n}\n\nfuncion luz_total(base, distancia, ambiente) {\n    retorna minimo(1, intensidad(base, distancia) + maximo(ambiente, 0))\n}\n\nsea intensity = intensidad\nsea blend = mezclar\nsea shadow_alpha = sombra\nsea total_light = luz_total\n" },
  { es: "materiales", en: "materials", alias: [],
    funciones: [["crear","create"],["fresnel","fresnel"],["brillo","shininess"],["es_metal","is_metal"]],
    fuente: "// brakvo:es\n// modulo: materiales | materials | funciones: crear=create,fresnel=fresnel,brillo=shininess,es_metal=is_metal\n// Materiales PBR simples: rugosidad, metal, fresnel y brillo especular.\n\nfuncion _limitar01(v) {\n    retorna minimo(1, maximo(0, v))\n}\n\nfuncion crear(rugosidad, metal) {\n    retorna {\"rugosidad\": _limitar01(rugosidad), \"metal\": _limitar01(metal)}\n}\n\nfuncion fresnel(cos_angulo) {\n    sea c = _limitar01(cos_angulo)\n    sea f = 1 - c\n    retorna 0.04 + 0.96 * f * f * f * f * f\n}\n\nfuncion brillo(rugosidad) {\n    retorna (1 - _limitar01(rugosidad)) * 128\n}\n\nfuncion es_metal(material) {\n    retorna material[\"metal\"] > 0.5\n}\n\nsea create = crear\nsea shininess = brillo\nsea is_metal = es_metal\n" },
  { es: "texturas", en: "textures", alias: [],
    funciones: [["damero","checker"],["rayas","stripes"],["ruido","noise"],["ladrillo","brick"]],
    fuente: "// brakvo:es\n// modulo: texturas | textures | funciones: damero=checker,rayas=stripes,ruido=noise,ladrillo=brick\n// Texturas procedurales por pixel: damero, rayas, ruido con semilla y ladrillo.\nusar \"matematicas\"\n\nfuncion _celda(valor, tamano) {\n    si tamano <= 0 { retorna 0 }\n    retorna matematicas.piso(valor / tamano)\n}\n\nfuncion damero(x, y, tamano) {\n    sea suma = _celda(x, tamano) + _celda(y, tamano)\n    retorna suma % 2 == 0\n}\n\nfuncion rayas(x, ancho) {\n    retorna _celda(x, ancho) % 2 == 0\n}\n\nfuncion ruido(x, y, semilla) {\n    sea h = (x * 73 + y * 149 + semilla * 31) % 1000\n    si h < 0 { h = h + 1000 }\n    retorna h / 1000\n}\n\nfuncion ladrillo(x, y, ancho, alto) {\n    si ancho <= 0 || alto <= 0 { retorna falso }\n    retorna x % ancho == 0 || y % alto == 0\n}\n\nsea checker = damero\nsea stripes = rayas\nsea noise = ruido\nsea brick = ladrillo\n" },
  { es: "curvas", en: "curves", alias: [],
    funciones: [["bezier","bezier"],["puntos","points"],["catmull","catmull_rom"],["longitud","length"]],
    fuente: "// brakvo:es\n// modulo: curvas | curves | funciones: bezier=bezier,puntos=points,catmull=catmull_rom,longitud=length\n// Curvas Bezier cubica y Catmull-Rom por formulas; puntos son listas [x, y].\nusar \"matematicas\"\n\nfuncion _limitar01(t) {\n    retorna minimo(1, maximo(0, t))\n}\n\nfuncion bezier(p0, p1, p2, p3, t) {\n    sea u = _limitar01(t)\n    sea v = 1 - u\n    sea a = v * v * v\n    sea b = 3 * v * v * u\n    sea c = 3 * v * u * u\n    sea d = u * u * u\n    retorna [\n        a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],\n        a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]\n    ]\n}\n\nfuncion puntos(p0, p1, p2, p3, n) {\n    sea salida = []\n    si n < 1 { retorna [p0] }\n    para i en 0..n + 1 {\n        agregar(salida, bezier(p0, p1, p2, p3, i / n))\n    }\n    retorna salida\n}\n\nfuncion catmull(p0, p1, p2, p3, t) {\n    sea u = _limitar01(t)\n    sea u2 = u * u\n    sea u3 = u2 * u\n    sea salida = []\n    para eje en 0..2 {\n        sea valor = 0.5 * ((2 * p1[eje]) + (-p0[eje] + p2[eje]) * u +\n            (2 * p0[eje] - 5 * p1[eje] + 4 * p2[eje] - p3[eje]) * u2 +\n            (-p0[eje] + 3 * p1[eje] - 3 * p2[eje] + p3[eje]) * u3)\n        agregar(salida, valor)\n    }\n    retorna salida\n}\n\nfuncion longitud(p0, p1, p2, p3, n) {\n    sea lista = puntos(p0, p1, p2, p3, n)\n    sea total = 0\n    para i en 1..largo(lista) {\n        sea dx = lista[i][0] - lista[i - 1][0]\n        sea dy = lista[i][1] - lista[i - 1][1]\n        total = total + matematicas.raiz(dx * dx + dy * dy)\n    }\n    retorna total\n}\n\nsea points = puntos\nsea catmull_rom = catmull\nsea length = longitud\n" },
  { es: "iconos", en: "icons", alias: [],
    funciones: [["circulo","circle"],["estrella","star"],["corazon","heart"]],
    fuente: "// brakvo:es\n// modulo: iconos | icons | funciones: circulo=circle,estrella=star,corazon=heart\n// Iconos SVG por codigo: circulo, estrella de 5 puntas y corazon.\nusar \"matematicas\"\n\nfuncion _num(v) {\n    retorna texto(matematicas.redondear(v, 1))\n}\n\nfuncion circulo(cx, cy, r, color) {\n    retorna \"<circle cx=\\\"\" + _num(cx) + \"\\\" cy=\\\"\" + _num(cy) +\n        \"\\\" r=\\\"\" + _num(r) + \"\\\" fill=\\\"\" + color + \"\\\"/>\"\n}\n\nfuncion estrella(cx, cy, r, color) {\n    sea puntos = \"\"\n    para i en 0..10 {\n        sea radio = r\n        si i % 2 == 1 { radio = r * 0.5 }\n        sea angulo = (-90 + i * 36) * matematicas.pi / 180\n        sea x = cx + radio * matematicas.coseno(angulo)\n        sea y = cy + radio * matematicas.seno(angulo)\n        si i > 0 { puntos = puntos + \" \" }\n        puntos = puntos + _num(x) + \",\" + _num(y)\n    }\n    retorna \"<polygon points=\\\"\" + puntos + \"\\\" fill=\\\"\" + color + \"\\\"/>\"\n}\n\nfuncion corazon(cx, cy, tamano, color) {\n    sea s = tamano\n    retorna \"<path d=\\\"M \" + _num(cx) + \" \" + _num(cy + s * 0.9) +\n        \" C \" + _num(cx - s * 1.4) + \" \" + _num(cy) +\n        \" \" + _num(cx - s * 0.7) + \" \" + _num(cy - s) +\n        \" \" + _num(cx) + \" \" + _num(cy - s * 0.3) +\n        \" C \" + _num(cx + s * 0.7) + \" \" + _num(cy - s) +\n        \" \" + _num(cx + s * 1.4) + \" \" + _num(cy) +\n        \" \" + _num(cx) + \" \" + _num(cy + s * 0.9) +\n        \" Z\\\" fill=\\\"\" + color + \"\\\"/>\"\n}\n\nsea circle = circulo\nsea star = estrella\nsea heart = corazon\n" },
  { es: "degradados", en: "gradients", alias: [],
    funciones: [["css","css"],["mezclar","blend"],["lineal","linear"],["radial","radial"]],
    fuente: "// brakvo:es\n// modulo: degradados | gradients | funciones: css=css,mezclar=blend,lineal=linear,radial=radial\n// Degradados CSS y mezcla de colores hex #RRGGBB.\nusar \"matematicas\"\n\nfuncion _valor_hex(c) {\n    sea digitos = \"0123456789abcdef\"\n    sea mayus = \"ABCDEF\"\n    para i en 0..16 {\n        si digitos[i] == c { retorna i }\n    }\n    para i en 0..6 {\n        si mayus[i] == c { retorna i + 10 }\n    }\n    retorna 0\n}\n\nfuncion _canal(hex, posicion) {\n    retorna _valor_hex(hex[posicion]) * 16 + _valor_hex(hex[posicion + 1])\n}\n\nfuncion _hex2(valor) {\n    sea digitos = \"0123456789ABCDEF\"\n    sea v = minimo(255, maximo(0, matematicas.redondear(valor, 0)))\n    sea alto = matematicas.piso(v / 16)\n    sea bajo = v - alto * 16\n    retorna digitos[alto] + digitos[bajo]\n}\n\nfuncion _limpio(hex) {\n    si largo(hex) > 0 && hex[0] == \"#\" { retorna hex[1..largo(hex)] }\n    retorna hex\n}\n\nfuncion mezclar(color_a, color_b, t) {\n    sea a = _limpio(color_a)\n    sea b = _limpio(color_b)\n    sea f = minimo(1, maximo(0, t))\n    sea salida = \"#\"\n    para canal en 0..3 {\n        sea va = _canal(a, canal * 2)\n        sea vb = _canal(b, canal * 2)\n        salida = salida + _hex2(va + (vb - va) * f)\n    }\n    retorna salida\n}\n\nfuncion lineal(angulo, color_a, color_b) {\n    retorna \"linear-gradient(\" + texto(angulo) + \"deg, \" + color_a + \", \" + color_b + \")\"\n}\n\nfuncion css(color_a, color_b) {\n    retorna lineal(90, color_a, color_b)\n}\n\nfuncion radial(color_a, color_b) {\n    retorna \"radial-gradient(circle, \" + color_a + \", \" + color_b + \")\"\n}\n\nsea blend = mezclar\nsea linear = lineal\n" },
  { es: "ruido", en: "noise", alias: [],
    funciones: [["valor","value"],["suave","smooth"],["fbm","fbm"],["valor2d","value_2d"]],
    fuente: "// brakvo:es\n// modulo: ruido | noise | funciones: valor=value,suave=smooth,fbm=fbm,valor2d=value_2d\n// Ruido con semilla 1D/2D y fbm para mundos: mismo numero, mismo resultado.\nusar \"matematicas\"\n\nfuncion valor(x, semilla) {\n    sea h = (x * 73 + semilla * 149) % 1000\n    si h < 0 { h = h + 1000 }\n    retorna h / 1000\n}\n\nfuncion valor2d(x, y, semilla) {\n    sea h = (x * 73 + y * 149 + semilla * 31) % 1000\n    si h < 0 { h = h + 1000 }\n    retorna h / 1000\n}\n\nfuncion suave(x, semilla) {\n    sea entero = matematicas.piso(x)\n    sea f = x - entero\n    sea s = f * f * (3 - 2 * f)\n    sea a = valor(entero, semilla)\n    sea b = valor(entero + 1, semilla)\n    retorna a + (b - a) * s\n}\n\nfuncion fbm(x, semilla, octavas) {\n    si octavas < 1 { retorna suave(x, semilla) }\n    sea total = 0\n    sea amplitud = 1\n    sea suma_amp = 0\n    sea frecuencia = 1\n    para i en 0..octavas {\n        total = total + suave(x * frecuencia, semilla + i) * amplitud\n        suma_amp = suma_amp + amplitud\n        amplitud = amplitud / 2\n        frecuencia = frecuencia * 2\n    }\n    retorna total / suma_amp\n}\n\nsea value = valor\nsea smooth = suave\nsea value_2d = valor2d\n" },
  { es: "colisiones", en: "collisions", alias: [],
    funciones: [["cajas","aabb"],["circulos","circles"],["punto","point_in_box"],["circulo_caja","circle_box"]],
    fuente: "// brakvo:es\n// modulo: colisiones | collisions | funciones: cajas=aabb,circulos=circles,punto=point_in_box,circulo_caja=circle_box\n// Colisiones AABB, circulo contra circulo, punto en caja y circulo en caja.\nusar \"matematicas\"\n\nfuncion cajas(a, b) {\n    retorna a[\"x\"] < b[\"x\"] + b[\"ancho\"] && b[\"x\"] < a[\"x\"] + a[\"ancho\"] &&\n        a[\"y\"] < b[\"y\"] + b[\"alto\"] && b[\"y\"] < a[\"y\"] + a[\"alto\"]\n}\n\nfuncion circulos(x1, y1, r1, x2, y2, r2) {\n    sea dx = x2 - x1\n    sea dy = y2 - y1\n    sea suma = r1 + r2\n    retorna dx * dx + dy * dy <= suma * suma\n}\n\nfuncion punto(px, py, caja) {\n    retorna px >= caja[\"x\"] && px <= caja[\"x\"] + caja[\"ancho\"] &&\n        py >= caja[\"y\"] && py <= caja[\"y\"] + caja[\"alto\"]\n}\n\nfuncion circulo_caja(cx, cy, r, caja) {\n    sea cerca_x = minimo(maximo(cx, caja[\"x\"]), caja[\"x\"] + caja[\"ancho\"])\n    sea cerca_y = minimo(maximo(cy, caja[\"y\"]), caja[\"y\"] + caja[\"alto\"])\n    sea dx = cx - cerca_x\n    sea dy = cy - cerca_y\n    retorna dx * dx + dy * dy <= r * r\n}\n\nsea aabb = cajas\nsea circles = circulos\nsea point_in_box = punto\nsea circle_box = circulo_caja\n" },
  { es: "niveles", en: "levels", alias: [],
    funciones: [["xp_necesaria","xp_needed"],["nivel","level_from_xp"],["progreso","progress"]],
    fuente: "// brakvo:es\n// modulo: niveles | levels | funciones: xp_necesaria=xp_needed,nivel=level_from_xp,progreso=progress\n// Niveles: XP total para llegar a un nivel, nivel segun XP y progreso al siguiente.\n\nfuncion xp_necesaria(nivel) {\n    sea n = maximo(nivel, 1)\n    retorna 100 * (n - 1) * (n - 1)\n}\n\nfuncion nivel(xp) {\n    sea actual = 1\n    mientras xp_necesaria(actual + 1) <= xp {\n        actual = actual + 1\n    }\n    retorna actual\n}\n\nfuncion progreso(xp) {\n    sea actual = nivel(xp)\n    sea base = xp_necesaria(actual)\n    sea siguiente = xp_necesaria(actual + 1)\n    retorna (xp - base) / (siguiente - base)\n}\n\nsea xp_needed = xp_necesaria\nsea level_from_xp = nivel\nsea progress = progreso\n" },
  { es: "enemigos", en: "enemies", alias: [],
    funciones: [["crear","create"],["dano","damage"],["escala","scale"],["vivo","is_alive"],["recibir","take_damage"]],
    fuente: "// brakvo:es\n// modulo: enemigos | enemies | funciones: crear=create,dano=damage,escala=scale,vivo=is_alive,recibir=take_damage\n// Enemigos: vida y ataque escalan por nivel; el dano siempre entra al menos 1.\n\nfuncion crear(nombre, nivel) {\n    sea n = maximo(nivel, 1)\n    retorna {\n        \"nombre\": nombre,\n        \"nivel\": n,\n        \"vida\": 50 + 25 * (n - 1),\n        \"ataque\": 5 + 2 * (n - 1),\n        \"defensa\": n - 1\n    }\n}\n\nfuncion dano(ataque, defensa) {\n    retorna maximo(1, ataque - defensa)\n}\n\nfuncion escala(base, nivel) {\n    sea n = maximo(nivel, 1)\n    retorna base * (1 + 0.25 * (n - 1))\n}\n\nfuncion vivo(enemigo) {\n    retorna enemigo[\"vida\"] > 0\n}\n\nfuncion recibir(enemigo, cantidad) {\n    enemigo[\"vida\"] = maximo(0, enemigo[\"vida\"] - maximo(cantidad, 0))\n    retorna enemigo\n}\n\nsea create = crear\nsea damage = dano\nsea scale = escala\nsea is_alive = vivo\nsea take_damage = recibir\n" },
  { es: "misiones", en: "quests", alias: [],
    funciones: [["crear","create"],["avanzar","advance"],["completa","is_complete"],["porcentaje","percent"],["reclamar","claim"]],
    fuente: "// brakvo:es\n// modulo: misiones | quests | funciones: crear=create,avanzar=advance,completa=is_complete,porcentaje=percent,reclamar=claim\n// Misiones: progreso hacia una meta, completar y reclamar la recompensa una vez.\n\nfuncion crear(nombre, meta, recompensa) {\n    retorna {\n        \"nombre\": nombre,\n        \"meta\": maximo(meta, 1),\n        \"progreso\": 0,\n        \"recompensa\": recompensa,\n        \"reclamada\": falso\n    }\n}\n\nfuncion avanzar(mision, cantidad) {\n    sea nuevo = mision[\"progreso\"] + maximo(cantidad, 0)\n    mision[\"progreso\"] = minimo(nuevo, mision[\"meta\"])\n    retorna mision\n}\n\nfuncion completa(mision) {\n    retorna mision[\"progreso\"] >= mision[\"meta\"]\n}\n\nfuncion porcentaje(mision) {\n    retorna mision[\"progreso\"] / mision[\"meta\"] * 100\n}\n\nfuncion reclamar(mision) {\n    si !completa(mision) || mision[\"reclamada\"] { retorna 0 }\n    mision[\"reclamada\"] = verdadero\n    retorna mision[\"recompensa\"]\n}\n\nsea create = crear\nsea advance = avanzar\nsea is_complete = completa\nsea percent = porcentaje\nsea claim = reclamar\n" },
  { es: "puntuacion", en: "scoring", alias: [],
    funciones: [["crear","create"],["sumar","add"],["romper_combo","break_combo"],["es_record","is_record"]],
    fuente: "// brakvo:es\n// modulo: puntuacion | scoring | funciones: crear=create,sumar=add,romper_combo=break_combo,es_record=is_record\n// Puntuacion: combos que suben el multiplicador cada 3 aciertos, hasta x5.\n\nfuncion crear() {\n    retorna {\"puntos\": 0, \"combo\": 0, \"mejor_combo\": 0, \"multiplicador\": 1}\n}\n\nfuncion sumar(estado, puntos) {\n    estado[\"combo\"] = estado[\"combo\"] + 1\n    si estado[\"combo\"] > estado[\"mejor_combo\"] {\n        estado[\"mejor_combo\"] = estado[\"combo\"]\n    }\n    sea mult = 1 + (estado[\"combo\"] - estado[\"combo\"] % 3) / 3\n    estado[\"multiplicador\"] = minimo(5, mult)\n    estado[\"puntos\"] = estado[\"puntos\"] + puntos * estado[\"multiplicador\"]\n    retorna estado\n}\n\nfuncion romper_combo(estado) {\n    estado[\"combo\"] = 0\n    estado[\"multiplicador\"] = 1\n    retorna estado\n}\n\nfuncion es_record(estado, record) {\n    retorna estado[\"puntos\"] > record\n}\n\nsea create = crear\nsea add = sumar\nsea break_combo = romper_combo\nsea is_record = es_record\n" },
  { es: "controles", en: "controls", alias: [],
    funciones: [["direccion","direction"],["joystick","joystick"],["zona_muerta","deadzone"],["boton","button"]],
    fuente: "// brakvo:es\n// modulo: controles | controls | funciones: direccion=direction,joystick=joystick,zona_muerta=deadzone,boton=button\n// Controles: teclas a direccion normalizada y joystick con magnitud maxima 1.\nusar \"matematicas\"\n\nfuncion _normalizar(x, y) {\n    sea d = matematicas.raiz(x * x + y * y)\n    si d == 0 { retorna {\"dx\": 0, \"dy\": 0} }\n    si d <= 1 { retorna {\"dx\": x, \"dy\": y} }\n    retorna {\"dx\": x / d, \"dy\": y / d}\n}\n\nfuncion direccion(teclas) {\n    sea dx = 0\n    sea dy = 0\n    para t en teclas {\n        si t == \"izquierda\" || t == \"a\" { dx = dx - 1 }\n        si t == \"derecha\" || t == \"d\" { dx = dx + 1 }\n        si t == \"arriba\" || t == \"w\" { dy = dy - 1 }\n        si t == \"abajo\" || t == \"s\" { dy = dy + 1 }\n    }\n    retorna _normalizar(dx, dy)\n}\n\nfuncion joystick(x, y) {\n    retorna _normalizar(x, y)\n}\n\nfuncion zona_muerta(x, y, minimo_zona) {\n    sea d = matematicas.raiz(x * x + y * y)\n    si d < minimo_zona { retorna {\"dx\": 0, \"dy\": 0} }\n    retorna _normalizar(x, y)\n}\n\nfuncion boton(teclas, nombre) {\n    retorna nombre en teclas\n}\n\nsea direction = direccion\nsea deadzone = zona_muerta\nsea button = boton\n" },
  { es: "guardado", en: "save-game", alias: ["save_game"],
    funciones: [["guardar","save"],["cargar","load"],["version_de","version_of"],["valido","is_valid"]],
    fuente: "// brakvo:es\n// modulo: guardado | save-game | funciones: guardar=save,cargar=load,version_de=version_of,valido=is_valid\n// Guardado de partida como texto \"v<version>:<suma>:<datos>\" con suma de control.\n\nfuncion _suma(datos) {\n    sea alfabeto = \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 :;,.|/-_=+()[]{}\"\n    sea total = 0\n    para i en 0..largo(datos) {\n        sea valor = 7\n        para j en 0..largo(alfabeto) {\n            si alfabeto[j] == datos[i] { valor = j + 1 }\n        }\n        total = (total + valor * (i + 1)) % 9973\n    }\n    retorna total\n}\n\nfuncion guardar(datos, version) {\n    retorna \"v\" + texto(version) + \":\" + texto(_suma(datos)) + \":\" + datos\n}\n\nfuncion _partes(texto_guardado) {\n    sea primero = -1\n    sea segundo = -1\n    para i en 0..largo(texto_guardado) {\n        si texto_guardado[i] == \":\" && primero == -1 {\n            primero = i\n        } sino si texto_guardado[i] == \":\" && segundo == -1 {\n            segundo = i\n        }\n    }\n    si primero == -1 || segundo == -1 { retorna nulo }\n    retorna [primero, segundo]\n}\n\nfuncion version_de(texto_guardado) {\n    sea partes = _partes(texto_guardado)\n    si partes == nulo { retorna nulo }\n    si largo(texto_guardado) == 0 || texto_guardado[0] != \"v\" { retorna nulo }\n    sea digitos = texto_guardado[1..partes[0]]\n    sea valor = 0\n    para i en 0..largo(digitos) {\n        sea d = -1\n        para j en 0..10 {\n            si \"0123456789\"[j] == digitos[i] { d = j }\n        }\n        si d == -1 { retorna nulo }\n        valor = valor * 10 + d\n    }\n    retorna valor\n}\n\nfuncion cargar(texto_guardado) {\n    sea partes = _partes(texto_guardado)\n    si partes == nulo { retorna nulo }\n    si version_de(texto_guardado) == nulo { retorna nulo }\n    sea suma_texto = texto_guardado[partes[0] + 1..partes[1]]\n    sea datos = texto_guardado[partes[1] + 1..largo(texto_guardado)]\n    si texto(_suma(datos)) != suma_texto { retorna nulo }\n    retorna datos\n}\n\nfuncion valido(texto_guardado) {\n    retorna cargar(texto_guardado) != nulo\n}\n\nsea save = guardar\nsea load = cargar\nsea version_of = version_de\nsea is_valid = valido\n" },
  { es: "dialogos", en: "dialogues", alias: [],
    funciones: [["crear","create"],["actual","current"],["siguiente","next"],["terminado","done"],["reiniciar","restart"]],
    fuente: "// brakvo:es\n// modulo: dialogos | dialogues | funciones: crear=create,actual=current,siguiente=next,terminado=done,reiniciar=restart\n// Dialogos: lista de lineas, linea actual, avanzar y saber si termino.\n\nfuncion crear(lineas) {\n    retorna {\"lineas\": lineas, \"indice\": 0}\n}\n\nfuncion terminado(dialogo) {\n    retorna dialogo[\"indice\"] >= largo(dialogo[\"lineas\"])\n}\n\nfuncion actual(dialogo) {\n    si terminado(dialogo) { retorna nulo }\n    retorna dialogo[\"lineas\"][dialogo[\"indice\"]]\n}\n\nfuncion siguiente(dialogo) {\n    si !terminado(dialogo) {\n        dialogo[\"indice\"] = dialogo[\"indice\"] + 1\n    }\n    retorna actual(dialogo)\n}\n\nfuncion reiniciar(dialogo) {\n    dialogo[\"indice\"] = 0\n    retorna dialogo\n}\n\nsea create = crear\nsea current = actual\nsea next = siguiente\nsea done = terminado\nsea restart = reiniciar\n" },
  { es: "mochila", en: "backpack", alias: [],
    funciones: [["crear","create"],["agregar_item","add"],["usar_item","use_item"],["cantidad","count"],["peso","weight"]],
    fuente: "// brakvo:es\n// modulo: mochila | backpack | funciones: crear=create,agregar_item=add,usar_item=use_item,cantidad=count,peso=weight\n// Mochila de juego: agregar hasta la capacidad de peso, usar y contar objetos.\n\nfuncion crear(capacidad) {\n    retorna {\"capacidad\": capacidad, \"objetos\": {}, \"peso_total\": 0}\n}\n\nfuncion agregar_item(mochila, nombre, cantidad_nueva, peso_unitario) {\n    sea peso_extra = cantidad_nueva * peso_unitario\n    si mochila[\"peso_total\"] + peso_extra > mochila[\"capacidad\"] {\n        retorna falso\n    }\n    sea objetos = mochila[\"objetos\"]\n    si nombre en objetos {\n        objetos[nombre][\"cantidad\"] = objetos[nombre][\"cantidad\"] + cantidad_nueva\n    } sino {\n        objetos[nombre] = {\"cantidad\": cantidad_nueva, \"peso\": peso_unitario}\n    }\n    mochila[\"objetos\"] = objetos\n    mochila[\"peso_total\"] = mochila[\"peso_total\"] + peso_extra\n    retorna verdadero\n}\n\nfuncion cantidad(mochila, nombre) {\n    si !(nombre en mochila[\"objetos\"]) { retorna 0 }\n    retorna mochila[\"objetos\"][nombre][\"cantidad\"]\n}\n\nfuncion peso(mochila) {\n    retorna mochila[\"peso_total\"]\n}\n\nfuncion usar_item(mochila, nombre) {\n    si cantidad(mochila, nombre) <= 0 { retorna falso }\n    sea objeto = mochila[\"objetos\"][nombre]\n    objeto[\"cantidad\"] = objeto[\"cantidad\"] - 1\n    mochila[\"peso_total\"] = mochila[\"peso_total\"] - objeto[\"peso\"]\n    retorna verdadero\n}\n\nsea create = crear\nsea add = agregar_item\nsea use_item = usar_item\nsea count = cantidad\nsea weight = peso\n" },
  { es: "cuestionarios", en: "quizzes", alias: [],
    funciones: [["corregir","grade"],["nota","letter"],["porcentaje","percent"],["aprobo","passed"]],
    fuente: "// brakvo:es\n// modulo: cuestionarios | quizzes | funciones: corregir=grade,nota=letter,porcentaje=percent,aprobo=passed\n// Cuestionarios: corregir respuestas, porcentaje, nota de letra y si aprobo.\n\nfuncion corregir(respuestas, correctas) {\n    sea aciertos = 0\n    sea n = minimo(largo(respuestas), largo(correctas))\n    para i en 0..n {\n        si respuestas[i] == correctas[i] { aciertos = aciertos + 1 }\n    }\n    retorna aciertos\n}\n\nfuncion porcentaje(respuestas, correctas) {\n    si largo(correctas) == 0 { retorna 0 }\n    retorna corregir(respuestas, correctas) / largo(correctas) * 100\n}\n\nfuncion nota(porcentaje_nota) {\n    si porcentaje_nota >= 90 { retorna \"A\" }\n    si porcentaje_nota >= 80 { retorna \"B\" }\n    si porcentaje_nota >= 70 { retorna \"C\" }\n    si porcentaje_nota >= 60 { retorna \"D\" }\n    retorna \"F\"\n}\n\nfuncion aprobo(porcentaje_nota) {\n    retorna porcentaje_nota >= 60\n}\n\nsea grade = corregir\nsea letter = nota\nsea percent = porcentaje\nsea passed = aprobo\n" },
  { es: "tarjetas-estudio", en: "flashcards", alias: ["tarjetas_estudio"],
    funciones: [["crear","create"],["acertar","mark_pass"],["fallar","mark_fail"],["dias","days_until_review"],["vencida","is_due"]],
    fuente: "// brakvo:es\n// modulo: tarjetas-estudio | flashcards | funciones: crear=create,acertar=mark_pass,fallar=mark_fail,dias=days_until_review,vencida=is_due\n// Tarjetas de estudio con repeticion espaciada: acertar duplica los dias, fallar reinicia.\n\nfuncion crear(frente, reverso) {\n    retorna {\"frente\": frente, \"reverso\": reverso, \"nivel\": 0, \"dias\": 0}\n}\n\nfuncion acertar(tarjeta) {\n    tarjeta[\"nivel\"] = tarjeta[\"nivel\"] + 1\n    sea espera = 1\n    para i en 1..tarjeta[\"nivel\"] {\n        espera = espera * 2\n    }\n    tarjeta[\"dias\"] = minimo(espera, 30)\n    retorna tarjeta\n}\n\nfuncion fallar(tarjeta) {\n    tarjeta[\"nivel\"] = 0\n    tarjeta[\"dias\"] = 0\n    retorna tarjeta\n}\n\nfuncion dias(tarjeta) {\n    retorna tarjeta[\"dias\"]\n}\n\nfuncion vencida(tarjeta, dias_pasados) {\n    retorna dias_pasados >= tarjeta[\"dias\"]\n}\n\nsea create = crear\nsea mark_pass = acertar\nsea mark_fail = fallar\nsea days_until_review = dias\nsea is_due = vencida\n" },
  { es: "idiomas", en: "languages", alias: [],
    funciones: [["saludo","greeting"],["despedida","goodbye"],["traducir","translate"],["tiene_traduccion","has_translation"]],
    fuente: "// brakvo:es\n// modulo: idiomas | languages | funciones: saludo=greeting,despedida=goodbye,traducir=translate,tiene_traduccion=has_translation\n// Idiomas: saludos ES/EN y traducir palabras basicas.\n\nfuncion _diccionario() {\n    retorna {\n        \"hola\": \"hello\", \"gracias\": \"thanks\", \"casa\": \"house\",\n        \"perro\": \"dog\", \"gato\": \"cat\", \"agua\": \"water\",\n        \"libro\": \"book\", \"amigo\": \"friend\", \"amor\": \"love\",\n        \"musica\": \"music\", \"escuela\": \"school\", \"trabajo\": \"work\",\n        \"dinero\": \"money\", \"tiempo\": \"time\", \"dia\": \"day\",\n        \"noche\": \"night\", \"feliz\": \"happy\", \"grande\": \"big\",\n        \"nuevo\": \"new\", \"bueno\": \"good\"\n    }\n}\n\nfuncion _minusculas(t) {\n    sea salida = \"\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        sea puesta = falso\n        para j en 0..largo(mayus) {\n            si c == mayus[j] {\n                salida = salida + minus[j]\n                puesta = verdadero\n            }\n        }\n        si !puesta { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion saludo(idioma) {\n    si _minusculas(idioma) == \"en\" { retorna \"Hello\" }\n    retorna \"Hola\"\n}\n\nfuncion despedida(idioma) {\n    si _minusculas(idioma) == \"en\" { retorna \"Goodbye\" }\n    retorna \"Adios\"\n}\n\nfuncion traducir(palabra, destino) {\n    sea d = _diccionario()\n    sea p = _minusculas(palabra)\n    si _minusculas(destino) == \"en\" {\n        si p en d { retorna d[p] }\n        retorna palabra\n    }\n    para clave en claves(d) {\n        si d[clave] == p { retorna clave }\n    }\n    retorna palabra\n}\n\nfuncion tiene_traduccion(palabra) {\n    sea d = _diccionario()\n    sea p = _minusculas(palabra)\n    si p en d { retorna verdadero }\n    para clave en claves(d) {\n        si d[clave] == p { retorna verdadero }\n    }\n    retorna falso\n}\n\nsea greeting = saludo\nsea goodbye = despedida\nsea translate = traducir\nsea has_translation = tiene_traduccion\n" },
  { es: "geografia", en: "geography", alias: [],
    funciones: [["municipios","towns"],["es_municipio","is_town"],["distancia","distance"],["rumbo","bearing"]],
    fuente: "// brakvo:es\n// modulo: geografia | geography | funciones: municipios=towns,es_municipio=is_town,distancia=distance,rumbo=bearing\n// Geografia PR: municipios, distancia y rumbo.\nusar \"matematicas\"\n\nfuncion municipios() {\n    retorna [\"San Juan\", \"Bayamon\", \"Carolina\", \"Ponce\", \"Caguas\",\n        \"Guaynabo\", \"Mayaguez\", \"Arecibo\", \"Humacao\", \"Juncos\",\n        \"Las Piedras\", \"Naguabo\", \"Fajardo\", \"Aguadilla\", \"Manati\",\n        \"Vega Baja\", \"Trujillo Alto\", \"Toa Baja\", \"Dorado\", \"Cayey\"]\n}\n\nfuncion es_municipio(nombre) {\n    para m en municipios() {\n        si m == nombre { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion distancia(x1, y1, x2, y2) {\n    sea dx = x2 - x1\n    sea dy = y2 - y1\n    retorna matematicas.raiz(dx * dx + dy * dy)\n}\n\nfuncion rumbo(x1, y1, x2, y2) {\n    sea dx = x2 - x1\n    sea dy = y2 - y1\n    si dx == 0 && dy == 0 { retorna \"mismo lugar\" }\n    sea ax = absoluto(dx)\n    sea ay = absoluto(dy)\n    si ay >= ax * 2.414 {\n        si dy > 0 { retorna \"norte\" }\n        retorna \"sur\"\n    }\n    si ax >= ay * 2.414 {\n        si dx > 0 { retorna \"este\" }\n        retorna \"oeste\"\n    }\n    si dx > 0 && dy > 0 { retorna \"noreste\" }\n    si dx > 0 && dy < 0 { retorna \"sureste\" }\n    si dx < 0 && dy < 0 { retorna \"suroeste\" }\n    retorna \"noroeste\"\n}\n\nsea towns = municipios\nsea is_town = es_municipio\nsea distance = distancia\nsea bearing = rumbo\n" },
  { es: "musica", en: "music-theory", alias: ["music_theory"],
    funciones: [["escala_mayor","major_scale"],["acorde","chord"],["bpm_a_ms","bpm_to_ms"],["ms_a_bpm","ms_to_bpm"]],
    fuente: "// brakvo:es\n// modulo: musica | music-theory | funciones: escala_mayor=major_scale,acorde=chord,bpm_a_ms=bpm_to_ms,ms_a_bpm=ms_to_bpm\n// Musica: escala mayor, acordes y tempo.\n\nfuncion _notas() {\n    retorna [\"C\", \"C#\", \"D\", \"D#\", \"E\", \"F\", \"F#\", \"G\", \"G#\", \"A\", \"A#\", \"B\"]\n}\n\nfuncion _indice_nota(nota) {\n    sea notas = _notas()\n    para i en 0..largo(notas) {\n        si notas[i] == nota { retorna i }\n    }\n    retorna -1\n}\n\nfuncion _desde_intervalos(raiz, intervalos) {\n    sea base = _indice_nota(raiz)\n    si base < 0 { retorna [] }\n    sea notas = _notas()\n    sea salida = []\n    para paso en intervalos {\n        agregar(salida, notas[(base + paso) % 12])\n    }\n    retorna salida\n}\n\nfuncion escala_mayor(raiz) {\n    retorna _desde_intervalos(raiz, [0, 2, 4, 5, 7, 9, 11])\n}\n\nfuncion acorde(raiz, tipo) {\n    si tipo == \"menor\" { retorna _desde_intervalos(raiz, [0, 3, 7]) }\n    si tipo == \"septima\" { retorna _desde_intervalos(raiz, [0, 4, 7, 10]) }\n    si tipo == \"disminuido\" { retorna _desde_intervalos(raiz, [0, 3, 6]) }\n    retorna _desde_intervalos(raiz, [0, 4, 7])\n}\n\nfuncion bpm_a_ms(bpm) {\n    si bpm <= 0 { retorna 0 }\n    retorna 60000 / bpm\n}\n\nfuncion ms_a_bpm(ms) {\n    si ms <= 0 { retorna 0 }\n    retorna 60000 / ms\n}\n\nsea major_scale = escala_mayor\nsea chord = acorde\nsea bpm_to_ms = bpm_a_ms\nsea ms_to_bpm = ms_a_bpm\n" },
  { es: "despliegue", en: "deployment", alias: [],
    funciones: [["siguiente_version","next_version"],["canal","channel"],["checklist","checklist"],["es_produccion","is_production"]],
    fuente: "// brakvo:es\n// modulo: despliegue | deployment | funciones: siguiente_version=next_version,canal=channel,checklist=checklist,es_produccion=is_production\n// Despliegue: version, canal y checklist de salida.\n\nfuncion _partes(t, separador) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == separador {\n            agregar(salida, actual)\n            actual = \"\"\n        } sino {\n            actual = actual + t[i]\n        }\n    }\n    agregar(salida, actual)\n    retorna salida\n}\n\nfuncion _contiene(t, busca) {\n    sea limite = largo(t) - largo(busca)\n    sea i = 0\n    mientras i <= limite {\n        si t[i..i + largo(busca)] == busca { retorna verdadero }\n        i = i + 1\n    }\n    retorna falso\n}\n\nfuncion siguiente_version(version, parte) {\n    sea p = _partes(version, \".\")\n    mientras largo(p) < 3 { agregar(p, \"0\") }\n    sea mayor = entero(p[0])\n    sea menor = entero(p[1])\n    sea parche = entero(p[2])\n    si parte == \"mayor\" {\n        mayor = mayor + 1\n        menor = 0\n        parche = 0\n    } sino si parte == \"menor\" {\n        menor = menor + 1\n        parche = 0\n    } sino {\n        parche = parche + 1\n    }\n    retorna texto(mayor) + \".\" + texto(menor) + \".\" + texto(parche)\n}\n\nfuncion canal(version) {\n    si _contiene(version, \"-beta\") { retorna \"beta\" }\n    si _contiene(version, \"-alpha\") { retorna \"alpha\" }\n    si _contiene(version, \"-rc\") { retorna \"candidata\" }\n    retorna \"estable\"\n}\n\nfuncion checklist(ambiente) {\n    sea pasos = [\"pruebas pasan\", \"respaldo hecho\", \"notas de version\"]\n    si ambiente == \"produccion\" {\n        agregar(pasos, \"avisar usuarios\")\n        agregar(pasos, \"monitorear errores\")\n    }\n    retorna pasos\n}\n\nfuncion es_produccion(ambiente) {\n    retorna ambiente == \"produccion\"\n}\n\nsea next_version = siguiente_version\nsea channel = canal\nsea is_production = es_produccion\n" },
  { es: "monitoreo", en: "monitoring", alias: [],
    funciones: [["promedio","average"],["tasa_error","error_rate"],["salud","health"],["esta_bien","is_healthy"]],
    fuente: "// brakvo:es\n// modulo: monitoreo | monitoring | funciones: promedio=average,tasa_error=error_rate,salud=health,esta_bien=is_healthy\n// Monitoreo: promedio de latencia, errores y salud.\n\nfuncion promedio(valores) {\n    si largo(valores) == 0 { retorna 0 }\n    sea total = 0\n    para v en valores { total = total + v }\n    retorna total / largo(valores)\n}\n\nfuncion tasa_error(errores, total) {\n    si total <= 0 { retorna 0 }\n    retorna errores / total * 100\n}\n\nfuncion salud(latencias, errores, total) {\n    sea tasa = tasa_error(errores, total)\n    sea media = promedio(latencias)\n    si tasa >= 10 || media >= 2000 { retorna \"mal\" }\n    si tasa >= 2 || media >= 500 { retorna \"degradado\" }\n    retorna \"bien\"\n}\n\nfuncion esta_bien(latencias, errores, total) {\n    retorna salud(latencias, errores, total) == \"bien\"\n}\n\nsea average = promedio\nsea error_rate = tasa_error\nsea health = salud\nsea is_healthy = esta_bien\n" },
  { es: "registros", en: "logging", alias: [],
    funciones: [["linea","line"],["errores","errors"],["contar","count_by_level"],["es_error","is_error"]],
    fuente: "// brakvo:es\n// modulo: registros | logging | funciones: linea=line,errores=errors,contar=count_by_level,es_error=is_error\n// Registros: linea con nivel/fecha y filtrar errores.\n\nfuncion _mayusculas(t) {\n    sea salida = \"\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        sea puesta = falso\n        para j en 0..largo(minus) {\n            si c == minus[j] {\n                salida = salida + mayus[j]\n                puesta = verdadero\n            }\n        }\n        si !puesta { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion _empieza(t, prefijo) {\n    si largo(t) < largo(prefijo) { retorna falso }\n    retorna t[0..largo(prefijo)] == prefijo\n}\n\nfuncion linea(nivel, fecha, mensaje) {\n    retorna \"[\" + _mayusculas(nivel) + \"] \" + fecha + \" \" + mensaje\n}\n\nfuncion es_error(registro) {\n    retorna _empieza(registro, \"[ERROR]\")\n}\n\nfuncion errores(registros) {\n    sea salida = []\n    para r en registros {\n        si es_error(r) { agregar(salida, r) }\n    }\n    retorna salida\n}\n\nfuncion contar(registros, nivel) {\n    sea prefijo = \"[\" + _mayusculas(nivel) + \"]\"\n    sea total = 0\n    para r en registros {\n        si _empieza(r, prefijo) { total = total + 1 }\n    }\n    retorna total\n}\n\nsea line = linea\nsea errors = errores\nsea count_by_level = contar\nsea is_error = es_error\n" },
  { es: "limites", en: "rate-limits", alias: ["rate_limits"],
    funciones: [["crear","create"],["permitir","allow"],["restante","remaining"],["reiniciar","reset"]],
    fuente: "// brakvo:es\n// modulo: limites | rate-limits | funciones: crear=create,permitir=allow,restante=remaining,reiniciar=reset\n// Limites de uso: ventana, restante y permitir.\n\nfuncion crear(limite, ventana_segundos) {\n    sea maximo = limite\n    si maximo < 1 { maximo = 1 }\n    sea ventana = ventana_segundos\n    si ventana < 1 { ventana = 1 }\n    retorna {\"limite\": maximo, \"ventana\": ventana, \"inicio\": -1, \"usados\": 0}\n}\n\nfuncion _renovar(estado, ahora) {\n    si estado[\"inicio\"] < 0 || ahora - estado[\"inicio\"] >= estado[\"ventana\"] {\n        estado[\"inicio\"] = ahora\n        estado[\"usados\"] = 0\n    }\n    retorna estado\n}\n\nfuncion permitir(estado, ahora) {\n    _renovar(estado, ahora)\n    si estado[\"usados\"] >= estado[\"limite\"] { retorna falso }\n    estado[\"usados\"] = estado[\"usados\"] + 1\n    retorna verdadero\n}\n\nfuncion restante(estado, ahora) {\n    _renovar(estado, ahora)\n    retorna estado[\"limite\"] - estado[\"usados\"]\n}\n\nfuncion reiniciar(estado) {\n    estado[\"inicio\"] = -1\n    estado[\"usados\"] = 0\n    retorna estado\n}\n\nsea create = crear\nsea allow = permitir\nsea remaining = restante\nsea reset = reiniciar\n" },
  { es: "copias", en: "backups", alias: [],
    funciones: [["nombre","name"],["rotar","rotate"],["es_reciente","is_recent"],["antiguedad_dias","age_days"]],
    fuente: "// brakvo:es\n// modulo: copias | backups | funciones: nombre=name,rotar=rotate,es_reciente=is_recent,antiguedad_dias=age_days\n// Copias de respaldo: nombre con fecha y rotacion.\n\nfuncion _piso_div(a, b) {\n    sea q = entero(a / b)\n    si a % b != 0 && ((a < 0) != (b < 0)) { q = q - 1 }\n    retorna q\n}\n\nfuncion _dias(fecha) {\n    sea ano = entero(fecha[0..4])\n    sea mes = entero(fecha[5..7])\n    sea dia = entero(fecha[8..10])\n    sea y = ano\n    si mes <= 2 { y = y - 1 }\n    sea era = _piso_div(y, 400)\n    sea yoe = y - era * 400\n    sea mp = mes - 3\n    si mes <= 2 { mp = mes + 9 }\n    sea doy = _piso_div(153 * mp + 2, 5) + dia - 1\n    sea doe = yoe * 365 + _piso_div(yoe, 4) - _piso_div(yoe, 100) + doy\n    retorna era * 146097 + doe - 719468\n}\n\nfuncion nombre(base, fecha) {\n    retorna base + \"-\" + fecha + \".bak\"\n}\n\nfuncion antiguedad_dias(fecha_copia, hoy) {\n    retorna _dias(hoy) - _dias(fecha_copia)\n}\n\nfuncion es_reciente(fecha_copia, hoy, dias) {\n    sea edad = antiguedad_dias(fecha_copia, hoy)\n    retorna edad >= 0 && edad <= dias\n}\n\nfuncion rotar(nombres, mantener) {\n    sea ordenados = []\n    para n en nombres { agregar(ordenados, n) }\n    si largo(ordenados) >= 2 {\n    para i en 0..largo(ordenados) {\n        para j en 0..largo(ordenados) - 1 {\n            si ordenados[j] > ordenados[j + 1] {\n                sea tmp = ordenados[j]\n                ordenados[j] = ordenados[j + 1]\n                ordenados[j + 1] = tmp\n            }\n        }\n    }\n    }\n    sea borrar = []\n    sea sobran = largo(ordenados) - mantener\n    si sobran <= 0 { retorna borrar }\n    para i en 0..sobran {\n        si i < largo(ordenados) { agregar(borrar, ordenados[i]) }\n    }\n    retorna borrar\n}\n\nsea name = nombre\nsea rotate = rotar\nsea is_recent = es_reciente\nsea age_days = antiguedad_dias\n" },
  { es: "numeros-primos", en: "prime-numbers", alias: ["numeros_primos","prime_numbers"],
    funciones: [["es_primo","is_prime"],["hasta","up_to"],["siguiente","next"],["factores","factors"],["contar_hasta","count_up_to"]],
    fuente: "// brakvo:es\n// modulo: numeros-primos | prime-numbers | funciones: es_primo=is_prime,hasta=up_to,siguiente=next,factores=factors,contar_hasta=count_up_to\n// Numeros primos: prueba, criba, siguiente y factores.\n\nfuncion es_primo(n) {\n    si n < 2 { retorna falso }\n    sea d = 2\n    mientras d * d <= n {\n        si n % d == 0 { retorna falso }\n        d = d + 1\n    }\n    retorna verdadero\n}\n\nfuncion hasta(n) {\n    sea salida = []\n    si n < 2 { retorna salida }\n    para i en 2..n + 1 {\n        si es_primo(i) { agregar(salida, i) }\n    }\n    retorna salida\n}\n\nfuncion siguiente(n) {\n    sea candidato = n + 1\n    si candidato < 2 { candidato = 2 }\n    mientras !es_primo(candidato) {\n        candidato = candidato + 1\n    }\n    retorna candidato\n}\n\nfuncion factores(n) {\n    sea salida = []\n    sea resto = n\n    sea d = 2\n    mientras d * d <= resto {\n        mientras resto % d == 0 {\n            agregar(salida, d)\n            resto = resto / d\n        }\n        d = d + 1\n    }\n    si resto > 1 { agregar(salida, resto) }\n    retorna salida\n}\n\nfuncion contar_hasta(n) {\n    retorna largo(hasta(n))\n}\n\nsea is_prime = es_primo\nsea up_to = hasta\nsea next = siguiente\nsea factors = factores\nsea count_up_to = contar_hasta\n" },
  { es: "combinatoria", en: "combinatorics", alias: [],
    funciones: [["factorial","factorial"],["combinaciones","combinations"],["permutaciones","permutations_count"],["catalan","catalan"]],
    fuente: "// brakvo:es\n// modulo: combinatoria | combinatorics | funciones: factorial=factorial,combinaciones=combinations,permutaciones=permutations_count,catalan=catalan\n// Factorial, combinaciones, permutaciones y Catalan.\n\nfuncion factorial(n) {\n    si n < 0 { retorna 0 }\n    si n < 2 { retorna 1 }\n    sea salida = 1\n    para i en 2..n + 1 {\n        salida = salida * i\n    }\n    retorna salida\n}\n\nfuncion combinaciones(n, k) {\n    si k < 0 || k > n { retorna 0 }\n    sea kk = k\n    si kk > n - k { kk = n - k }\n    si kk == 0 { retorna 1 }\n    sea salida = 1\n    para i en 1..kk + 1 {\n        salida = salida * (n - kk + i) / i\n    }\n    retorna salida\n}\n\nfuncion permutaciones(n, k) {\n    si k < 0 || k > n { retorna 0 }\n    si k == 0 { retorna 1 }\n    sea salida = 1\n    para i en 0..k {\n        salida = salida * (n - i)\n    }\n    retorna salida\n}\n\nfuncion catalan(n) {\n    si n < 0 { retorna 0 }\n    retorna combinaciones(2 * n, n) / (n + 1)\n}\n\nsea combinations = combinaciones\nsea permutations_count = permutaciones\n" },
  { es: "probabilidad", en: "probability", alias: [],
    funciones: [["binomial","binomial_pmf"],["esperanza","expected_value"],["varianza","variance"],["complemento","complement"],["ambos","both"]],
    fuente: "// brakvo:es\n// modulo: probabilidad | probability | funciones: binomial=binomial_pmf,esperanza=expected_value,varianza=variance,complemento=complement,ambos=both\n// Probabilidad binomial, esperanza y varianza.\nusar \"matematicas\"\n\nfuncion _combinaciones(n, k) {\n    si k < 0 || k > n { retorna 0 }\n    sea kk = k\n    si kk > n - k { kk = n - k }\n    si kk == 0 { retorna 1 }\n    sea salida = 1\n    para i en 1..kk + 1 {\n        salida = salida * (n - kk + i) / i\n    }\n    retorna salida\n}\n\nfuncion binomial(n, k, p) {\n    retorna _combinaciones(n, k) * matematicas.potencia(p, k) *\n        matematicas.potencia(1 - p, n - k)\n}\n\nfuncion esperanza(valores, probabilidades) {\n    sea total = 0\n    si largo(valores) == 0 { retorna 0 }\n    para i en 0..largo(valores) {\n        total = total + valores[i] * probabilidades[i]\n    }\n    retorna total\n}\n\nfuncion varianza(valores, probabilidades) {\n    sea media = esperanza(valores, probabilidades)\n    sea total = 0\n    si largo(valores) == 0 { retorna 0 }\n    para i en 0..largo(valores) {\n        sea d = valores[i] - media\n        total = total + probabilidades[i] * d * d\n    }\n    retorna total\n}\n\nfuncion complemento(p) {\n    retorna 1 - p\n}\n\nfuncion ambos(p, q) {\n    retorna p * q\n}\n\nsea binomial_pmf = binomial\nsea expected_value = esperanza\nsea variance = varianza\nsea complement = complemento\nsea both = ambos\n" },
  { es: "numeros-complejos", en: "complex-numbers", alias: ["numeros_complejos","complex_numbers"],
    funciones: [["suma","add"],["multiplicar","multiply"],["magnitud","magnitude"],["conjugado","conjugate"],["polar","to_polar"]],
    fuente: "// brakvo:es\n// modulo: numeros-complejos | complex-numbers | funciones: suma=add,multiplicar=multiply,magnitud=magnitude,conjugado=conjugate,polar=to_polar\n// Aritmetica de numeros complejos en pares [real, imaginario].\nusar \"matematicas\"\n\nfuncion suma(a, b) {\n    retorna [a[0] + b[0], a[1] + b[1]]\n}\n\nfuncion multiplicar(a, b) {\n    retorna [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]\n}\n\nfuncion magnitud(a) {\n    retorna matematicas.raiz(a[0] * a[0] + a[1] * a[1])\n}\n\nfuncion conjugado(a) {\n    retorna [a[0], -a[1]]\n}\n\nfuncion _angulo_grados(a) {\n    si a[0] == 0 {\n        si a[1] > 0 { retorna 90 }\n        si a[1] < 0 { retorna -90 }\n        retorna 0\n    }\n    sea t = a[1] / a[0]\n    sea x = t\n    si x > 1 || x < -1 { x = 1 / t }\n    sea factor = 1\n    para paso en 0..2 {\n        x = x / (1 + matematicas.raiz(1 + x * x))\n        factor = factor * 2\n    }\n    sea termino = x\n    sea total = x\n    sea x2 = x * x\n    para n en 1..8 {\n        termino = -termino * x2\n        total = total + termino / (2 * n + 1)\n    }\n    sea radianes = total * factor\n    si t > 1 || t < -1 {\n        si t > 0 { radianes = matematicas.pi / 2 - total }\n        si t < 0 { radianes = -matematicas.pi / 2 - total }\n    }\n    sea grados = radianes * 180 / matematicas.pi\n    si a[0] < 0 && a[1] >= 0 { grados = grados + 180 }\n    si a[0] < 0 && a[1] < 0 { grados = grados - 180 }\n    retorna grados\n}\n\nfuncion polar(a) {\n    retorna [magnitud(a), _angulo_grados(a)]\n}\n\nsea add = suma\nsea multiply = multiplicar\nsea magnitude = magnitud\nsea conjugate = conjugado\nsea to_polar = polar\n" },
  { es: "polinomios", en: "polynomials", alias: [],
    funciones: [["evaluar","evaluate"],["derivada","derivative"],["suma","add"],["grado","degree"],["multiplicar","multiply"]],
    fuente: "// brakvo:es\n// modulo: polinomios | polynomials | funciones: evaluar=evaluate,derivada=derivative,suma=add,grado=degree,multiplicar=multiply\n// Evaluar, derivar y sumar polinomios por coeficientes [c0, c1, ...].\n\nfuncion evaluar(coeficientes, x) {\n    sea total = 0\n    sea i = largo(coeficientes) - 1\n    mientras i >= 0 {\n        total = total * x + coeficientes[i]\n        i = i - 1\n    }\n    retorna total\n}\n\nfuncion derivada(coeficientes) {\n    sea salida = []\n    si largo(coeficientes) < 2 { retorna [0] }\n    para i en 1..largo(coeficientes) {\n        agregar(salida, coeficientes[i] * i)\n    }\n    si largo(salida) == 0 { agregar(salida, 0) }\n    retorna salida\n}\n\nfuncion suma(a, b) {\n    sea n = maximo(largo(a), largo(b))\n    sea salida = []\n    para i en 0..n {\n        sea va = 0\n        sea vb = 0\n        si i < largo(a) { va = a[i] }\n        si i < largo(b) { vb = b[i] }\n        agregar(salida, va + vb)\n    }\n    retorna salida\n}\n\nfuncion multiplicar(a, b) {\n    sea salida = []\n    si largo(a) == 0 || largo(b) == 0 { retorna salida }\n    para i en 0..largo(a) + largo(b) - 1 {\n        agregar(salida, 0)\n    }\n    para i en 0..largo(a) {\n        para j en 0..largo(b) {\n            salida[i + j] = salida[i + j] + a[i] * b[j]\n        }\n    }\n    retorna salida\n}\n\nfuncion grado(coeficientes) {\n    sea i = largo(coeficientes) - 1\n    mientras i > 0 && coeficientes[i] == 0 {\n        i = i - 1\n    }\n    retorna i\n}\n\nsea evaluate = evaluar\nsea derivative = derivada\nsea add = suma\nsea degree = grado\nsea multiply = multiplicar\n" },
  { es: "interpolacion", en: "interpolation", alias: [],
    funciones: [["lineal","linear"],["bilineal","bilinear"],["suave","smoothstep"],["escalon","step"],["inversa","inverse_lerp"]],
    fuente: "// brakvo:es\n// modulo: interpolacion | interpolation | funciones: lineal=linear,bilineal=bilinear,suave=smoothstep,escalon=step,inversa=inverse_lerp\n// Interpolacion lineal, bilineal y suave.\n\nfuncion lineal(a, b, t) {\n    retorna a + (b - a) * t\n}\n\nfuncion bilineal(q00, q10, q01, q11, tx, ty) {\n    sea abajo = lineal(q00, q10, tx)\n    sea arriba = lineal(q01, q11, tx)\n    retorna lineal(abajo, arriba, ty)\n}\n\nfuncion suave(borde0, borde1, x) {\n    si borde0 == borde1 { retorna 0 }\n    sea t = (x - borde0) / (borde1 - borde0)\n    si t < 0 { t = 0 }\n    si t > 1 { t = 1 }\n    retorna t * t * (3 - 2 * t)\n}\n\nfuncion escalon(borde, x) {\n    si x < borde { retorna 0 }\n    retorna 1\n}\n\nfuncion inversa(a, b, valor) {\n    si a == b { retorna 0 }\n    retorna (valor - a) / (b - a)\n}\n\nsea linear = lineal\nsea bilinear = bilineal\nsea smoothstep = suave\nsea step = escalon\nsea inverse_lerp = inversa\n" },
  { es: "ecuaciones", en: "equations", alias: [],
    funciones: [["cuadratica","quadratic"],["lineal","linear"],["biseccion","bisection"],["newton","newton"]],
    fuente: "// brakvo:es\n// modulo: ecuaciones | equations | funciones: cuadratica=quadratic,lineal=linear,biseccion=bisection,newton=newton\n// Ecuaciones cuadraticas, lineales, biseccion y Newton por coeficientes.\nusar \"matematicas\"\n\nfuncion cuadratica(a, b, c) {\n    si a == 0 {\n        si b == 0 { retorna [] }\n        retorna [-c / b]\n    }\n    sea discriminante = b * b - 4 * a * c\n    si discriminante < 0 { retorna [] }\n    sea raiz_d = matematicas.raiz(discriminante)\n    si discriminante == 0 { retorna [-b / (2 * a)] }\n    retorna [(-b - raiz_d) / (2 * a), (-b + raiz_d) / (2 * a)]\n}\n\nfuncion lineal(a, b) {\n    si a == 0 { retorna nulo }\n    retorna -b / a\n}\n\nfuncion _evaluar(coeficientes, x) {\n    sea total = 0\n    sea i = largo(coeficientes) - 1\n    mientras i >= 0 {\n        total = total * x + coeficientes[i]\n        i = i - 1\n    }\n    retorna total\n}\n\nfuncion biseccion(coeficientes, a, b) {\n    sea fa = _evaluar(coeficientes, a)\n    sea fb = _evaluar(coeficientes, b)\n    si fa == 0 { retorna a }\n    si fb == 0 { retorna b }\n    si (fa > 0 && fb > 0) || (fa < 0 && fb < 0) { retorna nulo }\n    sea bajo = a\n    sea alto = b\n    para i en 0..60 {\n        sea medio = (bajo + alto) / 2\n        sea fm = _evaluar(coeficientes, medio)\n        si (fa > 0 && fm > 0) || (fa < 0 && fm < 0) {\n            bajo = medio\n            fa = fm\n        } sino {\n            alto = medio\n        }\n    }\n    retorna (bajo + alto) / 2\n}\n\nfuncion newton(coeficientes, x0) {\n    sea derivada = [0]\n    si largo(coeficientes) >= 2 {\n    derivada = []\n    para i en 1..largo(coeficientes) {\n        agregar(derivada, coeficientes[i] * i)\n    }\n    }\n    sea x = x0\n    para i en 0..50 {\n        sea d = _evaluar(derivada, x)\n        si d == 0 { retorna x }\n        x = x - _evaluar(coeficientes, x) / d\n    }\n    retorna x\n}\n\nsea quadratic = cuadratica\nsea linear = lineal\nsea bisection = biseccion\n" },
  { es: "logaritmos", en: "logarithms", alias: [],
    funciones: [["base","log_base"],["log2","log2"],["log10","log10"],["es_potencia_de","is_power_of"],["digitos","digits"]],
    fuente: "// brakvo:es\n// modulo: logaritmos | logarithms | funciones: base=log_base,log2=log2,log10=log10,es_potencia_de=is_power_of,digitos=digits\n// Logaritmos en cualquier base y conteo de digitos.\nusar \"matematicas\"\n\nfuncion base(x, b) {\n    si x <= 0 || b <= 0 || b == 1 { retorna nulo }\n    retorna matematicas.logaritmo(x) / matematicas.logaritmo(b)\n}\n\nfuncion log2(x) {\n    retorna base(x, 2)\n}\n\nfuncion log10(x) {\n    retorna base(x, 10)\n}\n\nfuncion es_potencia_de(x, b) {\n    si x < 1 || b < 2 { retorna falso }\n    sea resto = x\n    mientras resto > 1 {\n        si resto % b != 0 { retorna falso }\n        resto = resto / b\n    }\n    retorna resto == 1\n}\n\nfuncion digitos(n) {\n    sea valor = absoluto(entero(n))\n    si valor == 0 { retorna 1 }\n    sea total = 0\n    mientras valor > 0 {\n        total = total + 1\n        valor = entero(valor / 10)\n    }\n    retorna total\n}\n\nsea log_base = base\nsea is_power_of = es_potencia_de\nsea digits = digitos\n" },
  { es: "trigonometria", en: "trigonometry", alias: [],
    funciones: [["grados_radianes","deg_to_rad"],["radianes_grados","rad_to_deg"],["seno_grados","sin_deg"],["coseno_grados","cos_deg"],["tangente_grados","tan_deg"]],
    fuente: "// brakvo:es\n// modulo: trigonometria | trigonometry | funciones: grados_radianes=deg_to_rad,radianes_grados=rad_to_deg,seno_grados=sin_deg,coseno_grados=cos_deg,tangente_grados=tan_deg\n// Trigonometria en grados y conversion de angulos.\nusar \"matematicas\"\n\nfuncion grados_radianes(grados) {\n    retorna grados * matematicas.pi / 180\n}\n\nfuncion radianes_grados(radianes) {\n    retorna radianes * 180 / matematicas.pi\n}\n\nfuncion seno_grados(grados) {\n    retorna matematicas.seno(grados_radianes(grados))\n}\n\nfuncion coseno_grados(grados) {\n    retorna matematicas.coseno(grados_radianes(grados))\n}\n\nfuncion tangente_grados(grados) {\n    retorna matematicas.tangente(grados_radianes(grados))\n}\n\nsea deg_to_rad = grados_radianes\nsea rad_to_deg = radianes_grados\nsea sin_deg = seno_grados\nsea cos_deg = coseno_grados\nsea tan_deg = tangente_grados\n" },
  { es: "aritmetica-modular", en: "modular-arithmetic", alias: ["aritmetica_modular","modular_arithmetic"],
    funciones: [["mod","mod"],["suma_mod","add_mod"],["multiplicar_mod","mul_mod"],["potencia_mod","pow_mod"],["mcd","gcd"],["inverso","inverse"]],
    fuente: "// brakvo:es\n// modulo: aritmetica-modular | modular-arithmetic | funciones: mod=mod,suma_mod=add_mod,multiplicar_mod=mul_mod,potencia_mod=pow_mod,mcd=gcd,inverso=inverse\n// Modulo, potencia modular, MCD e inverso modular.\n\nfuncion mod(a, n) {\n    si n == 0 { retorna 0 }\n    sea r = a % n\n    si r < 0 { r = r + absoluto(n) }\n    retorna r\n}\n\nfuncion suma_mod(a, b, n) {\n    retorna mod(a + b, n)\n}\n\nfuncion multiplicar_mod(a, b, n) {\n    retorna mod(a * b, n)\n}\n\nfuncion potencia_mod(base, exponente, n) {\n    si n == 1 { retorna 0 }\n    sea resultado = 1\n    sea b = mod(base, n)\n    sea e = exponente\n    mientras e > 0 {\n        si e % 2 == 1 { resultado = mod(resultado * b, n) }\n        e = entero(e / 2)\n        b = mod(b * b, n)\n    }\n    retorna resultado\n}\n\nfuncion mcd(a, b) {\n    sea x = absoluto(a)\n    sea yy = absoluto(b)\n    mientras yy != 0 {\n        sea r = x % yy\n        x = yy\n        yy = r\n    }\n    retorna x\n}\n\nfuncion inverso(a, n) {\n    sea t = 0\n    sea nuevo_t = 1\n    sea r = n\n    sea nuevo_r = mod(a, n)\n    mientras nuevo_r != 0 {\n        sea cociente = entero(r / nuevo_r)\n        sea tmp_t = t - cociente * nuevo_t\n        t = nuevo_t\n        nuevo_t = tmp_t\n        sea tmp_r = r - cociente * nuevo_r\n        r = nuevo_r\n        nuevo_r = tmp_r\n    }\n    si r > 1 { retorna -1 }\n    retorna mod(t, n)\n}\n\nsea add_mod = suma_mod\nsea mul_mod = multiplicar_mod\nsea pow_mod = potencia_mod\nsea gcd = mcd\nsea inverse = inverso\n" },
  { es: "palindromos", en: "palindromes", alias: [],
    funciones: [["limpiar","clean"],["es_palindromo","is_palindrome"],["casi_palindromo","almost"],["mas_largo","longest"]],
    fuente: "// brakvo:es\n// modulo: palindromos | palindromes | funciones: limpiar=clean,es_palindromo=is_palindrome,casi_palindromo=almost,mas_largo=longest\n// Detectar palindromos y el palindromo mas largo.\n\nfuncion limpiar(t) {\n    sea salida = \"\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea acentos = \"áéíóúüñÁÉÍÓÚÜÑ\"\n    sea planos = \"aeiouunaeiouun\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        sea puesta = falso\n        para j en 0..largo(mayus) {\n            si c == mayus[j] {\n                salida = salida + minus[j]\n                puesta = verdadero\n            }\n        }\n        para j en 0..largo(acentos) {\n            si c == acentos[j] {\n                salida = salida + planos[j]\n                puesta = verdadero\n            }\n        }\n        si !puesta {\n            si c en minus || c en \"0123456789\" {\n                salida = salida + c\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _es_palindromo_limpio(s) {\n    sea i = 0\n    sea j = largo(s) - 1\n    mientras i < j {\n        si s[i] != s[j] { retorna falso }\n        i = i + 1\n        j = j - 1\n    }\n    retorna verdadero\n}\n\nfuncion es_palindromo(t) {\n    sea s = limpiar(t)\n    si largo(s) == 0 { retorna falso }\n    retorna _es_palindromo_limpio(s)\n}\n\nfuncion casi_palindromo(t) {\n    sea s = limpiar(t)\n    si largo(s) == 0 { retorna falso }\n    si _es_palindromo_limpio(s) { retorna verdadero }\n    para i en 0..largo(s) {\n        sea sin = s[0..i] + s[i + 1..largo(s)]\n        si _es_palindromo_limpio(sin) { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion mas_largo(t) {\n    sea s = limpiar(t)\n    sea mejor = \"\"\n    si largo(s) == 0 { retorna mejor }\n    para i en 0..largo(s) {\n        para j en i + 1..largo(s) + 1 {\n            sea parte = s[i..j]\n            si largo(parte) > largo(mejor) && _es_palindromo_limpio(parte) {\n                mejor = parte\n            }\n        }\n    }\n    retorna mejor\n}\n\nsea clean = limpiar\nsea is_palindrome = es_palindromo\nsea almost = casi_palindromo\nsea longest = mas_largo\n" },
  { es: "anagramas", en: "anagrams", alias: [],
    funciones: [["firma","signature"],["es_anagrama","is_anagram"],["agrupar","group"],["buscar","find_in"]],
    fuente: "// brakvo:es\n// modulo: anagramas | anagrams | funciones: firma=signature,es_anagrama=is_anagram,agrupar=group,buscar=find_in\n// Anagramas: firma, comparacion y agrupacion.\n\nfuncion _limpiar(t) {\n    sea salida = \"\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        sea puesta = falso\n        para j en 0..largo(mayus) {\n            si c == mayus[j] {\n                salida = salida + minus[j]\n                puesta = verdadero\n            }\n        }\n        si !puesta && c en minus {\n            salida = salida + c\n        }\n    }\n    retorna salida\n}\n\nfuncion firma(palabra) {\n    sea s = _limpiar(palabra)\n    sea letras = []\n    para i en 0..largo(s) {\n        agregar(letras, s[i])\n    }\n    si largo(letras) < 2 { retorna s }\n    para i en 0..largo(letras) {\n        para j en 0..largo(letras) - 1 {\n            si letras[j] > letras[j + 1] {\n                sea tmp = letras[j]\n                letras[j] = letras[j + 1]\n                letras[j + 1] = tmp\n            }\n        }\n    }\n    sea salida = \"\"\n    para letra en letras { salida = salida + letra }\n    retorna salida\n}\n\nfuncion es_anagrama(a, b) {\n    si largo(_limpiar(a)) == 0 { retorna falso }\n    retorna firma(a) == firma(b)\n}\n\nfuncion agrupar(palabras) {\n    sea grupos = {}\n    sea orden = []\n    para p en palabras {\n        sea f = firma(p)\n        si !(f en grupos) {\n            grupos[f] = []\n            agregar(orden, f)\n        }\n        sea grupo = grupos[f]\n        agregar(grupo, p)\n        grupos[f] = grupo\n    }\n    sea salida = []\n    para f en orden {\n        agregar(salida, grupos[f])\n    }\n    retorna salida\n}\n\nfuncion buscar(palabra, lista) {\n    sea salida = []\n    para p en lista {\n        si es_anagrama(palabra, p) { agregar(salida, p) }\n    }\n    retorna salida\n}\n\nsea signature = firma\nsea is_anagram = es_anagrama\nsea group = agrupar\nsea find_in = buscar\n" },
  { es: "distancia-texto", en: "text-distance", alias: ["distancia_texto","text_distance"],
    funciones: [["levenshtein","levenshtein"],["hamming","hamming"],["similitud","similarity"],["prefijo_comun","common_prefix"]],
    fuente: "// brakvo:es\n// modulo: distancia-texto | text-distance | funciones: levenshtein=levenshtein,hamming=hamming,similitud=similarity,prefijo_comun=common_prefix\n// Distancias Levenshtein y Hamming, similitud de texto.\n\nfuncion levenshtein(a, b) {\n    sea fila = []\n    para j en 0..largo(b) + 1 {\n        agregar(fila, j)\n    }\n    si largo(a) == 0 { retorna largo(b) }\n    para i en 1..largo(a) + 1 {\n        sea anterior = fila[0]\n        fila[0] = i\n        si largo(b) >= 1 {\n        para j en 1..largo(b) + 1 {\n            sea guardado = fila[j]\n            sea costo = 1\n            si a[i - 1] == b[j - 1] { costo = 0 }\n            sea mejor = fila[j] + 1\n            si fila[j - 1] + 1 < mejor { mejor = fila[j - 1] + 1 }\n            si anterior + costo < mejor { mejor = anterior + costo }\n            fila[j] = mejor\n            anterior = guardado\n        }\n        }\n    }\n    retorna fila[largo(b)]\n}\n\nfuncion hamming(a, b) {\n    si largo(a) != largo(b) { retorna -1 }\n    sea total = 0\n    si largo(a) == 0 { retorna 0 }\n    para i en 0..largo(a) {\n        si a[i] != b[i] { total = total + 1 }\n    }\n    retorna total\n}\n\nfuncion similitud(a, b) {\n    sea mayor = maximo(largo(a), largo(b))\n    si mayor == 0 { retorna 100 }\n    retorna (1 - levenshtein(a, b) / mayor) * 100\n}\n\nfuncion prefijo_comun(a, b) {\n    sea limite = minimo(largo(a), largo(b))\n    sea i = 0\n    mientras i < limite && a[i] == b[i] {\n        i = i + 1\n    }\n    retorna a[0..i]\n}\n\nsea similarity = similitud\nsea common_prefix = prefijo_comun\n" },
  { es: "slug", en: "slugs", alias: [],
    funciones: [["crear","make"],["es_valido","is_valid"],["con_sufijo","with_suffix"],["limitar","limit_length"]],
    fuente: "// brakvo:es\n// modulo: slug | slugs | funciones: crear=make,es_valido=is_valid,con_sufijo=with_suffix,limitar=limit_length\n// Crear y validar slugs para URLs.\n\nfuncion _caracter_slug(c) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea acentos = \"áéíóúüñÁÉÍÓÚÜÑ\"\n    sea planos = \"aeiouunaeiouun\"\n    para j en 0..largo(mayus) {\n        si c == mayus[j] { retorna minus[j] }\n    }\n    para j en 0..largo(acentos) {\n        si c == acentos[j] { retorna planos[j] }\n    }\n    si c en minus || c en \"0123456789\" { retorna c }\n    retorna \"-\"\n}\n\nfuncion crear(titulo) {\n    sea salida = \"\"\n    si largo(titulo) == 0 { retorna salida }\n    para i en 0..largo(titulo) {\n        sea c = _caracter_slug(titulo[i])\n        si c == \"-\" {\n            si largo(salida) > 0 && salida[largo(salida) - 1] != \"-\" {\n                salida = salida + \"-\"\n            }\n        } sino {\n            salida = salida + c\n        }\n    }\n    mientras largo(salida) > 0 && salida[largo(salida) - 1] == \"-\" {\n        salida = salida[0..largo(salida) - 1]\n    }\n    retorna salida\n}\n\nfuncion es_valido(s) {\n    si largo(s) == 0 { retorna falso }\n    si s[0] == \"-\" || s[largo(s) - 1] == \"-\" { retorna falso }\n    para i en 0..largo(s) - 2 {\n        sea c = s[i]\n        si !(c en \"abcdefghijklmnopqrstuvwxyz0123456789-\") { retorna falso }\n        si c == \"-\" && s[i + 1] == \"-\" { retorna falso }\n    }\n    si !(s[largo(s) - 1] en \"abcdefghijklmnopqrstuvwxyz0123456789\") { retorna falso }\n    retorna verdadero\n}\n\nfuncion con_sufijo(s, numero) {\n    retorna s + \"-\" + texto(numero)\n}\n\nfuncion limitar(s, maximo_largo) {\n    si largo(s) <= maximo_largo { retorna s }\n    sea salida = s[0..maximo_largo]\n    mientras largo(salida) > 0 && salida[largo(salida) - 1] == \"-\" {\n        salida = salida[0..largo(salida) - 1]\n    }\n    retorna salida\n}\n\nsea make = crear\nsea is_valid = es_valido\nsea with_suffix = con_sufijo\nsea limit_length = limitar\n" },
  { es: "plantillas-texto", en: "text-templates", alias: ["plantillas_texto","text_templates"],
    funciones: [["rellenar","fill"],["rellenar_seguro","fill_safe"],["claves_de","keys"],["contar_variables","count_vars"]],
    fuente: "// brakvo:es\n// modulo: plantillas-texto | text-templates | funciones: rellenar=fill,rellenar_seguro=fill_safe,claves_de=keys,contar_variables=count_vars\n// Plantillas de texto con {{variables}}.\n\nfuncion _buscar(t, busca, desde) {\n    sea limite = largo(t) - largo(busca)\n    sea i = desde\n    mientras i <= limite {\n        si t[i..i + largo(busca)] == busca { retorna i }\n        i = i + 1\n    }\n    retorna -1\n}\n\nfuncion _rellenar(plantilla, datos, seguro) {\n    sea salida = \"\"\n    sea i = 0\n    mientras i < largo(plantilla) {\n        sea abre = _buscar(plantilla, \"{{\", i)\n        si abre < 0 {\n            salida = salida + plantilla[i..largo(plantilla)]\n            i = largo(plantilla)\n        } sino {\n            sea cierra = _buscar(plantilla, \"}}\", abre + 2)\n            si cierra < 0 {\n                salida = salida + plantilla[i..largo(plantilla)]\n                i = largo(plantilla)\n            } sino {\n                salida = salida + plantilla[i..abre]\n                sea clave = plantilla[abre + 2..cierra]\n                si clave en datos {\n                    salida = salida + texto(datos[clave])\n                } sino si seguro {\n                    salida = salida + \"{{\" + clave + \"}}\"\n                }\n                i = cierra + 2\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion rellenar(plantilla, datos) {\n    retorna _rellenar(plantilla, datos, falso)\n}\n\nfuncion rellenar_seguro(plantilla, datos) {\n    retorna _rellenar(plantilla, datos, verdadero)\n}\n\nfuncion claves_de(plantilla) {\n    sea salida = []\n    sea i = 0\n    mientras i < largo(plantilla) {\n        sea abre = _buscar(plantilla, \"{{\", i)\n        si abre < 0 { retorna salida }\n        sea cierra = _buscar(plantilla, \"}}\", abre + 2)\n        si cierra < 0 { retorna salida }\n        sea clave = plantilla[abre + 2..cierra]\n        sea ya = falso\n        para c en salida {\n            si c == clave { ya = verdadero }\n        }\n        si !ya { agregar(salida, clave) }\n        i = cierra + 2\n    }\n    retorna salida\n}\n\nfuncion contar_variables(plantilla) {\n    retorna largo(claves_de(plantilla))\n}\n\nsea fill = rellenar\nsea fill_safe = rellenar_seguro\nsea keys = claves_de\nsea count_vars = contar_variables\n" },
  { es: "fechas-relativas", en: "relative-dates", alias: ["fechas_relativas","relative_dates"],
    funciones: [["diferencia_dias","days_between"],["sumar_dias","add_days"],["es_hoy","is_today"],["hace","time_ago"]],
    fuente: "// brakvo:es\n// modulo: fechas-relativas | relative-dates | funciones: diferencia_dias=days_between,sumar_dias=add_days,es_hoy=is_today,hace=time_ago\n// Fechas relativas: hace cuanto, sumar dias, es hoy.\n\nfuncion _piso_div(a, b) {\n    sea q = entero(a / b)\n    si a % b != 0 && ((a < 0) != (b < 0)) { q = q - 1 }\n    retorna q\n}\n\nfuncion _dias(fecha) {\n    sea ano = entero(fecha[0..4])\n    sea mes = entero(fecha[5..7])\n    sea dia = entero(fecha[8..10])\n    sea y = ano\n    si mes <= 2 { y = y - 1 }\n    sea era = _piso_div(y, 400)\n    sea yoe = y - era * 400\n    sea mp = mes - 3\n    si mes <= 2 { mp = mes + 9 }\n    sea doy = _piso_div(153 * mp + 2, 5) + dia - 1\n    sea doe = yoe * 365 + _piso_div(yoe, 4) - _piso_div(yoe, 100) + doy\n    retorna era * 146097 + doe - 719468\n}\n\nfuncion _rellenar(numero, ancho) {\n    sea s = texto(numero)\n    mientras largo(s) < ancho { s = \"0\" + s }\n    retorna s\n}\n\nfuncion _fecha_de_dias(z) {\n    sea zz = z + 719468\n    sea era = _piso_div(zz, 146097)\n    sea doe = zz - era * 146097\n    sea yoe = _piso_div(doe - _piso_div(doe, 1460) + _piso_div(doe, 36524) -\n        _piso_div(doe, 146096), 365)\n    sea y = yoe + era * 400\n    sea doy = doe - (365 * yoe + _piso_div(yoe, 4) - _piso_div(yoe, 100))\n    sea mp = _piso_div(5 * doy + 2, 153)\n    sea dia = doy - _piso_div(153 * mp + 2, 5) + 1\n    sea mes = mp + 3\n    si mp >= 10 { mes = mp - 9 }\n    si mes <= 2 { y = y + 1 }\n    retorna _rellenar(y, 4) + \"-\" + _rellenar(mes, 2) + \"-\" + _rellenar(dia, 2)\n}\n\nfuncion diferencia_dias(desde, hasta) {\n    retorna _dias(hasta) - _dias(desde)\n}\n\nfuncion sumar_dias(fecha, dias) {\n    retorna _fecha_de_dias(_dias(fecha) + dias)\n}\n\nfuncion es_hoy(fecha, hoy) {\n    retorna fecha == hoy\n}\n\nfuncion hace(fecha, hoy) {\n    sea d = diferencia_dias(fecha, hoy)\n    si d == 0 { retorna \"hoy\" }\n    si d == 1 { retorna \"ayer\" }\n    si d > 1 { retorna \"hace \" + texto(d) + \" dias\" }\n    si d == -1 { retorna \"manana\" }\n    retorna \"en \" + texto(-d) + \" dias\"\n}\n\nsea days_between = diferencia_dias\nsea add_days = sumar_dias\nsea is_today = es_hoy\nsea time_ago = hace\n" },
  { es: "calendarios", en: "calendars", alias: [],
    funciones: [["es_bisiesto","is_leap"],["dias_en_mes","days_in_month"],["primer_dia","first_weekday"],["semanas_en_ano","weeks_in_year"],["dias_en_ano","days_in_year"]],
    fuente: "// brakvo:es\n// modulo: calendarios | calendars | funciones: es_bisiesto=is_leap,dias_en_mes=days_in_month,primer_dia=first_weekday,semanas_en_ano=weeks_in_year,dias_en_ano=days_in_year\n// Calendario: bisiestos, dias del mes y semanas del ano.\n\nfuncion es_bisiesto(ano) {\n    si ano % 400 == 0 { retorna verdadero }\n    si ano % 100 == 0 { retorna falso }\n    retorna ano % 4 == 0\n}\n\nfuncion dias_en_mes(ano, mes) {\n    sea dias = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]\n    si mes < 1 || mes > 12 { retorna 0 }\n    si mes == 2 && es_bisiesto(ano) { retorna 29 }\n    retorna dias[mes - 1]\n}\n\nfuncion dias_en_ano(ano) {\n    si es_bisiesto(ano) { retorna 366 }\n    retorna 365\n}\n\nfuncion _piso_div(a, b) {\n    sea q = entero(a / b)\n    si a % b != 0 && ((a < 0) != (b < 0)) { q = q - 1 }\n    retorna q\n}\n\nfuncion _dias(ano, mes, dia) {\n    sea y = ano\n    si mes <= 2 { y = y - 1 }\n    sea era = _piso_div(y, 400)\n    sea yoe = y - era * 400\n    sea mp = mes - 3\n    si mes <= 2 { mp = mes + 9 }\n    sea doy = _piso_div(153 * mp + 2, 5) + dia - 1\n    sea doe = yoe * 365 + _piso_div(yoe, 4) - _piso_div(yoe, 100) + doy\n    retorna era * 146097 + doe - 719468\n}\n\nfuncion primer_dia(ano, mes) {\n    sea d = _dias(ano, mes, 1)\n    sea r = (d + 4) % 7\n    si r < 0 { r = r + 7 }\n    retorna r\n}\n\nfuncion semanas_en_ano(ano) {\n    sea primero = primer_dia(ano, 1)\n    si primero == 4 { retorna 53 }\n    si primero == 3 && es_bisiesto(ano) { retorna 53 }\n    retorna 52\n}\n\nsea is_leap = es_bisiesto\nsea days_in_month = dias_en_mes\nsea first_weekday = primer_dia\nsea weeks_in_year = semanas_en_ano\nsea days_in_year = dias_en_ano\n" },
  { es: "zonas-horarias", en: "time-zones", alias: ["zonas_horarias","time_zones"],
    funciones: [["convertir_hora","convert_hour"],["formato_offset","format_offset"],["es_valido_offset","is_valid_offset"],["desplazar","shift_hours"]],
    fuente: "// brakvo:es\n// modulo: zonas-horarias | time-zones | funciones: convertir_hora=convert_hour,formato_offset=format_offset,es_valido_offset=is_valid_offset,desplazar=shift_hours\n// Conversion de horas entre desplazamientos UTC (hora decimal 0..24).\n\nfuncion _envolver(hora) {\n    sea h = hora\n    mientras h >= 24 { h = h - 24 }\n    mientras h < 0 { h = h + 24 }\n    retorna h\n}\n\nfuncion convertir_hora(hora, desde, hasta) {\n    retorna _envolver(hora - desde + hasta)\n}\n\nfuncion desplazar(hora, horas) {\n    retorna _envolver(hora + horas)\n}\n\nfuncion es_valido_offset(offset) {\n    si offset < -12 || offset > 14 { retorna falso }\n    sea cuartos = offset * 4\n    retorna cuartos == entero(cuartos)\n}\n\nfuncion formato_offset(offset) {\n    sea signo = \"+\"\n    sea valor = offset\n    si offset < 0 {\n        signo = \"-\"\n        valor = -offset\n    }\n    sea horas = entero(valor)\n    sea minutos = entero((valor - horas) * 60 + 0.5)\n    si minutos == 0 { retorna \"UTC\" + signo + texto(horas) }\n    sea min_texto = texto(minutos)\n    si minutos < 10 { min_texto = \"0\" + min_texto }\n    retorna \"UTC\" + signo + texto(horas) + \":\" + min_texto\n}\n\nsea convert_hour = convertir_hora\nsea format_offset = formato_offset\nsea is_valid_offset = es_valido_offset\nsea shift_hours = desplazar\n" },
  { es: "cronometros", en: "stopwatches", alias: [],
    funciones: [["crear","create"],["transcurrido","elapsed"],["pausar","pause"],["reanudar","resume"],["formato","format"]],
    fuente: "// brakvo:es\n// modulo: cronometros | stopwatches | funciones: crear=create,transcurrido=elapsed,pausar=pause,reanudar=resume,formato=format\n// Cronometro con pausa y reanudar; el tiempo \"ahora\" lo pasa quien llama.\n\nfuncion crear(ahora) {\n    retorna {\"acumulado\": 0, \"desde\": ahora, \"corriendo\": verdadero}\n}\n\nfuncion transcurrido(cronometro, ahora) {\n    sea total = cronometro[\"acumulado\"]\n    si cronometro[\"corriendo\"] {\n        total = total + maximo(0, ahora - cronometro[\"desde\"])\n    }\n    retorna total\n}\n\nfuncion pausar(cronometro, ahora) {\n    si cronometro[\"corriendo\"] {\n        cronometro[\"acumulado\"] = transcurrido(cronometro, ahora)\n        cronometro[\"corriendo\"] = falso\n    }\n    retorna cronometro\n}\n\nfuncion reanudar(cronometro, ahora) {\n    si cronometro[\"corriendo\"] == falso {\n        cronometro[\"desde\"] = ahora\n        cronometro[\"corriendo\"] = verdadero\n    }\n    retorna cronometro\n}\n\nfuncion _dos(numero) {\n    si numero < 10 { retorna \"0\" + texto(numero) }\n    retorna texto(numero)\n}\n\nfuncion formato(segundos) {\n    sea total = entero(maximo(0, segundos))\n    sea horas = entero(total / 3600)\n    sea minutos = entero((total - horas * 3600) / 60)\n    sea resto = total - horas * 3600 - minutos * 60\n    si horas > 0 {\n        retorna texto(horas) + \":\" + _dos(minutos) + \":\" + _dos(resto)\n    }\n    retorna _dos(minutos) + \":\" + _dos(resto)\n}\n\nsea create = crear\nsea elapsed = transcurrido\nsea pause = pausar\nsea resume = reanudar\nsea format = formato\n" },
  { es: "temporizadores", en: "timers", alias: [],
    funciones: [["crear","create"],["restante","remaining"],["terminado","is_done"],["progreso","progress"],["extender","extend"]],
    fuente: "// brakvo:es\n// modulo: temporizadores | timers | funciones: crear=create,restante=remaining,terminado=is_done,progreso=progress,extender=extend\n// Temporizador: restante, progreso y extender; \"ahora\" lo pasa quien llama.\n\nfuncion crear(duracion, ahora) {\n    sea total = maximo(0, duracion)\n    retorna {\"duracion\": total, \"inicio\": ahora}\n}\n\nfuncion restante(temporizador, ahora) {\n    sea pasado = maximo(0, ahora - temporizador[\"inicio\"])\n    retorna maximo(0, temporizador[\"duracion\"] - pasado)\n}\n\nfuncion terminado(temporizador, ahora) {\n    retorna restante(temporizador, ahora) <= 0\n}\n\nfuncion progreso(temporizador, ahora) {\n    si temporizador[\"duracion\"] <= 0 { retorna 1 }\n    sea pasado = maximo(0, ahora - temporizador[\"inicio\"])\n    sea parte = pasado / temporizador[\"duracion\"]\n    si parte > 1 { retorna 1 }\n    retorna parte\n}\n\nfuncion extender(temporizador, extra) {\n    temporizador[\"duracion\"] = temporizador[\"duracion\"] + maximo(0, extra)\n    retorna temporizador\n}\n\nsea create = crear\nsea remaining = restante\nsea is_done = terminado\nsea progress = progreso\nsea extend = extender\n" },
  { es: "eventos", en: "events", alias: [],
    funciones: [["crear","create"],["escuchar","on"],["emitir","emit"],["apagar","off"],["una_vez","once"]],
    fuente: "// brakvo:es\n// modulo: eventos | events | funciones: crear=create,escuchar=on,emitir=emit,apagar=off,una_vez=once\n// Eventos: escuchar, emitir, apagar y una vez. Cada oyente recibe un valor.\n\nfuncion crear() {\n    retorna {\"oyentes\": {}}\n}\n\nfuncion _agregar(eventos, nombre, funcion_oyente, una) {\n    sea oyentes = eventos[\"oyentes\"]\n    si nombre en oyentes {\n        sea lista = oyentes[nombre]\n        agregar(lista, {\"f\": funcion_oyente, \"una\": una})\n        oyentes[nombre] = lista\n    } sino {\n        oyentes[nombre] = [{\"f\": funcion_oyente, \"una\": una}]\n    }\n    retorna eventos\n}\n\nfuncion escuchar(eventos, nombre, funcion_oyente) {\n    retorna _agregar(eventos, nombre, funcion_oyente, falso)\n}\n\nfuncion una_vez(eventos, nombre, funcion_oyente) {\n    retorna _agregar(eventos, nombre, funcion_oyente, verdadero)\n}\n\nfuncion emitir(eventos, nombre, valor) {\n    sea oyentes = eventos[\"oyentes\"]\n    si nombre en oyentes {\n        sea lista = oyentes[nombre]\n        sea quedan = []\n        sea llamados = 0\n        para oyente en lista {\n            sea f = oyente[\"f\"]\n            f(valor)\n            llamados = llamados + 1\n            si oyente[\"una\"] == falso { agregar(quedan, oyente) }\n        }\n        oyentes[nombre] = quedan\n        retorna llamados\n    }\n    retorna 0\n}\n\nfuncion apagar(eventos, nombre) {\n    sea oyentes = eventos[\"oyentes\"]\n    si nombre en oyentes {\n        sea cantidad = largo(oyentes[nombre])\n        oyentes[nombre] = []\n        retorna cantidad\n    }\n    retorna 0\n}\n\nsea create = crear\nsea on = escuchar\nsea emit = emitir\nsea off = apagar\nsea once = una_vez\n" },
  { es: "observadores", en: "observers", alias: [],
    funciones: [["crear","create"],["suscribir","subscribe"],["poner","set"],["obtener","get"]],
    fuente: "// brakvo:es\n// modulo: observadores | observers | funciones: crear=create,suscribir=subscribe,poner=set,obtener=get\n// Valor observable: al poner un valor nuevo avisa a los suscriptores.\n\nfuncion crear(valor) {\n    retorna {\"valor\": valor, \"suscriptores\": []}\n}\n\nfuncion suscribir(observador, funcion_oyente) {\n    sea lista = observador[\"suscriptores\"]\n    agregar(lista, funcion_oyente)\n    observador[\"suscriptores\"] = lista\n    retorna largo(lista)\n}\n\nfuncion poner(observador, valor) {\n    si valor == observador[\"valor\"] { retorna valor }\n    observador[\"valor\"] = valor\n    para f en observador[\"suscriptores\"] {\n        f(valor)\n    }\n    retorna valor\n}\n\nfuncion obtener(observador) {\n    retorna observador[\"valor\"]\n}\n\nsea create = crear\nsea subscribe = suscribir\nsea set = poner\nsea get = obtener\n" },
  { es: "reintentos", en: "retries", alias: [],
    funciones: [["intentar","try_sync"],["espera_ms","backoff_ms"],["plan","plan"],["es_reintentable","is_retryable"]],
    fuente: "// brakvo:es\n// modulo: reintentos | retries | funciones: intentar=try_sync,espera_ms=backoff_ms,plan=plan,es_reintentable=is_retryable\n// Reintentos con espera exponencial; intentar corre una funcion sincrona\n// que recibe el numero de intento y retorna verdadero si salio bien.\n\nfuncion espera_ms(intento, base) {\n    sea espera = base\n    para i en 1..intento {\n        espera = espera * 2\n    }\n    retorna espera\n}\n\nfuncion plan(veces, base) {\n    sea salida = []\n    para i en 1..veces + 1 {\n        agregar(salida, espera_ms(i, base))\n    }\n    retorna salida\n}\n\nfuncion intentar(funcion_intento, veces) {\n    para i en 1..veces + 1 {\n        si funcion_intento(i) { retorna i }\n    }\n    retorna -1\n}\n\nfuncion es_reintentable(codigo) {\n    retorna codigo == 408 || codigo == 429 || codigo == 500 ||\n        codigo == 502 || codigo == 503 || codigo == 504\n}\n\nsea try_sync = intentar\nsea backoff_ms = espera_ms\nsea is_retryable = es_reintentable\n" },
  { es: "limitadores", en: "throttlers", alias: [],
    funciones: [["crear","create"],["disponibles","available"],["tomar","take"],["reiniciar","reset"]],
    fuente: "// brakvo:es\n// modulo: limitadores | throttlers | funciones: crear=create,disponibles=available,tomar=take,reiniciar=reset\n// Limitador de cubeta de fichas: se rellena con el tiempo que pasa quien llama.\n\nfuncion crear(capacidad, por_segundo, ahora) {\n    retorna {\"capacidad\": capacidad, \"por_segundo\": por_segundo,\n        \"fichas\": capacidad, \"ultimo\": ahora}\n}\n\nfuncion _rellenar(limitador, ahora) {\n    sea pasado = maximo(0, ahora - limitador[\"ultimo\"])\n    sea fichas = limitador[\"fichas\"] + pasado * limitador[\"por_segundo\"]\n    si fichas > limitador[\"capacidad\"] { fichas = limitador[\"capacidad\"] }\n    limitador[\"fichas\"] = fichas\n    limitador[\"ultimo\"] = ahora\n    retorna limitador\n}\n\nfuncion disponibles(limitador, ahora) {\n    _rellenar(limitador, ahora)\n    retorna entero(limitador[\"fichas\"])\n}\n\nfuncion tomar(limitador, ahora) {\n    _rellenar(limitador, ahora)\n    si limitador[\"fichas\"] >= 1 {\n        limitador[\"fichas\"] = limitador[\"fichas\"] - 1\n        retorna verdadero\n    }\n    retorna falso\n}\n\nfuncion reiniciar(limitador, ahora) {\n    limitador[\"fichas\"] = limitador[\"capacidad\"]\n    limitador[\"ultimo\"] = ahora\n    retorna limitador\n}\n\nsea create = crear\nsea available = disponibles\nsea take = tomar\nsea reset = reiniciar\n" },
  { es: "memoizacion", en: "memoization", alias: [],
    funciones: [["memoizar","memoize"],["aplicar_memo","apply"],["limpiar","clear"],["tamano","size"],["aciertos","hits"]],
    fuente: "// brakvo:es\n// modulo: memoizacion | memoization | funciones: memoizar=memoize,aplicar_memo=apply,limpiar=clear,tamano=size,aciertos=hits\n// Memoizacion: guarda resultados por clave; si la clave ya estaba,\n// devuelve el guardado y cuenta un acierto (no recalcula).\n\nfuncion memoizar() {\n    retorna {\"guardados\": {}, \"aciertos\": 0}\n}\n\nfuncion aplicar_memo(memo, clave, valor) {\n    sea guardados = memo[\"guardados\"]\n    sea llave = texto(clave)\n    si llave en guardados {\n        memo[\"aciertos\"] = memo[\"aciertos\"] + 1\n        retorna guardados[llave]\n    }\n    guardados[llave] = valor\n    retorna valor\n}\n\nfuncion limpiar(memo) {\n    memo[\"guardados\"] = {}\n    memo[\"aciertos\"] = 0\n    retorna memo\n}\n\nfuncion tamano(memo) {\n    retorna largo(claves(memo[\"guardados\"]))\n}\n\nfuncion aciertos(memo) {\n    retorna memo[\"aciertos\"]\n}\n\nsea memoize = memoizar\nsea apply = aplicar_memo\nsea clear = limpiar\nsea size = tamano\nsea hits = aciertos\n" },
  { es: "inmutables", en: "immutables", alias: [],
    funciones: [["copiar_profundo","deep_clone"],["congelar_profundo","deep_freeze"],["poner","set_in"],["actualizar","update_in"]],
    fuente: "// brakvo:es\n// modulo: inmutables | immutables | funciones: copiar_profundo=deep_clone,congelar_profundo=deep_freeze,poner=set_in,actualizar=update_in\n// Copias profundas y poner/actualizar sin mutar el original.\n\nfuncion copiar_profundo(valor) {\n    si tipo(valor) == \"lista\" {\n        sea salida = []\n        para x en valor {\n            agregar(salida, copiar_profundo(x))\n        }\n        retorna salida\n    }\n    si tipo(valor) == \"mapa\" {\n        sea salida = {}\n        para k en claves(valor) {\n            salida[k] = copiar_profundo(valor[k])\n        }\n        retorna salida\n    }\n    retorna valor\n}\n\nfuncion congelar_profundo(valor) {\n    // Copia profunda separada: tocarla nunca toca el original.\n    retorna copiar_profundo(valor)\n}\n\nfuncion poner(datos, clave, valor) {\n    sea copia = copiar_profundo(datos)\n    copia[clave] = copiar_profundo(valor)\n    retorna copia\n}\n\nfuncion actualizar(datos, clave, funcion_cambio) {\n    sea copia = copiar_profundo(datos)\n    copia[clave] = funcion_cambio(copia[clave])\n    retorna copia\n}\n\nsea deep_clone = copiar_profundo\nsea deep_freeze = congelar_profundo\nsea set_in = poner\nsea update_in = actualizar\n" },
  { es: "comparadores", en: "comparators", alias: [],
    funciones: [["numero","number"],["texto","text"],["por_campo","by_field"],["invertido","reverse"],["cadena","chain"]],
    fuente: "// brakvo:es\n// modulo: comparadores | comparators | funciones: numero=number,texto=text,por_campo=by_field,invertido=reverse,cadena=chain\n// Comparadores que retornan -1, 0 o 1, para ordenar por campo o en cadena.\n\nfuncion numero(a, b) {\n    si a < b { retorna -1 }\n    si a > b { retorna 1 }\n    retorna 0\n}\n\nfuncion texto(a, b) {\n    si a < b { retorna -1 }\n    si a > b { retorna 1 }\n    retorna 0\n}\n\nfuncion por_campo(campo) {\n    retorna funcion(a, b) {\n        si a[campo] < b[campo] { retorna -1 }\n        si a[campo] > b[campo] { retorna 1 }\n        retorna 0\n    }\n}\n\nfuncion invertido(comparador) {\n    retorna funcion(a, b) {\n        retorna -comparador(a, b)\n    }\n}\n\nfuncion cadena(primero, segundo) {\n    retorna funcion(a, b) {\n        sea resultado = primero(a, b)\n        si resultado != 0 { retorna resultado }\n        retorna segundo(a, b)\n    }\n}\n\nsea number = numero\nsea text = texto\nsea by_field = por_campo\nsea reverse = invertido\nsea chain = cadena\n" },
  { es: "ordenamiento", en: "sorting", alias: [],
    funciones: [["burbuja","bubble"],["insercion","insertion"],["mezcla","merge_sort"],["rapido","quick_sort"],["esta_ordenado","is_sorted"]],
    fuente: "// brakvo:es\n// modulo: ordenamiento | sorting | funciones: burbuja=bubble,insercion=insertion,mezcla=merge_sort,rapido=quick_sort,esta_ordenado=is_sorted\n// Ordenamientos que retornan una lista nueva sin tocar la original.\n\nfuncion _copia(lista) {\n    sea salida = []\n    para x en lista { agregar(salida, x) }\n    retorna salida\n}\n\nfuncion burbuja(lista) {\n    sea salida = _copia(lista)\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..n - 1 - i {\n            si salida[j] > salida[j + 1] {\n                sea temporal = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = temporal\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion insercion(lista) {\n    sea salida = []\n    para x en lista {\n        sea i = largo(salida)\n        agregar(salida, x)\n        mientras i > 0 && salida[i - 1] > x {\n            salida[i] = salida[i - 1]\n            i = i - 1\n        }\n        salida[i] = x\n    }\n    retorna salida\n}\n\nfuncion _unir(a, b) {\n    sea salida = []\n    sea i = 0\n    sea j = 0\n    mientras i < largo(a) && j < largo(b) {\n        si a[i] <= b[j] {\n            agregar(salida, a[i])\n            i = i + 1\n        } sino {\n            agregar(salida, b[j])\n            j = j + 1\n        }\n    }\n    mientras i < largo(a) {\n        agregar(salida, a[i])\n        i = i + 1\n    }\n    mientras j < largo(b) {\n        agregar(salida, b[j])\n        j = j + 1\n    }\n    retorna salida\n}\n\nfuncion mezcla(lista) {\n    si largo(lista) <= 1 { retorna _copia(lista) }\n    sea mitad = entero(largo(lista) / 2)\n    retorna _unir(mezcla(lista[0..mitad]), mezcla(lista[mitad..largo(lista)]))\n}\n\nfuncion rapido(lista) {\n    si largo(lista) <= 1 { retorna _copia(lista) }\n    sea pivote = lista[0]\n    sea menores = []\n    sea mayores = []\n    para i en 1..largo(lista) {\n        si lista[i] < pivote {\n            agregar(menores, lista[i])\n        } sino {\n            agregar(mayores, lista[i])\n        }\n    }\n    sea salida = rapido(menores)\n    agregar(salida, pivote)\n    para x en rapido(mayores) { agregar(salida, x) }\n    retorna salida\n}\n\nfuncion esta_ordenado(lista) {\n    para i en 1..largo(lista) {\n        si lista[i] < lista[i - 1] { retorna falso }\n    }\n    retorna verdadero\n}\n\nsea bubble = burbuja\nsea insertion = insercion\nsea merge_sort = mezcla\nsea quick_sort = rapido\nsea is_sorted = esta_ordenado\n" },
  { es: "rangos", en: "ranges", alias: [],
    funciones: [["crear","create"],["suma","sum"],["mapear","map_range"],["limitar","clamp"]],
    fuente: "// brakvo:es\n// modulo: rangos | ranges | funciones: crear=create,suma=sum,mapear=map_range,limitar=clamp\n// Rangos numericos inclusivos, suma, mapeo entre rangos y limites.\n\nfuncion crear(desde, hasta, paso) {\n    sea salida = []\n    si paso == 0 { retorna salida }\n    sea valor = desde\n    si paso > 0 {\n        mientras valor <= hasta {\n            agregar(salida, valor)\n            valor = valor + paso\n        }\n    } sino {\n        mientras valor >= hasta {\n            agregar(salida, valor)\n            valor = valor + paso\n        }\n    }\n    retorna salida\n}\n\nfuncion suma(desde, hasta) {\n    sea total = 0\n    para valor en crear(desde, hasta, 1) {\n        total = total + valor\n    }\n    retorna total\n}\n\nfuncion mapear(valor, desde1, hasta1, desde2, hasta2) {\n    si hasta1 == desde1 { retorna desde2 }\n    sea parte = (valor - desde1) / (hasta1 - desde1)\n    retorna desde2 + parte * (hasta2 - desde2)\n}\n\nfuncion limitar(valor, minimo_valor, maximo_valor) {\n    si valor < minimo_valor { retorna minimo_valor }\n    si valor > maximo_valor { retorna maximo_valor }\n    retorna valor\n}\n\nsea create = crear\nsea sum = suma\nsea map_range = mapear\nsea clamp = limitar\n" },
  { es: "intervalos", en: "intervals", alias: [],
    funciones: [["solapan","overlap"],["interseccion","intersection"],["union","union"],["contiene","contains"],["longitud","length"]],
    fuente: "// brakvo:es\n// modulo: intervalos | intervals | funciones: solapan=overlap,interseccion=intersection,union=union,contiene=contains,longitud=length\n// Intervalos como listas [desde, hasta]: solape, interseccion y union.\n\nfuncion _desde(intervalo) { retorna minimo(intervalo[0], intervalo[1]) }\nfuncion _hasta(intervalo) { retorna maximo(intervalo[0], intervalo[1]) }\n\nfuncion solapan(a, b) {\n    retorna _desde(a) <= _hasta(b) && _desde(b) <= _hasta(a)\n}\n\nfuncion interseccion(a, b) {\n    sea desde = maximo(_desde(a), _desde(b))\n    sea hasta = minimo(_hasta(a), _hasta(b))\n    si desde > hasta { retorna nulo }\n    retorna [desde, hasta]\n}\n\nfuncion union(a, b) {\n    si solapan(a, b) {\n        retorna [[minimo(_desde(a), _desde(b)), maximo(_hasta(a), _hasta(b))]]\n    }\n    si _desde(a) <= _desde(b) { retorna [a, b] }\n    retorna [b, a]\n}\n\nfuncion contiene(intervalo, valor) {\n    retorna valor >= _desde(intervalo) && valor <= _hasta(intervalo)\n}\n\nfuncion longitud(intervalo) {\n    retorna _hasta(intervalo) - _desde(intervalo)\n}\n\nsea overlap = solapan\nsea intersection = interseccion\nsea contains = contiene\nsea length = longitud\n" },
  { es: "arboles", en: "trees", alias: [],
    funciones: [["nodo","node"],["altura","height"],["contar","count"],["recorrer","traverse"],["buscar","find"]],
    fuente: "// brakvo:es\n// modulo: arboles | trees | funciones: nodo=node,altura=height,contar=count,recorrer=traverse,buscar=find\n// Arboles: altura, conteo, recorrido en preorden y busqueda.\n\nfuncion nodo(valor, hijos) {\n    retorna {\"valor\": valor, \"hijos\": hijos}\n}\n\nfuncion altura(arbol) {\n    si arbol == nulo { retorna 0 }\n    sea mayor = 0\n    para hijo en arbol[\"hijos\"] {\n        sea h = altura(hijo)\n        si h > mayor { mayor = h }\n    }\n    retorna mayor + 1\n}\n\nfuncion contar(arbol) {\n    si arbol == nulo { retorna 0 }\n    sea total = 1\n    para hijo en arbol[\"hijos\"] {\n        total = total + contar(hijo)\n    }\n    retorna total\n}\n\nfuncion recorrer(arbol) {\n    si arbol == nulo { retorna [] }\n    sea salida = [arbol[\"valor\"]]\n    para hijo en arbol[\"hijos\"] {\n        para valor en recorrer(hijo) {\n            agregar(salida, valor)\n        }\n    }\n    retorna salida\n}\n\nfuncion buscar(arbol, valor) {\n    si arbol == nulo { retorna falso }\n    si arbol[\"valor\"] == valor { retorna verdadero }\n    para hijo en arbol[\"hijos\"] {\n        si buscar(hijo, valor) { retorna verdadero }\n    }\n    retorna falso\n}\n\nsea node = nodo\nsea height = altura\nsea count = contar\nsea traverse = recorrer\nsea find = buscar\n" },
  { es: "monticulos", en: "heaps", alias: [],
    funciones: [["crear","create"],["insertar","insert"],["extraer","extract_min"],["cima","peek"],["tamano","size"]],
    fuente: "// brakvo:es\n// modulo: monticulos | heaps | funciones: crear=create,insertar=insert,extraer=extract_min,cima=peek,tamano=size\n// Monticulo minimo (min-heap): la cima siempre es el menor.\n\nfuncion crear() {\n    retorna {\"datos\": []}\n}\n\nfuncion _intercambiar(datos, i, j) {\n    sea temporal = datos[i]\n    datos[i] = datos[j]\n    datos[j] = temporal\n}\n\nfuncion insertar(monticulo, valor) {\n    sea datos = monticulo[\"datos\"]\n    agregar(datos, valor)\n    monticulo[\"datos\"] = datos\n    sea i = largo(datos) - 1\n    mientras i > 0 {\n        sea padre = entero((i - 1) / 2)\n        si datos[i] < datos[padre] {\n            _intercambiar(datos, i, padre)\n            i = padre\n        } sino {\n            i = 0\n        }\n    }\n    retorna monticulo\n}\n\nfuncion cima(monticulo) {\n    si largo(monticulo[\"datos\"]) == 0 { retorna nulo }\n    retorna monticulo[\"datos\"][0]\n}\n\nfuncion tamano(monticulo) {\n    retorna largo(monticulo[\"datos\"])\n}\n\nfuncion extraer(monticulo) {\n    sea datos = monticulo[\"datos\"]\n    si largo(datos) == 0 { retorna nulo }\n    sea menor = datos[0]\n    sea ultimo = datos[largo(datos) - 1]\n    monticulo[\"datos\"] = datos[0..largo(datos) - 1]\n    datos = monticulo[\"datos\"]\n    si largo(datos) > 0 {\n        datos[0] = ultimo\n        sea i = 0\n        sea seguir = verdadero\n        mientras seguir {\n            sea izquierdo = i * 2 + 1\n            sea derecho = i * 2 + 2\n            sea menor_i = i\n            si izquierdo < largo(datos) && datos[izquierdo] < datos[menor_i] {\n                menor_i = izquierdo\n            }\n            si derecho < largo(datos) && datos[derecho] < datos[menor_i] {\n                menor_i = derecho\n            }\n            si menor_i == i {\n                seguir = falso\n            } sino {\n                _intercambiar(datos, i, menor_i)\n                i = menor_i\n            }\n        }\n    }\n    retorna menor\n}\n\nsea create = crear\nsea insert = insertar\nsea extract_min = extraer\nsea peek = cima\nsea size = tamano\n" },
  { es: "listas-enlazadas", en: "linked-lists", alias: ["listas_enlazadas","linked_lists"],
    funciones: [["desde_lista","from_array"],["a_lista","to_array"],["insertar_frente","prepend"],["invertir","reverse"],["longitud","length"]],
    fuente: "// brakvo:es\n// modulo: listas-enlazadas | linked-lists | funciones: desde_lista=from_array,a_lista=to_array,insertar_frente=prepend,invertir=reverse,longitud=length\n// Listas enlazadas simples: cada nodo es {\"valor\": x, \"siguiente\": nodo o nulo}.\n\nfuncion desde_lista(lista) {\n    sea cabeza = nulo\n    sea i = largo(lista) - 1\n    mientras i >= 0 {\n        cabeza = {\"valor\": lista[i], \"siguiente\": cabeza}\n        i = i - 1\n    }\n    retorna cabeza\n}\n\nfuncion a_lista(cabeza) {\n    sea salida = []\n    sea actual = cabeza\n    mientras actual != nulo {\n        agregar(salida, actual[\"valor\"])\n        actual = actual[\"siguiente\"]\n    }\n    retorna salida\n}\n\nfuncion insertar_frente(cabeza, valor) {\n    retorna {\"valor\": valor, \"siguiente\": cabeza}\n}\n\nfuncion invertir(cabeza) {\n    sea anterior = nulo\n    sea actual = cabeza\n    mientras actual != nulo {\n        sea siguiente = actual[\"siguiente\"]\n        actual[\"siguiente\"] = anterior\n        anterior = actual\n        actual = siguiente\n    }\n    retorna anterior\n}\n\nfuncion longitud(cabeza) {\n    sea total = 0\n    sea actual = cabeza\n    mientras actual != nulo {\n        total = total + 1\n        actual = actual[\"siguiente\"]\n    }\n    retorna total\n}\n\nsea from_array = desde_lista\nsea to_array = a_lista\nsea prepend = insertar_frente\nsea reverse = invertir\nsea length = longitud\n" },
  { es: "bits", en: "bitwise", alias: [],
    funciones: [["contar_unos","count_ones"],["poner_bit","set_bit"],["quitar_bit","clear_bit"],["alternar_bit","toggle_bit"],["es_potencia_dos","is_power_of_two"]],
    fuente: "// brakvo:es\n// modulo: bits | bitwise | funciones: contar_unos=count_ones,poner_bit=set_bit,quitar_bit=clear_bit,alternar_bit=toggle_bit,es_potencia_dos=is_power_of_two\n// Operaciones de bits con aritmetica, para enteros no negativos.\n\nfuncion _potencia_dos(exponente) {\n    sea resultado = 1\n    para i en 0..exponente {\n        resultado = resultado * 2\n    }\n    retorna resultado\n}\n\nfuncion _tiene_bit(numero, posicion) {\n    sea divisor = _potencia_dos(posicion)\n    sea cociente = entero(numero / divisor)\n    retorna cociente % 2 == 1\n}\n\nfuncion contar_unos(numero) {\n    sea total = 0\n    sea resto = numero\n    mientras resto > 0 {\n        si resto % 2 == 1 { total = total + 1 }\n        resto = entero(resto / 2)\n    }\n    retorna total\n}\n\nfuncion poner_bit(numero, posicion) {\n    si _tiene_bit(numero, posicion) { retorna numero }\n    retorna numero + _potencia_dos(posicion)\n}\n\nfuncion quitar_bit(numero, posicion) {\n    si _tiene_bit(numero, posicion) {\n        retorna numero - _potencia_dos(posicion)\n    }\n    retorna numero\n}\n\nfuncion alternar_bit(numero, posicion) {\n    si _tiene_bit(numero, posicion) {\n        retorna numero - _potencia_dos(posicion)\n    }\n    retorna numero + _potencia_dos(posicion)\n}\n\nfuncion es_potencia_dos(numero) {\n    si numero <= 0 { retorna falso }\n    retorna contar_unos(numero) == 1\n}\n\nsea count_ones = contar_unos\nsea set_bit = poner_bit\nsea clear_bit = quitar_bit\nsea toggle_bit = alternar_bit\nsea is_power_of_two = es_potencia_dos\n" },
  { es: "bytes", en: "byte-utils", alias: ["byte_utils"],
    funciones: [["desde_texto","from_text"],["a_texto","to_text"],["a_hex","to_hex"],["desde_hex","from_hex"],["invertir","reverse_bytes"]],
    fuente: "// brakvo:es\n// modulo: bytes | byte-utils | funciones: desde_texto=from_text,a_texto=to_text,a_hex=to_hex,desde_hex=from_hex,invertir=reverse_bytes\n// Bytes como lista de numeros 0..255, para texto ASCII imprimible.\n\nfuncion _imprimibles() {\n    retorna \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n}\n\nfuncion _codigo(c) {\n    sea tabla = _imprimibles()\n    para i en 0..largo(tabla) {\n        si tabla[i] == c { retorna i + 32 }\n    }\n    retorna 63\n}\n\nfuncion _caracter(codigo) {\n    sea tabla = _imprimibles()\n    si codigo < 32 || codigo > 126 { retorna \"?\" }\n    retorna tabla[codigo - 32]\n}\n\nfuncion desde_texto(texto_entrada) {\n    sea salida = []\n    para i en 0..largo(texto_entrada) {\n        agregar(salida, _codigo(texto_entrada[i]))\n    }\n    retorna salida\n}\n\nfuncion a_texto(bytes) {\n    sea salida = \"\"\n    para b en bytes {\n        salida = salida + _caracter(b)\n    }\n    retorna salida\n}\n\nfuncion a_hex(bytes) {\n    sea digitos = \"0123456789ABCDEF\"\n    sea salida = \"\"\n    para b en bytes {\n        sea valor = b % 256\n        salida = salida + digitos[entero(valor / 16)] + digitos[valor % 16]\n    }\n    retorna salida\n}\n\nfuncion _valor_hex(c) {\n    sea digitos = \"0123456789ABCDEF\"\n    para i en 0..largo(digitos) {\n        si digitos[i] == c { retorna i }\n    }\n    sea minusculas = \"abcdef\"\n    para i en 0..largo(minusculas) {\n        si minusculas[i] == c { retorna i + 10 }\n    }\n    retorna 0\n}\n\nfuncion desde_hex(hex) {\n    sea salida = []\n    sea i = 0\n    mientras i + 1 < largo(hex) {\n        agregar(salida, _valor_hex(hex[i]) * 16 + _valor_hex(hex[i + 1]))\n        i = i + 2\n    }\n    retorna salida\n}\n\nfuncion invertir(bytes) {\n    sea salida = []\n    sea i = largo(bytes) - 1\n    mientras i >= 0 {\n        agregar(salida, bytes[i])\n        i = i - 1\n    }\n    retorna salida\n}\n\nsea from_text = desde_texto\nsea to_text = a_texto\nsea to_hex = a_hex\nsea from_hex = desde_hex\nsea reverse_bytes = invertir\n" },
  { es: "tamanos", en: "sizes", alias: [],
    funciones: [["formatear","format"],["a_bytes","to_bytes"],["parsear","parse"],["es_mayor","is_larger"]],
    fuente: "// brakvo:es\n// modulo: tamanos | sizes | funciones: formatear=format,a_bytes=to_bytes,parsear=parse,es_mayor=is_larger\n// Tamanos en bytes con unidades de 1024: formatear, parsear y comparar.\n\nfuncion _unidades() {\n    retorna [\"B\", \"KB\", \"MB\", \"GB\", \"TB\"]\n}\n\nfuncion _factor(unidad) {\n    sea unidades = _unidades()\n    sea factor = 1\n    para i en 0..largo(unidades) {\n        si unidades[i] == unidad { retorna factor }\n        factor = factor * 1024\n    }\n    retorna 1\n}\n\nfuncion a_bytes(cantidad, unidad) {\n    retorna cantidad * _factor(unidad)\n}\n\nfuncion formatear(bytes) {\n    sea unidades = _unidades()\n    sea valor = bytes\n    sea i = 0\n    mientras valor >= 1024 && i < largo(unidades) - 1 {\n        valor = valor / 1024\n        i = i + 1\n    }\n    sea redondeado = entero(valor * 10 + 0.5) / 10\n    si redondeado == entero(redondeado) {\n        retorna texto(entero(redondeado)) + \" \" + unidades[i]\n    }\n    retorna texto(redondeado) + \" \" + unidades[i]\n}\n\nfuncion _mayusculas(texto_entrada) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(texto_entrada) {\n        sea c = texto_entrada[i]\n        para j en 0..largo(minusculas) {\n            si minusculas[j] == c { c = mayusculas[j] }\n        }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion parsear(texto_entrada) {\n    sea digitos = \"0123456789\"\n    sea numero = 0\n    sea decimales = 0\n    sea divisor = 1\n    sea unidad = \"\"\n    para i en 0..largo(texto_entrada) {\n        sea c = texto_entrada[i]\n        sea es_digito = falso\n        para j en 0..largo(digitos) {\n            si digitos[j] == c {\n                es_digito = verdadero\n                si decimales == 1 {\n                    divisor = divisor * 10\n                    numero = numero + j / divisor\n                } sino {\n                    numero = numero * 10 + j\n                }\n            }\n        }\n        si c == \".\" { decimales = 1 }\n        si es_digito == falso && c != \".\" && c != \" \" {\n            unidad = unidad + c\n        }\n    }\n    si unidad == \"\" { unidad = \"B\" }\n    retorna a_bytes(numero, _mayusculas(unidad))\n}\n\nfuncion es_mayor(a, b) {\n    retorna a > b\n}\n\nsea format = formatear\nsea to_bytes = a_bytes\nsea parse = parsear\nsea is_larger = es_mayor\n" },
  { es: "identificadores", en: "identifiers", alias: [],
    funciones: [["es_valido","is_valid"],["a_camel","to_camel"],["a_serpiente","to_snake"],["a_kebab","to_kebab"]],
    fuente: "// brakvo:es\n// modulo: identificadores | identifiers | funciones: es_valido=is_valid,a_camel=to_camel,a_serpiente=to_snake,a_kebab=to_kebab\n// Identificadores: validar y pasar entre camel, snake y kebab.\n\nfuncion _en(c, conjunto) {\n    para i en 0..largo(conjunto) {\n        si conjunto[i] == c { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion _es_letra(c) {\n    retorna _en(c, \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ\")\n}\n\nfuncion _es_mayuscula(c) {\n    retorna _en(c, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\")\n}\n\nfuncion _a_mayuscula(c) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para i en 0..26 {\n        si minusculas[i] == c { retorna mayusculas[i] }\n    }\n    retorna c\n}\n\nfuncion _a_minuscula(c) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para i en 0..26 {\n        si mayusculas[i] == c { retorna minusculas[i] }\n    }\n    retorna c\n}\n\nfuncion es_valido(nombre) {\n    si largo(nombre) == 0 { retorna falso }\n    si _es_letra(nombre[0]) == falso && nombre[0] != \"_\" { retorna falso }\n    para i en 1..largo(nombre) {\n        sea c = nombre[i]\n        si _es_letra(c) == falso && _en(c, \"0123456789\") == falso && c != \"_\" {\n            retorna falso\n        }\n    }\n    retorna verdadero\n}\n\nfuncion a_camel(nombre) {\n    sea salida = \"\"\n    sea subir = falso\n    para i en 0..largo(nombre) {\n        sea c = nombre[i]\n        si c == \"_\" || c == \"-\" || c == \" \" {\n            subir = verdadero\n        } sino {\n            si subir {\n                salida = salida + _a_mayuscula(c)\n                subir = falso\n            } sino {\n                salida = salida + c\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _con_separador(nombre, separador) {\n    sea salida = \"\"\n    para i en 0..largo(nombre) {\n        sea c = nombre[i]\n        si c == \"_\" || c == \"-\" || c == \" \" {\n            si largo(salida) > 0 { salida = salida + separador }\n        } sino {\n            si _es_mayuscula(c) && i > 0 {\n                salida = salida + separador\n            }\n            salida = salida + _a_minuscula(c)\n        }\n    }\n    retorna salida\n}\n\nfuncion a_serpiente(nombre) {\n    retorna _con_separador(nombre, \"_\")\n}\n\nfuncion a_kebab(nombre) {\n    retorna _con_separador(nombre, \"-\")\n}\n\nsea is_valid = es_valido\nsea to_camel = a_camel\nsea to_snake = a_serpiente\nsea to_kebab = a_kebab\n" },
  { es: "uuid", en: "uuid-tools", alias: ["uuid_tools"],
    funciones: [["generar","generate"],["es_valido","is_valid"],["version","version_of"],["nulo_uuid","nil"]],
    fuente: "// brakvo:es\n// modulo: uuid | uuid-tools | funciones: generar=generate,es_valido=is_valid,version=version_of,nulo_uuid=nil\n// UUID v4 reproducible desde una semilla, validacion y version.\n// Nota: la funcion ES se llama nulo_uuid porque \"nulo\" es palabra del lenguaje.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion generar(semilla) {\n    sea digitos = \"0123456789abcdef\"\n    sea estado = semilla\n    sea salida = \"\"\n    para i en 0..32 {\n        estado = _siguiente(estado)\n        sea c = digitos[estado % 16]\n        si i == 12 { c = \"4\" }\n        si i == 16 { c = digitos[8 + estado % 4] }\n        salida = salida + c\n        si i == 7 || i == 11 || i == 15 || i == 19 {\n            salida = salida + \"-\"\n        }\n    }\n    retorna salida\n}\n\nfuncion _es_hex(c) {\n    sea digitos = \"0123456789abcdefABCDEF\"\n    para i en 0..largo(digitos) {\n        si digitos[i] == c { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion es_valido(uuid) {\n    si largo(uuid) != 36 { retorna falso }\n    para i en 0..36 {\n        si i == 8 || i == 13 || i == 18 || i == 23 {\n            si uuid[i] != \"-\" { retorna falso }\n        } sino {\n            si _es_hex(uuid[i]) == falso { retorna falso }\n        }\n    }\n    si uuid[14] != \"4\" { retorna falso }\n    sea variante = uuid[19]\n    retorna variante == \"8\" || variante == \"9\" ||\n        variante == \"a\" || variante == \"b\" ||\n        variante == \"A\" || variante == \"B\"\n}\n\nfuncion version(uuid) {\n    si largo(uuid) != 36 { retorna -1 }\n    sea digitos = \"0123456789\"\n    para i en 0..10 {\n        si digitos[i] == uuid[14] { retorna i }\n    }\n    retorna -1\n}\n\nfuncion nulo_uuid() {\n    retorna \"00000000-0000-0000-0000-000000000000\"\n}\n\nsea generate = generar\nsea is_valid = es_valido\nsea version_of = version\nsea nil = nulo_uuid\n" },
  { es: "contrasenas", en: "password-tools", alias: ["password_tools"],
    funciones: [["generar","generate"],["fuerza","strength"],["entropia","entropy_bits"],["es_fuerte","is_strong"]],
    fuente: "// brakvo:es\n// modulo: contrasenas | password-tools | funciones: generar=generate,fuerza=strength,entropia=entropy_bits,es_fuerte=is_strong\n// Generar contrasenas desde una semilla y medir su fuerza.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion generar(semilla, largo_clave) {\n    sea alfabeto = \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?\"\n    sea estado = semilla\n    sea salida = \"\"\n    para i en 0..largo_clave {\n        estado = _siguiente(estado)\n        salida = salida + alfabeto[estado % largo(alfabeto)]\n    }\n    retorna salida\n}\n\nfuncion _tiene(clave, conjunto) {\n    para i en 0..largo(clave) {\n        para j en 0..largo(conjunto) {\n            si clave[i] == conjunto[j] { retorna verdadero }\n        }\n    }\n    retorna falso\n}\n\nfuncion fuerza(clave) {\n    sea puntos = 0\n    si largo(clave) >= 8 { puntos = puntos + 1 }\n    si _tiene(clave, \"abcdefghijklmnopqrstuvwxyz\") &&\n        _tiene(clave, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\") {\n        puntos = puntos + 1\n    }\n    si _tiene(clave, \"0123456789\") { puntos = puntos + 1 }\n    si _tiene(clave, \"!@#$%&*?._-\") { puntos = puntos + 1 }\n    retorna puntos\n}\n\nfuncion _log2(numero) {\n    sea resultado = 0\n    sea valor = numero\n    mientras valor >= 2 {\n        valor = valor / 2\n        resultado = resultado + 1\n    }\n    sea fraccion = 0.5\n    para i en 0..10 {\n        valor = valor * valor\n        si valor >= 2 {\n            valor = valor / 2\n            resultado = resultado + fraccion\n        }\n        fraccion = fraccion / 2\n    }\n    retorna resultado\n}\n\nfuncion entropia(clave) {\n    sea conjunto = 0\n    si _tiene(clave, \"abcdefghijklmnopqrstuvwxyz\") { conjunto = conjunto + 26 }\n    si _tiene(clave, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\") { conjunto = conjunto + 26 }\n    si _tiene(clave, \"0123456789\") { conjunto = conjunto + 10 }\n    si _tiene(clave, \"!@#$%&*?._-\") { conjunto = conjunto + 11 }\n    si conjunto == 0 { retorna 0 }\n    sea bits = largo(clave) * _log2(conjunto)\n    retorna entero(bits * 10 + 0.5) / 10\n}\n\nfuncion es_fuerte(clave) {\n    retorna largo(clave) >= 10 && fuerza(clave) >= 3\n}\n\nsea generate = generar\nsea strength = fuerza\nsea entropy_bits = entropia\nsea is_strong = es_fuerte\n" },
  { es: "aleatorio-semilla", en: "seeded-random", alias: ["aleatorio_semilla","seeded_random"],
    funciones: [["crear","create"],["entero","int"],["flotante","float"],["elegir","choice"],["booleano","boolean"]],
    fuente: "// brakvo:es\n// modulo: aleatorio-semilla | seeded-random | funciones: crear=create,entero=int,flotante=float,elegir=choice,booleano=boolean\n// Aleatorio reproducible con semilla (Park-Miller): misma semilla, misma serie.\n\nfuncion crear(semilla) {\n    sea estado = semilla % 2147483647\n    si estado <= 0 { estado = estado + 2147483646 }\n    retorna {\"estado\": estado}\n}\n\nfuncion _siguiente(azar) {\n    azar[\"estado\"] = (azar[\"estado\"] * 48271) % 2147483647\n    retorna azar[\"estado\"]\n}\n\nfuncion flotante(azar) {\n    retorna _siguiente(azar) / 2147483647\n}\n\nfuncion entero(azar, minimo_valor, maximo_valor) {\n    sea rango = maximo_valor - minimo_valor + 1\n    si rango <= 0 { retorna minimo_valor }\n    retorna minimo_valor + _siguiente(azar) % rango\n}\n\nfuncion elegir(azar, lista) {\n    si largo(lista) == 0 { retorna nulo }\n    retorna lista[_siguiente(azar) % largo(lista)]\n}\n\nfuncion booleano(azar) {\n    retorna _siguiente(azar) % 2 == 0\n}\n\nsea create = crear\nsea int = entero\nsea float = flotante\nsea choice = elegir\nsea boolean = booleano\n" },
  { es: "barajar", en: "shuffling", alias: [],
    funciones: [["barajar","shuffle"],["entrelazar","interleave"],["rotar","rotate"],["invertir_parcial","reverse_slice"]],
    fuente: "// brakvo:es\n// modulo: barajar | shuffling | funciones: barajar=shuffle,entrelazar=interleave,rotar=rotate,invertir_parcial=reverse_slice\n// Barajar con semilla, entrelazar y rotar listas sin tocar la original.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion _copia(lista) {\n    sea salida = []\n    para x en lista { agregar(salida, x) }\n    retorna salida\n}\n\nfuncion barajar(lista, semilla) {\n    sea salida = _copia(lista)\n    sea estado = semilla\n    sea i = largo(salida) - 1\n    mientras i > 0 {\n        estado = _siguiente(estado)\n        sea j = estado % (i + 1)\n        sea temporal = salida[i]\n        salida[i] = salida[j]\n        salida[j] = temporal\n        i = i - 1\n    }\n    retorna salida\n}\n\nfuncion entrelazar(a, b) {\n    sea salida = []\n    sea i = 0\n    mientras i < largo(a) || i < largo(b) {\n        si i < largo(a) { agregar(salida, a[i]) }\n        si i < largo(b) { agregar(salida, b[i]) }\n        i = i + 1\n    }\n    retorna salida\n}\n\nfuncion rotar(lista, posiciones) {\n    sea n = largo(lista)\n    si n == 0 { retorna [] }\n    sea giro = posiciones % n\n    si giro < 0 { giro = giro + n }\n    sea salida = []\n    para i en 0..n {\n        agregar(salida, lista[(i + giro) % n])\n    }\n    retorna salida\n}\n\nfuncion invertir_parcial(lista, desde, hasta) {\n    sea salida = _copia(lista)\n    sea i = maximo(0, desde)\n    sea j = minimo(largo(salida) - 1, hasta)\n    mientras i < j {\n        sea temporal = salida[i]\n        salida[i] = salida[j]\n        salida[j] = temporal\n        i = i + 1\n        j = j - 1\n    }\n    retorna salida\n}\n\nsea shuffle = barajar\nsea interleave = entrelazar\nsea rotate = rotar\nsea reverse_slice = invertir_parcial\n" },
  { es: "muestreo", en: "sampling", alias: [],
    funciones: [["sin_reemplazo","without_replacement"],["con_reemplazo","with_replacement"],["ponderado","weighted"],["cada_n","every_nth"]],
    fuente: "// brakvo:es\n// modulo: muestreo | sampling | funciones: sin_reemplazo=without_replacement,con_reemplazo=with_replacement,ponderado=weighted,cada_n=every_nth\n// Muestreo reproducible con semilla, con y sin reemplazo y ponderado.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion sin_reemplazo(lista, cantidad, semilla) {\n    sea copia = []\n    para x en lista { agregar(copia, x) }\n    sea estado = semilla\n    sea i = largo(copia) - 1\n    mientras i > 0 {\n        estado = _siguiente(estado)\n        sea j = estado % (i + 1)\n        sea temporal = copia[i]\n        copia[i] = copia[j]\n        copia[j] = temporal\n        i = i - 1\n    }\n    sea tomar = minimo(cantidad, largo(copia))\n    si tomar < 0 { tomar = 0 }\n    retorna copia[0..tomar]\n}\n\nfuncion con_reemplazo(lista, cantidad, semilla) {\n    sea salida = []\n    si largo(lista) == 0 { retorna salida }\n    sea estado = semilla\n    para i en 0..cantidad {\n        estado = _siguiente(estado)\n        agregar(salida, lista[estado % largo(lista)])\n    }\n    retorna salida\n}\n\nfuncion ponderado(lista, pesos, semilla) {\n    sea total = 0\n    para peso en pesos { total = total + peso }\n    si total <= 0 || largo(lista) == 0 { retorna nulo }\n    sea estado = _siguiente(semilla)\n    sea punto = (estado / 2147483647) * total\n    sea acumulado = 0\n    para i en 0..largo(lista) {\n        acumulado = acumulado + pesos[i]\n        si punto < acumulado { retorna lista[i] }\n    }\n    retorna lista[largo(lista) - 1]\n}\n\nfuncion cada_n(lista, n) {\n    sea salida = []\n    si n <= 0 { retorna salida }\n    sea i = 0\n    mientras i < largo(lista) {\n        agregar(salida, lista[i])\n        i = i + n\n    }\n    retorna salida\n}\n\nsea without_replacement = sin_reemplazo\nsea with_replacement = con_reemplazo\nsea weighted = ponderado\nsea every_nth = cada_n\n" },
  { es: "permutaciones", en: "permutations", alias: [],
    funciones: [["todas","all"],["contar","count"],["es_permutacion","is_permutation"],["siguiente","next"]],
    fuente: "// brakvo:es\n// modulo: permutaciones | permutations | funciones: todas=all,contar=count,es_permutacion=is_permutation,siguiente=next\n// Permutaciones de una lista: todas, conteo, comparacion y siguiente lexicografica.\n\nfuncion _sin_indice(lista, indice) {\n    sea salida = []\n    para i en 0..largo(lista) {\n        si i != indice { agregar(salida, lista[i]) }\n    }\n    retorna salida\n}\n\nfuncion todas(lista) {\n    si largo(lista) <= 1 { retorna [lista] }\n    sea salida = []\n    para i en 0..largo(lista) {\n        sea resto = todas(_sin_indice(lista, i))\n        para r en resto {\n            agregar(salida, [lista[i]] + r)\n        }\n    }\n    retorna salida\n}\n\nfuncion contar(lista) {\n    si largo(lista) < 2 { retorna 1 }\n    sea total = 1\n    para i en 2..largo(lista) + 1 { total = total * i }\n    retorna total\n}\n\nfuncion es_permutacion(a, b) {\n    si largo(a) != largo(b) { retorna falso }\n    sea usados = []\n    para i en 0..largo(a) { agregar(usados, falso) }\n    para x en a {\n        sea hallado = falso\n        para j en 0..largo(b) {\n            si !hallado && !usados[j] && b[j] == x {\n                usados[j] = verdadero\n                hallado = verdadero\n            }\n        }\n        si !hallado { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion siguiente(lista) {\n    sea a = lista + []\n    sea i = largo(a) - 2\n    mientras i >= 0 && a[i] >= a[i + 1] { i = i - 1 }\n    si i < 0 { retorna nulo }\n    sea j = largo(a) - 1\n    mientras a[j] <= a[i] { j = j - 1 }\n    sea temporal = a[i]\n    a[i] = a[j]\n    a[j] = temporal\n    sea salida = []\n    para k en 0..i + 1 { agregar(salida, a[k]) }\n    sea k = largo(a) - 1\n    mientras k > i {\n        agregar(salida, a[k])\n        k = k - 1\n    }\n    retorna salida\n}\n\nsea all = todas\nsea count = contar\nsea is_permutation = es_permutacion\nsea next = siguiente\n" },
  { es: "subconjuntos", en: "subsets", alias: [],
    funciones: [["todos","all"],["de_tamano","of_size"],["contar","count"],["desde_mascara","from_mask"]],
    fuente: "// brakvo:es\n// modulo: subconjuntos | subsets | funciones: todos=all,de_tamano=of_size,contar=count,desde_mascara=from_mask\n// Subconjuntos y conjunto potencia de una lista.\n\nfuncion desde_mascara(lista, mascara) {\n    sea salida = []\n    sea m = mascara\n    para i en 0..largo(lista) {\n        si m % 2 == 1 { agregar(salida, lista[i]) }\n        m = (m - m % 2) / 2\n    }\n    retorna salida\n}\n\nfuncion contar(lista) {\n    sea total = 1\n    para i en 0..largo(lista) { total = total * 2 }\n    retorna total\n}\n\nfuncion todos(lista) {\n    sea salida = []\n    para mascara en 0..contar(lista) {\n        agregar(salida, desde_mascara(lista, mascara))\n    }\n    retorna salida\n}\n\nfuncion de_tamano(lista, tamano) {\n    sea salida = []\n    para subconjunto en todos(lista) {\n        si largo(subconjunto) == tamano { agregar(salida, subconjunto) }\n    }\n    retorna salida\n}\n\nsea all = todos\nsea of_size = de_tamano\nsea count = contar\nsea from_mask = desde_mascara\n" },
  { es: "logica", en: "logic", alias: [],
    funciones: [["conjuncion","and_"],["disyuncion","or_"],["negacion","not_"],["xor","xor"],["implica","implies"]],
    fuente: "// brakvo:es\n// modulo: logica | logic | funciones: conjuncion=and_,disyuncion=or_,negacion=not_,xor=xor,implica=implies\n// Logica booleana: solo verdadero cuenta como cierto.\n\nfuncion _cierto(v) { retorna v == verdadero }\n\nfuncion conjuncion(a, b) { retorna _cierto(a) && _cierto(b) }\nfuncion disyuncion(a, b) { retorna _cierto(a) || _cierto(b) }\nfuncion negacion(a) { retorna !_cierto(a) }\nfuncion xor(a, b) { retorna _cierto(a) != _cierto(b) }\nfuncion implica(a, b) { retorna !_cierto(a) || _cierto(b) }\n\nsea and_ = conjuncion\nsea or_ = disyuncion\nsea not_ = negacion\nsea implies = implica\n" },
  { es: "booleanos", en: "booleans", alias: [],
    funciones: [["a_numero","to_number"],["desde_texto","from_text"],["mayoria","majority"],["todos","all_true"],["alguno","any_true"]],
    fuente: "// brakvo:es\n// modulo: booleanos | booleans | funciones: a_numero=to_number,desde_texto=from_text,mayoria=majority,todos=all_true,alguno=any_true\n// Booleanos: desde texto, mayoria, todos y alguno.\n\nfuncion _cierto(v) { retorna v == verdadero }\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..largo(mayusculas) {\n            si mayusculas[j] == letra { letra = minusculas[j] }\n        }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion a_numero(v) {\n    si _cierto(v) { retorna 1 }\n    retorna 0\n}\n\nfuncion desde_texto(t) {\n    sea s = _minusculas(texto(t))\n    si s == \"verdadero\" || s == \"true\" || s == \"si\" || s == \"1\" { retorna verdadero }\n    retorna falso\n}\n\nfuncion _cuantos(lista) {\n    sea total = 0\n    para v en lista { si _cierto(v) { total = total + 1 } }\n    retorna total\n}\n\nfuncion mayoria(lista) {\n    si largo(lista) == 0 { retorna falso }\n    retorna _cuantos(lista) * 2 > largo(lista)\n}\n\nfuncion todos(lista) {\n    para v en lista { si !_cierto(v) { retorna falso } }\n    retorna verdadero\n}\n\nfuncion alguno(lista) {\n    para v en lista { si _cierto(v) { retorna verdadero } }\n    retorna falso\n}\n\nsea to_number = a_numero\nsea from_text = desde_texto\nsea majority = mayoria\nsea all_true = todos\nsea any_true = alguno\n" },
  { es: "tipos", en: "type-checks", alias: ["type_checks"],
    funciones: [["tipo","type_of"],["es_numero","is_number"],["es_texto","is_string"],["es_lista","is_array"],["es_objeto","is_object"]],
    fuente: "// brakvo:es\n// modulo: tipos | type-checks | funciones: tipo=type_of,es_numero=is_number,es_texto=is_string,es_lista=is_array,es_objeto=is_object\n// Comprobacion de tipos sin puentes: nulo, booleano, texto, entero,\n// decimal, lista y mapa (objeto).\n\nfuncion tipo(v) {\n    si v == nulo { retorna \"nulo\" }\n    si v == verdadero || v == falso { retorna \"booleano\" }\n    si v == texto(v) { retorna \"texto\" }\n    si texto(v)[0] == \"[\" { retorna \"lista\" }\n    si texto(v)[0] == \"{\" { retorna \"mapa\" }\n    si v % 1 == 0 { retorna \"entero\" }\n    retorna \"decimal\"\n}\n\nfuncion es_numero(v) {\n    sea t = tipo(v)\n    retorna t == \"entero\" || t == \"decimal\"\n}\n\nfuncion es_texto(v) { retorna tipo(v) == \"texto\" }\nfuncion es_lista(v) { retorna tipo(v) == \"lista\" }\nfuncion es_objeto(v) { retorna tipo(v) == \"mapa\" }\n\nsea type_of = tipo\nsea is_number = es_numero\nsea is_string = es_texto\nsea is_array = es_lista\nsea is_object = es_objeto\n" },
  { es: "errores", en: "error-tools", alias: ["error_tools"],
    funciones: [["crear","create"],["es_error","is_error"],["envolver","wrap"],["mensaje","message"]],
    fuente: "// brakvo:es\n// modulo: errores | error-tools | funciones: crear=create,es_error=is_error,envolver=wrap,mensaje=message\n// Errores como datos: crear, detectar, envolver con contexto y leer mensaje.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion crear(mensaje_texto) {\n    retorna {\"__error\": verdadero, \"mensaje\": texto(mensaje_texto), \"causa\": nulo}\n}\n\nfuncion es_error(v) {\n    si v == nulo || v == verdadero || v == falso { retorna falso }\n    si v == texto(v) { retorna falso }\n    si texto(v)[0] != \"{\" { retorna falso }\n    retorna _tiene(v, \"__error\") && v[\"__error\"] == verdadero\n}\n\nfuncion envolver(err, contexto) {\n    sea base = err\n    si !es_error(base) { base = crear(texto(base)) }\n    retorna {\"__error\": verdadero, \"mensaje\": texto(contexto) + \": \" + base[\"mensaje\"], \"causa\": base}\n}\n\nfuncion mensaje(err) {\n    si es_error(err) { retorna err[\"mensaje\"] }\n    retorna texto(err)\n}\n\nsea create = crear\nsea is_error = es_error\nsea wrap = envolver\nsea message = mensaje\n" },
  { es: "resultados", en: "results", alias: [],
    funciones: [["ok","ok"],["error","err"],["mapear","map"],["encadenar","and_then"],["valor_o","value_or"]],
    fuente: "// brakvo:es\n// modulo: resultados | results | funciones: ok=ok,error=err,mapear=map,encadenar=and_then,valor_o=value_or\n// Tipo Resultado: ok/error con mapeo y cadena. Las funciones que recibe\n// mapear/encadenar son funciones Brakvo normales.\n\nfuncion ok(valor) { retorna {\"ok\": verdadero, \"valor\": valor, \"error\": nulo} }\nfuncion error(mensaje) { retorna {\"ok\": falso, \"valor\": nulo, \"error\": mensaje} }\n\nfuncion mapear(resultado, f) {\n    si resultado[\"ok\"] { retorna ok(f(resultado[\"valor\"])) }\n    retorna resultado\n}\n\nfuncion encadenar(resultado, f) {\n    si resultado[\"ok\"] { retorna f(resultado[\"valor\"]) }\n    retorna resultado\n}\n\nfuncion valor_o(resultado, defecto) {\n    si resultado[\"ok\"] { retorna resultado[\"valor\"] }\n    retorna defecto\n}\n\nsea err = error\nsea map = mapear\nsea and_then = encadenar\nsea value_or = valor_o\n" },
  { es: "opciones", en: "options", alias: [],
    funciones: [["alguna","some"],["ninguna","none"],["mapear","map"],["valor_o","value_or"],["es_alguna","is_some"]],
    fuente: "// brakvo:es\n// modulo: opciones | options | funciones: alguna=some,ninguna=none,mapear=map,valor_o=value_or,es_alguna=is_some\n// Tipo Opcion: alguna/ninguna con mapeo, sin usar nulo como sorpresa.\n\nfuncion alguna(valor) { retorna {\"tiene\": verdadero, \"valor\": valor} }\nfuncion ninguna() { retorna {\"tiene\": falso, \"valor\": nulo} }\n\nfuncion es_alguna(opcion) { retorna opcion[\"tiene\"] == verdadero }\n\nfuncion mapear(opcion, f) {\n    si es_alguna(opcion) { retorna alguna(f(opcion[\"valor\"])) }\n    retorna ninguna()\n}\n\nfuncion valor_o(opcion, defecto) {\n    si es_alguna(opcion) { retorna opcion[\"valor\"] }\n    retorna defecto\n}\n\nsea some = alguna\nsea none = ninguna\nsea map = mapear\nsea value_or = valor_o\nsea is_some = es_alguna\n" },
  { es: "yaml", en: "yaml-tools", alias: ["yaml_tools"],
    funciones: [["leer","parse"],["escribir","stringify"],["es_valido","is_valid"]],
    fuente: "// brakvo:es\n// modulo: yaml | yaml-tools | funciones: leer=parse,escribir=stringify,es_valido=is_valid\n// YAML plano clave: valor. Valores: texto, numero, verdadero/falso, nulo.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \" \" || t[inicio] == \"\\t\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \" \" || t[fin - 1] == \"\\t\" || t[fin - 1] == \"\\r\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" {\n            agregar(salida, actual)\n            actual = \"\"\n        } sino { actual = actual + t[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion _desde(t, inicio) {\n    sea salida = \"\"\n    para i en inicio..largo(t) { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _hasta(t, fin) {\n    sea salida = \"\"\n    para i en 0..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _es_numero(t) {\n    si largo(t) == 0 { retorna falso }\n    sea inicio = 0\n    si t[0] == \"-\" { inicio = 1 }\n    si inicio >= largo(t) { retorna falso }\n    sea puntos = 0\n    para i en inicio..largo(t) {\n        si t[i] == \".\" { puntos = puntos + 1 }\n        sino si t[i] < \"0\" || t[i] > \"9\" { retorna falso }\n    }\n    retorna puntos <= 1\n}\n\nfuncion _a_numero(t) {\n    sea negativo = falso\n    sea inicio = 0\n    si largo(t) > 0 && t[0] == \"-\" { negativo = verdadero; inicio = 1 }\n    sea entero = 0\n    sea fraccion = 0.0\n    sea divisor = 10.0\n    sea en_fraccion = falso\n    para i en inicio..largo(t) {\n        si t[i] == \".\" { en_fraccion = verdadero }\n        sino {\n            sea digito = 0\n            para d en 0..10 { si texto(d) == t[i] { digito = d } }\n            si en_fraccion {\n                fraccion = fraccion + digito / divisor\n                divisor = divisor * 10\n            } sino { entero = entero * 10 + digito }\n        }\n    }\n    sea valor = entero\n    si fraccion > 0 { valor = entero + fraccion }\n    si negativo { retorna 0 - valor }\n    retorna valor\n}\n\nfuncion _valor(t) {\n    sea s = _recortar(t)\n    si s == \"verdadero\" || s == \"true\" { retorna verdadero }\n    si s == \"falso\" || s == \"false\" { retorna falso }\n    si s == \"nulo\" || s == \"null\" || s == \"~\" || s == \"\" { retorna nulo }\n    si largo(s) >= 2 && s[0] == \"\\\"\" && s[largo(s) - 1] == \"\\\"\" {\n        retorna _hasta(_desde(s, 1), largo(s) - 2)\n    }\n    si _es_numero(s) { retorna _a_numero(s) }\n    retorna s\n}\n\nfuncion leer(texto_yaml) {\n    sea salida = {}\n    para linea en _lineas(texto_yaml) {\n        sea limpia = _recortar(linea)\n        si largo(limpia) > 0 && limpia[0] != \"#\" {\n            sea pos = _posicion(limpia, \":\")\n            si pos > 0 {\n                salida[_recortar(_hasta(limpia, pos))] = _valor(_desde(limpia, pos + 1))\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion escribir(mapa) {\n    sea salida = \"\"\n    para k en claves(mapa) {\n        sea v = mapa[k]\n        si v == nulo { salida = salida + k + \": nulo\\n\" }\n        sino si v == verdadero { salida = salida + k + \": verdadero\\n\" }\n        sino si v == falso { salida = salida + k + \": falso\\n\" }\n        sino { salida = salida + k + \": \" + texto(v) + \"\\n\" }\n    }\n    retorna salida\n}\n\nfuncion es_valido(texto_yaml) {\n    para linea en _lineas(texto_yaml) {\n        sea limpia = _recortar(linea)\n        si largo(limpia) > 0 && limpia[0] != \"#\" {\n            si _posicion(limpia, \":\") <= 0 { retorna falso }\n        }\n    }\n    retorna verdadero\n}\n\nsea parse = leer\nsea stringify = escribir\nsea is_valid = es_valido\n" },
  { es: "toml", en: "toml-tools", alias: ["toml_tools"],
    funciones: [["leer","parse"],["escribir","stringify"],["secciones","sections"]],
    fuente: "// brakvo:es\n// modulo: toml | toml-tools | funciones: leer=parse,escribir=stringify,secciones=sections\n// TOML basico con secciones [nombre] y clave = valor.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \" \" || t[inicio] == \"\\t\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \" \" || t[fin - 1] == \"\\t\" || t[fin - 1] == \"\\r\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" { agregar(salida, actual); actual = \"\" }\n        sino { actual = actual + t[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion _desde(t, inicio) {\n    sea salida = \"\"\n    para i en inicio..largo(t) { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _hasta(t, fin) {\n    sea salida = \"\"\n    para i en 0..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _es_numero(t) {\n    si largo(t) == 0 { retorna falso }\n    sea inicio = 0\n    si t[0] == \"-\" { inicio = 1 }\n    si inicio >= largo(t) { retorna falso }\n    sea puntos = 0\n    para i en inicio..largo(t) {\n        si t[i] == \".\" { puntos = puntos + 1 }\n        sino si t[i] < \"0\" || t[i] > \"9\" { retorna falso }\n    }\n    retorna puntos <= 1\n}\n\nfuncion _a_numero(t) {\n    sea negativo = falso\n    sea inicio = 0\n    si largo(t) > 0 && t[0] == \"-\" { negativo = verdadero; inicio = 1 }\n    sea entero = 0\n    sea fraccion = 0.0\n    sea divisor = 10.0\n    sea en_fraccion = falso\n    para i en inicio..largo(t) {\n        si t[i] == \".\" { en_fraccion = verdadero }\n        sino {\n            sea digito = 0\n            para d en 0..10 { si texto(d) == t[i] { digito = d } }\n            si en_fraccion { fraccion = fraccion + digito / divisor; divisor = divisor * 10 }\n            sino { entero = entero * 10 + digito }\n        }\n    }\n    sea valor = entero\n    si fraccion > 0 { valor = entero + fraccion }\n    si negativo { retorna 0 - valor }\n    retorna valor\n}\n\nfuncion _valor(t) {\n    sea s = _recortar(t)\n    si s == \"true\" || s == \"verdadero\" { retorna verdadero }\n    si s == \"false\" || s == \"falso\" { retorna falso }\n    si largo(s) >= 2 && s[0] == \"\\\"\" && s[largo(s) - 1] == \"\\\"\" {\n        retorna _hasta(_desde(s, 1), largo(s) - 2)\n    }\n    si _es_numero(s) { retorna _a_numero(s) }\n    retorna s\n}\n\nfuncion _es_seccion(linea) {\n    retorna largo(linea) >= 3 && linea[0] == \"[\" && linea[largo(linea) - 1] == \"]\"\n}\n\nfuncion leer(texto_toml) {\n    sea salida = {}\n    sea actual = salida\n    para linea en _lineas(texto_toml) {\n        sea limpia = _recortar(linea)\n        si largo(limpia) > 0 && limpia[0] != \"#\" {\n            si _es_seccion(limpia) {\n                sea nombre = _recortar(_hasta(_desde(limpia, 1), largo(limpia) - 2))\n                salida[nombre] = {}\n                actual = salida[nombre]\n            } sino {\n                sea pos = _posicion(limpia, \"=\")\n                si pos > 0 {\n                    actual[_recortar(_hasta(limpia, pos))] = _valor(_desde(limpia, pos + 1))\n                }\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _texto_valor(v) {\n    si v == verdadero { retorna \"true\" }\n    si v == falso { retorna \"false\" }\n    si v == texto(v) { retorna \"\\\"\" + v + \"\\\"\" }\n    retorna texto(v)\n}\n\nfuncion _es_mapa(v) {\n    si v == nulo || v == verdadero || v == falso { retorna falso }\n    si v == texto(v) { retorna falso }\n    retorna texto(v)[0] == \"{\"\n}\n\nfuncion escribir(mapa) {\n    sea salida = \"\"\n    para k en claves(mapa) {\n        si !_es_mapa(mapa[k]) { salida = salida + k + \" = \" + _texto_valor(mapa[k]) + \"\\n\" }\n    }\n    para k en claves(mapa) {\n        si _es_mapa(mapa[k]) {\n            salida = salida + \"[\" + k + \"]\\n\"\n            para sub en claves(mapa[k]) {\n                salida = salida + sub + \" = \" + _texto_valor(mapa[k][sub]) + \"\\n\"\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion secciones(texto_toml) {\n    sea salida = []\n    para linea en _lineas(texto_toml) {\n        sea limpia = _recortar(linea)\n        si _es_seccion(limpia) {\n            agregar(salida, _recortar(_hasta(_desde(limpia, 1), largo(limpia) - 2)))\n        }\n    }\n    retorna salida\n}\n\nsea parse = leer\nsea stringify = escribir\nsea sections = secciones\n" },
  { es: "ini", en: "ini-tools", alias: ["ini_tools"],
    funciones: [["leer","parse"],["escribir","stringify"],["obtener","get"]],
    fuente: "// brakvo:es\n// modulo: ini | ini-tools | funciones: leer=parse,escribir=stringify,obtener=get\n// Archivos INI con secciones [nombre], clave=valor y comentarios ; o #.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \" \" || t[inicio] == \"\\t\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \" \" || t[fin - 1] == \"\\t\" || t[fin - 1] == \"\\r\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" { agregar(salida, actual); actual = \"\" }\n        sino { actual = actual + t[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion _desde(t, inicio) {\n    sea salida = \"\"\n    para i en inicio..largo(t) { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _hasta(t, fin) {\n    sea salida = \"\"\n    para i en 0..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion leer(texto_ini) {\n    sea salida = {}\n    sea actual = salida\n    para linea en _lineas(texto_ini) {\n        sea limpia = _recortar(linea)\n        si largo(limpia) > 0 && limpia[0] != \";\" && limpia[0] != \"#\" {\n            si limpia[0] == \"[\" && limpia[largo(limpia) - 1] == \"]\" {\n                sea nombre = _recortar(_hasta(_desde(limpia, 1), largo(limpia) - 2))\n                salida[nombre] = {}\n                actual = salida[nombre]\n            } sino {\n                sea pos = _posicion(limpia, \"=\")\n                si pos > 0 {\n                    actual[_recortar(_hasta(limpia, pos))] = _recortar(_desde(limpia, pos + 1))\n                }\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _es_mapa(v) {\n    si v == nulo || v == verdadero || v == falso { retorna falso }\n    si v == texto(v) { retorna falso }\n    retorna texto(v)[0] == \"{\"\n}\n\nfuncion escribir(mapa) {\n    sea salida = \"\"\n    para k en claves(mapa) {\n        si !_es_mapa(mapa[k]) { salida = salida + k + \"=\" + texto(mapa[k]) + \"\\n\" }\n    }\n    para k en claves(mapa) {\n        si _es_mapa(mapa[k]) {\n            salida = salida + \"[\" + k + \"]\\n\"\n            para sub en claves(mapa[k]) {\n                salida = salida + sub + \"=\" + texto(mapa[k][sub]) + \"\\n\"\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion obtener(mapa, seccion, clave, defecto) {\n    si seccion == \"\" {\n        si _tiene(mapa, clave) { retorna mapa[clave] }\n        retorna defecto\n    }\n    si _tiene(mapa, seccion) && _es_mapa(mapa[seccion]) && _tiene(mapa[seccion], clave) {\n        retorna mapa[seccion][clave]\n    }\n    retorna defecto\n}\n\nsea parse = leer\nsea stringify = escribir\nsea get = obtener\n" },
  { es: "env-datos", en: "env-files", alias: ["env_datos","env_files"],
    funciones: [["leer","parse"],["escribir","stringify"],["faltantes","missing"]],
    fuente: "// brakvo:es\n// modulo: env-datos | env-files | funciones: leer=parse,escribir=stringify,faltantes=missing\n// Archivos .env: CLAVE=valor, comentarios #, export opcional y comillas.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \" \" || t[inicio] == \"\\t\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \" \" || t[fin - 1] == \"\\t\" || t[fin - 1] == \"\\r\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" { agregar(salida, actual); actual = \"\" }\n        sino { actual = actual + t[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion _desde(t, inicio) {\n    sea salida = \"\"\n    para i en inicio..largo(t) { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _hasta(t, fin) {\n    sea salida = \"\"\n    para i en 0..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _empieza(t, prefijo) {\n    si largo(t) < largo(prefijo) { retorna falso }\n    para i en 0..largo(prefijo) { si t[i] != prefijo[i] { retorna falso } }\n    retorna verdadero\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion leer(texto_env) {\n    sea salida = {}\n    para linea en _lineas(texto_env) {\n        sea limpia = _recortar(linea)\n        si _empieza(limpia, \"export \") { limpia = _recortar(_desde(limpia, 7)) }\n        si largo(limpia) > 0 && limpia[0] != \"#\" {\n            sea pos = _posicion(limpia, \"=\")\n            si pos > 0 {\n                sea valor = _recortar(_desde(limpia, pos + 1))\n                si largo(valor) >= 2 && (valor[0] == \"\\\"\" || valor[0] == \"'\") && valor[largo(valor) - 1] == valor[0] {\n                    valor = _hasta(_desde(valor, 1), largo(valor) - 2)\n                }\n                salida[_recortar(_hasta(limpia, pos))] = valor\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion escribir(mapa) {\n    sea salida = \"\"\n    para k en claves(mapa) { salida = salida + k + \"=\" + texto(mapa[k]) + \"\\n\" }\n    retorna salida\n}\n\nfuncion faltantes(mapa, requeridas) {\n    sea salida = []\n    para clave en requeridas {\n        si !_tiene(mapa, clave) || mapa[clave] == \"\" { agregar(salida, clave) }\n    }\n    retorna salida\n}\n\nsea parse = leer\nsea stringify = escribir\nsea missing = faltantes\n" },
  { es: "tsv", en: "tsv-tools", alias: ["tsv_tools"],
    funciones: [["leer","parse"],["mapas","to_maps"],["escribir","stringify"],["a_csv","to_csv"]],
    fuente: "// brakvo:es\n// modulo: tsv | tsv-tools | funciones: leer=parse,mapas=to_maps,escribir=stringify,a_csv=to_csv\n// TSV: filas separadas por tabulador, mapas con encabezado y paso a CSV.\n\nfuncion _partir(t, separador) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == separador { agregar(salida, actual); actual = \"\" }\n        sino { actual = actual + t[i] }\n    }\n    agregar(salida, actual)\n    retorna salida\n}\n\nfuncion _lineas(t) {\n    sea salida = []\n    para linea en _partir(t, \"\\n\") {\n        sea limpia = linea\n        si largo(limpia) > 0 && limpia[largo(limpia) - 1] == \"\\r\" {\n            sea sin_cr = \"\"\n            para i en 0..largo(limpia) - 1 { sin_cr = sin_cr + limpia[i] }\n            limpia = sin_cr\n        }\n        si largo(limpia) > 0 { agregar(salida, limpia) }\n    }\n    retorna salida\n}\n\nfuncion leer(texto_tsv) {\n    sea salida = []\n    para linea en _lineas(texto_tsv) {\n        agregar(salida, _partir(linea, \"\\t\"))\n    }\n    retorna salida\n}\n\nfuncion mapas(texto_tsv) {\n    sea filas = leer(texto_tsv)\n    si largo(filas) == 0 { retorna [] }\n    sea encabezado = filas[0]\n    sea salida = []\n    para i en 1..largo(filas) {\n        sea fila = {}\n        para j en 0..largo(encabezado) {\n            sea valor = \"\"\n            si j < largo(filas[i]) { valor = filas[i][j] }\n            fila[encabezado[j]] = valor\n        }\n        agregar(salida, fila)\n    }\n    retorna salida\n}\n\nfuncion _unir(lista, separador) {\n    sea salida = \"\"\n    para i en 0..largo(lista) {\n        si i > 0 { salida = salida + separador }\n        salida = salida + texto(lista[i])\n    }\n    retorna salida\n}\n\nfuncion escribir(filas) {\n    sea salida = \"\"\n    para fila en filas { salida = salida + _unir(fila, \"\\t\") + \"\\n\" }\n    retorna salida\n}\n\nfuncion a_csv(texto_tsv) {\n    sea salida = \"\"\n    para fila en leer(texto_tsv) { salida = salida + _unir(fila, \",\") + \"\\n\" }\n    retorna salida\n}\n\nsea parse = leer\nsea to_maps = mapas\nsea stringify = escribir\nsea to_csv = a_csv\n" },
  { es: "json-lineas", en: "json-lines", alias: ["json_lineas","json_lines"],
    funciones: [["leer","parse"],["escribir","stringify"],["contar","count"],["validas","valid_lines"]],
    fuente: "// brakvo:es\n// modulo: json-lineas | json-lines | funciones: leer=parse,escribir=stringify,contar=count,validas=valid_lines\n// JSON por lineas (JSONL) con lector JSON propio: objetos, listas, texto,\n// numeros, verdadero/falso (true/false) y nulo (null).\n\nfuncion _lineas(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\n\" {\n            si largo(actual) > 0 { agregar(salida, actual) }\n            actual = \"\"\n        } sino { actual = actual + t[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _saltar(t, i) {\n    mientras i < largo(t) && (t[i] == \" \" || t[i] == \"\\t\" || t[i] == \"\\r\") { i = i + 1 }\n    retorna i\n}\n\nfuncion _empieza(t, i, palabra) {\n    si i + largo(palabra) > largo(t) { retorna falso }\n    para j en 0..largo(palabra) { si t[i + j] != palabra[j] { retorna falso } }\n    retorna verdadero\n}\n\n// Cada lector devuelve [ok, valor, siguiente_indice].\nfuncion _leer_texto(t, i) {\n    sea salida = \"\"\n    sea j = i + 1\n    mientras j < largo(t) && t[j] != \"\\\"\" {\n        si t[j] == \"\\\\\" && j + 1 < largo(t) {\n            sea esc = t[j + 1]\n            si esc == \"n\" { salida = salida + \"\\n\" }\n            sino si esc == \"t\" { salida = salida + \"\\t\" }\n            sino { salida = salida + esc }\n            j = j + 2\n        } sino {\n            salida = salida + t[j]\n            j = j + 1\n        }\n    }\n    si j >= largo(t) { retorna [falso, nulo, j] }\n    retorna [verdadero, salida, j + 1]\n}\n\nfuncion _leer_numero(t, i) {\n    sea j = i\n    sea negativo = falso\n    si j < largo(t) && t[j] == \"-\" { negativo = verdadero; j = j + 1 }\n    sea entero = 0\n    sea digitos = 0\n    mientras j < largo(t) && t[j] >= \"0\" && t[j] <= \"9\" {\n        sea d = 0\n        para k en 0..10 { si texto(k) == t[j] { d = k } }\n        entero = entero * 10 + d\n        digitos = digitos + 1\n        j = j + 1\n    }\n    sea fraccion = 0.0\n    sea con_punto = falso\n    si j < largo(t) && t[j] == \".\" {\n        con_punto = verdadero\n        j = j + 1\n        sea divisor = 10.0\n        mientras j < largo(t) && t[j] >= \"0\" && t[j] <= \"9\" {\n            sea d = 0\n            para k en 0..10 { si texto(k) == t[j] { d = k } }\n            fraccion = fraccion + d / divisor\n            divisor = divisor * 10\n            digitos = digitos + 1\n            j = j + 1\n        }\n    }\n    si digitos == 0 { retorna [falso, nulo, i] }\n    sea valor = entero\n    si con_punto { valor = entero + fraccion }\n    si negativo { valor = 0 - valor }\n    retorna [verdadero, valor, j]\n}\n\nfuncion _leer_valor(t, i) {\n    sea j = _saltar(t, i)\n    si j >= largo(t) { retorna [falso, nulo, j] }\n    si t[j] == \"\\\"\" { retorna _leer_texto(t, j) }\n    si t[j] == \"{\" {\n        sea mapa = {}\n        j = _saltar(t, j + 1)\n        si j < largo(t) && t[j] == \"}\" { retorna [verdadero, mapa, j + 1] }\n        sea seguir = verdadero\n        mientras seguir {\n            j = _saltar(t, j)\n            si j >= largo(t) || t[j] != \"\\\"\" { retorna [falso, nulo, j] }\n            sea clave = _leer_texto(t, j)\n            si !clave[0] { retorna clave }\n            j = _saltar(t, clave[2])\n            si j >= largo(t) || t[j] != \":\" { retorna [falso, nulo, j] }\n            sea valor = _leer_valor(t, j + 1)\n            si !valor[0] { retorna valor }\n            mapa[clave[1]] = valor[1]\n            j = _saltar(t, valor[2])\n            si j < largo(t) && t[j] == \",\" { j = j + 1 }\n            sino si j < largo(t) && t[j] == \"}\" { retorna [verdadero, mapa, j + 1] }\n            sino { retorna [falso, nulo, j] }\n        }\n    }\n    si t[j] == \"[\" {\n        sea lista = []\n        j = _saltar(t, j + 1)\n        si j < largo(t) && t[j] == \"]\" { retorna [verdadero, lista, j + 1] }\n        sea seguir = verdadero\n        mientras seguir {\n            sea valor = _leer_valor(t, j)\n            si !valor[0] { retorna valor }\n            agregar(lista, valor[1])\n            j = _saltar(t, valor[2])\n            si j < largo(t) && t[j] == \",\" { j = j + 1 }\n            sino si j < largo(t) && t[j] == \"]\" { retorna [verdadero, lista, j + 1] }\n            sino { retorna [falso, nulo, j] }\n        }\n    }\n    si _empieza(t, j, \"true\") { retorna [verdadero, verdadero, j + 4] }\n    si _empieza(t, j, \"false\") { retorna [verdadero, falso, j + 5] }\n    si _empieza(t, j, \"null\") { retorna [verdadero, nulo, j + 4] }\n    retorna _leer_numero(t, j)\n}\n\nfuncion _una_linea(linea) {\n    sea r = _leer_valor(linea, 0)\n    si !r[0] { retorna r }\n    si _saltar(linea, r[2]) != largo(linea) { retorna [falso, nulo, r[2]] }\n    retorna r\n}\n\nfuncion leer(texto_jsonl) {\n    sea salida = []\n    para linea en _lineas(texto_jsonl) {\n        sea r = _una_linea(linea)\n        si r[0] { agregar(salida, r[1]) }\n    }\n    retorna salida\n}\n\nfuncion contar(texto_jsonl) { retorna largo(_lineas(texto_jsonl)) }\n\nfuncion validas(texto_jsonl) {\n    sea total = 0\n    para linea en _lineas(texto_jsonl) {\n        si _una_linea(linea)[0] { total = total + 1 }\n    }\n    retorna total\n}\n\nfuncion _escapar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"\\\"\" { salida = salida + \"\\\\\\\"\" }\n        sino si t[i] == \"\\\\\" { salida = salida + \"\\\\\\\\\" }\n        sino si t[i] == \"\\n\" { salida = salida + \"\\\\n\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion _a_json(v) {\n    si v == nulo { retorna \"null\" }\n    si v == verdadero { retorna \"true\" }\n    si v == falso { retorna \"false\" }\n    si v == texto(v) { retorna \"\\\"\" + _escapar(v) + \"\\\"\" }\n    si texto(v)[0] != \"[\" && texto(v)[0] != \"{\" { retorna texto(v) }\n    si texto(v)[0] == \"[\" {\n        sea salida = \"[\"\n        para i en 0..largo(v) {\n            si i > 0 { salida = salida + \",\" }\n            salida = salida + _a_json(v[i])\n        }\n        retorna salida + \"]\"\n    }\n    sea salida = \"{\"\n    sea ks = claves(v)\n    para i en 0..largo(ks) {\n        si i > 0 { salida = salida + \",\" }\n        salida = salida + \"\\\"\" + _escapar(ks[i]) + \"\\\":\" + _a_json(v[ks[i]])\n    }\n    retorna salida + \"}\"\n}\n\nfuncion escribir(lista) {\n    sea salida = \"\"\n    para v en lista { salida = salida + _a_json(v) + \"\\n\" }\n    retorna salida\n}\n\nsea parse = leer\nsea stringify = escribir\nsea count = contar\nsea valid_lines = validas\n" },
  { es: "binario", en: "binary-data", alias: ["binary_data"],
    funciones: [["a_binario","to_binary"],["desde_binario","from_binary"],["rellenar","pad"],["a_hex","to_hex"],["desde_hex","from_hex"]],
    fuente: "// brakvo:es\n// modulo: binario | binary-data | funciones: a_binario=to_binary,desde_binario=from_binary,rellenar=pad,a_hex=to_hex,desde_hex=from_hex\n// Conversiones entre decimal, binario y hexadecimal.\n\nfuncion a_binario(n) {\n    sea valor = absoluto(n)\n    si valor == 0 { retorna \"0\" }\n    sea salida = \"\"\n    mientras valor > 0 {\n        salida = texto(valor % 2) + salida\n        valor = (valor - valor % 2) / 2\n    }\n    si n < 0 { retorna \"-\" + salida }\n    retorna salida\n}\n\nfuncion desde_binario(t) {\n    sea inicio = 0\n    sea negativo = falso\n    si largo(t) > 0 && t[0] == \"-\" { negativo = verdadero; inicio = 1 }\n    sea valor = 0\n    para i en inicio..largo(t) {\n        valor = valor * 2\n        si t[i] == \"1\" { valor = valor + 1 }\n    }\n    si negativo { retorna 0 - valor }\n    retorna valor\n}\n\nfuncion rellenar(t, ancho, relleno) {\n    sea salida = texto(t)\n    mientras largo(salida) < ancho { salida = relleno + salida }\n    retorna salida\n}\n\nfuncion _digito_hex(d) {\n    sea digitos = \"0123456789abcdef\"\n    retorna digitos[d]\n}\n\nfuncion a_hex(n) {\n    sea valor = absoluto(n)\n    si valor == 0 { retorna \"0\" }\n    sea salida = \"\"\n    mientras valor > 0 {\n        salida = _digito_hex(valor % 16) + salida\n        valor = (valor - valor % 16) / 16\n    }\n    si n < 0 { retorna \"-\" + salida }\n    retorna salida\n}\n\nfuncion _valor_hex(letra) {\n    sea digitos = \"0123456789abcdef\"\n    sea mayusculas = \"0123456789ABCDEF\"\n    para i en 0..16 {\n        si digitos[i] == letra || mayusculas[i] == letra { retorna i }\n    }\n    retorna 0\n}\n\nfuncion desde_hex(t) {\n    sea inicio = 0\n    sea negativo = falso\n    si largo(t) > 0 && t[0] == \"-\" { negativo = verdadero; inicio = 1 }\n    sea valor = 0\n    para i en inicio..largo(t) { valor = valor * 16 + _valor_hex(t[i]) }\n    si negativo { retorna 0 - valor }\n    retorna valor\n}\n\nsea to_binary = a_binario\nsea from_binary = desde_binario\nsea pad = rellenar\nsea to_hex = a_hex\nsea from_hex = desde_hex\n" },
  { es: "flotantes", en: "floats", alias: [],
    funciones: [["redondear","round"],["casi_igual","almost_equal"],["parte_entera","int_part"],["parte_decimal","frac_part"],["es_entero","is_integer"]],
    fuente: "// brakvo:es\n// modulo: flotantes | floats | funciones: redondear=round,casi_igual=almost_equal,parte_entera=int_part,parte_decimal=frac_part,es_entero=is_integer\n// Flotantes: redondeo a decimales y comparacion segura.\n\nfuncion _potencia10(n) {\n    sea total = 1.0\n    para i en 0..n { total = total * 10 }\n    retorna total\n}\n\nfuncion parte_entera(x) {\n    sea valor = absoluto(x)\n    sea entero = 0\n    mientras entero + 1 <= valor { entero = entero + 1 }\n    si x < 0 { retorna 0 - entero }\n    retorna entero\n}\n\nfuncion redondear(x, decimales) {\n    sea factor = _potencia10(decimales)\n    sea escalado = absoluto(x) * factor\n    sea entero = parte_entera(escalado + 0.5)\n    sea valor = entero * 1.0 / factor\n    si x < 0 { retorna 0 - valor }\n    retorna valor\n}\n\nfuncion casi_igual(a, b, epsilon) {\n    retorna absoluto(a - b) <= epsilon\n}\n\nfuncion parte_decimal(x) {\n    retorna x - parte_entera(x)\n}\n\nfuncion es_entero(x) {\n    retorna x == parte_entera(x)\n}\n\nsea round = redondear\nsea almost_equal = casi_igual\nsea int_part = parte_entera\nsea frac_part = parte_decimal\nsea is_integer = es_entero\n" },
  { es: "enteros", en: "integers", alias: [],
    funciones: [["es_par","is_even"],["es_impar","is_odd"],["digitos","digits"],["suma_digitos","digit_sum"],["invertir","reverse"]],
    fuente: "// brakvo:es\n// modulo: enteros | integers | funciones: es_par=is_even,es_impar=is_odd,digitos=digits,suma_digitos=digit_sum,invertir=reverse\n// Enteros: paridad, digitos, suma de digitos e inversion.\n\nfuncion es_par(n) { retorna absoluto(n) % 2 == 0 }\nfuncion es_impar(n) { retorna absoluto(n) % 2 == 1 }\n\nfuncion digitos(n) {\n    sea valor = absoluto(n)\n    si valor == 0 { retorna [0] }\n    sea al_reves = []\n    mientras valor > 0 {\n        agregar(al_reves, valor % 10)\n        valor = (valor - valor % 10) / 10\n    }\n    sea salida = []\n    sea i = largo(al_reves) - 1\n    mientras i >= 0 {\n        agregar(salida, al_reves[i])\n        i = i - 1\n    }\n    retorna salida\n}\n\nfuncion suma_digitos(n) {\n    sea total = 0\n    para d en digitos(n) { total = total + d }\n    retorna total\n}\n\nfuncion invertir(n) {\n    sea valor = absoluto(n)\n    sea salida = 0\n    mientras valor > 0 {\n        salida = salida * 10 + valor % 10\n        valor = (valor - valor % 10) / 10\n    }\n    si n < 0 { retorna 0 - salida }\n    retorna salida\n}\n\nsea is_even = es_par\nsea is_odd = es_impar\nsea digits = digitos\nsea digit_sum = suma_digitos\nsea reverse = invertir\n" },
  { es: "fechas-iso", en: "iso-dates", alias: ["fechas_iso","iso_dates"],
    funciones: [["es_valida","is_valid"],["partes","parts"],["a_iso","to_iso"],["dia_semana","weekday"],["comparar","compare"]],
    fuente: "// brakvo:es\n// modulo: fechas-iso | iso-dates | funciones: es_valida=is_valid,partes=parts,a_iso=to_iso,dia_semana=weekday,comparar=compare\n// Fechas ISO AAAA-MM-DD: validar, partes, dia de semana (0=domingo) y comparar.\n\nfuncion _numero(t, inicio, cantidad) {\n    sea valor = 0\n    para i en inicio..inicio + cantidad {\n        sea d = 0\n        para k en 0..10 { si texto(k) == t[i] { d = k } }\n        valor = valor * 10 + d\n    }\n    retorna valor\n}\n\nfuncion _es_digito(letra) { retorna letra >= \"0\" && letra <= \"9\" }\n\nfuncion _bisiesto(ano) {\n    si ano % 400 == 0 { retorna verdadero }\n    si ano % 100 == 0 { retorna falso }\n    retorna ano % 4 == 0\n}\n\nfuncion _dias_mes(ano, mes) {\n    sea dias = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]\n    si mes == 2 && _bisiesto(ano) { retorna 29 }\n    retorna dias[mes - 1]\n}\n\nfuncion partes(fecha) {\n    si largo(fecha) != 10 { retorna nulo }\n    retorna {\"ano\": _numero(fecha, 0, 4), \"mes\": _numero(fecha, 5, 2), \"dia\": _numero(fecha, 8, 2)}\n}\n\nfuncion es_valida(fecha) {\n    si largo(fecha) != 10 || fecha[4] != \"-\" || fecha[7] != \"-\" { retorna falso }\n    para i en 0..10 {\n        si i != 4 && i != 7 && !_es_digito(fecha[i]) { retorna falso }\n    }\n    sea p = partes(fecha)\n    si p[\"mes\"] < 1 || p[\"mes\"] > 12 { retorna falso }\n    retorna p[\"dia\"] >= 1 && p[\"dia\"] <= _dias_mes(p[\"ano\"], p[\"mes\"])\n}\n\nfuncion _rellenar(n, ancho) {\n    sea salida = texto(n)\n    mientras largo(salida) < ancho { salida = \"0\" + salida }\n    retorna salida\n}\n\nfuncion a_iso(ano, mes, dia) {\n    retorna _rellenar(ano, 4) + \"-\" + _rellenar(mes, 2) + \"-\" + _rellenar(dia, 2)\n}\n\nfuncion dia_semana(fecha) {\n    sea p = partes(fecha)\n    sea ano = p[\"ano\"]\n    sea mes = p[\"mes\"]\n    si mes < 3 { mes = mes + 12; ano = ano - 1 }\n    sea k = ano % 100\n    sea j = (ano - ano % 100) / 100\n    sea t1 = 13 * (mes + 1)\n    sea h = (p[\"dia\"] + (t1 - t1 % 5) / 5 + k + (k - k % 4) / 4 + (j - j % 4) / 4 + 5 * j) % 7\n    retorna (h + 6) % 7\n}\n\nfuncion comparar(a, b) {\n    si a < b { retorna 0 - 1 }\n    si a > b { retorna 1 }\n    retorna 0\n}\n\nsea is_valid = es_valida\nsea parts = partes\nsea to_iso = a_iso\nsea weekday = dia_semana\nsea compare = comparar\n" },
  { es: "duraciones-iso", en: "iso-durations", alias: ["duraciones_iso","iso_durations"],
    funciones: [["leer","parse"],["escribir","stringify"],["es_valida","is_valid"]],
    fuente: "// brakvo:es\n// modulo: duraciones-iso | iso-durations | funciones: leer=parse,escribir=stringify,es_valida=is_valid\n// Duraciones ISO 8601: P1DT2H30M15S (dias, horas, minutos, segundos).\n\nfuncion leer(texto_duracion) {\n    sea dias = 0\n    sea horas = 0\n    sea minutos = 0\n    sea segundos = 0\n    sea en_tiempo = falso\n    sea actual = 0\n    sea hay_numero = falso\n    para i en 1..largo(texto_duracion) {\n        sea letra = texto_duracion[i]\n        si letra == \"T\" { en_tiempo = verdadero }\n        sino si letra >= \"0\" && letra <= \"9\" {\n            sea d = 0\n            para k en 0..10 { si texto(k) == letra { d = k } }\n            actual = actual * 10 + d\n            hay_numero = verdadero\n        } sino {\n            si letra == \"D\" { dias = actual }\n            sino si letra == \"H\" { horas = actual }\n            sino si letra == \"M\" && en_tiempo { minutos = actual }\n            sino si letra == \"S\" { segundos = actual }\n            actual = 0\n            hay_numero = falso\n        }\n    }\n    retorna {\"dias\": dias, \"horas\": horas, \"minutos\": minutos, \"segundos\": segundos,\n        \"total_segundos\": dias * 86400 + horas * 3600 + minutos * 60 + segundos}\n}\n\nfuncion es_valida(texto_duracion) {\n    si largo(texto_duracion) < 2 || texto_duracion[0] != \"P\" { retorna falso }\n    sea en_tiempo = falso\n    sea hay_numero = falso\n    sea hay_parte = falso\n    para i en 1..largo(texto_duracion) {\n        sea letra = texto_duracion[i]\n        si letra == \"T\" {\n            si en_tiempo { retorna falso }\n            en_tiempo = verdadero\n        } sino si letra >= \"0\" && letra <= \"9\" { hay_numero = verdadero }\n        sino si letra == \"D\" && !en_tiempo && hay_numero { hay_parte = verdadero; hay_numero = falso }\n        sino si (letra == \"H\" || letra == \"M\" || letra == \"S\") && en_tiempo && hay_numero {\n            hay_parte = verdadero\n            hay_numero = falso\n        } sino { retorna falso }\n    }\n    retorna hay_parte && !hay_numero\n}\n\nfuncion escribir(total_segundos) {\n    sea resto = absoluto(total_segundos)\n    sea dias = (resto - resto % 86400) / 86400\n    resto = resto % 86400\n    sea horas = (resto - resto % 3600) / 3600\n    resto = resto % 3600\n    sea minutos = (resto - resto % 60) / 60\n    sea segundos = resto % 60\n    sea salida = \"P\"\n    si dias > 0 { salida = salida + texto(dias) + \"D\" }\n    si horas > 0 || minutos > 0 || segundos > 0 || dias == 0 {\n        salida = salida + \"T\"\n        si horas > 0 { salida = salida + texto(horas) + \"H\" }\n        si minutos > 0 { salida = salida + texto(minutos) + \"M\" }\n        si segundos > 0 || (horas == 0 && minutos == 0) { salida = salida + texto(segundos) + \"S\" }\n    }\n    retorna salida\n}\n\nsea parse = leer\nsea stringify = escribir\nsea is_valid = es_valida\n" },
  { es: "monedas-datos", en: "currency-data", alias: ["monedas_datos","currency_data"],
    funciones: [["simbolo","symbol"],["formatear","format"],["decimales","decimals"],["es_conocida","is_known"]],
    fuente: "// brakvo:es\n// modulo: monedas-datos | currency-data | funciones: simbolo=symbol,formatear=format,decimales=decimals,es_conocida=is_known\n// Monedas comunes: simbolo, decimales y formato con miles.\nusar \"matematicas\"\n\nfuncion _tabla() {\n    retorna {\n        \"USD\": {\"simbolo\": \"$\", \"decimales\": 2},\n        \"EUR\": {\"simbolo\": \"€\", \"decimales\": 2},\n        \"GBP\": {\"simbolo\": \"£\", \"decimales\": 2},\n        \"JPY\": {\"simbolo\": \"¥\", \"decimales\": 0},\n        \"MXN\": {\"simbolo\": \"$\", \"decimales\": 2},\n        \"DOP\": {\"simbolo\": \"RD$\", \"decimales\": 2},\n        \"CAD\": {\"simbolo\": \"$\", \"decimales\": 2},\n        \"BRL\": {\"simbolo\": \"R$\", \"decimales\": 2},\n        \"CHF\": {\"simbolo\": \"CHF \", \"decimales\": 2},\n        \"CNY\": {\"simbolo\": \"¥\", \"decimales\": 2}\n    }\n}\n\nfuncion _mayusculas(t) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si minusculas[j] == letra { letra = mayusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion es_conocida(codigo) { retorna _tiene(_tabla(), _mayusculas(texto(codigo))) }\n\nfuncion simbolo(codigo) {\n    sea clave = _mayusculas(texto(codigo))\n    si _tiene(_tabla(), clave) { retorna _tabla()[clave][\"simbolo\"] }\n    retorna clave + \" \"\n}\n\nfuncion decimales(codigo) {\n    sea clave = _mayusculas(texto(codigo))\n    si _tiene(_tabla(), clave) { retorna _tabla()[clave][\"decimales\"] }\n    retorna 2\n}\n\nfuncion _miles(entero) {\n    sea digitos = texto(entero)\n    sea salida = \"\"\n    para i en 0..largo(digitos) {\n        si i > 0 && (largo(digitos) - i) % 3 == 0 { salida = salida + \",\" }\n        salida = salida + digitos[i]\n    }\n    retorna salida\n}\n\nfuncion formatear(codigo, monto) {\n    sea dec = decimales(codigo)\n    sea factor = 1\n    para i en 0..dec { factor = factor * 10 }\n    sea centavos = absoluto(monto) * factor + 0.5\n    sea total = matematicas.piso(centavos)\n    sea entero = matematicas.piso(total / factor)\n    sea resto = total % factor\n    sea salida = simbolo(codigo) + _miles(entero)\n    si dec > 0 {\n        sea fraccion = texto(resto)\n        mientras largo(fraccion) < dec { fraccion = \"0\" + fraccion }\n        salida = salida + \".\" + fraccion\n    }\n    si monto < 0 { retorna \"-\" + salida }\n    retorna salida\n}\n\nsea symbol = simbolo\nsea format = formatear\nsea decimals = decimales\nsea is_known = es_conocida\n" },
  { es: "paises", en: "countries", alias: [],
    funciones: [["nombre","name"],["codigo","code"],["es_valido","is_valid"],["lista","list"]],
    fuente: "// brakvo:es\n// modulo: paises | countries | funciones: nombre=name,codigo=code,es_valido=is_valid,lista=list\n// Paises por codigo ISO de 2 letras (tabla comun, ampliable).\n\nfuncion _tabla() {\n    retorna {\n        \"PR\": \"Puerto Rico\", \"US\": \"Estados Unidos\", \"DO\": \"Republica Dominicana\",\n        \"MX\": \"Mexico\", \"ES\": \"Espana\", \"CO\": \"Colombia\", \"AR\": \"Argentina\",\n        \"CL\": \"Chile\", \"PE\": \"Peru\", \"VE\": \"Venezuela\", \"CU\": \"Cuba\",\n        \"PA\": \"Panama\", \"GT\": \"Guatemala\", \"CR\": \"Costa Rica\", \"HN\": \"Honduras\",\n        \"SV\": \"El Salvador\", \"NI\": \"Nicaragua\", \"EC\": \"Ecuador\", \"BO\": \"Bolivia\",\n        \"PY\": \"Paraguay\", \"UY\": \"Uruguay\", \"BR\": \"Brasil\", \"CA\": \"Canada\",\n        \"FR\": \"Francia\", \"DE\": \"Alemania\", \"IT\": \"Italia\", \"GB\": \"Reino Unido\",\n        \"PT\": \"Portugal\", \"JP\": \"Japon\", \"CN\": \"China\", \"KR\": \"Corea del Sur\",\n        \"IN\": \"India\", \"AU\": \"Australia\"\n    }\n}\n\nfuncion _mayusculas(t) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si minusculas[j] == letra { letra = mayusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion es_valido(codigo) { retorna _tiene(_tabla(), _mayusculas(texto(codigo))) }\n\nfuncion nombre(codigo) {\n    sea clave = _mayusculas(texto(codigo))\n    si _tiene(_tabla(), clave) { retorna _tabla()[clave] }\n    retorna nulo\n}\n\nfuncion codigo(nombre_pais) {\n    sea buscado = _minusculas(texto(nombre_pais))\n    para k en claves(_tabla()) {\n        si _minusculas(_tabla()[k]) == buscado { retorna k }\n    }\n    retorna nulo\n}\n\nfuncion lista() { retorna claves(_tabla()) }\n\nsea name = nombre\nsea code = codigo\nsea is_valid = es_valido\nsea list = lista\n" },
  { es: "idiomas-datos", en: "language-data", alias: ["idiomas_datos","language_data"],
    funciones: [["nombre","name"],["es_valido","is_valid"],["direccion","direction"],["lista","list"]],
    fuente: "// brakvo:es\n// modulo: idiomas-datos | language-data | funciones: nombre=name,es_valido=is_valid,direccion=direction,lista=list\n// Idiomas por codigo ISO y direccion de escritura (ltr/rtl).\n\nfuncion _tabla() {\n    retorna {\n        \"es\": {\"nombre\": \"Espanol\", \"direccion\": \"ltr\"},\n        \"en\": {\"nombre\": \"Ingles\", \"direccion\": \"ltr\"},\n        \"fr\": {\"nombre\": \"Frances\", \"direccion\": \"ltr\"},\n        \"pt\": {\"nombre\": \"Portugues\", \"direccion\": \"ltr\"},\n        \"de\": {\"nombre\": \"Aleman\", \"direccion\": \"ltr\"},\n        \"it\": {\"nombre\": \"Italiano\", \"direccion\": \"ltr\"},\n        \"nl\": {\"nombre\": \"Holandes\", \"direccion\": \"ltr\"},\n        \"ru\": {\"nombre\": \"Ruso\", \"direccion\": \"ltr\"},\n        \"zh\": {\"nombre\": \"Chino\", \"direccion\": \"ltr\"},\n        \"ja\": {\"nombre\": \"Japones\", \"direccion\": \"ltr\"},\n        \"ko\": {\"nombre\": \"Coreano\", \"direccion\": \"ltr\"},\n        \"hi\": {\"nombre\": \"Hindi\", \"direccion\": \"ltr\"},\n        \"ar\": {\"nombre\": \"Arabe\", \"direccion\": \"rtl\"},\n        \"he\": {\"nombre\": \"Hebreo\", \"direccion\": \"rtl\"},\n        \"fa\": {\"nombre\": \"Persa\", \"direccion\": \"rtl\"},\n        \"ur\": {\"nombre\": \"Urdu\", \"direccion\": \"rtl\"}\n    }\n}\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _clave(codigo) {\n    sea s = _minusculas(texto(codigo))\n    sea salida = \"\"\n    para i en 0..largo(s) {\n        si s[i] == \"-\" || s[i] == \"_\" { retorna salida }\n        salida = salida + s[i]\n    }\n    retorna salida\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion es_valido(codigo) { retorna _tiene(_tabla(), _clave(codigo)) }\n\nfuncion nombre(codigo) {\n    sea clave = _clave(codigo)\n    si _tiene(_tabla(), clave) { retorna _tabla()[clave][\"nombre\"] }\n    retorna nulo\n}\n\nfuncion direccion(codigo) {\n    sea clave = _clave(codigo)\n    si _tiene(_tabla(), clave) { retorna _tabla()[clave][\"direccion\"] }\n    retorna \"ltr\"\n}\n\nfuncion lista() { retorna claves(_tabla()) }\n\nsea name = nombre\nsea is_valid = es_valido\nsea direction = direccion\nsea list = lista\n" },
  { es: "codigos-postales-pr", en: "pr-zip-codes", alias: ["codigos_postales_pr","pr_zip_codes"],
    funciones: [["es_valido","is_valid"],["normalizar","normalize"],["region","region"],["con_mas4","with_plus4"]],
    fuente: "// brakvo:es\n// modulo: codigos-postales-pr | pr-zip-codes | funciones: es_valido=is_valid,normalizar=normalize,region=region,con_mas4=with_plus4\n// Codigos postales de Puerto Rico: 006xx a 009xx, con region aproximada.\n\nfuncion _digitos(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] >= \"0\" && t[i] <= \"9\" { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion normalizar(codigo) {\n    sea d = _digitos(texto(codigo))\n    si largo(d) > 5 {\n        sea salida = \"\"\n        para i en 0..5 { salida = salida + d[i] }\n        retorna salida\n    }\n    retorna d\n}\n\nfuncion es_valido(codigo) {\n    sea d = _digitos(texto(codigo))\n    si largo(d) != 5 && largo(d) != 9 { retorna falso }\n    retorna d[0] == \"0\" && d[1] == \"0\" && d[2] >= \"6\" && d[2] <= \"9\"\n}\n\nfuncion region(codigo) {\n    si !es_valido(codigo) { retorna nulo }\n    sea d = normalizar(codigo)\n    si d[2] == \"6\" { retorna \"oeste\" }\n    si d[2] == \"7\" { retorna \"este\" }\n    si d[2] == \"8\" { retorna \"islas\" }\n    retorna \"metro\"\n}\n\nfuncion con_mas4(codigo, mas4) {\n    sea base = normalizar(codigo)\n    sea extra = _digitos(texto(mas4))\n    mientras largo(extra) < 4 { extra = \"0\" + extra }\n    sea salida = base + \"-\"\n    para i en 0..4 { salida = salida + extra[i] }\n    retorna salida\n}\n\nsea is_valid = es_valido\nsea normalize = normalizar\nsea with_plus4 = con_mas4\n" },
  { es: "telefonos-datos", en: "phone-data", alias: ["telefonos_datos","phone_data"],
    funciones: [["digitos","digits"],["formatear","format"],["es_valido","is_valid"],["es_pr","is_pr"]],
    fuente: "// brakvo:es\n// modulo: telefonos-datos | phone-data | funciones: digitos=digits,formatear=format,es_valido=is_valid,es_pr=is_pr\n// Telefonos: digitos, formato (787) 914-8153, validez y area PR 787/939.\n\nfuncion _solo_digitos(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] >= \"0\" && t[i] <= \"9\" { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion digitos(telefono) {\n    sea d = _solo_digitos(texto(telefono))\n    si largo(d) == 11 && d[0] == \"1\" {\n        sea salida = \"\"\n        para i en 1..11 { salida = salida + d[i] }\n        retorna salida\n    }\n    retorna d\n}\n\nfuncion _parte(t, inicio, cantidad) {\n    sea salida = \"\"\n    para i en inicio..inicio + cantidad { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion es_valido(telefono) {\n    sea d = digitos(telefono)\n    retorna largo(d) == 10 && d[0] != \"0\" && d[0] != \"1\"\n}\n\nfuncion formatear(telefono) {\n    sea d = digitos(telefono)\n    si largo(d) != 10 { retorna texto(telefono) }\n    retorna \"(\" + _parte(d, 0, 3) + \") \" + _parte(d, 3, 3) + \"-\" + _parte(d, 6, 4)\n}\n\nfuncion es_pr(telefono) {\n    sea d = digitos(telefono)\n    si largo(d) != 10 { retorna falso }\n    sea area = _parte(d, 0, 3)\n    retorna area == \"787\" || area == \"939\"\n}\n\nsea digits = digitos\nsea format = formatear\nsea is_valid = es_valido\nsea is_pr = es_pr\n" },
  { es: "correos-datos", en: "email-data", alias: ["correos_datos","email_data"],
    funciones: [["es_valido","is_valid"],["usuario","user"],["dominio","domain"],["normalizar","normalize"]],
    fuente: "// brakvo:es\n// modulo: correos-datos | email-data | funciones: es_valido=is_valid,usuario=user,dominio=domain,normalizar=normalize\n// Correos: validar, usuario, dominio y normalizar a minusculas.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && t[inicio] == \" \" { inicio = inicio + 1 }\n    mientras fin > inicio && t[fin - 1] == \" \" { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion _desde(t, inicio) {\n    sea salida = \"\"\n    para i en inicio..largo(t) { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _hasta(t, fin) {\n    sea salida = \"\"\n    para i en 0..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion normalizar(correo) {\n    retorna _minusculas(_recortar(texto(correo)))\n}\n\nfuncion usuario(correo) {\n    sea s = normalizar(correo)\n    sea pos = _posicion(s, \"@\")\n    si pos <= 0 { retorna nulo }\n    retorna _hasta(s, pos)\n}\n\nfuncion dominio(correo) {\n    sea s = normalizar(correo)\n    sea pos = _posicion(s, \"@\")\n    si pos < 0 || pos >= largo(s) - 1 { retorna nulo }\n    retorna _desde(s, pos + 1)\n}\n\nfuncion es_valido(correo) {\n    sea s = normalizar(correo)\n    sea arroba = _posicion(s, \"@\")\n    si arroba <= 0 || arroba >= largo(s) - 1 { retorna falso }\n    sea punto = 0 - 1\n    para i en 0..largo(s) {\n        si s[i] == \" \" { retorna falso }\n        si s[i] == \"@\" && i != arroba { retorna falso }\n        si s[i] == \".\" && i > arroba { punto = i }\n    }\n    retorna punto > arroba + 1 && punto < largo(s) - 1\n}\n\nsea is_valid = es_valido\nsea user = usuario\nsea domain = dominio\nsea normalize = normalizar\n" },
];
// </tanda4-defs>
// <tanda5-defs>
const TANDA5_DEFS = [
  { es: "normalizacion", en: "normalization", alias: [],
    funciones: [["texto","text"],["numeros","min_max"],["zscore","zscore"],["nombre","name"]],
    fuente: "// brakvo:es\n// modulo: normalizacion | normalization | funciones: texto=text,numeros=min_max,zscore=zscore,nombre=name\n// Normalizar texto (minusculas, sin acentos, espacios simples) y numeros\n// a rango 0..1 (min-max) o a puntaje z (media 0, desviacion 1).\nusar \"matematicas\"\n\nfuncion _minuscula(letra) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ\"\n    para i en 0..largo(mayusculas) {\n        si mayusculas[i] == letra { retorna minusculas[i] }\n    }\n    retorna letra\n}\n\nfuncion _sin_acento(letra) {\n    sea con = \"áéíóúüñ\"\n    sea sin = \"aeiouun\"\n    para i en 0..largo(con) {\n        si con[i] == letra { retorna sin[i] }\n    }\n    retorna letra\n}\n\nfuncion texto(t) {\n    sea salida = \"\"\n    sea espacio_pendiente = falso\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        si letra == \" \" || letra == \"\\t\" || letra == \"\\n\" {\n            si largo(salida) > 0 { espacio_pendiente = verdadero }\n        } sino {\n            si espacio_pendiente { salida = salida + \" \"; espacio_pendiente = falso }\n            salida = salida + _sin_acento(_minuscula(letra))\n        }\n    }\n    retorna salida\n}\n\nfuncion numeros(valores) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea bajo = valores[0]\n    sea alto = valores[0]\n    para v en valores {\n        si v < bajo { bajo = v }\n        si v > alto { alto = v }\n    }\n    para v en valores {\n        si alto == bajo { agregar(salida, 0) }\n        sino { agregar(salida, (v - bajo) / (alto - bajo)) }\n    }\n    retorna salida\n}\n\nfuncion zscore(valores) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea suma = 0\n    para v en valores { suma = suma + v }\n    sea media = suma / largo(valores)\n    sea varianza = 0\n    para v en valores { varianza = varianza + (v - media) * (v - media) }\n    varianza = varianza / largo(valores)\n    sea desviacion = matematicas.raiz(varianza)\n    para v en valores {\n        si desviacion == 0 { agregar(salida, 0) }\n        sino { agregar(salida, (v - media) / desviacion) }\n    }\n    retorna salida\n}\n\nfuncion nombre(t) {\n    sea limpio = texto(t)\n    sea salida = \"\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea inicio_palabra = verdadero\n    para i en 0..largo(limpio) {\n        sea letra = limpio[i]\n        si letra == \" \" {\n            salida = salida + \" \"\n            inicio_palabra = verdadero\n        } sino {\n            si inicio_palabra {\n                para j en 0..largo(minusculas) {\n                    si minusculas[j] == letra { letra = mayusculas[j] }\n                }\n                inicio_palabra = falso\n            }\n            salida = salida + letra\n        }\n    }\n    retorna salida\n}\n\nsea text = texto\nsea min_max = numeros\nsea name = nombre\n" },
  { es: "deduplicacion", en: "deduplication", alias: [],
    funciones: [["unicos","unique"],["por_clave","by_key"],["duplicados","duplicates"],["contar_duplicados","count_duplicates"]],
    fuente: "// brakvo:es\n// modulo: deduplicacion | deduplication | funciones: unicos=unique,por_clave=by_key,duplicados=duplicates,contar_duplicados=count_duplicates\n// Quitar duplicados por valor o por clave de fila, conservando la primera\n// aparicion y el orden original.\n\nfuncion _contiene(lista, valor) {\n    para x en lista { si x == valor { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion unicos(lista) {\n    sea salida = []\n    para x en lista {\n        si !_contiene(salida, x) { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nfuncion por_clave(filas, clave) {\n    sea salida = []\n    sea vistos = []\n    para fila en filas {\n        sea valor = nulo\n        si _tiene(fila, clave) { valor = fila[clave] }\n        si !_contiene(vistos, valor) {\n            agregar(vistos, valor)\n            agregar(salida, fila)\n        }\n    }\n    retorna salida\n}\n\nfuncion duplicados(lista) {\n    sea vistos = []\n    sea salida = []\n    para x en lista {\n        si _contiene(vistos, x) && !_contiene(salida, x) { agregar(salida, x) }\n        agregar(vistos, x)\n    }\n    retorna salida\n}\n\nfuncion contar_duplicados(lista) {\n    retorna largo(lista) - largo(unicos(lista))\n}\n\nsea unique = unicos\nsea by_key = por_clave\nsea duplicates = duplicados\nsea count_duplicates = contar_duplicados\n" },
  { es: "agrupacion", en: "grouping", alias: [],
    funciones: [["por","by"],["conteo","count_by"],["suma_por","sum_by"]],
    fuente: "// brakvo:es\n// modulo: agrupacion | grouping | funciones: por=by,conteo=count_by,suma_por=sum_by\n// Agrupar filas (mapas) por el valor de una clave y contar o sumar por\n// grupo. Las claves del resultado son el valor convertido a texto.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _clave_grupo(fila, clave) {\n    si _tiene(fila, clave) { retorna texto(fila[clave]) }\n    retorna texto(nulo)\n}\n\nfuncion por(filas, clave) {\n    sea salida = {}\n    para fila en filas {\n        sea grupo = _clave_grupo(fila, clave)\n        si !_tiene(salida, grupo) { salida[grupo] = [] }\n        sea lista_grupo = salida[grupo]\n        agregar(lista_grupo, fila)\n        salida[grupo] = lista_grupo\n    }\n    retorna salida\n}\n\nfuncion conteo(filas, clave) {\n    sea salida = {}\n    para fila en filas {\n        sea grupo = _clave_grupo(fila, clave)\n        si !_tiene(salida, grupo) { salida[grupo] = 0 }\n        salida[grupo] = salida[grupo] + 1\n    }\n    retorna salida\n}\n\nfuncion suma_por(filas, clave, campo) {\n    sea salida = {}\n    para fila en filas {\n        sea grupo = _clave_grupo(fila, clave)\n        si !_tiene(salida, grupo) { salida[grupo] = 0 }\n        si _tiene(fila, campo) { salida[grupo] = salida[grupo] + fila[campo] }\n    }\n    retorna salida\n}\n\nsea by = por\nsea count_by = conteo\nsea sum_by = suma_por\n" },
  { es: "pivotes", en: "pivots", alias: [],
    funciones: [["crear","create"],["columnas","columns"],["total_fila","row_total"]],
    fuente: "// brakvo:es\n// modulo: pivotes | pivots | funciones: crear=create,columnas=columns,total_fila=row_total\n// Tabla pivote fila x columna sumando un campo valor. Las claves de fila\n// y columna son el valor convertido a texto.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _valor_texto(fila, campo) {\n    si _tiene(fila, campo) { retorna texto(fila[campo]) }\n    retorna texto(nulo)\n}\n\nfuncion crear(filas, campo_fila, campo_columna, campo_valor) {\n    sea tabla = {}\n    para fila en filas {\n        sea f = _valor_texto(fila, campo_fila)\n        sea c = _valor_texto(fila, campo_columna)\n        si !_tiene(tabla, f) { tabla[f] = {} }\n        si !_tiene(tabla[f], c) { tabla[f][c] = 0 }\n        si _tiene(fila, campo_valor) {\n            tabla[f][c] = tabla[f][c] + fila[campo_valor]\n        }\n    }\n    retorna tabla\n}\n\nfuncion columnas(tabla) {\n    sea salida = []\n    para f en claves(tabla) {\n        para c en claves(tabla[f]) {\n            sea visto = falso\n            para x en salida { si x == c { visto = verdadero } }\n            si !visto { agregar(salida, c) }\n        }\n    }\n    para i en 0..largo(salida) {\n        para j en 0..largo(salida) - 1 - i {\n            si salida[j] > salida[j + 1] {\n                sea temporal = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = temporal\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion total_fila(tabla, fila) {\n    si !_tiene(tabla, fila) { retorna 0 }\n    sea suma = 0\n    para c en claves(tabla[fila]) { suma = suma + tabla[fila][c] }\n    retorna suma\n}\n\nsea create = crear\nsea columns = columnas\nsea row_total = total_fila\n" },
  { es: "histogramas", en: "histograms", alias: [],
    funciones: [["crear","create"],["bordes","edges"],["texto","text"]],
    fuente: "// brakvo:es\n// modulo: histogramas | histograms | funciones: crear=create,bordes=edges,texto=text\n// Histograma en cubetas iguales entre el minimo y el maximo; el maximo\n// cae en la ultima cubeta. texto dibuja una linea \"conteo: ***\" por cubeta.\n\nfuncion _bajo_alto(valores) {\n    sea bajo = valores[0]\n    sea alto = valores[0]\n    para v en valores {\n        si v < bajo { bajo = v }\n        si v > alto { alto = v }\n    }\n    retorna [bajo, alto]\n}\n\nfuncion _limpio(v) {\n    si v % 1 == 0 { retorna entero(v) }\n    retorna v\n}\n\nfuncion bordes(valores, cubetas) {\n    sea salida = []\n    si largo(valores) == 0 || cubetas <= 0 { retorna salida }\n    sea rango = _bajo_alto(valores)\n    sea ancho = (rango[1] - rango[0]) / cubetas\n    sea limite = cubetas + 1\n    para i en 0..limite { agregar(salida, _limpio(rango[0] + ancho * i)) }\n    retorna salida\n}\n\nfuncion crear(valores, cubetas) {\n    sea salida = []\n    si largo(valores) == 0 || cubetas <= 0 { retorna salida }\n    para i en 0..cubetas { agregar(salida, 0) }\n    sea rango = _bajo_alto(valores)\n    si rango[1] == rango[0] {\n        salida[0] = largo(valores)\n        retorna salida\n    }\n    sea ancho = (rango[1] - rango[0]) / cubetas\n    para v en valores {\n        sea indice = entero((v - rango[0]) / ancho)\n        si indice >= cubetas { indice = cubetas - 1 }\n        si indice < 0 { indice = 0 }\n        salida[indice] = salida[indice] + 1\n    }\n    retorna salida\n}\n\nfuncion _entero_texto(n) {\n    si n == 0 { retorna \"0\" }\n    sea digitos = \"0123456789\"\n    sea salida = \"\"\n    sea resto = n\n    mientras resto > 0 {\n        salida = digitos[resto % 10] + salida\n        resto = entero(resto / 10)\n    }\n    retorna salida\n}\n\nfuncion texto(valores, cubetas) {\n    sea conteos = crear(valores, cubetas)\n    sea salida = \"\"\n    para i en 0..largo(conteos) {\n        si i > 0 { salida = salida + \"\\n\" }\n        salida = salida + _entero_texto(conteos[i]) + \": \"\n        para j en 0..conteos[i] { salida = salida + \"*\" }\n    }\n    retorna salida\n}\n\nsea create = crear\nsea edges = bordes\nsea text = texto\n" },
  { es: "percentiles", en: "percentiles", alias: [],
    funciones: [["percentil","percentile"],["mediana","median"],["cuartiles","quartiles"],["rango_intercuartil","iqr"]],
    fuente: "// brakvo:es\n// modulo: percentiles | percentiles | funciones: percentil=percentile,mediana=median,cuartiles=quartiles,rango_intercuartil=iqr\n// Percentiles con interpolacion lineal sobre los datos ordenados,\n// mediana, cuartiles [Q1, Q2, Q3] y rango intercuartil Q3 - Q1.\n\nfuncion _ordenados(valores) {\n    sea salida = []\n    para v en valores { agregar(salida, v) }\n    para i en 0..largo(salida) {\n        para j en 0..largo(salida) - 1 - i {\n            si salida[j] > salida[j + 1] {\n                sea temporal = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = temporal\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion percentil(valores, p) {\n    si largo(valores) == 0 { retorna nulo }\n    sea ordenados = _ordenados(valores)\n    si largo(ordenados) == 1 { retorna ordenados[0] }\n    sea punto = p\n    si punto < 0 { punto = 0 }\n    si punto > 100 { punto = 100 }\n    sea posicion = punto / 100 * (largo(ordenados) - 1)\n    sea bajo = entero(posicion)\n    sea fraccion = posicion - bajo\n    si bajo + 1 >= largo(ordenados) { retorna ordenados[bajo] }\n    retorna ordenados[bajo] + fraccion * (ordenados[bajo + 1] - ordenados[bajo])\n}\n\nfuncion mediana(valores) {\n    retorna percentil(valores, 50)\n}\n\nfuncion cuartiles(valores) {\n    retorna [percentil(valores, 25), percentil(valores, 50), percentil(valores, 75)]\n}\n\nfuncion rango_intercuartil(valores) {\n    si largo(valores) == 0 { retorna nulo }\n    retorna percentil(valores, 75) - percentil(valores, 25)\n}\n\nsea percentile = percentil\nsea median = mediana\nsea quartiles = cuartiles\nsea iqr = rango_intercuartil\n" },
  { es: "correlacion", en: "correlation", alias: [],
    funciones: [["pearson","pearson"],["covarianza","covariance"],["fuerza","strength"]],
    fuente: "// brakvo:es\n// modulo: correlacion | correlation | funciones: pearson=pearson,covarianza=covariance,fuerza=strength\n// Correlacion de Pearson (-1 a 1), covarianza poblacional y fuerza\n// cualitativa de una correlacion.\nusar \"matematicas\"\n\nfuncion _media(valores) {\n    sea suma = 0\n    para v en valores { suma = suma + v }\n    retorna suma / largo(valores)\n}\n\nfuncion covarianza(x, y) {\n    sea n = minimo(largo(x), largo(y))\n    si n == 0 { retorna 0 }\n    sea media_x = _media(x[0..n])\n    sea media_y = _media(y[0..n])\n    sea suma = 0\n    para i en 0..n { suma = suma + (x[i] - media_x) * (y[i] - media_y) }\n    retorna suma / n\n}\n\nfuncion pearson(x, y) {\n    sea n = minimo(largo(x), largo(y))\n    si n == 0 { retorna 0 }\n    sea media_x = _media(x[0..n])\n    sea media_y = _media(y[0..n])\n    sea numerador = 0\n    sea suma_x = 0\n    sea suma_y = 0\n    para i en 0..n {\n        numerador = numerador + (x[i] - media_x) * (y[i] - media_y)\n        suma_x = suma_x + (x[i] - media_x) * (x[i] - media_x)\n        suma_y = suma_y + (y[i] - media_y) * (y[i] - media_y)\n    }\n    si suma_x == 0 || suma_y == 0 { retorna 0 }\n    retorna numerador / matematicas.raiz(suma_x * suma_y)\n}\n\nfuncion fuerza(r) {\n    sea magnitud = absoluto(r)\n    si magnitud >= 0.7 { retorna \"fuerte\" }\n    si magnitud >= 0.4 { retorna \"moderada\" }\n    si magnitud >= 0.1 { retorna \"debil\" }\n    retorna \"nula\"\n}\n\nsea covariance = covarianza\nsea strength = fuerza\n" },
  { es: "regresion", en: "regression", alias: [],
    funciones: [["lineal","linear"],["predecir","predict"],["error_cuadratico","mse"]],
    fuente: "// brakvo:es\n// modulo: regresion | regression | funciones: lineal=linear,predecir=predict,error_cuadratico=mse\n// Regresion lineal por minimos cuadrados: modelo con pendiente e\n// intercepto, prediccion y error cuadratico medio.\n\nfuncion _media(valores) {\n    sea suma = 0\n    para v en valores { suma = suma + v }\n    retorna suma / largo(valores)\n}\n\nfuncion lineal(x, y) {\n    sea n = minimo(largo(x), largo(y))\n    si n == 0 { retorna {\"pendiente\": 0, \"intercepto\": 0} }\n    sea media_x = _media(x[0..n])\n    sea media_y = _media(y[0..n])\n    sea numerador = 0\n    sea denominador = 0\n    para i en 0..n {\n        numerador = numerador + (x[i] - media_x) * (y[i] - media_y)\n        denominador = denominador + (x[i] - media_x) * (x[i] - media_x)\n    }\n    sea pendiente = 0\n    si denominador != 0 { pendiente = numerador / denominador }\n    retorna {\"pendiente\": pendiente, \"intercepto\": media_y - pendiente * media_x}\n}\n\nfuncion predecir(modelo, x) {\n    retorna modelo[\"pendiente\"] * x + modelo[\"intercepto\"]\n}\n\nfuncion error_cuadratico(x, y, modelo) {\n    sea n = minimo(largo(x), largo(y))\n    si n == 0 { retorna 0 }\n    sea suma = 0\n    para i en 0..n {\n        sea diferencia = y[i] - predecir(modelo, x[i])\n        suma = suma + diferencia * diferencia\n    }\n    retorna suma / n\n}\n\nsea linear = lineal\nsea predict = predecir\nsea mse = error_cuadratico\n" },
  { es: "promedios-moviles", en: "moving-averages", alias: ["promedios_moviles","moving_averages"],
    funciones: [["simple","simple"],["exponencial","exponential"],["ponderado","weighted"]],
    fuente: "// brakvo:es\n// modulo: promedios-moviles | moving-averages | funciones: simple=simple,exponencial=exponential,ponderado=weighted\n// Promedios moviles: simple por ventana, exponencial con factor alfa\n// (0 a 1) y ponderado por ventana con pesos.\n\nfuncion _limpio(v) {\n    si v % 1 == 0 { retorna entero(v) }\n    retorna v\n}\n\nfuncion simple(valores, ventana) {\n    sea salida = []\n    si ventana <= 0 || ventana > largo(valores) { retorna salida }\n    para i en 0..largo(valores) - ventana + 1 {\n        sea suma = 0\n        para j en 0..ventana { suma = suma + valores[i + j] }\n        agregar(salida, _limpio(suma / ventana))\n    }\n    retorna salida\n}\n\nfuncion exponencial(valores, alfa) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea actual = valores[0]\n    agregar(salida, _limpio(actual))\n    para i en 1..largo(valores) {\n        actual = alfa * valores[i] + (1 - alfa) * actual\n        agregar(salida, _limpio(actual))\n    }\n    retorna salida\n}\n\nfuncion ponderado(valores, pesos) {\n    sea salida = []\n    sea ventana = largo(pesos)\n    si ventana == 0 || ventana > largo(valores) { retorna salida }\n    sea total_pesos = 0\n    para p en pesos { total_pesos = total_pesos + p }\n    si total_pesos == 0 { retorna salida }\n    para i en 0..largo(valores) - ventana + 1 {\n        sea suma = 0\n        para j en 0..ventana { suma = suma + valores[i + j] * pesos[j] }\n        agregar(salida, _limpio(suma / total_pesos))\n    }\n    retorna salida\n}\n\nsea exponential = exponencial\nsea weighted = ponderado\n" },
  { es: "deteccion-atipicos", en: "outlier-detection", alias: ["deteccion_atipicos","outlier_detection"],
    funciones: [["por_iqr","by_iqr"],["por_zscore","by_zscore"],["sin_atipicos","without_outliers"]],
    fuente: "// brakvo:es\n// modulo: deteccion-atipicos | outlier-detection | funciones: por_iqr=by_iqr,por_zscore=by_zscore,sin_atipicos=without_outliers\n// Valores atipicos por rango intercuartil (fuera de Q1-1.5*IQR o\n// Q3+1.5*IQR) o por puntaje z mayor que un umbral.\nusar \"matematicas\"\n\nfuncion _ordenados(valores) {\n    sea salida = []\n    para v en valores { agregar(salida, v) }\n    para i en 0..largo(salida) {\n        para j en 0..largo(salida) - 1 - i {\n            si salida[j] > salida[j + 1] {\n                sea temporal = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = temporal\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _percentil(valores, p) {\n    sea ordenados = _ordenados(valores)\n    si largo(ordenados) == 1 { retorna ordenados[0] }\n    sea posicion = p / 100 * (largo(ordenados) - 1)\n    sea bajo = entero(posicion)\n    sea fraccion = posicion - bajo\n    si bajo + 1 >= largo(ordenados) { retorna ordenados[bajo] }\n    retorna ordenados[bajo] + fraccion * (ordenados[bajo + 1] - ordenados[bajo])\n}\n\nfuncion _limites_iqr(valores) {\n    sea q1 = _percentil(valores, 25)\n    sea q3 = _percentil(valores, 75)\n    sea iqr = q3 - q1\n    retorna [q1 - 1.5 * iqr, q3 + 1.5 * iqr]\n}\n\nfuncion por_iqr(valores) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea limites = _limites_iqr(valores)\n    para v en valores {\n        si v < limites[0] || v > limites[1] { agregar(salida, v) }\n    }\n    retorna salida\n}\n\nfuncion por_zscore(valores, umbral) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea suma = 0\n    para v en valores { suma = suma + v }\n    sea media = suma / largo(valores)\n    sea varianza = 0\n    para v en valores { varianza = varianza + (v - media) * (v - media) }\n    sea desviacion = matematicas.raiz(varianza / largo(valores))\n    si desviacion == 0 { retorna salida }\n    para v en valores {\n        si absoluto((v - media) / desviacion) > umbral { agregar(salida, v) }\n    }\n    retorna salida\n}\n\nfuncion sin_atipicos(valores) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea limites = _limites_iqr(valores)\n    para v en valores {\n        si v >= limites[0] && v <= limites[1] { agregar(salida, v) }\n    }\n    retorna salida\n}\n\nsea by_iqr = por_iqr\nsea by_zscore = por_zscore\nsea without_outliers = sin_atipicos\n" },
  { es: "escalado", en: "scaling", alias: [],
    funciones: [["a_rango","to_range"],["logaritmico","log_scale"],["raiz","sqrt_scale"],["recortar","clip"]],
    fuente: "// brakvo:es\n// modulo: escalado | scaling | funciones: a_rango=to_range,logaritmico=log_scale,raiz=sqrt_scale,recortar=clip\n// Escalar valores a un rango nuevo, con logaritmo natural de 1+x, con\n// raiz cuadrada, o recortando a un minimo y maximo. Negativos en\n// logaritmico/raiz dan nulo en esa posicion.\nusar \"matematicas\"\n\nfuncion _limpio(v) {\n    si v % 1 == 0 { retorna entero(v) }\n    retorna v\n}\n\nfuncion a_rango(valores, bajo_nuevo, alto_nuevo) {\n    sea salida = []\n    si largo(valores) == 0 { retorna salida }\n    sea bajo = valores[0]\n    sea alto = valores[0]\n    para v en valores {\n        si v < bajo { bajo = v }\n        si v > alto { alto = v }\n    }\n    para v en valores {\n        si alto == bajo { agregar(salida, bajo_nuevo) }\n        sino {\n            agregar(salida, _limpio(bajo_nuevo + (v - bajo) / (alto - bajo) * (alto_nuevo - bajo_nuevo)))\n        }\n    }\n    retorna salida\n}\n\nfuncion logaritmico(valores) {\n    sea salida = []\n    para v en valores {\n        si v < 0 { agregar(salida, nulo) }\n        sino { agregar(salida, _limpio(matematicas.logaritmo(1 + v))) }\n    }\n    retorna salida\n}\n\nfuncion raiz(valores) {\n    sea salida = []\n    para v en valores {\n        si v < 0 { agregar(salida, nulo) }\n        sino { agregar(salida, _limpio(matematicas.raiz(v))) }\n    }\n    retorna salida\n}\n\nfuncion recortar(valores, bajo, alto) {\n    sea salida = []\n    para v en valores {\n        si v < bajo { agregar(salida, bajo) }\n        sino si v > alto { agregar(salida, alto) }\n        sino { agregar(salida, v) }\n    }\n    retorna salida\n}\n\nsea to_range = a_rango\nsea log_scale = logaritmico\nsea sqrt_scale = raiz\nsea clip = recortar\n" },
  { es: "codificacion-categorica", en: "categorical-encoding", alias: ["codificacion_categorica","categorical_encoding"],
    funciones: [["etiquetas","label_encode"],["uno_caliente","one_hot"],["categorias","categories"]],
    fuente: "// brakvo:es\n// modulo: codificacion-categorica | categorical-encoding | funciones: etiquetas=label_encode,uno_caliente=one_hot,categorias=categories\n// Codificar categorias de texto: lista ordenada de categorias, codigos\n// enteros por posicion y vectores uno-caliente (un 1 y el resto 0).\n\nfuncion categorias(valores) {\n    sea salida = []\n    para v en valores {\n        sea visto = falso\n        para x en salida { si x == v { visto = verdadero } }\n        si !visto { agregar(salida, v) }\n    }\n    para i en 0..largo(salida) {\n        para j en 0..largo(salida) - 1 - i {\n            si texto(salida[j]) > texto(salida[j + 1]) {\n                sea temporal = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = temporal\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion etiquetas(valores) {\n    sea cats = categorias(valores)\n    sea salida = []\n    para v en valores {\n        para i en 0..largo(cats) {\n            si cats[i] == v { agregar(salida, i) }\n        }\n    }\n    retorna salida\n}\n\nfuncion uno_caliente(valores) {\n    sea cats = categorias(valores)\n    sea salida = []\n    para v en valores {\n        sea vector = []\n        para i en 0..largo(cats) {\n            si cats[i] == v { agregar(vector, 1) }\n            sino { agregar(vector, 0) }\n        }\n        agregar(salida, vector)\n    }\n    retorna salida\n}\n\nsea label_encode = etiquetas\nsea one_hot = uno_caliente\nsea categories = categorias\n" },
  { es: "muestreo-datos", en: "data-sampling", alias: ["muestreo_datos","data_sampling"],
    funciones: [["aleatorio","random"],["sistematico","systematic"],["porcentaje","percent"]],
    fuente: "// brakvo:es\n// modulo: muestreo-datos | data-sampling | funciones: aleatorio=random,sistematico=systematic,porcentaje=percent\n// Muestreo reproducible con semilla (sin reemplazo), sistematico a\n// intervalos iguales y por porcentaje del total.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion aleatorio(lista, cantidad, semilla) {\n    sea copia = []\n    para x en lista { agregar(copia, x) }\n    sea estado = semilla\n    sea i = largo(copia) - 1\n    mientras i > 0 {\n        estado = _siguiente(estado)\n        sea j = estado % (i + 1)\n        sea temporal = copia[i]\n        copia[i] = copia[j]\n        copia[j] = temporal\n        i = i - 1\n    }\n    sea tomar = minimo(cantidad, largo(copia))\n    si tomar < 0 { tomar = 0 }\n    retorna copia[0..tomar]\n}\n\nfuncion sistematico(lista, cantidad) {\n    sea salida = []\n    si cantidad <= 0 || largo(lista) == 0 { retorna salida }\n    sea tomar = minimo(cantidad, largo(lista))\n    sea paso = largo(lista) / tomar\n    para i en 0..tomar {\n        agregar(salida, lista[entero(i * paso)])\n    }\n    retorna salida\n}\n\nfuncion porcentaje(lista, porciento, semilla) {\n    sea cantidad = entero(largo(lista) * porciento / 100 + 0.5)\n    retorna aleatorio(lista, cantidad, semilla)\n}\n\nsea random = aleatorio\nsea systematic = sistematico\nsea percent = porcentaje\n" },
  { es: "division-datos", en: "data-splitting", alias: ["division_datos","data_splitting"],
    funciones: [["entrenar_probar","train_test"],["en_partes","in_chunks"],["pliegues","folds"]],
    fuente: "// brakvo:es\n// modulo: division-datos | data-splitting | funciones: entrenar_probar=train_test,en_partes=in_chunks,pliegues=folds\n// Dividir datos: entrenar/probar barajando con semilla, en partes\n// contiguas balanceadas y en pliegues repartidos uno a uno.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion _barajada(lista, semilla) {\n    sea copia = []\n    para x en lista { agregar(copia, x) }\n    sea estado = semilla\n    sea i = largo(copia) - 1\n    mientras i > 0 {\n        estado = _siguiente(estado)\n        sea j = estado % (i + 1)\n        sea temporal = copia[i]\n        copia[i] = copia[j]\n        copia[j] = temporal\n        i = i - 1\n    }\n    retorna copia\n}\n\nfuncion entrenar_probar(lista, porciento_entrenar, semilla) {\n    sea mezclada = _barajada(lista, semilla)\n    sea corte = entero(largo(mezclada) * porciento_entrenar / 100 + 0.5)\n    si corte < 0 { corte = 0 }\n    si corte > largo(mezclada) { corte = largo(mezclada) }\n    retorna {\"entrenar\": mezclada[0..corte], \"probar\": mezclada[corte..largo(mezclada)]}\n}\n\nfuncion en_partes(lista, partes) {\n    sea salida = []\n    si partes <= 0 { retorna salida }\n    sea base = entero(largo(lista) / partes)\n    sea resto = largo(lista) % partes\n    sea inicio = 0\n    para i en 0..partes {\n        sea tamano = base\n        si i < resto { tamano = tamano + 1 }\n        agregar(salida, lista[inicio..inicio + tamano])\n        inicio = inicio + tamano\n    }\n    retorna salida\n}\n\nfuncion pliegues(lista, cantidad) {\n    sea salida = []\n    si cantidad <= 0 { retorna salida }\n    para i en 0..cantidad { agregar(salida, []) }\n    para i en 0..largo(lista) {\n        sea indice = i % cantidad\n        sea pliegue = salida[indice]\n        agregar(pliegue, lista[i])\n        salida[indice] = pliegue\n    }\n    retorna salida\n}\n\nsea train_test = entrenar_probar\nsea in_chunks = en_partes\nsea folds = pliegues\n" },
  { es: "validacion-esquemas", en: "schema-validation", alias: ["validacion_esquemas","schema_validation"],
    funciones: [["validar","validate"],["requeridos","required"],["tipos","types_of"]],
    fuente: "// brakvo:es\n// modulo: validacion-esquemas | schema-validation | funciones: validar=validate,requeridos=required,tipos=types_of\n// Validar un objeto contra un esquema campo -> tipo esperado (\"texto\",\n// \"numero\", \"entero\", \"decimal\", \"booleano\", \"lista\", \"mapa\", \"nulo\").\n// validar retorna la lista de errores; vacia si todo esta bien.\n\nfuncion _tipo(v) {\n    si v == nulo { retorna \"nulo\" }\n    si v == verdadero || v == falso { retorna \"booleano\" }\n    si v == texto(v) { retorna \"texto\" }\n    si texto(v)[0] == \"[\" { retorna \"lista\" }\n    si texto(v)[0] == \"{\" { retorna \"mapa\" }\n    si v % 1 == 0 { retorna \"entero\" }\n    retorna \"decimal\"\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _cumple(valor, esperado) {\n    sea real = _tipo(valor)\n    si esperado == \"numero\" { retorna real == \"entero\" || real == \"decimal\" }\n    retorna real == esperado\n}\n\nfuncion validar(objeto, esquema) {\n    sea errores = []\n    para campo en claves(esquema) {\n        si !_tiene(objeto, campo) {\n            agregar(errores, \"falta: \" + campo)\n        } sino si !_cumple(objeto[campo], esquema[campo]) {\n            agregar(errores, \"tipo: \" + campo + \" espera \" + esquema[campo] + \" y es \" + _tipo(objeto[campo]))\n        }\n    }\n    retorna errores\n}\n\nfuncion requeridos(objeto, campos) {\n    sea faltantes = []\n    para campo en campos {\n        si !_tiene(objeto, campo) { agregar(faltantes, campo) }\n    }\n    retorna faltantes\n}\n\nfuncion tipos(objeto) {\n    sea salida = {}\n    para campo en claves(objeto) { salida[campo] = _tipo(objeto[campo]) }\n    retorna salida\n}\n\nsea validate = validar\nsea required = requeridos\nsea types_of = tipos\n" },
  { es: "migraciones", en: "migrations", alias: [],
    funciones: [["renombrar","rename_field"],["agregar_campo","add_field"],["quitar_campo","drop_field"],["convertir","convert_field"]],
    fuente: "// brakvo:es\n// modulo: migraciones | migrations | funciones: renombrar=rename_field,agregar_campo=add_field,quitar_campo=drop_field,convertir=convert_field\n// Migrar filas (lista de mapas) sin tocar las originales: renombrar un\n// campo, agregar uno con valor, quitar uno y convertir su tipo\n// (\"texto\", \"numero\", \"entero\" o \"booleano\").\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _copia(fila) {\n    sea salida = {}\n    para k en claves(fila) { salida[k] = fila[k] }\n    retorna salida\n}\n\nfuncion _a_numero(t) {\n    sea negativo = falso\n    sea inicio = 0\n    si largo(t) > 0 && t[0] == \"-\" { negativo = verdadero; inicio = 1 }\n    sea parte_entera = 0\n    sea fraccion = 0.0\n    sea divisor = 10.0\n    sea en_fraccion = falso\n    para i en inicio..largo(t) {\n        si t[i] == \".\" { en_fraccion = verdadero }\n        sino si t[i] >= \"0\" && t[i] <= \"9\" {\n            sea digito = 0\n            para d en 0..10 { si texto(d) == t[i] { digito = d } }\n            si en_fraccion {\n                fraccion = fraccion + digito / divisor\n                divisor = divisor * 10\n            } sino { parte_entera = parte_entera * 10 + digito }\n        }\n    }\n    sea valor = parte_entera + fraccion\n    si valor % 1 == 0 { valor = entero(valor) }\n    si negativo { retorna 0 - valor }\n    retorna valor\n}\n\nfuncion _convertir_valor(valor, tipo) {\n    si tipo == \"texto\" { retorna texto(valor) }\n    si tipo == \"numero\" {\n        si valor == texto(valor) { retorna _a_numero(valor) }\n        retorna valor\n    }\n    si tipo == \"entero\" {\n        si valor == texto(valor) { retorna entero(_a_numero(valor)) }\n        si valor == verdadero { retorna 1 }\n        si valor == falso { retorna 0 }\n        retorna entero(valor)\n    }\n    si tipo == \"booleano\" {\n        retorna valor == verdadero || valor == \"verdadero\" || valor == \"true\" || valor == 1\n    }\n    retorna valor\n}\n\nfuncion renombrar(filas, viejo, nuevo) {\n    sea salida = []\n    para fila en filas {\n        sea copia = {}\n        para k en claves(fila) {\n            si k == viejo { copia[nuevo] = fila[k] }\n            sino { copia[k] = fila[k] }\n        }\n        agregar(salida, copia)\n    }\n    retorna salida\n}\n\nfuncion agregar_campo(filas, campo, valor) {\n    sea salida = []\n    para fila en filas {\n        sea copia = _copia(fila)\n        copia[campo] = valor\n        agregar(salida, copia)\n    }\n    retorna salida\n}\n\nfuncion quitar_campo(filas, campo) {\n    sea salida = []\n    para fila en filas {\n        sea copia = {}\n        para k en claves(fila) {\n            si k != campo { copia[k] = fila[k] }\n        }\n        agregar(salida, copia)\n    }\n    retorna salida\n}\n\nfuncion convertir(filas, campo, tipo) {\n    sea salida = []\n    para fila en filas {\n        sea copia = _copia(fila)\n        si _tiene(copia, campo) { copia[campo] = _convertir_valor(copia[campo], tipo) }\n        agregar(salida, copia)\n    }\n    retorna salida\n}\n\nsea rename_field = renombrar\nsea add_field = agregar_campo\nsea drop_field = quitar_campo\nsea convert_field = convertir\n" },
  { es: "versiones-datos", en: "data-versions", alias: ["versiones_datos","data_versions"],
    funciones: [["comparar","compare"],["siguiente_mayor","next_major"],["siguiente_menor","next_minor"],["es_valida","is_valid"]],
    fuente: "// brakvo:es\n// modulo: versiones-datos | data-versions | funciones: comparar=compare,siguiente_mayor=next_major,siguiente_menor=next_minor,es_valida=is_valid\n// Versiones semanticas mayor.menor.parche: comparar numericamente,\n// siguiente mayor/menor y validar el formato.\n\nfuncion _partes(v) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(v) {\n        si v[i] == \".\" {\n            agregar(salida, actual)\n            actual = \"\"\n        } sino { actual = actual + v[i] }\n    }\n    agregar(salida, actual)\n    retorna salida\n}\n\nfuncion _es_numero_texto(t) {\n    si largo(t) == 0 { retorna falso }\n    para i en 0..largo(t) {\n        si t[i] < \"0\" || t[i] > \"9\" { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion _a_entero(t) {\n    sea valor = 0\n    para i en 0..largo(t) {\n        sea digito = 0\n        para d en 0..10 { si texto(d) == t[i] { digito = d } }\n        valor = valor * 10 + digito\n    }\n    retorna valor\n}\n\nfuncion _numeros(v) {\n    sea salida = []\n    para parte en _partes(v) {\n        si _es_numero_texto(parte) { agregar(salida, _a_entero(parte)) }\n        sino { agregar(salida, 0) }\n    }\n    retorna salida\n}\n\nfuncion es_valida(v) {\n    sea partes = _partes(v)\n    si largo(partes) != 3 { retorna falso }\n    para parte en partes {\n        si !_es_numero_texto(parte) { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion comparar(a, b) {\n    sea numeros_a = _numeros(a)\n    sea numeros_b = _numeros(b)\n    sea n = maximo(largo(numeros_a), largo(numeros_b))\n    para i en 0..n {\n        sea va = 0\n        sea vb = 0\n        si i < largo(numeros_a) { va = numeros_a[i] }\n        si i < largo(numeros_b) { vb = numeros_b[i] }\n        si va < vb { retorna 0 - 1 }\n        si va > vb { retorna 1 }\n    }\n    retorna 0\n}\n\nfuncion siguiente_mayor(v) {\n    sea numeros = _numeros(v)\n    retorna texto(numeros[0] + 1) + \".0.0\"\n}\n\nfuncion siguiente_menor(v) {\n    sea numeros = _numeros(v)\n    sea menor = 0\n    si largo(numeros) > 1 { menor = numeros[1] }\n    retorna texto(numeros[0]) + \".\" + texto(menor + 1) + \".0\"\n}\n\nsea compare = comparar\nsea next_major = siguiente_mayor\nsea next_minor = siguiente_menor\nsea is_valid = es_valida\n" },
  { es: "dif-datos", en: "data-diff", alias: ["dif_datos","data_diff"],
    funciones: [["objetos","diff_objects"],["listas","diff_lists"],["iguales","equal"]],
    fuente: "// brakvo:es\n// modulo: dif-datos | data-diff | funciones: objetos=diff_objects,listas=diff_lists,iguales=equal\n// Diferencias entre objetos (campo -> antes/despues, nulo si falta) y\n// entre listas (agregados/quitados contando repeticiones), e igualdad\n// profunda de listas y mapas anidados.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _es_lista(v) {\n    si v == nulo || v == verdadero || v == falso || v == texto(v) { retorna falso }\n    retorna texto(v)[0] == \"[\"\n}\n\nfuncion _es_mapa(v) {\n    si v == nulo || v == verdadero || v == falso || v == texto(v) { retorna falso }\n    retorna texto(v)[0] == \"{\"\n}\n\nfuncion iguales(a, b) {\n    si _es_lista(a) && _es_lista(b) {\n        si largo(a) != largo(b) { retorna falso }\n        para i en 0..largo(a) {\n            si !iguales(a[i], b[i]) { retorna falso }\n        }\n        retorna verdadero\n    }\n    si _es_mapa(a) && _es_mapa(b) {\n        si largo(claves(a)) != largo(claves(b)) { retorna falso }\n        para k en claves(a) {\n            si !_tiene(b, k) || !iguales(a[k], b[k]) { retorna falso }\n        }\n        retorna verdadero\n    }\n    retorna a == b\n}\n\nfuncion objetos(a, b) {\n    sea salida = {}\n    para k en claves(a) {\n        si !_tiene(b, k) {\n            salida[k] = {\"antes\": a[k], \"despues\": nulo}\n        } sino si !iguales(a[k], b[k]) {\n            salida[k] = {\"antes\": a[k], \"despues\": b[k]}\n        }\n    }\n    para k en claves(b) {\n        si !_tiene(a, k) {\n            salida[k] = {\"antes\": nulo, \"despues\": b[k]}\n        }\n    }\n    retorna salida\n}\n\nfuncion _quitar_uno(lista, valor) {\n    sea salida = []\n    sea quitado = falso\n    para x en lista {\n        si !quitado && iguales(x, valor) { quitado = verdadero }\n        sino { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nfuncion listas(a, b) {\n    sea resto_b = []\n    para x en b { agregar(resto_b, x) }\n    sea quitados = []\n    para x en a {\n        sea antes = largo(resto_b)\n        resto_b = _quitar_uno(resto_b, x)\n        si largo(resto_b) == antes { agregar(quitados, x) }\n    }\n    retorna {\"agregados\": resto_b, \"quitados\": quitados}\n}\n\nsea diff_objects = objetos\nsea diff_lists = listas\nsea equal = iguales\n" },
  { es: "fusion-datos", en: "data-merge", alias: ["fusion_datos","data_merge"],
    funciones: [["profunda","deep_merge"],["por_clave","by_key"],["unir_listas","union_lists"]],
    fuente: "// brakvo:es\n// modulo: fusion-datos | data-merge | funciones: profunda=deep_merge,por_clave=by_key,unir_listas=union_lists\n// Fusion profunda de mapas (el segundo gana, los mapas anidados se\n// mezclan), fusion de filas por clave y union de listas sin duplicados.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _es_mapa(v) {\n    si v == nulo || v == verdadero || v == falso || v == texto(v) { retorna falso }\n    retorna texto(v)[0] == \"{\"\n}\n\nfuncion profunda(a, b) {\n    sea salida = {}\n    para k en claves(a) { salida[k] = a[k] }\n    para k en claves(b) {\n        si _tiene(salida, k) && _es_mapa(salida[k]) && _es_mapa(b[k]) {\n            salida[k] = profunda(salida[k], b[k])\n        } sino {\n            salida[k] = b[k]\n        }\n    }\n    retorna salida\n}\n\nfuncion por_clave(a, b, clave) {\n    sea salida = []\n    para fila in a {\n        sea copia = {}\n        para k en claves(fila) { copia[k] = fila[k] }\n        agregar(salida, copia)\n    }\n    para fila in b {\n        sea posicion = 0 - 1\n        para i en 0..largo(salida) {\n            si _tiene(salida[i], clave) && _tiene(fila, clave) && salida[i][clave] == fila[clave] {\n                posicion = i\n            }\n        }\n        si posicion >= 0 {\n            salida[posicion] = profunda(salida[posicion], fila)\n        } sino {\n            sea copia = {}\n            para k en claves(fila) { copia[k] = fila[k] }\n            agregar(salida, copia)\n        }\n    }\n    retorna salida\n}\n\nfuncion unir_listas(a, b) {\n    sea salida = []\n    para x en a {\n        sea visto = falso\n        para y en salida { si y == x { visto = verdadero } }\n        si !visto { agregar(salida, x) }\n    }\n    para x en b {\n        sea visto = falso\n        para y en salida { si y == x { visto = verdadero } }\n        si !visto { agregar(salida, x) }\n    }\n    retorna salida\n}\n\nsea deep_merge = profunda\nsea by_key = por_clave\nsea union_lists = unir_listas\n" },
  { es: "arboles-decision", en: "decision-trees", alias: ["arboles_decision","decision_trees"],
    funciones: [["nodo","node"],["hoja","leaf"],["predecir","predict"],["profundidad","depth"]],
    fuente: "// brakvo:es\n// modulo: arboles-decision | decision-trees | funciones: nodo=node,hoja=leaf,predecir=predict,profundidad=depth\n// Arbol de decision: nodo compara ejemplo[campo] <= umbral (izquierda)\n// o mayor (derecha); hoja guarda el valor final. Si falta el campo,\n// predecir retorna nulo.\n\nfuncion nodo(campo, umbral, izquierda, derecha) {\n    retorna {\"tipo\": \"nodo\", \"campo\": campo, \"umbral\": umbral, \"izquierda\": izquierda, \"derecha\": derecha}\n}\n\nfuncion hoja(valor) {\n    retorna {\"tipo\": \"hoja\", \"valor\": valor}\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion predecir(arbol, ejemplo) {\n    si arbol[\"tipo\"] == \"hoja\" { retorna arbol[\"valor\"] }\n    si !_tiene(ejemplo, arbol[\"campo\"]) { retorna nulo }\n    si ejemplo[arbol[\"campo\"]] <= arbol[\"umbral\"] {\n        retorna predecir(arbol[\"izquierda\"], ejemplo)\n    }\n    retorna predecir(arbol[\"derecha\"], ejemplo)\n}\n\nfuncion profundidad(arbol) {\n    si arbol[\"tipo\"] == \"hoja\" { retorna 0 }\n    retorna 1 + maximo(profundidad(arbol[\"izquierda\"]), profundidad(arbol[\"derecha\"]))\n}\n\nsea node = nodo\nsea leaf = hoja\nsea predict = predecir\nsea depth = profundidad\n" },
  { es: "clasificacion", en: "classification", alias: [],
    funciones: [["exactitud","accuracy"],["matriz_confusion","confusion"],["precision","precision"],["recuerdo","recall"]],
    fuente: "// brakvo:es\n// modulo: clasificacion | classification | funciones: exactitud=accuracy,matriz_confusion=confusion,precision=precision,recuerdo=recall\n// Metricas de clasificacion: exactitud total, matriz de confusion\n// (filas = real, columnas = predicho, en el orden de etiquetas),\n// precision y recuerdo por etiqueta.\n\nfuncion exactitud(reales, predichos) {\n    sea n = minimo(largo(reales), largo(predichos))\n    si n == 0 { retorna 0 }\n    sea aciertos = 0\n    para i en 0..n {\n        si reales[i] == predichos[i] { aciertos = aciertos + 1 }\n    }\n    retorna aciertos / n\n}\n\nfuncion _indice(etiquetas, valor) {\n    para i en 0..largo(etiquetas) {\n        si etiquetas[i] == valor { retorna i }\n    }\n    retorna 0 - 1\n}\n\nfuncion matriz_confusion(reales, predichos, etiquetas) {\n    sea matriz = []\n    para i en 0..largo(etiquetas) {\n        sea fila = []\n        para j en 0..largo(etiquetas) { agregar(fila, 0) }\n        agregar(matriz, fila)\n    }\n    sea n = minimo(largo(reales), largo(predichos))\n    para i en 0..n {\n        sea f = _indice(etiquetas, reales[i])\n        sea c = _indice(etiquetas, predichos[i])\n        si f >= 0 && c >= 0 {\n            sea fila = matriz[f]\n            fila[c] = fila[c] + 1\n            matriz[f] = fila\n        }\n    }\n    retorna matriz\n}\n\nfuncion precision(reales, predichos, etiqueta) {\n    sea verdaderos = 0\n    sea predichos_como = 0\n    sea n = minimo(largo(reales), largo(predichos))\n    para i en 0..n {\n        si predichos[i] == etiqueta {\n            predichos_como = predichos_como + 1\n            si reales[i] == etiqueta { verdaderos = verdaderos + 1 }\n        }\n    }\n    si predichos_como == 0 { retorna 0 }\n    retorna verdaderos / predichos_como\n}\n\nfuncion recuerdo(reales, predichos, etiqueta) {\n    sea verdaderos = 0\n    sea reales_como = 0\n    sea n = minimo(largo(reales), largo(predichos))\n    para i en 0..n {\n        si reales[i] == etiqueta {\n            reales_como = reales_como + 1\n            si predichos[i] == etiqueta { verdaderos = verdaderos + 1 }\n        }\n    }\n    si reales_como == 0 { retorna 0 }\n    retorna verdaderos / reales_como\n}\n\nsea accuracy = exactitud\nsea confusion = matriz_confusion\nsea recall = recuerdo\n" },
  { es: "agrupamiento-kmedias", en: "kmeans-clustering", alias: ["agrupamiento_kmedias","kmeans_clustering"],
    funciones: [["distancia","distance"],["asignar","assign"],["centroide","centroid"],["agrupar","cluster"]],
    fuente: "// brakvo:es\n// modulo: agrupamiento-kmedias | kmeans-clustering | funciones: distancia=distance,asignar=assign,centroide=centroid,agrupar=cluster\n// K-medias: distancia euclidiana, asignar cada punto al centroide mas\n// cercano, centroide promedio y agrupar iterando. Los centroides\n// iniciales son puntos repartidos en la lista.\nusar \"matematicas\"\n\nfuncion _limpio(v) {\n    si v % 1 == 0 { retorna entero(v) }\n    retorna v\n}\n\nfuncion distancia(a, b) {\n    sea n = minimo(largo(a), largo(b))\n    sea suma = 0\n    para i en 0..n { suma = suma + (a[i] - b[i]) * (a[i] - b[i]) }\n    retorna matematicas.raiz(suma)\n}\n\nfuncion asignar(puntos, centroides) {\n    sea salida = []\n    para punto en puntos {\n        sea mejor = 0\n        sea mejor_distancia = distancia(punto, centroides[0])\n        para i en 1..largo(centroides) {\n            sea d = distancia(punto, centroides[i])\n            si d < mejor_distancia {\n                mejor_distancia = d\n                mejor = i\n            }\n        }\n        agregar(salida, mejor)\n    }\n    retorna salida\n}\n\nfuncion centroide(puntos) {\n    sea salida = []\n    si largo(puntos) == 0 { retorna salida }\n    para j en 0..largo(puntos[0]) {\n        sea suma = 0\n        para punto en puntos { suma = suma + punto[j] }\n        agregar(salida, _limpio(suma / largo(puntos)))\n    }\n    retorna salida\n}\n\nfuncion agrupar(puntos, k, iteraciones) {\n    si largo(puntos) == 0 || k <= 0 {\n        retorna {\"centroides\": [], \"asignaciones\": []}\n    }\n    sea centroides = []\n    para i en 0..k {\n        agregar(centroides, puntos[entero(i * largo(puntos) / k)])\n    }\n    sea asignaciones = asignar(puntos, centroides)\n    para vuelta en 0..iteraciones {\n        sea nuevos = []\n        para c en 0..k {\n            sea miembros = []\n            para i en 0..largo(puntos) {\n                si asignaciones[i] == c { agregar(miembros, puntos[i]) }\n            }\n            si largo(miembros) == 0 { agregar(nuevos, centroides[c]) }\n            sino { agregar(nuevos, centroide(miembros)) }\n        }\n        centroides = nuevos\n        asignaciones = asignar(puntos, centroides)\n    }\n    retorna {\"centroides\": centroides, \"asignaciones\": asignaciones}\n}\n\nsea distance = distancia\nsea assign = asignar\nsea centroid = centroide\nsea cluster = agrupar\n" },
  { es: "vecinos-cercanos", en: "nearest-neighbors", alias: ["vecinos_cercanos","nearest_neighbors"],
    funciones: [["distancia","distance"],["mas_cercanos","nearest"],["clasificar","classify"]],
    fuente: "// brakvo:es\n// modulo: vecinos-cercanos | nearest-neighbors | funciones: distancia=distance,mas_cercanos=nearest,clasificar=classify\n// K vecinos mas cercanos: distancia euclidiana, indices de los k puntos\n// mas cercanos a la consulta y clasificacion por voto mayoritario\n// (empate: gana la etiqueta del vecino mas cercano entre las empatadas).\nusar \"matematicas\"\n\nfuncion distancia(a, b) {\n    sea n = minimo(largo(a), largo(b))\n    sea suma = 0\n    para i en 0..n { suma = suma + (a[i] - b[i]) * (a[i] - b[i]) }\n    retorna matematicas.raiz(suma)\n}\n\nfuncion mas_cercanos(puntos, consulta, k) {\n    sea indices = []\n    para i en 0..largo(puntos) { agregar(indices, i) }\n    para i en 0..largo(indices) {\n        para j en 0..largo(indices) - 1 - i {\n            si distancia(puntos[indices[j]], consulta) > distancia(puntos[indices[j + 1]], consulta) {\n                sea temporal = indices[j]\n                indices[j] = indices[j + 1]\n                indices[j + 1] = temporal\n            }\n        }\n    }\n    sea tomar = minimo(k, largo(indices))\n    si tomar < 0 { tomar = 0 }\n    retorna indices[0..tomar]\n}\n\nfuncion clasificar(puntos, etiquetas, consulta, k) {\n    sea vecinos = mas_cercanos(puntos, consulta, k)\n    si largo(vecinos) == 0 { retorna nulo }\n    sea mejor_etiqueta = etiquetas[vecinos[0]]\n    sea mejor_votos = 0\n    para vecino en vecinos {\n        sea votos = 0\n        para otro_vecino en vecinos {\n            si etiquetas[otro_vecino] == etiquetas[vecino] { votos = votos + 1 }\n        }\n        si votos > mejor_votos {\n            mejor_votos = votos\n            mejor_etiqueta = etiquetas[vecino]\n        }\n    }\n    retorna mejor_etiqueta\n}\n\nsea distance = distancia\nsea nearest = mas_cercanos\nsea classify = clasificar\n" },
  { es: "mineria-texto", en: "text-mining", alias: ["mineria_texto","text_mining"],
    funciones: [["palabras","words"],["sin_vacias","remove_stopwords"],["ngramas","ngrams"],["contar_palabras","count_words"]],
    fuente: "// brakvo:es\n// modulo: mineria-texto | text-mining | funciones: palabras=words,sin_vacias=remove_stopwords,ngramas=ngrams,contar_palabras=count_words\n// Mineria de texto: separar en palabras en minusculas, quitar palabras\n// vacias en espanol, formar n-gramas y contar palabras.\n\nfuncion _minuscula(letra) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ\"\n    para i en 0..largo(mayusculas) {\n        si mayusculas[i] == letra { retorna minusculas[i] }\n    }\n    retorna letra\n}\n\nfuncion _es_letra(letra) {\n    sea letras = \"abcdefghijklmnopqrstuvwxyzáéíóúüñ0123456789\"\n    para i en 0..largo(letras) {\n        si letras[i] == _minuscula(letra) { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion palabras(t) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(t) {\n        si _es_letra(t[i]) {\n            actual = actual + _minuscula(t[i])\n        } sino si largo(actual) > 0 {\n            agregar(salida, actual)\n            actual = \"\"\n        }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion sin_vacias(lista_palabras) {\n    sea vacias = [\"el\", \"la\", \"los\", \"las\", \"un\", \"una\", \"unos\", \"unas\", \"de\", \"del\", \"en\", \"y\", \"o\", \"a\", \"con\", \"por\", \"para\", \"que\", \"es\", \"se\", \"su\", \"al\", \"lo\", \"como\", \"mas\", \"más\", \"pero\", \"sus\", \"le\", \"ya\", \"este\", \"esta\", \"esto\", \"son\", \"fue\", \"han\", \"muy\", \"sin\", \"sobre\", \"tambien\", \"también\", \"me\", \"mi\", \"tu\", \"nos\", \"les\", \"si\", \"no\"]\n    sea salida = []\n    para palabra en lista_palabras {\n        sea es_vacia = falso\n        para vacia en vacias { si vacia == palabra { es_vacia = verdadero } }\n        si !es_vacia { agregar(salida, palabra) }\n    }\n    retorna salida\n}\n\nfuncion ngramas(lista_palabras, n) {\n    sea salida = []\n    si n <= 0 || n > largo(lista_palabras) { retorna salida }\n    para i en 0..largo(lista_palabras) - n + 1 {\n        sea grama = lista_palabras[i]\n        para j en 1..n { grama = grama + \" \" + lista_palabras[i + j] }\n        agregar(salida, grama)\n    }\n    retorna salida\n}\n\nfuncion contar_palabras(t) {\n    sea salida = {}\n    para palabra en palabras(t) {\n        sea visto = falso\n        para k en claves(salida) { si k == palabra { visto = verdadero } }\n        si !visto { salida[palabra] = 0 }\n        salida[palabra] = salida[palabra] + 1\n    }\n    retorna salida\n}\n\nsea words = palabras\nsea remove_stopwords = sin_vacias\nsea ngrams = ngramas\nsea count_words = contar_palabras\n" },
  { es: "frecuencias-palabras", en: "word-frequencies", alias: ["frecuencias_palabras","word_frequencies"],
    funciones: [["contar","count"],["mas_comunes","most_common"],["unicas","unique_words"]],
    fuente: "// brakvo:es\n// modulo: frecuencias-palabras | word-frequencies | funciones: contar=count,mas_comunes=most_common,unicas=unique_words\n// Frecuencias de palabras: conteo por palabra, las mas comunes como\n// lista de {palabra, veces} (empate alfabetico) y palabras unicas.\n\nfuncion contar(lista_palabras) {\n    sea salida = {}\n    para palabra en lista_palabras {\n        sea visto = falso\n        para k en claves(salida) { si k == palabra { visto = verdadero } }\n        si !visto { salida[palabra] = 0 }\n        salida[palabra] = salida[palabra] + 1\n    }\n    retorna salida\n}\n\nfuncion unicas(lista_palabras) {\n    sea salida = []\n    para palabra en lista_palabras {\n        sea visto = falso\n        para x en salida { si x == palabra { visto = verdadero } }\n        si !visto { agregar(salida, palabra) }\n    }\n    retorna salida\n}\n\nfuncion mas_comunes(lista_palabras, n) {\n    sea conteo = contar(lista_palabras)\n    sea entradas = []\n    para palabra en claves(conteo) {\n        agregar(entradas, {\"palabra\": palabra, \"veces\": conteo[palabra]})\n    }\n    para i en 0..largo(entradas) {\n        para j en 0..largo(entradas) - 1 - i {\n            sea a = entradas[j]\n            sea b = entradas[j + 1]\n            si a[\"veces\"] < b[\"veces\"] || (a[\"veces\"] == b[\"veces\"] && a[\"palabra\"] > b[\"palabra\"]) {\n                entradas[j] = b\n                entradas[j + 1] = a\n            }\n        }\n    }\n    sea tomar = minimo(n, largo(entradas))\n    si tomar < 0 { tomar = 0 }\n    retorna entradas[0..tomar]\n}\n\nsea count = contar\nsea most_common = mas_comunes\nsea unique_words = unicas\n" },
  { es: "sentimientos", en: "sentiment-basics", alias: ["sentiment_basics"],
    funciones: [["puntaje","score"],["etiqueta","label"],["es_positivo","is_positive"]],
    fuente: "// brakvo:es\n// modulo: sentimientos | sentiment-basics | funciones: puntaje=score,etiqueta=label,es_positivo=is_positive\n// Sentimiento lexico ES/EN: palabras positivas suman 1, negativas restan 1.\n\nfuncion _minusculas(t) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion _palabras(t) {\n    sea letras = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = []\n    sea actual = \"\"\n    sea s = _minusculas(t)\n    para i en 0..largo(s) {\n        sea es_letra = falso\n        para j en 0..26 { si letras[j] == s[i] { es_letra = verdadero } }\n        si es_letra { actual = actual + s[i] }\n        sino {\n            si largo(actual) > 0 { agregar(salida, actual); actual = \"\" }\n        }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _en(palabra, lista) {\n    para p en lista { si p == palabra { retorna verdadero } }\n    retorna falso\n}\n\nfuncion puntaje(entrada) {\n    sea positivas = [\"bueno\", \"buena\", \"excelente\", \"feliz\", \"amor\", \"gusta\",\n        \"genial\", \"perfecto\", \"perfecta\", \"gracias\", \"mejor\", \"encanta\",\n        \"good\", \"great\", \"excellent\", \"happy\", \"love\", \"awesome\", \"perfect\", \"best\", \"thanks\"]\n    sea negativas = [\"malo\", \"mala\", \"terrible\", \"odio\", \"triste\", \"horrible\",\n        \"peor\", \"error\", \"feo\", \"fea\", \"bad\", \"awful\", \"hate\", \"sad\", \"worst\", \"ugly\"]\n    sea total = 0\n    para palabra en _palabras(entrada) {\n        si _en(palabra, positivas) { total = total + 1 }\n        si _en(palabra, negativas) { total = total - 1 }\n    }\n    retorna total\n}\n\nfuncion etiqueta(entrada) {\n    sea p = puntaje(entrada)\n    si p > 0 { retorna \"positivo\" }\n    si p < 0 { retorna \"negativo\" }\n    retorna \"neutral\"\n}\n\nfuncion es_positivo(entrada) {\n    retorna puntaje(entrada) > 0\n}\n\nsea score = puntaje\nsea label = etiqueta\nsea is_positive = es_positivo\n" },
  { es: "resumen-texto", en: "text-summary", alias: ["resumen_texto","text_summary"],
    funciones: [["primeras_oraciones","first_sentences"],["recortar","truncate"],["oraciones","sentences"],["lectura_minutos","reading_minutes"]],
    fuente: "// brakvo:es\n// modulo: resumen-texto | text-summary | funciones: primeras_oraciones=first_sentences,recortar=truncate,oraciones=sentences,lectura_minutos=reading_minutes\n// Resumen de texto: primeras oraciones, recorte limpio y tiempo de lectura.\n\nfuncion _recortar_espacios(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \" \" || t[inicio] == \"\\n\" || t[inicio] == \"\\t\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \" \" || t[fin - 1] == \"\\n\" || t[fin - 1] == \"\\t\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion oraciones(entrada) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(entrada) {\n        sea c = entrada[i]\n        si c == \".\" || c == \"!\" || c == \"?\" {\n            sea limpia = _recortar_espacios(actual)\n            si largo(limpia) > 0 { agregar(salida, limpia) }\n            actual = \"\"\n        } sino { actual = actual + c }\n    }\n    sea resto = _recortar_espacios(actual)\n    si largo(resto) > 0 { agregar(salida, resto) }\n    retorna salida\n}\n\nfuncion primeras_oraciones(entrada, cantidad) {\n    sea lista = oraciones(entrada)\n    sea salida = \"\"\n    sea tomadas = 0\n    para o en lista {\n        si tomadas < cantidad {\n            si tomadas > 0 { salida = salida + \" \" }\n            salida = salida + o + \".\"\n            tomadas = tomadas + 1\n        }\n    }\n    retorna salida\n}\n\nfuncion recortar(entrada, maximo) {\n    si maximo <= 3 { retorna entrada[0..maximo] }\n    si largo(entrada) <= maximo { retorna entrada }\n    sea limite = maximo - 3\n    sea corte = limite\n    sea i = limite\n    mientras i > 0 {\n        si entrada[i] == \" \" { corte = i; i = 0 }\n        sino { i = i - 1 }\n    }\n    sea salida = \"\"\n    para j en 0..corte { salida = salida + entrada[j] }\n    retorna _recortar_espacios(salida) + \"...\"\n}\n\nfuncion lectura_minutos(entrada) {\n    sea palabras = 0\n    sea dentro = falso\n    para i en 0..largo(entrada) {\n        si entrada[i] == \" \" || entrada[i] == \"\\n\" || entrada[i] == \"\\t\" { dentro = falso }\n        sino {\n            si !dentro { palabras = palabras + 1; dentro = verdadero }\n        }\n    }\n    si palabras == 0 { retorna 0 }\n    sea minutos = entero((palabras + 199) / 200)\n    si minutos < 1 { retorna 1 }\n    retorna minutos\n}\n\nsea first_sentences = primeras_oraciones\nsea truncate = recortar\nsea sentences = oraciones\nsea reading_minutes = lectura_minutos\n" },
  { es: "extraccion-entidades", en: "entity-extraction", alias: ["extraccion_entidades","entity_extraction"],
    funciones: [["correos","emails"],["telefonos","phones"],["enlaces","links"],["numeros","numbers"],["menciones","mentions"]],
    fuente: "// brakvo:es\n// modulo: extraccion-entidades | entity-extraction | funciones: correos=emails,telefonos=phones,enlaces=links,numeros=numbers,menciones=mentions\n// Extraccion de entidades: correos, telefonos, enlaces, numeros y menciones.\n\nfuncion _es_digito(c) {\n    sea d = \"0123456789\"\n    para i en 0..10 { si d[i] == c { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _es_letra(c) {\n    sea letras = \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para i en 0..largo(letras) { si letras[i] == c { retorna verdadero } }\n    retorna falso\n}\n\nfuncion _tokens(entrada) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(entrada) {\n        sea c = entrada[i]\n        si c == \" \" || c == \"\\n\" || c == \"\\t\" || c == \",\" || c == \";\" {\n            si largo(actual) > 0 { agregar(salida, actual); actual = \"\" }\n        } sino { actual = actual + c }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _limpiar_bordes(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && (t[inicio] == \"(\" || t[inicio] == \"<\" || t[inicio] == \"\\\"\") { inicio = inicio + 1 }\n    mientras fin > inicio && (t[fin - 1] == \")\" || t[fin - 1] == \">\" || t[fin - 1] == \".\" || t[fin - 1] == \"\\\"\") { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _contiene(t, buscado) {\n    si largo(buscado) > largo(t) { retorna falso }\n    para i en 0..(largo(t) - largo(buscado) + 1) {\n        si t[i..(i + largo(buscado))] == buscado { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion correos(entrada) {\n    sea salida = []\n    para token en _tokens(entrada) {\n        sea t = _limpiar_bordes(token)\n        si _contiene(t, \"@\") && _contiene(t, \".\") { agregar(salida, t) }\n    }\n    retorna salida\n}\n\nfuncion enlaces(entrada) {\n    sea salida = []\n    para token en _tokens(entrada) {\n        sea t = _limpiar_bordes(token)\n        si _contiene(t, \"http://\") || _contiene(t, \"https://\") || _contiene(t, \"www.\") {\n            agregar(salida, t)\n        }\n    }\n    retorna salida\n}\n\nfuncion menciones(entrada) {\n    sea salida = []\n    para i en 0..largo(entrada) {\n        si entrada[i] == \"@\" && i + 1 < largo(entrada) && _es_letra(entrada[i + 1]) {\n            sea nombre = \"@\"\n            sea j = i + 1\n            mientras j < largo(entrada) && (_es_letra(entrada[j]) || _es_digito(entrada[j]) || entrada[j] == \"_\") {\n                nombre = nombre + entrada[j]\n                j = j + 1\n            }\n            si largo(nombre) > 1 { agregar(salida, nombre) }\n        }\n    }\n    retorna salida\n}\n\nfuncion numeros(entrada) {\n    sea salida = []\n    sea i = 0\n    mientras i < largo(entrada) {\n        si _es_digito(entrada[i]) {\n            sea actual = \"\"\n            sea puntos = 0\n            mientras i < largo(entrada) && (_es_digito(entrada[i]) || (entrada[i] == \".\" && puntos == 0 && i + 1 < largo(entrada) && _es_digito(entrada[i + 1]))) {\n                si entrada[i] == \".\" { puntos = puntos + 1 }\n                actual = actual + entrada[i]\n                i = i + 1\n            }\n            si puntos == 0 { agregar(salida, entero(actual)) }\n            sino {\n                sea valor = 0.0\n                sea divisor = 1.0\n                sea tras_punto = falso\n                para k en 0..largo(actual) {\n                    si actual[k] == \".\" { tras_punto = verdadero }\n                    sino {\n                        si tras_punto { divisor = divisor * 10 }\n                        valor = valor * 10 + entero(actual[k])\n                    }\n                }\n                agregar(salida, valor / divisor)\n            }\n        } sino { i = i + 1 }\n    }\n    retorna salida\n}\n\nfuncion telefonos(entrada) {\n    sea salida = []\n    sea i = 0\n    mientras i < largo(entrada) {\n        si _es_digito(entrada[i]) {\n            sea actual = \"\"\n            sea digitos = 0\n            mientras i < largo(entrada) && (_es_digito(entrada[i]) || entrada[i] == \"-\") {\n                si _es_digito(entrada[i]) { digitos = digitos + 1 }\n                actual = actual + entrada[i]\n                i = i + 1\n            }\n            mientras largo(actual) > 0 && actual[largo(actual) - 1] == \"-\" {\n                sea recorte = \"\"\n                para k en 0..(largo(actual) - 1) { recorte = recorte + actual[k] }\n                actual = recorte\n            }\n            si digitos >= 7 && digitos <= 15 { agregar(salida, actual) }\n        } sino { i = i + 1 }\n    }\n    retorna salida\n}\n\nsea emails = correos\nsea phones = telefonos\nsea links = enlaces\nsea numbers = numeros\nsea mentions = menciones\n" },
  { es: "tablas-extra", en: "table-tools", alias: ["tablas_extra","table_tools"],
    funciones: [["columna","column"],["suma_columna","column_sum"],["promedio_columna","column_average"],["ordenar_por","sort_by"],["filtrar","filter_rows"]],
    fuente: "// brakvo:es\n// modulo: tablas-extra | table-tools | funciones: columna=column,suma_columna=column_sum,promedio_columna=column_average,ordenar_por=sort_by,filtrar=filter_rows\n// Tablas como lista de mapas: columna, suma, promedio, orden y filtro.\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion columna(filas, nombre) {\n    sea salida = []\n    para fila en filas {\n        si _tiene(fila, nombre) { agregar(salida, fila[nombre]) }\n        sino { agregar(salida, nulo) }\n    }\n    retorna salida\n}\n\nfuncion suma_columna(filas, nombre) {\n    sea total = 0\n    para valor en columna(filas, nombre) {\n        si valor != nulo { total = total + valor }\n    }\n    retorna total\n}\n\nfuncion promedio_columna(filas, nombre) {\n    sea total = 0\n    sea cuenta = 0\n    para valor en columna(filas, nombre) {\n        si valor != nulo { total = total + valor; cuenta = cuenta + 1 }\n    }\n    si cuenta == 0 { retorna 0 }\n    retorna total / cuenta\n}\n\nfuncion ordenar_por(filas, nombre) {\n    sea salida = []\n    para fila en filas { agregar(salida, fila) }\n    si largo(salida) >= 2 {\n        para i en 0..largo(salida) {\n            para j en 0..(largo(salida) - 1) {\n                si salida[j][nombre] > salida[j + 1][nombre] {\n                    sea tmp = salida[j]\n                    salida[j] = salida[j + 1]\n                    salida[j + 1] = tmp\n                }\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion filtrar(filas, nombre, valor) {\n    sea salida = []\n    para fila en filas {\n        si _tiene(fila, nombre) && fila[nombre] == valor { agregar(salida, fila) }\n    }\n    retorna salida\n}\n\nsea column = columna\nsea column_sum = suma_columna\nsea column_average = promedio_columna\nsea sort_by = ordenar_por\nsea filter_rows = filtrar\n" },
  { es: "rutas-datos", en: "data-paths", alias: ["rutas_datos","data_paths"],
    funciones: [["obtener","get_path"],["poner","set_path"],["existe","has_path"],["aplanar","flatten"]],
    fuente: "// brakvo:es\n// modulo: rutas-datos | data-paths | funciones: obtener=get_path,poner=set_path,existe=has_path,aplanar=flatten\n// Rutas anidadas tipo \"a.b.0.c\": obtener, poner, existe y aplanar.\n\nfuncion _partes(ruta) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(ruta) {\n        si ruta[i] == \".\" {\n            si largo(actual) > 0 { agregar(salida, actual) }\n            actual = \"\"\n        } sino { actual = actual + ruta[i] }\n    }\n    si largo(actual) > 0 { agregar(salida, actual) }\n    retorna salida\n}\n\nfuncion _es_indice(parte) {\n    si largo(parte) == 0 { retorna falso }\n    sea d = \"0123456789\"\n    para i en 0..largo(parte) {\n        sea ok = falso\n        para j en 0..10 { si d[j] == parte[i] { ok = verdadero } }\n        si !ok { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion _tipo(v) {\n    si v == nulo || v == verdadero || v == falso { retorna \"otro\" }\n    si v == texto(v) { retorna \"texto\" }\n    si texto(v)[0] == \"[\" { retorna \"lista\" }\n    si texto(v)[0] == \"{\" { retorna \"mapa\" }\n    retorna \"otro\"\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion existe(datos, ruta) {\n    sea actual = datos\n    para parte en _partes(ruta) {\n        si _tipo(actual) == \"mapa\" {\n            si !_tiene(actual, parte) { retorna falso }\n            actual = actual[parte]\n        } sino {\n            si _tipo(actual) == \"lista\" && _es_indice(parte) {\n                sea idx = entero(parte)\n                si idx >= largo(actual) { retorna falso }\n                actual = actual[idx]\n            } sino { retorna falso }\n        }\n    }\n    retorna verdadero\n}\n\nfuncion obtener(datos, ruta, defecto) {\n    si !existe(datos, ruta) { retorna defecto }\n    sea actual = datos\n    para parte en _partes(ruta) {\n        si _tipo(actual) == \"lista\" { actual = actual[entero(parte)] }\n        sino { actual = actual[parte] }\n    }\n    retorna actual\n}\n\nfuncion _poner_en(actual, partes, i, valor) {\n    sea parte = partes[i]\n    sea ultimo = i == largo(partes) - 1\n    si _es_indice(parte) && _tipo(actual) == \"lista\" {\n        sea idx = entero(parte)\n        mientras largo(actual) <= idx { agregar(actual, nulo) }\n        si ultimo { actual[idx] = valor }\n        sino {\n            sea hijo = actual[idx]\n            si _tipo(hijo) != \"mapa\" && _tipo(hijo) != \"lista\" {\n                si _es_indice(partes[i + 1]) { hijo = [] }\n                sino { hijo = {} }\n            }\n            actual[idx] = _poner_en(hijo, partes, i + 1, valor)\n        }\n        retorna actual\n    }\n    si ultimo { actual[parte] = valor }\n    sino {\n        sea hijo = nulo\n        si _tiene(actual, parte) { hijo = actual[parte] }\n        si _tipo(hijo) != \"mapa\" && _tipo(hijo) != \"lista\" {\n            si _es_indice(partes[i + 1]) { hijo = [] }\n            sino { hijo = {} }\n        }\n        actual[parte] = _poner_en(hijo, partes, i + 1, valor)\n    }\n    retorna actual\n}\n\nfuncion poner(datos, ruta, valor) {\n    retorna _poner_en(datos, _partes(ruta), 0, valor)\n}\n\nfuncion _aplanar_en(datos, prefijo, salida) {\n    si _tipo(datos) == \"mapa\" {\n        para k en claves(datos) {\n            sea ruta = k\n            si largo(prefijo) > 0 { ruta = prefijo + \".\" + k }\n            _aplanar_en(datos[k], ruta, salida)\n        }\n    } sino {\n        si _tipo(datos) == \"lista\" {\n            para i en 0..largo(datos) {\n                sea ruta = texto(i)\n                si largo(prefijo) > 0 { ruta = prefijo + \".\" + texto(i) }\n                _aplanar_en(datos[i], ruta, salida)\n            }\n        } sino { salida[prefijo] = datos }\n    }\n    retorna salida\n}\n\nfuncion aplanar(datos) {\n    retorna _aplanar_en(datos, \"\", {})\n}\n\nsea get_path = obtener\nsea set_path = poner\nsea has_path = existe\nsea flatten = aplanar\n" },
  { es: "cifrado-simple", en: "simple-cipher", alias: ["cifrado_simple","simple_cipher"],
    funciones: [["cesar","caesar"],["des_cesar","decode_caesar"],["xor","xor"],["nota","note"]],
    fuente: "// brakvo:es\n// modulo: cifrado-simple | simple-cipher | funciones: cesar=caesar,des_cesar=decode_caesar,xor=xor,nota=note\n// Cifrado educativo Cesar y XOR. NO es seguro: no usar para secretos reales.\n\nfuncion _tabla() {\n    retorna \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n}\n\nfuncion _codigo(c) {\n    sea tabla = _tabla()\n    para i en 0..largo(tabla) { si tabla[i] == c { retorna i + 32 } }\n    retorna 63\n}\n\nfuncion _desplazar_letra(c, desplazamiento) {\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea d = desplazamiento % 26\n    si d < 0 { d = d + 26 }\n    para i en 0..26 {\n        si minus[i] == c { retorna minus[(i + d) % 26] }\n        si mayus[i] == c { retorna mayus[(i + d) % 26] }\n    }\n    retorna c\n}\n\nfuncion cesar(entrada, desplazamiento) {\n    sea salida = \"\"\n    para i en 0..largo(entrada) { salida = salida + _desplazar_letra(entrada[i], desplazamiento) }\n    retorna salida\n}\n\nfuncion des_cesar(entrada, desplazamiento) {\n    retorna cesar(entrada, 0 - desplazamiento)\n}\n\nfuncion xor(entrada, clave) {\n    sea salida = []\n    si largo(clave) == 0 { retorna salida }\n    para i en 0..largo(entrada) {\n        sea a = _codigo(entrada[i])\n        sea b = _codigo(clave[i % largo(clave)])\n        sea resultado = 0\n        sea bit = 1\n        para j en 0..8 {\n            sea ba = entero(a / bit) % 2\n            sea bb = entero(b / bit) % 2\n            si ba != bb { resultado = resultado + bit }\n            bit = bit * 2\n        }\n        agregar(salida, resultado)\n    }\n    retorna salida\n}\n\nfuncion nota() {\n    retorna \"Cesar y XOR son educativos, no seguros para secretos reales.\"\n}\n\nsea caesar = cesar\nsea decode_caesar = des_cesar\nsea xor = xor\nsea note = nota\n" },
  { es: "sumas-verificacion", en: "checksums", alias: ["sumas_verificacion"],
    funciones: [["suma_bytes","byte_sum"],["luhn","luhn_check_digit"],["luhn_valido","luhn_valid"],["mod11","mod11"]],
    fuente: "// brakvo:es\n// modulo: sumas-verificacion | checksums | funciones: suma_bytes=byte_sum,luhn=luhn_check_digit,luhn_valido=luhn_valid,mod11=mod11\n// Sumas de verificacion: bytes modulo 256, digito Luhn y modulo 11 ponderado.\n\nfuncion _tabla() {\n    retorna \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n}\n\nfuncion _codigo(c) {\n    sea tabla = _tabla()\n    para i en 0..largo(tabla) { si tabla[i] == c { retorna i + 32 } }\n    retorna 63\n}\n\nfuncion _digitos(entrada) {\n    sea salida = []\n    sea s = texto(entrada)\n    para i en 0..largo(s) {\n        sea d = \"0123456789\"\n        para j en 0..10 { si d[j] == s[i] { agregar(salida, j) } }\n    }\n    retorna salida\n}\n\nfuncion suma_bytes(entrada) {\n    sea total = 0\n    si entrada == texto(entrada) {\n        para i en 0..largo(entrada) { total = total + _codigo(entrada[i]) }\n    } sino {\n        para b en entrada { total = total + b }\n    }\n    retorna total % 256\n}\n\nfuncion luhn(entrada) {\n    sea digitos = _digitos(entrada)\n    sea suma = 0\n    sea doblar = verdadero\n    sea i = largo(digitos) - 1\n    mientras i >= 0 {\n        sea d = digitos[i]\n        si doblar {\n            d = d * 2\n            si d > 9 { d = d - 9 }\n        }\n        suma = suma + d\n        doblar = !doblar\n        i = i - 1\n    }\n    retorna (10 - (suma % 10)) % 10\n}\n\nfuncion luhn_valido(entrada) {\n    sea digitos = _digitos(entrada)\n    si largo(digitos) < 2 { retorna falso }\n    sea sin_ultimo = \"\"\n    para i en 0..(largo(digitos) - 1) { sin_ultimo = sin_ultimo + texto(digitos[i]) }\n    retorna luhn(sin_ultimo) == digitos[largo(digitos) - 1]\n}\n\nfuncion mod11(entrada) {\n    sea digitos = _digitos(entrada)\n    sea suma = 0\n    para i en 0..largo(digitos) { suma = suma + digitos[i] * (i + 2) }\n    retorna suma % 11\n}\n\nsea byte_sum = suma_bytes\nsea luhn_check_digit = luhn\nsea luhn_valid = luhn_valido\nsea mod11 = mod11\n" },
  { es: "codigos-barras", en: "barcodes", alias: ["codigos_barras"],
    funciones: [["ean13_digito","ean13_check_digit"],["ean13_completo","ean13_complete"],["ean13_valido","ean13_valid"],["upc_valido","upc_valid"]],
    fuente: "// brakvo:es\n// modulo: codigos-barras | barcodes | funciones: ean13_digito=ean13_check_digit,ean13_completo=ean13_complete,ean13_valido=ean13_valid,upc_valido=upc_valid\n// Codigos de barras EAN-13 y UPC-A: digito de control y validez.\n\nfuncion _digitos(entrada) {\n    sea salida = []\n    sea s = texto(entrada)\n    sea d = \"0123456789\"\n    para i en 0..largo(s) {\n        para j en 0..10 { si d[j] == s[i] { agregar(salida, j) } }\n    }\n    retorna salida\n}\n\nfuncion _solo_digitos(entrada, cantidad) {\n    sea s = texto(entrada)\n    si largo(s) != cantidad { retorna falso }\n    retorna largo(_digitos(s)) == cantidad\n}\n\nfuncion ean13_digito(entrada) {\n    sea digitos = _digitos(entrada)\n    sea suma = 0\n    para i en 0..largo(digitos) {\n        si i % 2 == 0 { suma = suma + digitos[i] }\n        sino { suma = suma + digitos[i] * 3 }\n    }\n    retorna (10 - (suma % 10)) % 10\n}\n\nfuncion ean13_completo(entrada) {\n    sea s = texto(entrada)\n    si !_solo_digitos(s, 12) { retorna nulo }\n    retorna s + texto(ean13_digito(s))\n}\n\nfuncion ean13_valido(entrada) {\n    sea s = texto(entrada)\n    si !_solo_digitos(s, 13) { retorna falso }\n    sea base = s[0..12]\n    retorna ean13_digito(base) == entero(s[12])\n}\n\nfuncion upc_valido(entrada) {\n    sea s = texto(entrada)\n    si !_solo_digitos(s, 12) { retorna falso }\n    sea digitos = _digitos(s)\n    sea suma = 0\n    para i en 0..11 {\n        si i % 2 == 0 { suma = suma + digitos[i] * 3 }\n        sino { suma = suma + digitos[i] }\n    }\n    sea control = (10 - (suma % 10)) % 10\n    retorna control == digitos[11]\n}\n\nsea ean13_check_digit = ean13_digito\nsea ean13_complete = ean13_completo\nsea ean13_valid = ean13_valido\nsea upc_valid = upc_valido\n" },
  { es: "cookies", en: "web-cookies", alias: ["web_cookies"],
    funciones: [["crear","create"],["leer","parse"],["obtener","get"],["borrar","remove"],["es_valida","is_valid"]],
    fuente: "// brakvo:es\n// modulo: cookies | web-cookies | funciones: crear=create,leer=parse,obtener=get,borrar=remove,es_valida=is_valid\n// Cookies web: crear con Max-Age y SameSite, leer, obtener y borrar.\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && t[inicio] == \" \" { inicio = inicio + 1 }\n    mientras fin > inicio && t[fin - 1] == \" \" { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion _tiene_caracter(t, buscados) {\n    para i en 0..largo(t) {\n        para j en 0..largo(buscados) { si t[i] == buscados[j] { retorna verdadero } }\n    }\n    retorna falso\n}\n\nfuncion es_valida(nombre, valor) {\n    si largo(nombre) == 0 { retorna falso }\n    si _tiene_caracter(nombre, \" =;,\\t\\n\") { retorna falso }\n    si _tiene_caracter(texto(valor), \";\\n\") { retorna falso }\n    retorna verdadero\n}\n\nfuncion crear(nombre, valor, dias) {\n    sea salida = nombre + \"=\" + texto(valor)\n    si dias > 0 { salida = salida + \"; Max-Age=\" + texto(entero(dias * 86400)) }\n    retorna salida + \"; Path=/; SameSite=Lax\"\n}\n\nfuncion leer(entrada) {\n    sea salida = {}\n    sea partes = []\n    sea actual = \"\"\n    para i en 0..largo(entrada) {\n        si entrada[i] == \";\" { agregar(partes, actual); actual = \"\" }\n        sino { actual = actual + entrada[i] }\n    }\n    si largo(actual) > 0 { agregar(partes, actual) }\n    para parte en partes {\n        sea limpia = _recortar(parte)\n        sea pos = 0 - 1\n        para i en 0..largo(limpia) { si limpia[i] == \"=\" && pos < 0 { pos = i } }\n        si pos > 0 {\n            salida[_recortar(limpia[0..pos])] = _recortar(limpia[(pos + 1)..largo(limpia)])\n        }\n    }\n    retorna salida\n}\n\nfuncion obtener(entrada, nombre) {\n    sea mapa = leer(entrada)\n    para k en claves(mapa) { si k == nombre { retorna mapa[k] } }\n    retorna nulo\n}\n\nfuncion borrar(nombre) {\n    retorna nombre + \"=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT\"\n}\n\nsea create = crear\nsea parse = leer\nsea get = obtener\nsea remove = borrar\nsea is_valid = es_valida\n" },
  { es: "sesiones", en: "sessions", alias: [],
    funciones: [["crear","create"],["vigente","is_active"],["restante_ms","remaining_ms"],["renovar","renew"],["vencidas","expired_list"]],
    fuente: "// brakvo:es\n// modulo: sesiones | sessions | funciones: crear=create,vigente=is_active,restante_ms=remaining_ms,renovar=renew,vencidas=expired_list\n// Sesiones con expiracion en milisegundos: crear, vigente, renovar, vencidas.\n\nfuncion crear(id, ahora_ms, duracion_ms) {\n    retorna {\"id\": id, \"creada_ms\": ahora_ms, \"expira_ms\": ahora_ms + duracion_ms}\n}\n\nfuncion vigente(sesion, ahora_ms) {\n    retorna ahora_ms < sesion[\"expira_ms\"]\n}\n\nfuncion restante_ms(sesion, ahora_ms) {\n    sea resta = sesion[\"expira_ms\"] - ahora_ms\n    si resta < 0 { retorna 0 }\n    retorna resta\n}\n\nfuncion renovar(sesion, ahora_ms, duracion_ms) {\n    retorna {\"id\": sesion[\"id\"], \"creada_ms\": sesion[\"creada_ms\"],\n        \"expira_ms\": ahora_ms + duracion_ms}\n}\n\nfuncion vencidas(lista, ahora_ms) {\n    sea salida = []\n    para sesion en lista {\n        si !vigente(sesion, ahora_ms) { agregar(salida, sesion[\"id\"]) }\n    }\n    retorna salida\n}\n\nsea create = crear\nsea is_active = vigente\nsea remaining_ms = restante_ms\nsea renew = renovar\nsea expired_list = vencidas\n" },
  { es: "encabezados", en: "headers", alias: [],
    funciones: [["crear","create"],["obtener","get"],["tipo_contenido","content_type"],["cache_control","cache_control"],["acepta","accepts"]],
    fuente: "// brakvo:es\n// modulo: encabezados | headers | funciones: crear=create,obtener=get,tipo_contenido=content_type,cache_control=cache_control,acepta=accepts\n// Encabezados HTTP: nombres normalizados, tipos de contenido y cache.\n\nfuncion _minusculas(t) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion _titulo(t) {\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    sea subir = verdadero\n    para i en 0..largo(_minusculas(t)) {\n        sea c = _minusculas(t)[i]\n        si subir {\n            para j en 0..26 { si minus[j] == c { c = mayus[j] } }\n            subir = falso\n        }\n        si c == \"-\" { subir = verdadero }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion crear(mapa) {\n    sea salida = {}\n    para k en claves(mapa) { salida[_titulo(k)] = mapa[k] }\n    retorna salida\n}\n\nfuncion obtener(mapa, nombre) {\n    sea buscado = _minusculas(nombre)\n    para k en claves(mapa) {\n        si _minusculas(k) == buscado { retorna mapa[k] }\n    }\n    retorna nulo\n}\n\nfuncion tipo_contenido(nombre) {\n    sea s = _minusculas(texto(nombre))\n    sea ext = s\n    sea pos = 0 - 1\n    para i en 0..largo(s) { si s[i] == \".\" { pos = i } }\n    si pos >= 0 { ext = s[(pos + 1)..largo(s)] }\n    si ext == \"html\" { retorna \"text/html; charset=utf-8\" }\n    si ext == \"css\" { retorna \"text/css; charset=utf-8\" }\n    si ext == \"js\" { retorna \"text/javascript; charset=utf-8\" }\n    si ext == \"json\" { retorna \"application/json\" }\n    si ext == \"png\" { retorna \"image/png\" }\n    si ext == \"jpg\" || ext == \"jpeg\" { retorna \"image/jpeg\" }\n    si ext == \"svg\" { retorna \"image/svg+xml\" }\n    si ext == \"pdf\" { retorna \"application/pdf\" }\n    si ext == \"txt\" { retorna \"text/plain; charset=utf-8\" }\n    si ext == \"mp3\" { retorna \"audio/mpeg\" }\n    si ext == \"mp4\" { retorna \"video/mp4\" }\n    retorna \"application/octet-stream\"\n}\n\nfuncion cache_control(segundos, es_publico) {\n    si segundos <= 0 { retorna \"no-store\" }\n    si es_publico { retorna \"public, max-age=\" + texto(entero(segundos)) }\n    retorna \"private, max-age=\" + texto(entero(segundos))\n}\n\nfuncion _contiene(t, buscado) {\n    si largo(buscado) > largo(t) { retorna falso }\n    para i en 0..(largo(t) - largo(buscado) + 1) {\n        si t[i..(i + largo(buscado))] == buscado { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion acepta(mapa, tipo) {\n    sea accept = obtener(mapa, \"accept\")\n    si accept == nulo { retorna verdadero }\n    sea s = _minusculas(texto(accept))\n    retorna _contiene(s, _minusculas(tipo)) || _contiene(s, \"*/*\")\n}\n\nsea create = crear\nsea get = obtener\nsea content_type = tipo_contenido\nsea cache_control = cache_control\nsea accepts = acepta\n" },
  { es: "cors", en: "cors-tools", alias: ["cors_tools"],
    funciones: [["origen_permitido","origin_allowed"],["encabezados","headers"],["metodo_permitido","method_allowed"],["es_prevuelo","is_preflight"]],
    fuente: "// brakvo:es\n// modulo: cors | cors-tools | funciones: origen_permitido=origin_allowed,encabezados=headers,metodo_permitido=method_allowed,es_prevuelo=is_preflight\n// CORS: origenes permitidos, encabezados de respuesta y prevuelo (preflight).\n\nfuncion _mayusculas(t) {\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si minus[j] == c { c = mayus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion origen_permitido(origen, permitidos) {\n    para p en permitidos {\n        si p == \"*\" || p == origen { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion encabezados(origen, permitidos) {\n    si !origen_permitido(origen, permitidos) { retorna {} }\n    sea valor = origen\n    para p en permitidos { si p == \"*\" { valor = \"*\" } }\n    retorna {\"Access-Control-Allow-Origin\": valor,\n        \"Access-Control-Allow-Methods\": \"GET, POST, PUT, DELETE, OPTIONS\",\n        \"Access-Control-Allow-Headers\": \"Content-Type, Authorization\",\n        \"Vary\": \"Origin\"}\n}\n\nfuncion metodo_permitido(metodo, permitidos) {\n    sea buscado = _mayusculas(metodo)\n    para p en permitidos {\n        si _mayusculas(p) == buscado { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion es_prevuelo(metodo, mapa) {\n    si _mayusculas(metodo) != \"OPTIONS\" { retorna falso }\n    para k en claves(mapa) {\n        sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n        sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n        sea nombre = \"\"\n        para i en 0..largo(k) {\n            sea c = k[i]\n            para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n            nombre = nombre + c\n        }\n        si nombre == \"access-control-request-method\" { retorna verdadero }\n    }\n    retorna falso\n}\n\nsea origin_allowed = origen_permitido\nsea headers = encabezados\nsea method_allowed = metodo_permitido\nsea is_preflight = es_prevuelo\n" },
  { es: "seguridad-web", en: "web-security", alias: ["seguridad_web","web_security"],
    funciones: [["escapar_html","escape_html"],["escapar_atributo","escape_attr"],["csp","csp_policy"],["encabezados_seguros","security_headers"],["es_url_segura","is_safe_url"]],
    fuente: "// brakvo:es\n// modulo: seguridad-web | web-security | funciones: escapar_html=escape_html,escapar_atributo=escape_attr,csp=csp_policy,encabezados_seguros=security_headers,es_url_segura=is_safe_url\n// Seguridad web: escape HTML, CSP, encabezados seguros y URLs seguras.\n\nfuncion escapar_html(entrada) {\n    sea salida = \"\"\n    para i en 0..largo(entrada) {\n        sea c = entrada[i]\n        si c == \"&\" { salida = salida + \"&amp;\" }\n        sino {\n            si c == \"<\" { salida = salida + \"&lt;\" }\n            sino {\n                si c == \">\" { salida = salida + \"&gt;\" }\n                sino { salida = salida + c }\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion escapar_atributo(entrada) {\n    sea salida = \"\"\n    para i en 0..largo(entrada) {\n        sea c = entrada[i]\n        si c == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino {\n            si c == \"'\" { salida = salida + \"&#39;\" }\n            sino { salida = salida + escapar_html(c) }\n        }\n    }\n    retorna salida\n}\n\nfuncion csp(fuentes_scripts) {\n    sea scripts = \"'self'\"\n    para fuente en fuentes_scripts { scripts = scripts + \" \" + fuente }\n    retorna \"default-src 'self'; script-src \" + scripts +\n        \"; object-src 'none'; base-uri 'self'; frame-ancestors 'self'\"\n}\n\nfuncion encabezados_seguros() {\n    retorna {\"X-Content-Type-Options\": \"nosniff\",\n        \"X-Frame-Options\": \"SAMEORIGIN\",\n        \"Referrer-Policy\": \"strict-origin-when-cross-origin\",\n        \"Content-Security-Policy\": csp([])}\n}\n\nfuncion _empieza(t, prefijo) {\n    si largo(t) < largo(prefijo) { retorna falso }\n    retorna t[0..largo(prefijo)] == prefijo\n}\n\nfuncion _minusculas(t) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion es_url_segura(url) {\n    sea s = _minusculas(texto(url))\n    para i en 0..largo(s) {\n        si s[i] == \" \" || s[i] == \"\\\"\" || s[i] == \"<\" { retorna falso }\n    }\n    si _empieza(s, \"https://\") && largo(s) > 8 { retorna verdadero }\n    si _empieza(s, \"/\") && !_empieza(s, \"//\") { retorna verdadero }\n    retorna falso\n}\n\nsea escape_html = escapar_html\nsea escape_attr = escapar_atributo\nsea csp_policy = csp\nsea security_headers = encabezados_seguros\nsea is_safe_url = es_url_segura\n" },
  { es: "contrasenas-web", en: "web-passwords", alias: ["contrasenas_web","web_passwords"],
    funciones: [["fortaleza","strength"],["nivel","level"],["cumple","meets_policy"],["sugerencias","suggestions"],["entropia_bits","entropy_bits"]],
    fuente: "// brakvo:es\n// modulo: contrasenas-web | web-passwords | funciones: fortaleza=strength,nivel=level,cumple=meets_policy,sugerencias=suggestions,entropia_bits=entropy_bits\n// Contrasenas web: fortaleza 0..4, nivel, politica, sugerencias y entropia.\n\nfuncion _tiene(clave, conjunto) {\n    para i en 0..largo(clave) {\n        para j en 0..largo(conjunto) {\n            si clave[i] == conjunto[j] { retorna verdadero }\n        }\n    }\n    retorna falso\n}\n\nfuncion _clases(clave) {\n    sea total = 0\n    si _tiene(clave, \"abcdefghijklmnopqrstuvwxyz\") { total = total + 1 }\n    si _tiene(clave, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\") { total = total + 1 }\n    si _tiene(clave, \"0123456789\") { total = total + 1 }\n    si _tiene(clave, \"!@#$%&*?._-\") { total = total + 1 }\n    retorna total\n}\n\nfuncion fortaleza(clave) {\n    sea puntos = 0\n    si largo(clave) >= 8 { puntos = puntos + 1 }\n    si largo(clave) >= 12 { puntos = puntos + 1 }\n    si _clases(clave) >= 3 { puntos = puntos + 1 }\n    si _clases(clave) == 4 && largo(clave) >= 10 { puntos = puntos + 1 }\n    retorna puntos\n}\n\nfuncion nivel(clave) {\n    sea f = fortaleza(clave)\n    si f <= 1 { retorna \"debil\" }\n    si f == 2 { retorna \"media\" }\n    si f == 3 { retorna \"fuerte\" }\n    retorna \"muy fuerte\"\n}\n\nfuncion cumple(clave, minimo_largo) {\n    retorna largo(clave) >= minimo_largo && _clases(clave) >= 3\n}\n\nfuncion sugerencias(clave) {\n    sea salida = []\n    si largo(clave) < 12 { agregar(salida, \"Usa al menos 12 caracteres\") }\n    si !_tiene(clave, \"abcdefghijklmnopqrstuvwxyz\") { agregar(salida, \"Agrega minusculas\") }\n    si !_tiene(clave, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\") { agregar(salida, \"Agrega mayusculas\") }\n    si !_tiene(clave, \"0123456789\") { agregar(salida, \"Agrega numeros\") }\n    si !_tiene(clave, \"!@#$%&*?._-\") { agregar(salida, \"Agrega simbolos\") }\n    retorna salida\n}\n\nfuncion _log2(numero) {\n    sea resultado = 0\n    sea valor = numero\n    mientras valor >= 2 {\n        valor = valor / 2\n        resultado = resultado + 1\n    }\n    sea fraccion = 0.5\n    para i en 0..12 {\n        valor = valor * valor\n        si valor >= 2 {\n            valor = valor / 2\n            resultado = resultado + fraccion\n        }\n        fraccion = fraccion / 2\n    }\n    retorna resultado\n}\n\nfuncion entropia_bits(clave) {\n    sea conjunto = 0\n    si _tiene(clave, \"abcdefghijklmnopqrstuvwxyz\") { conjunto = conjunto + 26 }\n    si _tiene(clave, \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\") { conjunto = conjunto + 26 }\n    si _tiene(clave, \"0123456789\") { conjunto = conjunto + 10 }\n    si _tiene(clave, \"!@#$%&*?._-\") { conjunto = conjunto + 11 }\n    si conjunto == 0 { retorna 0 }\n    sea bits = largo(clave) * _log2(conjunto)\n    retorna entero(bits * 10 + 0.5) / 10\n}\n\nsea strength = fortaleza\nsea level = nivel\nsea meets_policy = cumple\nsea suggestions = sugerencias\nsea entropy_bits = entropia_bits\n" },
  { es: "tokens", en: "web-tokens", alias: ["web_tokens"],
    funciones: [["generar","generate"],["es_valido","is_valid"],["enmascarar","mask"],["comparar_seguro","safe_compare"]],
    fuente: "// brakvo:es\n// modulo: tokens | web-tokens | funciones: generar=generate,es_valido=is_valid,enmascarar=mask,comparar_seguro=safe_compare\n// Tokens web desde semilla (deterministas): generar, validar, enmascarar\n// y comparar sin salir temprano. Para produccion usa una semilla secreta.\n\nfuncion _siguiente(estado) {\n    sea s = estado % 2147483647\n    si s <= 0 { s = s + 2147483646 }\n    retorna (s * 48271) % 2147483647\n}\n\nfuncion generar(semilla, largo_token) {\n    sea alfabeto = \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_\"\n    sea estado = semilla\n    sea salida = \"\"\n    para i en 0..largo_token {\n        estado = _siguiente(estado)\n        salida = salida + alfabeto[estado % largo(alfabeto)]\n    }\n    retorna salida\n}\n\nfuncion es_valido(token) {\n    si largo(token) < 16 { retorna falso }\n    sea alfabeto = \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_\"\n    para i en 0..largo(token) {\n        sea ok = falso\n        para j en 0..largo(alfabeto) { si alfabeto[j] == token[i] { ok = verdadero } }\n        si !ok { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion enmascarar(token) {\n    si largo(token) <= 8 { retorna \"****\" }\n    retorna token[0..4] + \"...\" + token[(largo(token) - 4)..largo(token)]\n}\n\nfuncion _tabla() {\n    retorna \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n}\n\nfuncion _codigo(c) {\n    sea tabla = _tabla()\n    para i en 0..largo(tabla) { si tabla[i] == c { retorna i + 32 } }\n    retorna 63\n}\n\nfuncion comparar_seguro(a, b) {\n    sea diferencia = largo(a) - largo(b)\n    si diferencia < 0 { diferencia = 0 - diferencia }\n    sea limite = largo(a)\n    si largo(b) > limite { limite = largo(b) }\n    para i en 0..limite {\n        sea ca = 0\n        sea cb = 0\n        si i < largo(a) { ca = _codigo(a[i]) }\n        si i < largo(b) { cb = _codigo(b[i]) }\n        sea xor_bits = 0\n        sea bit = 1\n        para j en 0..8 {\n            si entero(ca / bit) % 2 != entero(cb / bit) % 2 { xor_bits = xor_bits + bit }\n            bit = bit * 2\n        }\n        diferencia = diferencia + xor_bits\n    }\n    retorna diferencia == 0\n}\n\nsea generate = generar\nsea is_valid = es_valido\nsea mask = enmascarar\nsea safe_compare = comparar_seguro\n" },
  { es: "jwt-util", en: "jwt-tools", alias: ["jwt_util","jwt_tools"],
    funciones: [["decodificar","decode"],["encabezado","header"],["expirado","is_expired"],["restante_seg","remaining_seconds"],["emisor","issuer"]],
    fuente: "// brakvo:es\n// modulo: jwt-util | jwt-tools | funciones: decodificar=decode,encabezado=header,expirado=is_expired,restante_seg=remaining_seconds,emisor=issuer\n// Leer un JWT (encabezado y carga plana) SIN verificar la firma.\n// Nunca confies en estos datos sin verificar la firma en el servidor.\n\nfuncion _partes(token) {\n    sea salida = []\n    sea actual = \"\"\n    para i en 0..largo(token) {\n        si token[i] == \".\" { agregar(salida, actual); actual = \"\" }\n        sino { actual = actual + token[i] }\n    }\n    agregar(salida, actual)\n    retorna salida\n}\n\nfuncion _valor_b64(c) {\n    sea alfabeto = \"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_\"\n    para i en 0..largo(alfabeto) { si alfabeto[i] == c { retorna i } }\n    retorna 0\n}\n\nfuncion _caracter(codigo) {\n    sea tabla = \" !\\\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\"\n    si codigo < 32 || codigo > 126 { retorna \"?\" }\n    retorna tabla[codigo - 32]\n}\n\nfuncion _desde_b64url(entrada) {\n    sea salida = \"\"\n    sea acumulador = 0\n    sea bits = 0\n    para i en 0..largo(entrada) {\n        si entrada[i] != \"=\" {\n            acumulador = acumulador * 64 + _valor_b64(entrada[i])\n            bits = bits + 6\n            si bits >= 8 {\n                bits = bits - 8\n                sea divisor = 1\n                para j en 0..bits { divisor = divisor * 2 }\n                salida = salida + _caracter(entero(acumulador / divisor) % 256)\n                acumulador = acumulador % divisor\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion _saltar_espacios(t, i) {\n    mientras i < largo(t) && (t[i] == \" \" || t[i] == \"\\n\" || t[i] == \"\\t\") { i = i + 1 }\n    retorna i\n}\n\nfuncion _leer_texto_json(t, i) {\n    sea salida = \"\"\n    sea j = i + 1\n    mientras j < largo(t) && t[j] != \"\\\"\" {\n        si t[j] == \"\\\\\" && j + 1 < largo(t) { j = j + 1 }\n        salida = salida + t[j]\n        j = j + 1\n    }\n    retorna [salida, j + 1]\n}\n\nfuncion _leer_valor_json(t, i) {\n    sea j = _saltar_espacios(t, i)\n    si j < largo(t) && t[j] == \"\\\"\" { retorna _leer_texto_json(t, j) }\n    sea crudo = \"\"\n    mientras j < largo(t) && t[j] != \",\" && t[j] != \"}\" {\n        crudo = crudo + t[j]\n        j = j + 1\n    }\n    sea limpio = \"\"\n    para k en 0..largo(crudo) { si crudo[k] != \" \" { limpio = limpio + crudo[k] } }\n    si limpio == \"true\" { retorna [verdadero, j] }\n    si limpio == \"false\" { retorna [falso, j] }\n    si limpio == \"null\" { retorna [nulo, j] }\n    retorna [entero(limpio), j]\n}\n\nfuncion _objeto_plano(json) {\n    sea salida = {}\n    sea i = _saltar_espacios(json, 0)\n    si i >= largo(json) || json[i] != \"{\" { retorna salida }\n    i = i + 1\n    mientras i < largo(json) {\n        i = _saltar_espacios(json, i)\n        si i < largo(json) && json[i] == \"}\" { retorna salida }\n        si i < largo(json) && json[i] == \"\\\"\" {\n            sea clave = _leer_texto_json(json, i)\n            i = _saltar_espacios(json, clave[1])\n            si i < largo(json) && json[i] == \":\" { i = i + 1 }\n            sea valor = _leer_valor_json(json, i)\n            salida[clave[0]] = valor[0]\n            i = _saltar_espacios(json, valor[1])\n            si i < largo(json) && json[i] == \",\" { i = i + 1 }\n        } sino { retorna salida }\n    }\n    retorna salida\n}\n\nfuncion decodificar(token) {\n    sea partes = _partes(token)\n    si largo(partes) != 3 { retorna nulo }\n    retorna {\"encabezado\": _objeto_plano(_desde_b64url(partes[0])),\n        \"carga\": _objeto_plano(_desde_b64url(partes[1])),\n        \"firma\": partes[2]}\n}\n\nfuncion encabezado(token) {\n    sea datos = decodificar(token)\n    si datos == nulo { retorna nulo }\n    retorna datos[\"encabezado\"]\n}\n\nfuncion _carga(token) {\n    sea datos = decodificar(token)\n    si datos == nulo { retorna {} }\n    retorna datos[\"carga\"]\n}\n\nfuncion expirado(token, ahora_seg) {\n    sea carga = _carga(token)\n    para k en claves(carga) {\n        si k == \"exp\" { retorna ahora_seg >= carga[k] }\n    }\n    retorna verdadero\n}\n\nfuncion restante_seg(token, ahora_seg) {\n    sea carga = _carga(token)\n    para k en claves(carga) {\n        si k == \"exp\" {\n            sea resta = carga[k] - ahora_seg\n            si resta < 0 { retorna 0 }\n            retorna resta\n        }\n    }\n    retorna 0\n}\n\nfuncion emisor(token) {\n    sea carga = _carga(token)\n    para k en claves(carga) {\n        si k == \"iss\" { retorna carga[k] }\n    }\n    retorna nulo\n}\n\nsea decode = decodificar\nsea header = encabezado\nsea is_expired = expirado\nsea remaining_seconds = restante_seg\nsea issuer = emisor\n" },
  { es: "subida-archivos", en: "file-uploads", alias: ["subida_archivos","file_uploads"],
    funciones: [["extension","extension"],["tipo_permitido","type_allowed"],["tamano_valido","size_ok"],["nombre_seguro","safe_name"],["es_imagen","is_image"]],
    fuente: "// brakvo:es\n// modulo: subida-archivos | file-uploads | funciones: extension=extension,tipo_permitido=type_allowed,tamano_valido=size_ok,nombre_seguro=safe_name,es_imagen=is_image\n// Subida de archivos: extension, tipo permitido, tamano y nombre seguro.\n\nfuncion _minusculas(t) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion extension(nombre) {\n    sea s = _minusculas(texto(nombre))\n    sea pos = 0 - 1\n    para i en 0..largo(s) { si s[i] == \".\" { pos = i } }\n    si pos <= 0 || pos == largo(s) - 1 { retorna \"\" }\n    retorna s[(pos + 1)..largo(s)]\n}\n\nfuncion tipo_permitido(nombre, permitidas) {\n    sea ext = extension(nombre)\n    para p en permitidas {\n        sea limpia = _minusculas(texto(p))\n        si largo(limpia) > 0 && limpia[0] == \".\" { limpia = limpia[1..largo(limpia)] }\n        si limpia == ext && largo(ext) > 0 { retorna verdadero }\n    }\n    retorna falso\n}\n\nfuncion tamano_valido(bytes, maximo) {\n    retorna bytes > 0 && bytes <= maximo\n}\n\nfuncion nombre_seguro(nombre) {\n    sea s = _minusculas(texto(nombre))\n    sea permitidos = \"abcdefghijklmnopqrstuvwxyz0123456789-_. \"\n    sea salida = \"\"\n    para i en 0..largo(s) {\n        sea c = s[i]\n        sea ok = falso\n        para j en 0..largo(permitidos) { si permitidos[j] == c { ok = verdadero } }\n        si c == \" \" || c == \"/\" { c = \"-\"; ok = verdadero }\n        si ok { salida = salida + c }\n    }\n    mientras largo(salida) > 0 && (salida[0] == \".\" || salida[0] == \"-\") {\n        salida = salida[1..largo(salida)]\n    }\n    si largo(salida) == 0 { retorna \"archivo\" }\n    retorna salida\n}\n\nfuncion es_imagen(nombre) {\n    retorna tipo_permitido(nombre, [\"jpg\", \"jpeg\", \"png\", \"gif\", \"webp\", \"svg\"])\n}\n\nsea extension = extension\nsea type_allowed = tipo_permitido\nsea size_ok = tamano_valido\nsea safe_name = nombre_seguro\nsea is_image = es_imagen\n" },
  { es: "imagenes-web", en: "web-images", alias: ["imagenes_web","web_images"],
    funciones: [["relacion_aspecto","aspect_ratio"],["srcset","srcset"],["tamano_ajustado","fit_size"],["texto_alternativo","alt_text"],["carga_diferida","lazy_attrs"]],
    fuente: "// brakvo:es\n// modulo: imagenes-web | web-images | funciones: relacion_aspecto=aspect_ratio,srcset=srcset,tamano_ajustado=fit_size,texto_alternativo=alt_text,carga_diferida=lazy_attrs\n// Imagenes web: proporcion, srcset, ajuste a caja, alt y carga diferida.\n\nfuncion _mcd(a, b) {\n    sea x = a\n    sea yy = b\n    mientras yy != 0 {\n        sea resto = x % yy\n        x = yy\n        yy = resto\n    }\n    retorna x\n}\n\nfuncion relacion_aspecto(ancho, alto) {\n    si ancho <= 0 || alto <= 0 { retorna \"0:0\" }\n    sea d = _mcd(entero(ancho), entero(alto))\n    retorna texto(entero(ancho) / d) + \":\" + texto(entero(alto) / d)\n}\n\nfuncion srcset(base, anchos) {\n    sea pos = 0 - 1\n    para i en 0..largo(base) { si base[i] == \".\" { pos = i } }\n    sea nombre = base\n    sea ext = \"\"\n    si pos > 0 {\n        nombre = base[0..pos]\n        ext = base[pos..largo(base)]\n    }\n    sea salida = \"\"\n    sea primero = verdadero\n    para ancho en anchos {\n        si !primero { salida = salida + \", \" }\n        salida = salida + nombre + \"-\" + texto(ancho) + ext + \" \" + texto(ancho) + \"w\"\n        primero = falso\n    }\n    retorna salida\n}\n\nfuncion tamano_ajustado(ancho, alto, max_ancho, max_alto) {\n    si ancho <= 0 || alto <= 0 { retorna [0, 0] }\n    sea escala = max_ancho / ancho\n    sea escala_alto = max_alto / alto\n    si escala_alto < escala { escala = escala_alto }\n    si escala > 1 { escala = 1 }\n    retorna [entero(ancho * escala + 0.5), entero(alto * escala + 0.5)]\n}\n\nfuncion texto_alternativo(nombre_archivo) {\n    sea s = texto(nombre_archivo)\n    sea pos = 0 - 1\n    para i en 0..largo(s) { si s[i] == \".\" { pos = i } }\n    si pos > 0 { s = s[0..pos] }\n    sea salida = \"\"\n    para i en 0..largo(s) {\n        sea c = s[i]\n        si c == \"-\" || c == \"_\" { c = \" \" }\n        si i == 0 {\n            sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n            sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n            para j en 0..26 { si minus[j] == c { c = mayus[j] } }\n        }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion carga_diferida(prioritaria) {\n    si prioritaria { retorna {\"loading\": \"eager\", \"decoding\": \"async\", \"fetchpriority\": \"high\"} }\n    retorna {\"loading\": \"lazy\", \"decoding\": \"async\"}\n}\n\nsea aspect_ratio = relacion_aspecto\nsea srcset = srcset\nsea fit_size = tamano_ajustado\nsea alt_text = texto_alternativo\nsea lazy_attrs = carga_diferida\n" },
  { es: "videos-web", en: "web-videos", alias: ["videos_web","web_videos"],
    funciones: [["duracion_texto","duration_text"],["porcentaje_visto","percent_watched"],["miniatura","thumbnail"],["velocidad_valida","valid_rate"],["restante_texto","remaining_text"]],
    fuente: "// brakvo:es\n// modulo: videos-web | web-videos | funciones: duracion_texto=duration_text,porcentaje_visto=percent_watched,miniatura=thumbnail,velocidad_valida=valid_rate,restante_texto=remaining_text\n// Videos web: duracion en texto, progreso, miniatura y velocidades.\n\nfuncion _dos_digitos(n) {\n    si n < 10 { retorna \"0\" + texto(n) }\n    retorna texto(n)\n}\n\nfuncion duracion_texto(segundos) {\n    sea total = entero(segundos)\n    si total < 0 { total = 0 }\n    sea horas = entero(total / 3600)\n    sea minutos = entero((total % 3600) / 60)\n    sea resto = total % 60\n    si horas > 0 {\n        retorna texto(horas) + \":\" + _dos_digitos(minutos) + \":\" + _dos_digitos(resto)\n    }\n    retorna texto(minutos) + \":\" + _dos_digitos(resto)\n}\n\nfuncion porcentaje_visto(actual, duracion) {\n    si duracion <= 0 { retorna 0 }\n    sea p = actual / duracion * 100\n    si p < 0 { retorna 0 }\n    si p > 100 { retorna 100 }\n    retorna entero(p * 10 + 0.5) / 10\n}\n\nfuncion miniatura(url, segundo) {\n    sea separador = \"#t=\"\n    para i en 0..largo(url) { si url[i] == \"?\" { separador = \"&t=\" } }\n    retorna url + separador + texto(entero(segundo))\n}\n\nfuncion velocidad_valida(velocidad) {\n    sea validas = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]\n    para v en validas { si v == velocidad { retorna verdadero } }\n    retorna falso\n}\n\nfuncion restante_texto(actual, duracion) {\n    sea resta = duracion - actual\n    si resta < 0 { resta = 0 }\n    retorna \"-\" + duracion_texto(resta)\n}\n\nsea duration_text = duracion_texto\nsea percent_watched = porcentaje_visto\nsea thumbnail = miniatura\nsea valid_rate = velocidad_valida\nsea remaining_text = restante_texto\n" },
  { es: "audio-web", en: "web-audio", alias: ["audio_web","web_audio"],
    funciones: [["db_a_lineal","db_to_linear"],["lineal_a_db","linear_to_db"],["ganancia","gain"],["frecuencia_nota","note_frequency"],["tiempo_texto","time_text"]],
    fuente: "// brakvo:es\n// modulo: audio-web | web-audio | funciones: db_a_lineal=db_to_linear,lineal_a_db=linear_to_db,ganancia=gain,frecuencia_nota=note_frequency,tiempo_texto=time_text\n// Audio web: decibeles, ganancia, frecuencia de nota MIDI y tiempo.\n\nfuncion _exp(x) {\n    sea resultado = 1.0\n    sea termino = 1.0\n    para i en 1..40 {\n        termino = termino * x / i\n        resultado = resultado + termino\n    }\n    retorna resultado\n}\n\nfuncion _potencia10(x) {\n    retorna _exp(x * 2.302585092994046)\n}\n\nfuncion _potencia2(x) {\n    retorna _exp(x * 0.6931471805599453)\n}\n\nfuncion _log10(x) {\n    sea resultado = 0\n    sea valor = x\n    mientras valor >= 10 { valor = valor / 10; resultado = resultado + 1 }\n    mientras valor < 1 { valor = valor * 10; resultado = resultado - 1 }\n    sea fraccion = 0.5\n    para i en 0..20 {\n        valor = valor * valor\n        si valor >= 10 {\n            valor = valor / 10\n            resultado = resultado + fraccion\n        }\n        fraccion = fraccion / 2\n    }\n    retorna resultado\n}\n\nfuncion db_a_lineal(db) {\n    retorna _potencia10(db / 20)\n}\n\nfuncion lineal_a_db(lineal) {\n    si lineal <= 0 { retorna 0 - 100 }\n    retorna 20 * _log10(lineal)\n}\n\nfuncion ganancia(porcentaje) {\n    sea p = porcentaje\n    si p < 0 { p = 0 }\n    si p > 100 { p = 100 }\n    retorna p / 100\n}\n\nfuncion frecuencia_nota(midi) {\n    retorna 440 * _potencia2((midi - 69) / 12)\n}\n\nfuncion _dos_digitos(n) {\n    si n < 10 { retorna \"0\" + texto(n) }\n    retorna texto(n)\n}\n\nfuncion tiempo_texto(segundos) {\n    sea total = segundos\n    si total < 0 { total = 0 }\n    sea minutos = entero(total / 60)\n    sea resto = total - minutos * 60\n    sea enteros = entero(resto)\n    sea decimas = entero((resto - enteros) * 10 + 0.5)\n    si decimas == 10 { decimas = 0; enteros = enteros + 1 }\n    retorna texto(minutos) + \":\" + _dos_digitos(enteros) + \".\" + texto(decimas)\n}\n\nsea db_to_linear = db_a_lineal\nsea linear_to_db = lineal_a_db\nsea gain = ganancia\nsea note_frequency = frecuencia_nota\nsea time_text = tiempo_texto\n" },
  { es: "fuentes-web", en: "web-fonts", alias: ["fuentes_web","web_fonts"],
    funciones: [["pila","stack"],["css_carga","font_face_css"],["escala_tipografica","type_scale"],["es_segura","is_web_safe"]],
    fuente: "// brakvo:es\n// modulo: fuentes-web | web-fonts | funciones: pila=stack,css_carga=font_face_css,escala_tipografica=type_scale,es_segura=is_web_safe\n// Fuentes web: pilas con respaldo, @font-face, escala tipografica y seguras.\n\nfuncion _minusculas(t) {\n    sea mayus = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minus = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        para j en 0..26 { si mayus[j] == c { c = minus[j] } }\n        salida = salida + c\n    }\n    retorna salida\n}\n\nfuncion pila(nombre) {\n    sea n = _minusculas(texto(nombre))\n    si n == \"sans\" || n == \"sans-serif\" {\n        retorna \"system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif\"\n    }\n    si n == \"serif\" { retorna \"Georgia, 'Times New Roman', Times, serif\" }\n    si n == \"mono\" || n == \"monospace\" {\n        retorna \"ui-monospace, 'SF Mono', Consolas, monospace\"\n    }\n    retorna \"'\" + texto(nombre) + \"', system-ui, Arial, sans-serif\"\n}\n\nfuncion css_carga(nombre, url, peso) {\n    retorna \"@font-face { font-family: '\" + texto(nombre) + \"'; src: url('\" +\n        texto(url) + \"') format('woff2'); font-weight: \" + texto(peso) +\n        \"; font-display: swap; }\"\n}\n\nfuncion escala_tipografica(base, razon, niveles) {\n    sea salida = []\n    sea tamano = base\n    para i en 0..niveles {\n        agregar(salida, entero(tamano * 10 + 0.5) / 10)\n        tamano = tamano * razon\n    }\n    retorna salida\n}\n\nfuncion es_segura(nombre) {\n    sea seguras = [\"arial\", \"verdana\", \"georgia\", \"times new roman\", \"courier new\",\n        \"tahoma\", \"trebuchet ms\", \"impact\", \"comic sans ms\", \"helvetica\"]\n    sea n = _minusculas(texto(nombre))\n    para s en seguras { si s == n { retorna verdadero } }\n    retorna falso\n}\n\nsea stack = pila\nsea font_face_css = css_carga\nsea type_scale = escala_tipografica\nsea is_web_safe = es_segura\n" },
  { es: "temas", en: "themes", alias: [],
    funciones: [["crear","create"],["variables_css","css_variables"],["mezclar","merge"],["contraste_texto","text_contrast"]],
    fuente: "// brakvo:es\n// modulo: temas | themes | funciones: crear=create,variables_css=css_variables,mezclar=merge,contraste_texto=text_contrast\n// Temas: crear, variables CSS, mezclar temas y contraste de texto.\n\nfuncion crear(nombre, primario, fondo, texto_color) {\n    retorna {\"nombre\": nombre, \"primario\": primario, \"fondo\": fondo, \"texto\": texto_color}\n}\n\nfuncion variables_css(tema) {\n    sea salida = \":root {\"\n    sea orden = [\"primario\", \"fondo\", \"texto\"]\n    para k en orden {\n        para clave en claves(tema) {\n            si clave == k {\n                salida = salida + \" --\" + k + \": \" + texto(tema[k]) + \";\"\n            }\n        }\n    }\n    para k en claves(tema) {\n        si k != \"nombre\" && k != \"primario\" && k != \"fondo\" && k != \"texto\" {\n            salida = salida + \" --\" + k + \": \" + texto(tema[k]) + \";\"\n        }\n    }\n    retorna salida + \" }\"\n}\n\nfuncion mezclar(base, encima) {\n    sea salida = {}\n    para k en claves(base) { salida[k] = base[k] }\n    para k en claves(encima) { salida[k] = encima[k] }\n    retorna salida\n}\n\nfuncion _valor_hex(c) {\n    sea digitos = \"0123456789abcdef\"\n    sea mayus = \"ABCDEF\"\n    para i en 0..16 { si digitos[i] == c { retorna i } }\n    para i en 0..6 { si mayus[i] == c { retorna i + 10 } }\n    retorna 0\n}\n\nfuncion _canal(hex, inicio) {\n    retorna _valor_hex(hex[inicio]) * 16 + _valor_hex(hex[inicio + 1])\n}\n\nfuncion contraste_texto(fondo) {\n    sea hex = texto(fondo)\n    si largo(hex) > 0 && hex[0] == \"#\" { hex = hex[1..largo(hex)] }\n    si largo(hex) == 3 {\n        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]\n    }\n    si largo(hex) != 6 { retorna \"#000000\" }\n    sea r = _canal(hex, 0)\n    sea g = _canal(hex, 2)\n    sea b = _canal(hex, 4)\n    sea luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255\n    si luminancia > 0.6 { retorna \"#000000\" }\n    retorna \"#ffffff\"\n}\n\nsea create = crear\nsea css_variables = variables_css\nsea merge = mezclar\nsea text_contrast = contraste_texto\n" },
  { es: "modo-oscuro", en: "dark-mode", alias: ["modo_oscuro","dark_mode"],
    funciones: [["preferido","preferred"],["siguiente","next"],["es_oscuro","is_dark"],["clase","class_name"],["valor_guardado","storage_value"]],
    fuente: "// brakvo:es\n// modulo: modo-oscuro | dark-mode | funciones: preferido=preferred,siguiente=next,es_oscuro=is_dark,clase=class_name,valor_guardado=storage_value\n// Modo oscuro: preferencia guardada o del sistema, alternar y clase CSS.\n\nfuncion _valido(modo) {\n    retorna modo == \"oscuro\" || modo == \"claro\" || modo == \"auto\"\n}\n\nfuncion preferido(sistema, guardado) {\n    si guardado == \"oscuro\" || guardado == \"claro\" { retorna guardado }\n    si sistema == \"oscuro\" || sistema == \"claro\" { retorna sistema }\n    retorna \"claro\"\n}\n\nfuncion siguiente(actual) {\n    si actual == \"oscuro\" { retorna \"claro\" }\n    retorna \"oscuro\"\n}\n\nfuncion es_oscuro(modo, hora) {\n    si modo == \"oscuro\" { retorna verdadero }\n    si modo == \"claro\" { retorna falso }\n    retorna hora >= 19 || hora < 7\n}\n\nfuncion clase(modo, hora) {\n    si es_oscuro(modo, hora) { retorna \"oscuro\" }\n    retorna \"claro\"\n}\n\nfuncion valor_guardado(modo) {\n    si _valido(modo) { retorna modo }\n    retorna \"auto\"\n}\n\nsea preferred = preferido\nsea next = siguiente\nsea is_dark = es_oscuro\nsea class_name = clase\nsea storage_value = valor_guardado\n" },
  { es: "responsive", en: "responsive-tools", alias: ["responsive_tools"],
    funciones: [["punto_quiebre","breakpoint"],["es_movil","is_mobile"],["columnas","columns"],["media_query","media_query"],["ancho_contenedor","container_width"]],
    fuente: "// brakvo:es\n// modulo: responsive | responsive-tools | funciones: punto_quiebre=breakpoint,es_movil=is_mobile,columnas=columns,media_query=media_query,ancho_contenedor=container_width\n// Responsive: puntos de quiebre, columnas, media queries y contenedor.\n\nfuncion punto_quiebre(ancho) {\n    si ancho < 640 { retorna \"movil\" }\n    si ancho < 1024 { retorna \"tableta\" }\n    si ancho < 1440 { retorna \"escritorio\" }\n    retorna \"grande\"\n}\n\nfuncion es_movil(ancho) {\n    retorna ancho < 640\n}\n\nfuncion columnas(ancho) {\n    si ancho < 640 { retorna 1 }\n    si ancho < 1024 { retorna 2 }\n    si ancho < 1440 { retorna 3 }\n    retorna 4\n}\n\nfuncion media_query(nombre) {\n    si nombre == \"movil\" { retorna \"@media (max-width: 639px)\" }\n    si nombre == \"tableta\" { retorna \"@media (min-width: 640px) and (max-width: 1023px)\" }\n    si nombre == \"escritorio\" { retorna \"@media (min-width: 1024px) and (max-width: 1439px)\" }\n    si nombre == \"grande\" { retorna \"@media (min-width: 1440px)\" }\n    retorna \"\"\n}\n\nfuncion ancho_contenedor(ancho) {\n    sea disponible = ancho - 32\n    si disponible > 1200 { retorna 1200 }\n    si disponible < 0 { retorna 0 }\n    retorna disponible\n}\n\nsea breakpoint = punto_quiebre\nsea is_mobile = es_movil\nsea columns = columnas\nsea media_query = media_query\nsea container_width = ancho_contenedor\n" },
  { es: "rejillas-css", en: "css-grids", alias: ["rejillas_css","css_grids"],
    funciones: [["columnas_css","columns_css"],["areas_css","areas_css"],["celdas_totales","total_cells"],["posicion","position"]],
    fuente: "// brakvo:es\n// modulo: rejillas-css | css-grids | funciones: columnas_css=columns_css,areas_css=areas_css,celdas_totales=total_cells,posicion=position\n// Rejillas CSS (grid): columnas, areas con nombre, celdas y posicion.\n\nfuncion columnas_css(cantidad) {\n    si cantidad < 1 { retorna \"1fr\" }\n    retorna \"repeat(\" + texto(entero(cantidad)) + \", 1fr)\"\n}\n\nfuncion areas_css(filas) {\n    sea salida = \"grid-template-areas:\"\n    para fila en filas {\n        salida = salida + \" \\\"\" + texto(fila) + \"\\\"\"\n    }\n    retorna salida + \";\"\n}\n\nfuncion celdas_totales(filas, columnas) {\n    si filas < 0 || columnas < 0 { retorna 0 }\n    retorna entero(filas) * entero(columnas)\n}\n\nfuncion posicion(indice, columnas) {\n    si columnas < 1 { retorna [1, 1] }\n    sea fila = entero(indice / columnas) + 1\n    sea columna = indice % columnas + 1\n    retorna [fila, columna]\n}\n\nsea columns_css = columnas_css\nsea areas_css = areas_css\nsea total_cells = celdas_totales\nsea position = posicion\n" },
  { es: "flexbox", en: "flexbox-tools", alias: ["flexbox_tools"],
    funciones: [["contenedor","container"],["centrar","center_css"],["crecer","grow_css"],["orden","order_css"]],
    fuente: "// brakvo:es\n// modulo: flexbox | flexbox-tools | funciones: contenedor=container,centrar=center_css,crecer=grow_css,orden=order_css\n// Flexbox CSS: contenedor, centrado, crecimiento y orden.\n\nfuncion _direccion(d) {\n    si d == \"column\" || d == \"columna\" { retorna \"column\" }\n    si d == \"row-reverse\" || d == \"column-reverse\" { retorna d }\n    retorna \"row\"\n}\n\nfuncion _alineacion(a) {\n    si a == \"flex-start\" || a == \"inicio\" { retorna \"flex-start\" }\n    si a == \"flex-end\" || a == \"fin\" { retorna \"flex-end\" }\n    si a == \"stretch\" || a == \"estirar\" { retorna \"stretch\" }\n    si a == \"baseline\" { retorna \"baseline\" }\n    retorna \"center\"\n}\n\nfuncion contenedor(direccion, alineacion, brecha) {\n    sea b = maximo(0, brecha)\n    retorna \"display:flex;flex-direction:\" + _direccion(direccion) + \";align-items:\" + _alineacion(alineacion) + \";gap:\" + texto(b) + \"px\"\n}\n\nfuncion centrar() {\n    retorna \"display:flex;align-items:center;justify-content:center\"\n}\n\nfuncion crecer(factor) {\n    retorna \"flex-grow:\" + texto(maximo(0, factor))\n}\n\nfuncion orden(numero) {\n    retorna \"order:\" + texto(entero(numero))\n}\n\nsea container = contenedor\nsea center_css = centrar\nsea grow_css = crecer\nsea order_css = orden\n" },
  { es: "animaciones-css", en: "css-animations", alias: ["animaciones_css","css_animations"],
    funciones: [["fotogramas","keyframes"],["duracion_css","duration_css"],["retraso_escalonado","stagger_delay"],["valor_en","value_at"]],
    fuente: "// brakvo:es\n// modulo: animaciones-css | css-animations | funciones: fotogramas=keyframes,duracion_css=duration_css,retraso_escalonado=stagger_delay,valor_en=value_at\n// Animaciones CSS: fotogramas, duracion, retraso escalonado y valor interpolado.\n\nfuncion fotogramas(nombre, desde, hasta) {\n    retorna \"@keyframes \" + nombre + \"{from{opacity:\" + texto(desde) + \"}to{opacity:\" + texto(hasta) + \"}}\"\n}\n\nfuncion duracion_css(milisegundos) {\n    retorna \"animation-duration:\" + texto(maximo(0, milisegundos)) + \"ms\"\n}\n\nfuncion retraso_escalonado(indice, paso_ms) {\n    retorna maximo(0, indice) * maximo(0, paso_ms)\n}\n\nfuncion valor_en(inicio, fin, progreso) {\n    sea p = minimo(1, maximo(0, progreso))\n    retorna inicio + (fin - inicio) * p\n}\n\nsea keyframes = fotogramas\nsea duration_css = duracion_css\nsea stagger_delay = retraso_escalonado\nsea value_at = valor_en\n" },
  { es: "transiciones", en: "css-transitions", alias: ["css_transitions"],
    funciones: [["css","transition_css"],["todas","all_css"],["es_suave","is_smooth"],["retraso_css","delay_css"]],
    fuente: "// brakvo:es\n// modulo: transiciones | css-transitions | funciones: css=transition_css,todas=all_css,es_suave=is_smooth,retraso_css=delay_css\n// Transiciones CSS: propiedad, suavidad valida y retraso.\n\nfuncion es_suave(suavidad) {\n    retorna suavidad == \"ease\" || suavidad == \"linear\" || suavidad == \"ease-in\" || suavidad == \"ease-out\" || suavidad == \"ease-in-out\"\n}\n\nfuncion _suavidad(s) {\n    si es_suave(s) { retorna s }\n    retorna \"ease\"\n}\n\nfuncion css(propiedad, milisegundos, suavidad) {\n    sea p = propiedad\n    si largo(p) == 0 { p = \"all\" }\n    retorna \"transition:\" + p + \" \" + texto(maximo(0, milisegundos)) + \"ms \" + _suavidad(suavidad)\n}\n\nfuncion todas(milisegundos, suavidad) {\n    retorna css(\"all\", milisegundos, suavidad)\n}\n\nfuncion retraso_css(milisegundos) {\n    retorna \"transition-delay:\" + texto(maximo(0, milisegundos)) + \"ms\"\n}\n\nsea transition_css = css\nsea all_css = todas\nsea is_smooth = es_suave\nsea delay_css = retraso_css\n" },
  { es: "sombras-css", en: "css-shadows", alias: ["sombras_css","css_shadows"],
    funciones: [["sombra_css","shadow_css"],["elevacion","elevation"],["texto_css","text_shadow"],["interna_css","inset_shadow"]],
    fuente: "// brakvo:es\n// modulo: sombras-css | css-shadows | funciones: sombra_css=shadow_css,elevacion=elevation,texto_css=text_shadow,interna_css=inset_shadow\n// Sombras CSS: caja, elevacion por nivel, texto e interna.\n\nfuncion _color(color) {\n    si largo(color) == 0 { retorna \"rgba(0,0,0,0.2)\" }\n    retorna color\n}\n\nfuncion sombra_css(x, y, difusion, color) {\n    retorna \"box-shadow:\" + texto(x) + \"px \" + texto(y) + \"px \" + texto(maximo(0, difusion)) + \"px \" + _color(color)\n}\n\nfuncion elevacion(nivel) {\n    sea niveles = [\"none\", \"0px 1px 2px rgba(0,0,0,0.15)\", \"0px 2px 6px rgba(0,0,0,0.18)\", \"0px 4px 12px rgba(0,0,0,0.2)\", \"0px 8px 24px rgba(0,0,0,0.24)\", \"0px 16px 40px rgba(0,0,0,0.28)\"]\n    sea n = minimo(5, maximo(0, entero(nivel)))\n    si n == 0 { retorna \"box-shadow:none\" }\n    retorna \"box-shadow:\" + niveles[n]\n}\n\nfuncion texto_css(x, y, difusion, color) {\n    retorna \"text-shadow:\" + texto(x) + \"px \" + texto(y) + \"px \" + texto(maximo(0, difusion)) + \"px \" + _color(color)\n}\n\nfuncion interna_css(x, y, difusion, color) {\n    retorna \"box-shadow:inset \" + texto(x) + \"px \" + texto(y) + \"px \" + texto(maximo(0, difusion)) + \"px \" + _color(color)\n}\n\nsea shadow_css = sombra_css\nsea elevation = elevacion\nsea text_shadow = texto_css\nsea inset_shadow = interna_css\n" },
  { es: "bordes", en: "css-borders", alias: ["css_borders"],
    funciones: [["radio_css","radius_css"],["borde_css","border_css"],["es_estilo_valido","is_valid_style"],["circulo_css","circle_css"]],
    fuente: "// brakvo:es\n// modulo: bordes | css-borders | funciones: radio_css=radius_css,borde_css=border_css,es_estilo_valido=is_valid_style,circulo_css=circle_css\n// Bordes CSS: radio, estilo valido y circulo perfecto.\n\nfuncion es_estilo_valido(estilo) {\n    retorna estilo == \"solid\" || estilo == \"dashed\" || estilo == \"dotted\" || estilo == \"double\" || estilo == \"none\" || estilo == \"groove\" || estilo == \"ridge\" || estilo == \"inset\" || estilo == \"outset\"\n}\n\nfuncion radio_css(px) {\n    retorna \"border-radius:\" + texto(maximo(0, px)) + \"px\"\n}\n\nfuncion borde_css(ancho, estilo, color) {\n    sea e = estilo\n    si !es_estilo_valido(e) { e = \"solid\" }\n    sea c = color\n    si largo(c) == 0 { c = \"#000\" }\n    retorna \"border:\" + texto(maximo(0, ancho)) + \"px \" + e + \" \" + c\n}\n\nfuncion circulo_css(diametro) {\n    sea d = maximo(0, diametro)\n    retorna \"width:\" + texto(d) + \"px;height:\" + texto(d) + \"px;border-radius:50%\"\n}\n\nsea radius_css = radio_css\nsea border_css = borde_css\nsea is_valid_style = es_estilo_valido\nsea circle_css = circulo_css\n" },
  { es: "espaciado", en: "css-spacing", alias: ["css_spacing"],
    funciones: [["escala","scale"],["css","spacing_css"],["px_a_rem","px_to_rem"],["es_multiplo","is_multiple"]],
    fuente: "// brakvo:es\n// modulo: espaciado | css-spacing | funciones: escala=scale,css=spacing_css,px_a_rem=px_to_rem,es_multiplo=is_multiple\n// Espaciado CSS: escala en px, shorthand, conversion px a rem y multiplos.\n\nfuncion escala(nivel) {\n    sea valores = [0, 4, 8, 12, 16, 24, 32, 48, 64]\n    sea n = minimo(8, maximo(0, entero(nivel)))\n    retorna valores[n]\n}\n\nfuncion css(arriba, derecha, abajo, izquierda) {\n    retorna \"padding:\" + texto(maximo(0, arriba)) + \"px \" + texto(maximo(0, derecha)) + \"px \" + texto(maximo(0, abajo)) + \"px \" + texto(maximo(0, izquierda)) + \"px\"\n}\n\nfuncion px_a_rem(px, base) {\n    sea b = base\n    si b <= 0 { b = 16 }\n    retorna px / b\n}\n\nfuncion es_multiplo(valor, base) {\n    si base == 0 { retorna falso }\n    retorna valor % base == 0\n}\n\nsea scale = escala\nsea spacing_css = css\nsea px_to_rem = px_a_rem\nsea is_multiple = es_multiplo\n" },
  { es: "tipografia", en: "typography", alias: [],
    funciones: [["altura_linea","line_height"],["tamano_clamp","clamp_css"],["palabras_por_linea","words_per_line"],["truncar","truncate"],["es_legible","is_readable"]],
    fuente: "// brakvo:es\n// modulo: tipografia | typography | funciones: altura_linea=line_height,tamano_clamp=clamp_css,palabras_por_linea=words_per_line,truncar=truncate,es_legible=is_readable\n// Tipografia: altura de linea, clamp, palabras por linea, truncado y legibilidad.\n\nfuncion altura_linea(tamano, factor) {\n    sea f = factor\n    si f <= 0 { f = 1.5 }\n    retorna entero(maximo(0, tamano) * f + 0.5)\n}\n\nfuncion tamano_clamp(minimo_px, preferido_vw, maximo_px) {\n    sea a = minimo(minimo_px, maximo_px)\n    sea b = maximo(minimo_px, maximo_px)\n    retorna \"clamp(\" + texto(a) + \"px,\" + texto(maximo(0, preferido_vw)) + \"vw,\" + texto(b) + \"px)\"\n}\n\nfuncion palabras_por_linea(ancho_px, tamano) {\n    si tamano <= 0 || ancho_px <= 0 { retorna 0 }\n    retorna entero(ancho_px / (tamano * 3))\n}\n\nfuncion truncar(contenido, maximo_caracteres) {\n    si maximo_caracteres <= 0 { retorna \"\" }\n    si largo(contenido) <= maximo_caracteres { retorna contenido }\n    si maximo_caracteres <= 3 {\n        sea corta = \"\"\n        para i en 0..maximo_caracteres { corta = corta + contenido[i] }\n        retorna corta\n    }\n    sea salida = \"\"\n    para i en 0..maximo_caracteres - 3 { salida = salida + contenido[i] }\n    retorna salida + \"...\"\n}\n\nfuncion es_legible(tamano, altura) {\n    retorna tamano >= 14 && altura >= tamano * 1.4\n}\n\nsea line_height = altura_linea\nsea clamp_css = tamano_clamp\nsea words_per_line = palabras_por_linea\nsea truncate = truncar\nsea is_readable = es_legible\n" },
  { es: "iconos-web", en: "web-icons", alias: ["iconos_web","web_icons"],
    funciones: [["svg","svg_icon"],["tamano_px","size_px"],["etiqueta_aria","aria_label"],["sprite","sprite_use"]],
    fuente: "// brakvo:es\n// modulo: iconos-web | web-icons | funciones: svg=svg_icon,tamano_px=size_px,etiqueta_aria=aria_label,sprite=sprite_use\n// Iconos web: SVG con sprite, tamanos nombrados y etiqueta accesible.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion tamano_px(nombre) {\n    si nombre == \"xs\" { retorna 12 }\n    si nombre == \"sm\" { retorna 16 }\n    si nombre == \"md\" { retorna 24 }\n    si nombre == \"lg\" { retorna 32 }\n    si nombre == \"xl\" { retorna 48 }\n    retorna 24\n}\n\nfuncion sprite(nombre) {\n    retorna \"<use href=\\\"#icono-\" + _esc(nombre) + \"\\\"></use>\"\n}\n\nfuncion svg(nombre, tamano) {\n    sea t = tamano\n    si t <= 0 { t = 24 }\n    retorna \"<svg class=\\\"icono icono-\" + _esc(nombre) + \"\\\" width=\\\"\" + texto(t) + \"\\\" height=\\\"\" + texto(t) + \"\\\" aria-hidden=\\\"true\\\">\" + sprite(nombre) + \"</svg>\"\n}\n\nfuncion etiqueta_aria(nombre) {\n    retorna \"aria-label=\\\"\" + _esc(nombre) + \"\\\"\"\n}\n\nsea svg_icon = svg\nsea size_px = tamano_px\nsea aria_label = etiqueta_aria\nsea sprite_use = sprite\n" },
  { es: "menus", en: "web-menus", alias: ["web_menus"],
    funciones: [["activo","active_item"],["html","menu_html"],["aplanar","flatten"],["es_padre","is_parent"]],
    fuente: "// brakvo:es\n// modulo: menus | web-menus | funciones: activo=active_item,html=menu_html,aplanar=flatten,es_padre=is_parent\n// Menus web: item activo por ruta, HTML accesible, aplanado y padres.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion _tiene(mapa, clave) {\n    para k en claves(mapa) { si k == clave { retorna verdadero } }\n    retorna falso\n}\n\nfuncion es_padre(item) {\n    si !_tiene(item, \"hijos\") { retorna falso }\n    retorna largo(item[\"hijos\"]) > 0\n}\n\nfuncion activo(items, ruta) {\n    para item en items {\n        si item[\"ruta\"] == ruta { retorna item[\"texto\"] }\n        si es_padre(item) {\n            sea hallado = activo(item[\"hijos\"], ruta)\n            si hallado != nulo { retorna hallado }\n        }\n    }\n    retorna nulo\n}\n\nfuncion aplanar(items) {\n    sea salida = []\n    para item en items {\n        agregar(salida, item[\"texto\"])\n        si es_padre(item) {\n            para hijo en aplanar(item[\"hijos\"]) { agregar(salida, hijo) }\n        }\n    }\n    retorna salida\n}\n\nfuncion html(items, ruta_activa) {\n    sea salida = \"<nav aria-label=\\\"Menu\\\"><ul>\"\n    para item en items {\n        sea clase = \"\"\n        sea actual = \"\"\n        si item[\"ruta\"] == ruta_activa {\n            clase = \" class=\\\"activo\\\"\"\n            actual = \" aria-current=\\\"page\\\"\"\n        }\n        salida = salida + \"<li\" + clase + \"><a href=\\\"\" + _esc(item[\"ruta\"]) + \"\\\"\" + actual + \">\" + _esc(item[\"texto\"]) + \"</a></li>\"\n    }\n    retorna salida + \"</ul></nav>\"\n}\n\nsea active_item = activo\nsea menu_html = html\nsea flatten = aplanar\nsea is_parent = es_padre\n" },
  { es: "migas-pan", en: "breadcrumbs", alias: ["migas_pan"],
    funciones: [["construir","build"],["html","breadcrumbs_html"],["actual","current"],["niveles","levels"]],
    fuente: "// brakvo:es\n// modulo: migas-pan | breadcrumbs | funciones: construir=build,html=breadcrumbs_html,actual=current,niveles=levels\n// Migas de pan: construir desde la ruta, HTML accesible, actual y niveles.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion construir(ruta) {\n    sea migas = [{\"texto\": \"inicio\", \"ruta\": \"/\"}]\n    sea parte = \"\"\n    sea acumulado = \"\"\n    para i en 0..largo(ruta) + 1 {\n        si i == largo(ruta) || ruta[i] == \"/\" {\n            si largo(parte) > 0 {\n                acumulado = acumulado + \"/\" + parte\n                agregar(migas, {\"texto\": parte, \"ruta\": acumulado})\n                parte = \"\"\n            }\n        } sino {\n            parte = parte + ruta[i]\n        }\n    }\n    retorna migas\n}\n\nfuncion html(migas) {\n    sea salida = \"<nav aria-label=\\\"breadcrumb\\\"><ol>\"\n    para i en 0..largo(migas) {\n        si i == largo(migas) - 1 {\n            salida = salida + \"<li aria-current=\\\"page\\\">\" + _esc(migas[i][\"texto\"]) + \"</li>\"\n        } sino {\n            salida = salida + \"<li><a href=\\\"\" + _esc(migas[i][\"ruta\"]) + \"\\\">\" + _esc(migas[i][\"texto\"]) + \"</a></li>\"\n        }\n    }\n    retorna salida + \"</ol></nav>\"\n}\n\nfuncion actual(migas) {\n    si largo(migas) == 0 { retorna nulo }\n    retorna migas[largo(migas) - 1][\"texto\"]\n}\n\nfuncion niveles(migas) {\n    retorna largo(migas)\n}\n\nsea build = construir\nsea breadcrumbs_html = html\nsea current = actual\nsea levels = niveles\n" },
  { es: "paginacion", en: "pagination", alias: [],
    funciones: [["total_paginas","total_pages"],["rango","range"],["recorte","slice"],["info","info"],["limitar","clamp_page"]],
    fuente: "// brakvo:es\n// modulo: paginacion | pagination | funciones: total_paginas=total_pages,rango=range,recorte=slice,info=info,limitar=clamp_page\n// Paginacion: total de paginas, ventana visible, recorte e info.\n\nfuncion total_paginas(total_items, por_pagina) {\n    si por_pagina <= 0 || total_items <= 0 { retorna 0 }\n    retorna entero((total_items + por_pagina - 1) / por_pagina)\n}\n\nfuncion limitar(pagina, total) {\n    si total <= 0 { retorna 1 }\n    retorna minimo(total, maximo(1, entero(pagina)))\n}\n\nfuncion rango(actual, total, ventana) {\n    sea salida = []\n    si total <= 0 { retorna salida }\n    sea v = minimo(total, maximo(1, entero(ventana)))\n    sea centro = limitar(actual, total)\n    sea inicio = centro - entero(v / 2)\n    si inicio < 1 { inicio = 1 }\n    si inicio + v - 1 > total { inicio = total - v + 1 }\n    para i en 0..v { agregar(salida, inicio + i) }\n    retorna salida\n}\n\nfuncion recorte(items, pagina, por_pagina) {\n    sea salida = []\n    si por_pagina <= 0 { retorna salida }\n    sea p = limitar(pagina, maximo(1, total_paginas(largo(items), por_pagina)))\n    sea inicio = (p - 1) * por_pagina\n    sea fin = minimo(largo(items), inicio + por_pagina)\n    para i en inicio..fin { agregar(salida, items[i]) }\n    retorna salida\n}\n\nfuncion info(total_items, pagina, por_pagina) {\n    sea paginas = total_paginas(total_items, por_pagina)\n    si paginas == 0 {\n        retorna {\"desde\": 0, \"hasta\": 0, \"total\": total_items, \"paginas\": 0, \"pagina\": 1}\n    }\n    sea p = limitar(pagina, paginas)\n    sea desde = (p - 1) * por_pagina + 1\n    sea hasta = minimo(total_items, p * por_pagina)\n    retorna {\"desde\": desde, \"hasta\": hasta, \"total\": total_items, \"paginas\": paginas, \"pagina\": p}\n}\n\nsea info = info\nsea total_pages = total_paginas\nsea range = rango\nsea slice = recorte\nsea clamp_page = limitar\n" },
  { es: "buscadores-web", en: "web-search-box", alias: ["buscadores_web","web_search_box"],
    funciones: [["normalizar","normalize"],["coincide","matches"],["puntuar","score"],["resaltar","highlight"],["sugerencias","suggestions"]],
    fuente: "// brakvo:es\n// modulo: buscadores-web | web-search-box | funciones: normalizar=normalize,coincide=matches,puntuar=score,resaltar=highlight,sugerencias=suggestions\n// Buscador web: normalizar, coincidir, puntuar, resaltar y sugerir.\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion normalizar(t) {\n    sea s = _minusculas(t)\n    sea salida = \"\"\n    sea espacio = verdadero\n    para i en 0..largo(s) {\n        si s[i] == \" \" || s[i] == \"\\t\" {\n            si !espacio { salida = salida + \" \" }\n            espacio = verdadero\n        } sino {\n            salida = salida + s[i]\n            espacio = falso\n        }\n    }\n    si largo(salida) > 0 && salida[largo(salida) - 1] == \" \" {\n        sea recortada = \"\"\n        para i en 0..largo(salida) - 1 { recortada = recortada + salida[i] }\n        retorna recortada\n    }\n    retorna salida\n}\n\nfuncion _posicion(t, busca) {\n    si largo(busca) == 0 { retorna 0 }\n    para i en 0..largo(t) - largo(busca) + 1 {\n        sea igual = verdadero\n        para j en 0..largo(busca) {\n            si t[i + j] != busca[j] { igual = falso }\n        }\n        si igual { retorna i }\n    }\n    retorna 0 - 1\n}\n\nfuncion coincide(contenido, consulta) {\n    sea q = normalizar(consulta)\n    si largo(q) == 0 { retorna verdadero }\n    retorna _posicion(normalizar(contenido), q) >= 0\n}\n\nfuncion puntuar(contenido, consulta) {\n    sea t = normalizar(contenido)\n    sea q = normalizar(consulta)\n    si largo(q) == 0 { retorna 0 }\n    si t == q { retorna 100 }\n    sea pos = _posicion(t, q)\n    si pos == 0 { retorna 80 }\n    si pos > 0 { retorna 50 }\n    retorna 0\n}\n\nfuncion resaltar(contenido, consulta) {\n    sea q = normalizar(consulta)\n    si largo(q) == 0 { retorna contenido }\n    sea pos = _posicion(_minusculas(contenido), q)\n    si pos < 0 { retorna contenido }\n    sea salida = \"\"\n    para i en 0..pos { salida = salida + contenido[i] }\n    salida = salida + \"<mark>\"\n    para i en pos..pos + largo(q) { salida = salida + contenido[i] }\n    salida = salida + \"</mark>\"\n    para i en pos + largo(q)..largo(contenido) { salida = salida + contenido[i] }\n    retorna salida\n}\n\nfuncion sugerencias(items, consulta, limite) {\n    sea salida = []\n    para item en items {\n        si coincide(item, consulta) { agregar(salida, item) }\n    }\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..maximo(0, n - 1) {\n            si puntuar(salida[j], consulta) < puntuar(salida[j + 1], consulta) {\n                sea tmp = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = tmp\n            }\n        }\n    }\n    sea resultado = []\n    para i en 0..minimo(largo(salida), maximo(0, limite)) { agregar(resultado, salida[i]) }\n    retorna resultado\n}\n\nsea normalize = normalizar\nsea matches = coincide\nsea score = puntuar\nsea highlight = resaltar\nsea suggestions = sugerencias\n" },
  { es: "filtros-web", en: "web-filters", alias: ["filtros_web","web_filters"],
    funciones: [["aplicar","apply"],["ordenar_por","sort_by"],["rango","range_filter"],["unicos","unique_values"],["contar_por","count_by"]],
    fuente: "// brakvo:es\n// modulo: filtros-web | web-filters | funciones: aplicar=apply,ordenar_por=sort_by,rango=range_filter,unicos=unique_values,contar_por=count_by\n// Filtros web: aplicar por valor, ordenar, rango, unicos y conteos.\n\nfuncion aplicar(items, clave, valor) {\n    sea salida = []\n    para item en items {\n        si item[clave] == valor { agregar(salida, item) }\n    }\n    retorna salida\n}\n\nfuncion ordenar_por(items, clave, descendente) {\n    sea salida = []\n    para item en items { agregar(salida, item) }\n    sea n = largo(salida)\n    para i en 0..n {\n        para j en 0..maximo(0, n - 1) {\n            sea cambiar = salida[j][clave] > salida[j + 1][clave]\n            si descendente { cambiar = salida[j][clave] < salida[j + 1][clave] }\n            si cambiar {\n                sea tmp = salida[j]\n                salida[j] = salida[j + 1]\n                salida[j + 1] = tmp\n            }\n        }\n    }\n    retorna salida\n}\n\nfuncion rango(items, clave, min_v, max_v) {\n    sea salida = []\n    para item en items {\n        si item[clave] >= min_v && item[clave] <= max_v { agregar(salida, item) }\n    }\n    retorna salida\n}\n\nfuncion unicos(items, clave) {\n    sea salida = []\n    para item en items {\n        sea visto = falso\n        para v en salida { si v == item[clave] { visto = verdadero } }\n        si !visto { agregar(salida, item[clave]) }\n    }\n    retorna salida\n}\n\nfuncion contar_por(items, clave) {\n    sea salida = {}\n    para item en items {\n        sea k = texto(item[clave])\n        sea existe = falso\n        para existente en claves(salida) { si existente == k { existe = verdadero } }\n        si existe { salida[k] = salida[k] + 1 } sino { salida[k] = 1 }\n    }\n    retorna salida\n}\n\nsea apply = aplicar\nsea sort_by = ordenar_por\nsea range_filter = rango\nsea unique_values = unicos\nsea count_by = contar_por\n" },
  { es: "carruseles", en: "carousels", alias: [],
    funciones: [["siguiente","next"],["anterior","prev"],["ir_a","go_to"],["progreso","progress"],["es_visible","is_visible"]],
    fuente: "// brakvo:es\n// modulo: carruseles | carousels | funciones: siguiente=next,anterior=prev,ir_a=go_to,progreso=progress,es_visible=is_visible\n// Carruseles: siguiente y anterior circular, ir a, progreso y visibilidad.\n\nfuncion ir_a(indice, total) {\n    si total <= 0 { retorna 0 }\n    sea i = entero(indice) % total\n    si i < 0 { i = i + total }\n    retorna i\n}\n\nfuncion siguiente(actual, total) {\n    retorna ir_a(actual + 1, total)\n}\n\nfuncion anterior(actual, total) {\n    retorna ir_a(actual - 1, total)\n}\n\nfuncion progreso(actual, total) {\n    si total <= 0 { retorna 0 }\n    retorna (ir_a(actual, total) + 1) / total * 100\n}\n\nfuncion es_visible(indice, actual, visibles, total) {\n    si total <= 0 || visibles <= 0 { retorna falso }\n    sea distancia = ir_a(indice - actual, total)\n    retorna distancia < visibles\n}\n\nsea next = siguiente\nsea prev = anterior\nsea go_to = ir_a\nsea progress = progreso\nsea is_visible = es_visible\n" },
  { es: "modales", en: "modals", alias: [],
    funciones: [["crear","create"],["abrir","open"],["cerrar","close"],["alternar","toggle"],["html","modal_html"]],
    fuente: "// brakvo:es\n// modulo: modales | modals | funciones: crear=create,abrir=open,cerrar=close,alternar=toggle,html=modal_html\n// Modales: crear, abrir, cerrar, alternar y HTML de dialogo accesible.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion crear(id, titulo) {\n    retorna {\"id\": id, \"titulo\": titulo, \"abierto\": falso}\n}\n\nfuncion abrir(modal) {\n    modal[\"abierto\"] = verdadero\n    retorna modal\n}\n\nfuncion cerrar(modal) {\n    modal[\"abierto\"] = falso\n    retorna modal\n}\n\nfuncion alternar(modal) {\n    modal[\"abierto\"] = !modal[\"abierto\"]\n    retorna modal\n}\n\nfuncion html(modal) {\n    sea oculto = \"\"\n    si !modal[\"abierto\"] { oculto = \" hidden\" }\n    retorna \"<div class=\\\"modal\\\" id=\\\"\" + _esc(modal[\"id\"]) + \"\\\" role=\\\"dialog\\\" aria-modal=\\\"true\\\" aria-label=\\\"\" + _esc(modal[\"titulo\"]) + \"\\\"\" + oculto + \"><h2>\" + _esc(modal[\"titulo\"]) + \"</h2></div>\"\n}\n\nsea create = crear\nsea open = abrir\nsea close = cerrar\nsea toggle = alternar\nsea modal_html = html\n" },
  { es: "pestanas", en: "ui-tabs", alias: ["ui_tabs"],
    funciones: [["crear","create"],["activar","activate"],["siguiente","next"],["html","tabs_html"],["es_activa","is_active"]],
    fuente: "// brakvo:es\n// modulo: pestanas | ui-tabs | funciones: crear=create,activar=activate,siguiente=next,html=tabs_html,es_activa=is_active\n// Pestanas UI: crear, activar, avanzar circular y HTML con roles.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion crear(etiquetas) {\n    retorna {\"etiquetas\": etiquetas, \"activa\": 0}\n}\n\nfuncion activar(estado, indice) {\n    si largo(estado[\"etiquetas\"]) == 0 {\n        estado[\"activa\"] = 0\n        retorna estado\n    }\n    estado[\"activa\"] = minimo(largo(estado[\"etiquetas\"]) - 1, maximo(0, entero(indice)))\n    retorna estado\n}\n\nfuncion siguiente(estado) {\n    si largo(estado[\"etiquetas\"]) == 0 { retorna estado }\n    estado[\"activa\"] = (estado[\"activa\"] + 1) % largo(estado[\"etiquetas\"])\n    retorna estado\n}\n\nfuncion es_activa(estado, indice) {\n    retorna estado[\"activa\"] == indice\n}\n\nfuncion html(estado) {\n    sea salida = \"<div role=\\\"tablist\\\">\"\n    para i en 0..largo(estado[\"etiquetas\"]) {\n        sea sel = \"false\"\n        si es_activa(estado, i) { sel = \"true\" }\n        salida = salida + \"<button role=\\\"tab\\\" aria-selected=\\\"\" + sel + \"\\\">\" + _esc(estado[\"etiquetas\"][i]) + \"</button>\"\n    }\n    retorna salida + \"</div>\"\n}\n\nsea create = crear\nsea activate = activar\nsea next = siguiente\nsea tabs_html = html\nsea is_active = es_activa\n" },
  { es: "acordeones", en: "accordions", alias: [],
    funciones: [["crear","create"],["alternar","toggle"],["abrir","open"],["cerrar_todo","close_all"],["cantidad_abiertos","open_count"]],
    fuente: "// brakvo:es\n// modulo: acordeones | accordions | funciones: crear=create,alternar=toggle,abrir=open,cerrar_todo=close_all,cantidad_abiertos=open_count\n// Acordeones: abrir, alternar, cerrar todo y modo exclusivo.\n\nfuncion crear(cantidad, exclusivo) {\n    sea abiertos = []\n    para i en 0..maximo(0, entero(cantidad)) { agregar(abiertos, falso) }\n    retorna {\"abiertos\": abiertos, \"exclusivo\": exclusivo}\n}\n\nfuncion _valido(estado, indice) {\n    retorna indice >= 0 && indice < largo(estado[\"abiertos\"])\n}\n\nfuncion abrir(estado, indice) {\n    si !_valido(estado, indice) { retorna estado }\n    si estado[\"exclusivo\"] {\n        para i en 0..largo(estado[\"abiertos\"]) { estado[\"abiertos\"][i] = falso }\n    }\n    estado[\"abiertos\"][indice] = verdadero\n    retorna estado\n}\n\nfuncion alternar(estado, indice) {\n    si !_valido(estado, indice) { retorna estado }\n    si estado[\"abiertos\"][indice] {\n        estado[\"abiertos\"][indice] = falso\n        retorna estado\n    }\n    retorna abrir(estado, indice)\n}\n\nfuncion cerrar_todo(estado) {\n    para i en 0..largo(estado[\"abiertos\"]) { estado[\"abiertos\"][i] = falso }\n    retorna estado\n}\n\nfuncion cantidad_abiertos(estado) {\n    sea total = 0\n    para abierto en estado[\"abiertos\"] {\n        si abierto { total = total + 1 }\n    }\n    retorna total\n}\n\nsea create = crear\nsea toggle = alternar\nsea open = abrir\nsea close_all = cerrar_todo\nsea open_count = cantidad_abiertos\n" },
  { es: "tarjetas-ui", en: "ui-cards", alias: ["tarjetas_ui","ui_cards"],
    funciones: [["html","card_html"],["resumen","summary"],["iniciales","initials"],["color_fondo","background_color"]],
    fuente: "// brakvo:es\n// modulo: tarjetas-ui | ui-cards | funciones: html=card_html,resumen=summary,iniciales=initials,color_fondo=background_color\n// Tarjetas UI: HTML, resumen truncado, iniciales y color de fondo por nombre.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion html(titulo, descripcion) {\n    retorna \"<article class=\\\"tarjeta\\\"><h3>\" + _esc(titulo) + \"</h3><p>\" + _esc(descripcion) + \"</p></article>\"\n}\n\nfuncion resumen(contenido, maximo_caracteres) {\n    si maximo_caracteres <= 0 { retorna \"\" }\n    si largo(contenido) <= maximo_caracteres { retorna contenido }\n    si maximo_caracteres <= 3 {\n        sea corta = \"\"\n        para i en 0..maximo_caracteres { corta = corta + contenido[i] }\n        retorna corta\n    }\n    sea salida = \"\"\n    para i en 0..maximo_caracteres - 3 { salida = salida + contenido[i] }\n    retorna salida + \"...\"\n}\n\nfuncion _mayuscula(letra) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para j en 0..26 {\n        si minusculas[j] == letra { retorna mayusculas[j] }\n    }\n    retorna letra\n}\n\nfuncion iniciales(nombre) {\n    sea salida = \"\"\n    sea inicio_palabra = verdadero\n    para i en 0..largo(nombre) {\n        si nombre[i] == \" \" {\n            inicio_palabra = verdadero\n        } sino si inicio_palabra && largo(salida) < 2 {\n            salida = salida + _mayuscula(nombre[i])\n            inicio_palabra = falso\n        }\n    }\n    retorna salida\n}\n\nfuncion color_fondo(nombre) {\n    sea colores = [\"#e74c3c\", \"#3498db\", \"#2ecc71\", \"#f39c12\", \"#9b59b6\", \"#1abc9c\", \"#e67e22\", \"#34495e\"]\n    sea alfabeto = \"abcdefghijklmnopqrstuvwxyz\"\n    sea suma = 0\n    para i en 0..largo(nombre) {\n        para j en 0..26 {\n            si alfabeto[j] == nombre[i] || _mayuscula(alfabeto[j]) == nombre[i] { suma = suma + j + 1 }\n        }\n    }\n    retorna colores[suma % largo(colores)]\n}\n\nsea card_html = html\nsea summary = resumen\nsea initials = iniciales\nsea background_color = color_fondo\n" },
  { es: "botones-ui", en: "ui-buttons", alias: ["botones_ui","ui_buttons"],
    funciones: [["html","button_html"],["clase","class_name"],["es_variante","is_variant"],["enlace_html","link_html"]],
    fuente: "// brakvo:es\n// modulo: botones-ui | ui-buttons | funciones: html=button_html,clase=class_name,es_variante=is_variant,enlace_html=link_html\n// Botones UI: HTML, clases por variante y tamano, y enlace con estilo boton.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion es_variante(variante) {\n    retorna variante == \"primario\" || variante == \"secundario\" || variante == \"peligro\" || variante == \"exito\"\n}\n\nfuncion _variante(v) {\n    si es_variante(v) { retorna v }\n    retorna \"primario\"\n}\n\nfuncion _tamano(t) {\n    si t == \"sm\" || t == \"md\" || t == \"lg\" { retorna t }\n    retorna \"md\"\n}\n\nfuncion clase(variante, tamano) {\n    retorna \"btn btn-\" + _variante(variante) + \" btn-\" + _tamano(tamano)\n}\n\nfuncion html(contenido, variante, tamano) {\n    retorna \"<button class=\\\"\" + clase(variante, tamano) + \"\\\">\" + _esc(contenido) + \"</button>\"\n}\n\nfuncion enlace_html(contenido, ruta, variante) {\n    retorna \"<a class=\\\"\" + clase(variante, \"md\") + \"\\\" href=\\\"\" + _esc(ruta) + \"\\\">\" + _esc(contenido) + \"</a>\"\n}\n\nsea button_html = html\nsea class_name = clase\nsea is_variant = es_variante\nsea link_html = enlace_html\n" },
  { es: "alertas-ui", en: "ui-alerts", alias: ["alertas_ui","ui_alerts"],
    funciones: [["html","alert_html"],["icono","icon"],["es_tipo","is_type"],["clase","class_name"]],
    fuente: "// brakvo:es\n// modulo: alertas-ui | ui-alerts | funciones: html=alert_html,icono=icon,es_tipo=is_type,clase=class_name\n// Alertas UI: HTML con rol alert, icono y clase por tipo.\n\nfuncion _esc(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        si t[i] == \"&\" { salida = salida + \"&amp;\" }\n        sino si t[i] == \"<\" { salida = salida + \"&lt;\" }\n        sino si t[i] == \">\" { salida = salida + \"&gt;\" }\n        sino si t[i] == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + t[i] }\n    }\n    retorna salida\n}\n\nfuncion es_tipo(tipo) {\n    retorna tipo == \"exito\" || tipo == \"error\" || tipo == \"aviso\" || tipo == \"info\"\n}\n\nfuncion _tipo(t) {\n    si es_tipo(t) { retorna t }\n    retorna \"info\"\n}\n\nfuncion icono(tipo) {\n    si tipo == \"exito\" { retorna \"OK\" }\n    si tipo == \"error\" { retorna \"X\" }\n    si tipo == \"aviso\" { retorna \"!\" }\n    retorna \"i\"\n}\n\nfuncion clase(tipo) {\n    retorna \"alerta alerta-\" + _tipo(tipo)\n}\n\nfuncion html(tipo, mensaje) {\n    retorna \"<div class=\\\"\" + clase(tipo) + \"\\\" role=\\\"alert\\\"><span class=\\\"alerta-icono\\\">\" + icono(_tipo(tipo)) + \"</span>\" + _esc(mensaje) + \"</div>\"\n}\n\nsea alert_html = html\nsea icon = icono\nsea is_type = es_tipo\nsea class_name = clase\n" },
  { es: "progreso-ui", en: "ui-progress", alias: ["progreso_ui","ui_progress"],
    funciones: [["porcentaje","percent"],["html","bar_html"],["restante","remaining"],["nivel","level"]],
    fuente: "// brakvo:es\n// modulo: progreso-ui | ui-progress | funciones: porcentaje=percent,html=bar_html,restante=remaining,nivel=level\n// Progreso UI: porcentaje, barra accesible, restante y nivel.\n\nfuncion porcentaje(actual, meta) {\n    si meta <= 0 { retorna 0 }\n    retorna minimo(100, maximo(0, actual / meta * 100))\n}\n\nfuncion html(actual, meta) {\n    sea p = entero(porcentaje(actual, meta) + 0.5)\n    retorna \"<div class=\\\"progreso\\\" role=\\\"progressbar\\\" aria-valuenow=\\\"\" + texto(p) + \"\\\" aria-valuemin=\\\"0\\\" aria-valuemax=\\\"100\\\"><div class=\\\"progreso-barra\\\" style=\\\"width:\" + texto(p) + \"%\\\"></div></div>\"\n}\n\nfuncion restante(actual, meta) {\n    retorna maximo(0, meta - actual)\n}\n\nfuncion nivel(actual, meta) {\n    sea p = porcentaje(actual, meta)\n    si p >= 100 { retorna \"completo\" }\n    si p >= 67 { retorna \"alto\" }\n    si p >= 34 { retorna \"medio\" }\n    retorna \"bajo\"\n}\n\nsea percent = porcentaje\nsea bar_html = html\nsea remaining = restante\nsea level = nivel\n" },
  { es: "estrellas-ui", en: "ui-stars", alias: ["estrellas_ui","ui_stars"],
    funciones: [["html","stars_html"],["texto","text"],["porcentaje","percent"],["redondear_media","round_half"]],
    fuente: "// brakvo:es\n// modulo: estrellas-ui | ui-stars | funciones: html=stars_html,texto=text,porcentaje=percent,redondear_media=round_half\n// Estrellas UI: HTML de 5 estrellas, texto, porcentaje y redondeo a media.\n\nfuncion redondear_media(calificacion) {\n    sea c = minimo(5, maximo(0, calificacion))\n    retorna entero(c * 2 + 0.5) / 2\n}\n\nfuncion porcentaje(calificacion) {\n    retorna minimo(5, maximo(0, calificacion)) / 5 * 100\n}\n\nfuncion _numero(x) {\n    sea digitos = \"0123456789\"\n    sea entera = entero(x)\n    sea salida = digitos[entera]\n    si x > entera { salida = salida + \".5\" }\n    retorna salida\n}\n\nfuncion texto(calificacion) {\n    retorna _numero(redondear_media(calificacion)) + \" de 5\"\n}\n\nfuncion html(calificacion) {\n    sea c = redondear_media(calificacion)\n    sea salida = \"<span class=\\\"estrellas\\\" aria-label=\\\"\" + texto(calificacion) + \"\\\">\"\n    para i en 1..6 {\n        si c >= i {\n            salida = salida + \"<span class=\\\"estrella llena\\\">*</span>\"\n        } sino si c >= i - 0.5 {\n            salida = salida + \"<span class=\\\"estrella media\\\">*</span>\"\n        } sino {\n            salida = salida + \"<span class=\\\"estrella vacia\\\">*</span>\"\n        }\n    }\n    retorna salida + \"</span>\"\n}\n\nsea stars_html = html\nsea text = texto\nsea percent = porcentaje\nsea round_half = redondear_media\n" },
  { es: "precios-ui", en: "ui-pricing", alias: ["precios_ui","ui_pricing"],
    funciones: [["formato","format"],["insignia_descuento","discount_badge"],["por_mes","per_month"],["es_oferta","is_deal"]],
    fuente: "// brakvo:es\n// modulo: precios-ui | ui-pricing | funciones: formato=format,insignia_descuento=discount_badge,por_mes=per_month,es_oferta=is_deal\n// Precios UI: formato moneda, insignia de descuento, por mes y oferta.\n\nfuncion _entero_texto(n) {\n    si n == 0 { retorna \"0\" }\n    sea digitos = \"0123456789\"\n    sea salida = \"\"\n    sea valor = n\n    sea grupo = 0\n    mientras valor > 0 {\n        si grupo == 3 {\n            salida = \",\" + salida\n            grupo = 0\n        }\n        salida = digitos[valor % 10] + salida\n        valor = entero(valor / 10)\n        grupo = grupo + 1\n    }\n    retorna salida\n}\n\nfuncion formato(monto) {\n    sea signo = \"\"\n    sea valor = monto\n    si valor < 0 {\n        signo = \"-\"\n        valor = 0 - valor\n    }\n    sea centavos = entero(valor * 100 + 0.5)\n    sea dolares = entero(centavos / 100)\n    sea resto = centavos % 100\n    sea digitos = \"0123456789\"\n    retorna signo + \"$\" + _entero_texto(dolares) + \".\" + digitos[entero(resto / 10)] + digitos[resto % 10]\n}\n\nfuncion es_oferta(precio, antes) {\n    retorna antes > 0 && precio >= 0 && precio < antes\n}\n\nfuncion insignia_descuento(precio, antes) {\n    si !es_oferta(precio, antes) { retorna \"\" }\n    sea pct = entero((1 - precio / antes) * 100 + 0.5)\n    retorna \"-\" + texto(pct) + \"%\"\n}\n\nfuncion por_mes(total, meses) {\n    si meses <= 0 { retorna total }\n    retorna total / meses\n}\n\nsea format = formato\nsea discount_badge = insignia_descuento\nsea per_month = por_mes\nsea is_deal = es_oferta\n" },
  { es: "carrito-ui", en: "ui-cart", alias: ["carrito_ui","ui_cart"],
    funciones: [["total","total"],["cantidad_items","item_count"],["agregar","add"],["quitar","remove"],["resumen","summary"]],
    fuente: "// brakvo:es\n// modulo: carrito-ui | ui-cart | funciones: total=total,cantidad_items=item_count,agregar=add,quitar=remove,resumen=summary\n// Carrito UI: total, cantidad, agregar en el sitio sumando duplicados, quitar y resumen.\n\nfuncion total(items) {\n    sea suma = 0\n    para item en items { suma = suma + item[\"precio\"] * item[\"cantidad\"] }\n    retorna suma\n}\n\nfuncion cantidad_items(items) {\n    sea suma = 0\n    para item en items { suma = suma + item[\"cantidad\"] }\n    retorna suma\n}\n\nfuncion agregar(items, nuevo) {\n    para item en items {\n        si item[\"nombre\"] == nuevo[\"nombre\"] {\n            item[\"cantidad\"] = item[\"cantidad\"] + nuevo[\"cantidad\"]\n            retorna items\n        }\n    }\n    retorna items + [nuevo]\n}\n\nfuncion quitar(items, nombre) {\n    sea salida = []\n    para item en items {\n        si item[\"nombre\"] != nombre { salida = salida + [item] }\n    }\n    retorna salida\n}\n\nfuncion resumen(items) {\n    retorna {\"total\": total(items), \"cantidad\": cantidad_items(items), \"productos\": largo(items)}\n}\n\nsea total = total\nsea item_count = cantidad_items\nsea add = agregar\nsea remove = quitar\nsea summary = resumen\n" },
  { es: "registro-ui", en: "ui-signup", alias: ["registro_ui","ui_signup"],
    funciones: [["es_email","is_email"],["validar","validate"],["clave_ok","password_ok"],["progreso","progress"]],
    fuente: "// brakvo:es\n// modulo: registro-ui | ui-signup | funciones: es_email=is_email,validar=validate,clave_ok=password_ok,progreso=progress\n// Registro UI: validacion de nombre, correo y clave, con progreso.\n\nfuncion _minusculas(t) {\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && t[inicio] == \" \" { inicio = inicio + 1 }\n    mientras fin > inicio && t[fin - 1] == \" \" { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion es_email(correo) {\n    sea s = _minusculas(_recortar(correo))\n    sea arroba = 0 - 1\n    sea punto = 0 - 1\n    para i en 0..largo(s) {\n        si s[i] == \" \" { retorna falso }\n        si s[i] == \"@\" {\n            si arroba >= 0 { retorna falso }\n            arroba = i\n        }\n        si s[i] == \".\" && arroba >= 0 && i > arroba { punto = i }\n    }\n    retorna arroba > 0 && punto > arroba + 1 && punto < largo(s) - 1\n}\n\nfuncion _tiene(clave, conjunto) {\n    para i en 0..largo(clave) {\n        para j en 0..largo(conjunto) {\n            si clave[i] == conjunto[j] { retorna verdadero }\n        }\n    }\n    retorna falso\n}\n\nfuncion clave_ok(clave) {\n    retorna largo(clave) >= 8 && _tiene(clave, \"0123456789\") && _tiene(clave, \"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ\")\n}\n\nfuncion validar(nombre, correo, clave) {\n    sea errores = []\n    si largo(_recortar(nombre)) < 2 { agregar(errores, \"nombre corto\") }\n    si !es_email(correo) { agregar(errores, \"correo invalido\") }\n    si !clave_ok(clave) { agregar(errores, \"clave debil\") }\n    retorna errores\n}\n\nfuncion progreso(nombre, correo, clave) {\n    sea buenos = 0\n    si largo(_recortar(nombre)) >= 2 { buenos = buenos + 1 }\n    si es_email(correo) { buenos = buenos + 1 }\n    si clave_ok(clave) { buenos = buenos + 1 }\n    si buenos == 3 { retorna 100 }\n    si buenos == 2 { retorna 67 }\n    si buenos == 1 { retorna 33 }\n    retorna 0\n}\n\nsea is_email = es_email\nsea validate = validar\nsea password_ok = clave_ok\nsea progress = progreso\n" },
  { es: "inicio-sesion-ui", en: "ui-login", alias: ["inicio_sesion_ui","ui_login"],
    funciones: [["es_email","is_email"],["validar","validate"],["intentos_restantes","attempts_left"],["bloqueado","is_locked"]],
    fuente: "// brakvo:es\n// modulo: inicio-sesion-ui | ui-login | funciones: es_email=is_email,validar=validate,intentos_restantes=attempts_left,bloqueado=is_locked\n// Inicio de sesion: correo valido, clave minima, intentos y bloqueo.\n\nfuncion _posicion(t, buscado) {\n    para i en 0..largo(t) { si t[i] == buscado { retorna i } }\n    retorna 0 - 1\n}\n\nfuncion es_email(correo) {\n    sea arroba = _posicion(correo, \"@\")\n    si arroba <= 0 { retorna falso }\n    si arroba >= largo(correo) - 3 { retorna falso }\n    sea punto = falso\n    para i en arroba + 1..largo(correo) {\n        si correo[i] == \"@\" { retorna falso }\n        si correo[i] == \" \" { retorna falso }\n        si correo[i] == \".\" && i > arroba + 1 && i < largo(correo) - 1 { punto = verdadero }\n    }\n    retorna punto\n}\n\nfuncion validar(correo, clave) {\n    si es_email(correo) == falso { retorna \"correo_invalido\" }\n    si largo(clave) < 8 { retorna \"clave_corta\" }\n    retorna \"\"\n}\n\nfuncion intentos_restantes(maximo_intentos, usados) {\n    si usados >= maximo_intentos { retorna 0 }\n    retorna maximo_intentos - usados\n}\n\nfuncion bloqueado(usados, maximo_intentos) {\n    retorna maximo_intentos > 0 && usados >= maximo_intentos\n}\n\nsea is_email = es_email\nsea validate = validar\nsea attempts_left = intentos_restantes\nsea is_locked = bloqueado\n" },
  { es: "perfil-ui", en: "ui-profile", alias: ["perfil_ui","ui_profile"],
    funciones: [["iniciales","initials"],["nombre_visible","display_name"],["url_perfil","profile_url"],["completitud","completeness"]],
    fuente: "// brakvo:es\n// modulo: perfil-ui | ui-profile | funciones: iniciales=initials,nombre_visible=display_name,url_perfil=profile_url,completitud=completeness\n// Perfil: iniciales, nombre visible, URL publica y completitud del perfil.\n\nfuncion _mayuscula(c) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    para i en 0..26 { si minusculas[i] == c { retorna mayusculas[i] } }\n    retorna c\n}\n\nfuncion _minusculas(t) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si mayusculas[j] == letra { letra = minusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion _recortar(t) {\n    sea inicio = 0\n    sea fin = largo(t)\n    mientras inicio < fin && t[inicio] == \" \" { inicio = inicio + 1 }\n    mientras fin > inicio && t[fin - 1] == \" \" { fin = fin - 1 }\n    sea salida = \"\"\n    para i en inicio..fin { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion iniciales(nombre) {\n    sea limpio = _recortar(nombre)\n    si largo(limpio) == 0 { retorna \"?\" }\n    sea primera = _mayuscula(limpio[0])\n    sea ultima = \"\"\n    para i en 1..largo(limpio) {\n        si limpio[i - 1] == \" \" && limpio[i] != \" \" { ultima = _mayuscula(limpio[i]) }\n    }\n    retorna primera + ultima\n}\n\nfuncion nombre_visible(nombre, apodo) {\n    si largo(_recortar(apodo)) > 0 { retorna _recortar(apodo) }\n    retorna _recortar(nombre)\n}\n\nfuncion url_perfil(base, usuario) {\n    sea raiz = _recortar(base)\n    mientras largo(raiz) > 0 && raiz[largo(raiz) - 1] == \"/\" {\n        sea corta = \"\"\n        para i en 0..largo(raiz) - 1 { corta = corta + raiz[i] }\n        raiz = corta\n    }\n    sea slug = \"\"\n    sea limpio = _minusculas(_recortar(usuario))\n    para i en 0..largo(limpio) {\n        si limpio[i] == \" \" { slug = slug + \"_\" } sino { slug = slug + limpio[i] }\n    }\n    retorna raiz + \"/@\" + slug\n}\n\nfuncion completitud(perfil) {\n    sea campos = [\"nombre\", \"foto\", \"bio\", \"ciudad\"]\n    sea llenos = 0\n    para campo en campos {\n        para clave en claves(perfil) {\n            si clave == campo && largo(_recortar(perfil[clave])) > 0 { llenos = llenos + 1 }\n        }\n    }\n    retorna llenos * 25\n}\n\nsea initials = iniciales\nsea display_name = nombre_visible\nsea profile_url = url_perfil\nsea completeness = completitud\n" },
  { es: "comentarios-ui", en: "ui-comments", alias: ["comentarios_ui","ui_comments"],
    funciones: [["html","comment_html"],["contar_palabras","word_count"],["es_valido","is_valid"],["tiempo_relativo","relative_time"]],
    fuente: "// brakvo:es\n// modulo: comentarios-ui | ui-comments | funciones: html=comment_html,contar_palabras=word_count,es_valido=is_valid,tiempo_relativo=relative_time\n// Comentarios: HTML seguro escapado, conteo, validez y tiempo relativo.\n\nfuncion html(comentario) {\n    sea salida = \"\"\n    para i en 0..largo(comentario) {\n        sea c = comentario[i]\n        si c == \"&\" { salida = salida + \"&amp;\" }\n        sino si c == \"<\" { salida = salida + \"&lt;\" }\n        sino si c == \">\" { salida = salida + \"&gt;\" }\n        sino si c == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino si c == \"\\n\" { salida = salida + \"<br>\" }\n        sino { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion contar_palabras(comentario) {\n    sea total = 0\n    sea dentro = falso\n    para i en 0..largo(comentario) {\n        si comentario[i] == \" \" || comentario[i] == \"\\n\" || comentario[i] == \"\\t\" {\n            dentro = falso\n        } sino si dentro == falso {\n            dentro = verdadero\n            total = total + 1\n        }\n    }\n    retorna total\n}\n\nfuncion es_valido(comentario, minimo_largo, maximo_largo) {\n    sea limpio = 0\n    para i en 0..largo(comentario) {\n        si comentario[i] != \" \" && comentario[i] != \"\\n\" { limpio = limpio + 1 }\n    }\n    retorna limpio >= minimo_largo && largo(comentario) <= maximo_largo\n}\n\nfuncion tiempo_relativo(segundos) {\n    si segundos < 60 { retorna \"ahora\" }\n    si segundos < 3600 { retorna \"hace \" + texto(entero(segundos / 60)) + \" min\" }\n    si segundos < 86400 { retorna \"hace \" + texto(entero(segundos / 3600)) + \" h\" }\n    retorna \"hace \" + texto(entero(segundos / 86400)) + \" d\"\n}\n\nsea comment_html = html\nsea word_count = contar_palabras\nsea is_valid = es_valido\nsea relative_time = tiempo_relativo\n" },
  { es: "reacciones", en: "reactions", alias: [],
    funciones: [["contar","count"],["total","total"],["dominante","top"],["alternar","toggle"]],
    fuente: "// brakvo:es\n// modulo: reacciones | reactions | funciones: contar=count,total=total,dominante=top,alternar=toggle\n// Reacciones: conteo por tipo, total, la dominante y alternar una reaccion.\n\nfuncion contar(reacciones, tipo) {\n    sea n = 0\n    para r en reacciones { si r == tipo { n = n + 1 } }\n    retorna n\n}\n\nfuncion total(reacciones) {\n    retorna largo(reacciones)\n}\n\nfuncion dominante(reacciones) {\n    sea mejor = \"\"\n    sea mejor_n = 0\n    para r en reacciones {\n        sea n = contar(reacciones, r)\n        si n > mejor_n { mejor_n = n; mejor = r }\n    }\n    retorna mejor\n}\n\nfuncion alternar(reacciones, tipo) {\n    sea salida = []\n    si contar(reacciones, tipo) > 0 {\n        para r en reacciones { si r != tipo { agregar(salida, r) } }\n    } sino {\n        para r en reacciones { agregar(salida, r) }\n        agregar(salida, tipo)\n    }\n    retorna salida\n}\n\nsea count = contar\nsea top = dominante\nsea toggle = alternar\n" },
  { es: "compartir", en: "sharing", alias: [],
    funciones: [["url_whatsapp","whatsapp_url"],["url_x","x_url"],["url_facebook","facebook_url"],["url_correo","email_url"],["texto","text"]],
    fuente: "// brakvo:es\n// modulo: compartir | sharing | funciones: url_whatsapp=whatsapp_url,url_x=x_url,url_facebook=facebook_url,url_correo=email_url,texto=text\n// Compartir: enlaces de WhatsApp, X, Facebook y correo con texto codificado.\n\nfuncion _codificar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        si c == \" \" { salida = salida + \"%20\" }\n        sino si c == \"&\" { salida = salida + \"%26\" }\n        sino si c == \"?\" { salida = salida + \"%3F\" }\n        sino si c == \"#\" { salida = salida + \"%23\" }\n        sino si c == \"=\" { salida = salida + \"%3D\" }\n        sino si c == \"+\" { salida = salida + \"%2B\" }\n        sino si c == \":\" { salida = salida + \"%3A\" }\n        sino si c == \"/\" { salida = salida + \"%2F\" }\n        sino si c == \"\\n\" { salida = salida + \"%0A\" }\n        sino { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion texto(titulo, url) {\n    si largo(titulo) == 0 { retorna url }\n    retorna titulo + \" \" + url\n}\n\nfuncion url_whatsapp(titulo, url) {\n    retorna \"https://wa.me/?text=\" + _codificar(texto(titulo, url))\n}\n\nfuncion url_x(titulo, url) {\n    retorna \"https://twitter.com/intent/tweet?text=\" + _codificar(titulo) + \"&url=\" + _codificar(url)\n}\n\nfuncion url_facebook(url) {\n    retorna \"https://www.facebook.com/sharer/sharer.php?u=\" + _codificar(url)\n}\n\nfuncion url_correo(asunto, cuerpo) {\n    retorna \"mailto:?subject=\" + _codificar(asunto) + \"&body=\" + _codificar(cuerpo)\n}\n\nsea whatsapp_url = url_whatsapp\nsea x_url = url_x\nsea facebook_url = url_facebook\nsea email_url = url_correo\nsea text = texto\n" },
  { es: "meta-etiquetas", en: "meta-tags", alias: ["meta_etiquetas","meta_tags"],
    funciones: [["descripcion","description"],["og","open_graph"],["twitter","twitter_card"],["canonica","canonical"]],
    fuente: "// brakvo:es\n// modulo: meta-etiquetas | meta-tags | funciones: descripcion=description,og=open_graph,twitter=twitter_card,canonica=canonical\n// Meta etiquetas: descripcion, Open Graph, Twitter Card y canonica escapadas.\n\nfuncion _escapar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        si c == \"&\" { salida = salida + \"&amp;\" }\n        sino si c == \"<\" { salida = salida + \"&lt;\" }\n        sino si c == \">\" { salida = salida + \"&gt;\" }\n        sino si c == \"\\\"\" { salida = salida + \"&quot;\" }\n        sino { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion _recortar_a(t, maximo_largo) {\n    si largo(t) <= maximo_largo { retorna t }\n    sea salida = \"\"\n    para i en 0..maximo_largo { salida = salida + t[i] }\n    retorna salida\n}\n\nfuncion descripcion(texto_desc) {\n    retorna \"<meta name=\\\"description\\\" content=\\\"\" + _escapar(_recortar_a(texto_desc, 160)) + \"\\\">\"\n}\n\nfuncion og(titulo, texto_desc, url, imagen) {\n    sea salida = \"<meta property=\\\"og:title\\\" content=\\\"\" + _escapar(titulo) + \"\\\">\"\n    salida = salida + \"<meta property=\\\"og:description\\\" content=\\\"\" + _escapar(_recortar_a(texto_desc, 200)) + \"\\\">\"\n    salida = salida + \"<meta property=\\\"og:url\\\" content=\\\"\" + _escapar(url) + \"\\\">\"\n    si largo(imagen) > 0 {\n        salida = salida + \"<meta property=\\\"og:image\\\" content=\\\"\" + _escapar(imagen) + \"\\\">\"\n    }\n    retorna salida\n}\n\nfuncion twitter(titulo, texto_desc, imagen) {\n    sea tipo = \"summary\"\n    si largo(imagen) > 0 { tipo = \"summary_large_image\" }\n    sea salida = \"<meta name=\\\"twitter:card\\\" content=\\\"\" + tipo + \"\\\">\"\n    salida = salida + \"<meta name=\\\"twitter:title\\\" content=\\\"\" + _escapar(titulo) + \"\\\">\"\n    salida = salida + \"<meta name=\\\"twitter:description\\\" content=\\\"\" + _escapar(_recortar_a(texto_desc, 200)) + \"\\\">\"\n    si largo(imagen) > 0 {\n        salida = salida + \"<meta name=\\\"twitter:image\\\" content=\\\"\" + _escapar(imagen) + \"\\\">\"\n    }\n    retorna salida\n}\n\nfuncion canonica(url) {\n    retorna \"<link rel=\\\"canonical\\\" href=\\\"\" + _escapar(url) + \"\\\">\"\n}\n\nsea description = descripcion\nsea open_graph = og\nsea twitter_card = twitter\nsea canonical = canonica\n" },
  { es: "sitemap", en: "sitemap-tools", alias: ["sitemap_tools"],
    funciones: [["xml","sitemap_xml"],["es_valida","is_valid_url"],["prioridad","priority"],["frecuencia","changefreq"]],
    fuente: "// brakvo:es\n// modulo: sitemap | sitemap-tools | funciones: xml=sitemap_xml,es_valida=is_valid_url,prioridad=priority,frecuencia=changefreq\n// Sitemap: XML de URLs con prioridad y frecuencia de cambio.\n\nfuncion _empieza(t, prefijo) {\n    si largo(t) < largo(prefijo) { retorna falso }\n    para i en 0..largo(prefijo) { si t[i] != prefijo[i] { retorna falso } }\n    retorna verdadero\n}\n\nfuncion _escapar(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        si c == \"&\" { salida = salida + \"&amp;\" }\n        sino si c == \"<\" { salida = salida + \"&lt;\" }\n        sino si c == \">\" { salida = salida + \"&gt;\" }\n        sino { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion es_valida(url) {\n    si _empieza(url, \"https://\") == falso && _empieza(url, \"http://\") == falso { retorna falso }\n    sea punto = falso\n    para i en 8..largo(url) {\n        si url[i] == \" \" { retorna falso }\n        si url[i] == \".\" { punto = verdadero }\n    }\n    retorna punto && largo(url) > 12\n}\n\nfuncion prioridad(nivel) {\n    si nivel == \"alta\" { retorna 1 }\n    si nivel == \"media\" { retorna 0.5 }\n    retorna 0.1\n}\n\nfuncion frecuencia(dias) {\n    si dias <= 1 { retorna \"daily\" }\n    si dias <= 7 { retorna \"weekly\" }\n    si dias <= 31 { retorna \"monthly\" }\n    retorna \"yearly\"\n}\n\nfuncion xml(entradas) {\n    sea salida = \"<?xml version=\\\"1.0\\\" encoding=\\\"UTF-8\\\"?><urlset xmlns=\\\"http://www.sitemaps.org/schemas/sitemap/0.9\\\">\"\n    para e en entradas {\n        salida = salida + \"<url><loc>\" + _escapar(e[\"url\"]) + \"</loc>\"\n        salida = salida + \"<changefreq>\" + e[\"frecuencia\"] + \"</changefreq>\"\n        salida = salida + \"<priority>\" + texto(e[\"prioridad\"]) + \"</priority></url>\"\n    }\n    retorna salida + \"</urlset>\"\n}\n\nsea sitemap_xml = xml\nsea is_valid_url = es_valida\nsea priority = prioridad\nsea changefreq = frecuencia\n" },
  { es: "pwa", en: "pwa-tools", alias: ["pwa_tools"],
    funciones: [["manifiesto","manifest"],["es_instalable","is_installable"],["meta_tema","theme_meta"],["nombre_corto","short_name"]],
    fuente: "// brakvo:es\n// modulo: pwa | pwa-tools | funciones: manifiesto=manifest,es_instalable=is_installable,meta_tema=theme_meta,nombre_corto=short_name\n// PWA: manifiesto JSON, instalabilidad, meta de tema y nombre corto.\n\nfuncion _escapar_json(t) {\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea c = t[i]\n        si c == \"\\\"\" { salida = salida + \"\\\\\\\"\" }\n        sino si c == \"\\\\\" { salida = salida + \"\\\\\\\\\" }\n        sino { salida = salida + c }\n    }\n    retorna salida\n}\n\nfuncion nombre_corto(nombre) {\n    sea salida = \"\"\n    para i en 0..largo(nombre) {\n        si nombre[i] == \" \" && largo(salida) > 0 { retorna salida }\n        si largo(salida) < 12 && nombre[i] != \" \" { salida = salida + nombre[i] }\n    }\n    retorna salida\n}\n\nfuncion manifiesto(nombre, corto, url_inicio, color) {\n    sea salida = \"{\\\"name\\\":\\\"\" + _escapar_json(nombre) + \"\\\"\"\n    salida = salida + \",\\\"short_name\\\":\\\"\" + _escapar_json(corto) + \"\\\"\"\n    salida = salida + \",\\\"start_url\\\":\\\"\" + _escapar_json(url_inicio) + \"\\\"\"\n    salida = salida + \",\\\"display\\\":\\\"standalone\\\"\"\n    salida = salida + \",\\\"theme_color\\\":\\\"\" + _escapar_json(color) + \"\\\"\"\n    salida = salida + \",\\\"background_color\\\":\\\"\" + _escapar_json(color) + \"\\\"}\"\n    retorna salida\n}\n\nfuncion es_instalable(datos) {\n    sea tiene_nombre = falso\n    sea tiene_inicio = falso\n    sea tiene_display = falso\n    sea iconos = 0\n    para clave en claves(datos) {\n        si clave == \"nombre\" && largo(datos[clave]) > 0 { tiene_nombre = verdadero }\n        si clave == \"url_inicio\" && largo(datos[clave]) > 0 { tiene_inicio = verdadero }\n        si clave == \"display\" && (datos[clave] == \"standalone\" || datos[clave] == \"fullscreen\") { tiene_display = verdadero }\n        si clave == \"iconos\" { iconos = datos[clave] }\n    }\n    retorna tiene_nombre && tiene_inicio && tiene_display && iconos >= 1\n}\n\nfuncion meta_tema(color) {\n    retorna \"<meta name=\\\"theme-color\\\" content=\\\"\" + color + \"\\\">\"\n}\n\nsea manifest = manifiesto\nsea is_installable = es_instalable\nsea theme_meta = meta_tema\nsea short_name = nombre_corto\n" },
  { es: "contabilidad", en: "accounting", alias: [],
    funciones: [["debe_haber","debit_credit"],["saldo","balance"],["cuadra","is_balanced"],["por_cuenta","by_account"]],
    fuente: "// brakvo:es\n// modulo: contabilidad | accounting | funciones: debe_haber=debit_credit,saldo=balance,cuadra=is_balanced,por_cuenta=by_account\n// Contabilidad: asientos {cuenta, debe, haber}, totales, saldo y cuadre.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion debe_haber(asientos) {\n    sea debe = 0\n    sea haber = 0\n    para a en asientos { debe = debe + a[\"debe\"]; haber = haber + a[\"haber\"] }\n    retorna {\"debe\": _red2(debe), \"haber\": _red2(haber)}\n}\n\nfuncion saldo(asientos, cuenta) {\n    sea suma = 0\n    para a en asientos {\n        si a[\"cuenta\"] == cuenta { suma = suma + a[\"debe\"] - a[\"haber\"] }\n    }\n    retorna _red2(suma)\n}\n\nfuncion cuadra(asientos) {\n    sea totales = debe_haber(asientos)\n    retorna totales[\"debe\"] > 0 && totales[\"debe\"] == totales[\"haber\"]\n}\n\nfuncion por_cuenta(asientos) {\n    sea salida = {}\n    para a en asientos {\n        sea visto = falso\n        para clave en claves(salida) { si clave == a[\"cuenta\"] { visto = verdadero } }\n        si visto == falso { salida[a[\"cuenta\"]] = saldo(asientos, a[\"cuenta\"]) }\n    }\n    retorna salida\n}\n\nsea debit_credit = debe_haber\nsea balance = saldo\nsea is_balanced = cuadra\nsea by_account = por_cuenta\n" },
  { es: "libro-mayor", en: "ledger", alias: ["libro_mayor"],
    funciones: [["registrar","record"],["cuentas","accounts"],["saldo_cuenta","account_balance"],["saldo_acumulado","running_balance"]],
    fuente: "// brakvo:es\n// modulo: libro-mayor | ledger | funciones: registrar=record,cuentas=accounts,saldo_cuenta=account_balance,saldo_acumulado=running_balance\n// Libro mayor: registrar asientos, cuentas unicas y saldo acumulado.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion registrar(asientos, cuenta, debe, haber) {\n    sea salida = []\n    para a en asientos { agregar(salida, a) }\n    agregar(salida, {\"cuenta\": cuenta, \"debe\": debe, \"haber\": haber})\n    retorna salida\n}\n\nfuncion cuentas(asientos) {\n    sea salida = []\n    para a en asientos {\n        sea visto = falso\n        para c en salida { si c == a[\"cuenta\"] { visto = verdadero } }\n        si visto == falso { agregar(salida, a[\"cuenta\"]) }\n    }\n    retorna salida\n}\n\nfuncion saldo_cuenta(asientos, cuenta) {\n    sea suma = 0\n    para a en asientos {\n        si a[\"cuenta\"] == cuenta { suma = suma + a[\"debe\"] - a[\"haber\"] }\n    }\n    retorna _red2(suma)\n}\n\nfuncion saldo_acumulado(asientos, cuenta) {\n    sea salida = []\n    sea suma = 0\n    para a en asientos {\n        si a[\"cuenta\"] == cuenta {\n            suma = suma + a[\"debe\"] - a[\"haber\"]\n            agregar(salida, _red2(suma))\n        }\n    }\n    retorna salida\n}\n\nsea record = registrar\nsea accounts = cuentas\nsea account_balance = saldo_cuenta\nsea running_balance = saldo_acumulado\n" },
  { es: "balances", en: "balance-sheets", alias: ["balance_sheets"],
    funciones: [["activo_total","total_assets"],["pasivo_total","total_liabilities"],["patrimonio","equity"],["cuadra","is_balanced"],["razon_corriente","current_ratio"]],
    fuente: "// brakvo:es\n// modulo: balances | balance-sheets | funciones: activo_total=total_assets,pasivo_total=total_liabilities,patrimonio=equity,cuadra=is_balanced,razon_corriente=current_ratio\n// Balance general: activos, pasivos, patrimonio, cuadre y razon corriente.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _suma(valores) {\n    sea suma = 0\n    para v en valores { suma = suma + v }\n    retorna _red2(suma)\n}\n\nfuncion activo_total(activos) { retorna _suma(activos) }\n\nfuncion pasivo_total(pasivos) { retorna _suma(pasivos) }\n\nfuncion patrimonio(activos, pasivos) {\n    retorna _red2(activo_total(activos) - pasivo_total(pasivos))\n}\n\nfuncion cuadra(activos, pasivos, patrimonio_valor) {\n    retorna _red2(pasivo_total(pasivos) + patrimonio_valor) == activo_total(activos)\n}\n\nfuncion razon_corriente(activo_corriente, pasivo_corriente) {\n    si pasivo_corriente <= 0 { retorna 0 }\n    retorna _red2(activo_corriente / pasivo_corriente)\n}\n\nsea total_assets = activo_total\nsea total_liabilities = pasivo_total\nsea equity = patrimonio\nsea is_balanced = cuadra\nsea current_ratio = razon_corriente\n" },
  { es: "flujo-caja", en: "cash-flow", alias: ["flujo_caja","cash_flow"],
    funciones: [["neto","net"],["acumulado","cumulative"],["promedio_mensual","monthly_average"],["meses_reserva","runway_months"],["es_positivo","is_positive"]],
    fuente: "// brakvo:es\n// modulo: flujo-caja | cash-flow | funciones: neto=net,acumulado=cumulative,promedio_mensual=monthly_average,meses_reserva=runway_months,es_positivo=is_positive\n// Flujo de caja: neto, acumulado mes a mes, promedio y meses de reserva.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion neto(flujos) {\n    sea suma = 0\n    para f en flujos { suma = suma + f }\n    retorna _red2(suma)\n}\n\nfuncion acumulado(flujos) {\n    sea salida = []\n    sea suma = 0\n    para f en flujos { suma = suma + f; agregar(salida, _red2(suma)) }\n    retorna salida\n}\n\nfuncion promedio_mensual(flujos) {\n    si largo(flujos) == 0 { retorna 0 }\n    retorna _red2(neto(flujos) / largo(flujos))\n}\n\nfuncion meses_reserva(saldo, gasto_mensual) {\n    si gasto_mensual <= 0 { retorna 0 }\n    retorna _red2(saldo / gasto_mensual)\n}\n\nfuncion es_positivo(flujos) {\n    retorna neto(flujos) > 0\n}\n\nsea net = neto\nsea cumulative = acumulado\nsea monthly_average = promedio_mensual\nsea runway_months = meses_reserva\nsea is_positive = es_positivo\n" },
  { es: "cuentas-cobrar", en: "accounts-receivable", alias: ["cuentas_cobrar","accounts_receivable"],
    funciones: [["total_pendiente","total_due"],["vencidas","overdue"],["dias_vencida","days_overdue"],["antiguedad","aging"]],
    fuente: "// brakvo:es\n// modulo: cuentas-cobrar | accounts-receivable | funciones: total_pendiente=total_due,vencidas=overdue,dias_vencida=days_overdue,antiguedad=aging\n// Cuentas por cobrar: facturas {cliente, monto, vence_en} en dias; negativo = vencida.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _total(facturas) {\n    sea suma = 0\n    para f en facturas { suma = suma + f[\"monto\"] }\n    retorna _red2(suma)\n}\n\nfuncion total_pendiente(facturas) { retorna _total(facturas) }\n\nfuncion vencidas(facturas) {\n    sea salida = []\n    para f en facturas { si f[\"vence_en\"] < 0 { agregar(salida, f) } }\n    retorna salida\n}\n\nfuncion dias_vencida(factura) {\n    si factura[\"vence_en\"] >= 0 { retorna 0 }\n    retorna 0 - factura[\"vence_en\"]\n}\n\nfuncion antiguedad(facturas) {\n    sea salida = {\"corriente\": 0, \"vencida_1_30\": 0, \"vencida_31_60\": 0, \"vencida_mas_60\": 0}\n    para f en facturas {\n        sea dias = dias_vencida(f)\n        si dias == 0 { salida[\"corriente\"] = salida[\"corriente\"] + f[\"monto\"] }\n        sino si dias <= 30 { salida[\"vencida_1_30\"] = salida[\"vencida_1_30\"] + f[\"monto\"] }\n        sino si dias <= 60 { salida[\"vencida_31_60\"] = salida[\"vencida_31_60\"] + f[\"monto\"] }\n        sino { salida[\"vencida_mas_60\"] = salida[\"vencida_mas_60\"] + f[\"monto\"] }\n    }\n    retorna salida\n}\n\nsea total_due = total_pendiente\nsea overdue = vencidas\nsea days_overdue = dias_vencida\nsea aging = antiguedad\n" },
  { es: "cuentas-pagar", en: "accounts-payable", alias: ["cuentas_pagar","accounts_payable"],
    funciones: [["total_pendiente","total_due"],["por_vencer","due_soon"],["vencidas","overdue"],["prioridad","payment_priority"]],
    fuente: "// brakvo:es\n// modulo: cuentas-pagar | accounts-payable | funciones: total_pendiente=total_due,por_vencer=due_soon,vencidas=overdue,prioridad=payment_priority\n// Cuentas por pagar: facturas {proveedor, monto, vence_en} en dias; negativo = vencida.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _total(facturas) {\n    sea suma = 0\n    para f en facturas { suma = suma + f[\"monto\"] }\n    retorna _red2(suma)\n}\n\nfuncion total_pendiente(facturas) { retorna _total(facturas) }\n\nfuncion por_vencer(facturas, dias) {\n    sea salida = []\n    para f en facturas {\n        si f[\"vence_en\"] >= 0 && f[\"vence_en\"] <= dias { agregar(salida, f) }\n    }\n    retorna salida\n}\n\nfuncion vencidas(facturas) {\n    sea salida = []\n    para f en facturas { si f[\"vence_en\"] < 0 { agregar(salida, f) } }\n    retorna salida\n}\n\nfuncion prioridad(factura) {\n    si factura[\"vence_en\"] <= 3 { retorna \"alta\" }\n    si factura[\"vence_en\"] <= 7 { retorna \"media\" }\n    retorna \"baja\"\n}\n\nsea total_due = total_pendiente\nsea due_soon = por_vencer\nsea overdue = vencidas\nsea payment_priority = prioridad\n" },
  { es: "cotizaciones", en: "quotes", alias: [],
    funciones: [["total","total"],["valida_hasta","valid_until"],["es_vigente","is_valid"],["numero","number"],["descuento_total","total_discount"]],
    fuente: "// brakvo:es\n// modulo: cotizaciones | quotes | funciones: total=total,valida_hasta=valid_until,es_vigente=is_valid,numero=number,descuento_total=total_discount\n// Cotizaciones: items {precio, cantidad}, impuesto, vigencia y numero.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _subtotal(items) {\n    sea suma = 0\n    para item en items { suma = suma + item[\"precio\"] * item[\"cantidad\"] }\n    retorna suma\n}\n\nfuncion _rellenar(n, ancho) {\n    sea salida = texto(n)\n    mientras largo(salida) < ancho { salida = \"0\" + salida }\n    retorna salida\n}\n\nfuncion total(items, impuesto_pct) {\n    retorna _red2(_subtotal(items) * (1 + impuesto_pct / 100))\n}\n\nfuncion valida_hasta(dia_emision, dias_validez) {\n    retorna dia_emision + dias_validez\n}\n\nfuncion es_vigente(dia_hoy, dia_vence) {\n    retorna dia_hoy <= dia_vence\n}\n\nfuncion numero(prefijo, consecutivo) {\n    retorna prefijo + \"-\" + _rellenar(consecutivo, 4)\n}\n\nfuncion descuento_total(items, descuento_pct) {\n    retorna _red2(_subtotal(items) * descuento_pct / 100)\n}\n\nsea valid_until = valida_hasta\nsea is_valid = es_vigente\nsea number = numero\nsea total_discount = descuento_total\n" },
  { es: "ordenes-compra", en: "purchase-orders", alias: ["ordenes_compra","purchase_orders"],
    funciones: [["total","total"],["numero","number"],["es_aprobada","is_approved"],["items_pendientes","pending_items"]],
    fuente: "// brakvo:es\n// modulo: ordenes-compra | purchase-orders | funciones: total=total,numero=number,es_aprobada=is_approved,items_pendientes=pending_items\n// Ordenes de compra: items {precio, cantidad, recibidos}, aprobacion y pendientes.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _subtotal(items) {\n    sea suma = 0\n    para item en items { suma = suma + item[\"precio\"] * item[\"cantidad\"] }\n    retorna suma\n}\n\nfuncion _rellenar(n, ancho) {\n    sea salida = texto(n)\n    mientras largo(salida) < ancho { salida = \"0\" + salida }\n    retorna salida\n}\n\nfuncion total(items) {\n    retorna _red2(_subtotal(items))\n}\n\nfuncion numero(prefijo, consecutivo) {\n    retorna prefijo + \"-\" + _rellenar(consecutivo, 4)\n}\n\nfuncion es_aprobada(total_orden, limite, aprobada_por) {\n    retorna total_orden > 0 && total_orden <= limite && largo(aprobada_por) > 0\n}\n\nfuncion items_pendientes(items) {\n    sea pendientes = 0\n    para item en items {\n        si item[\"cantidad\"] > item[\"recibidos\"] {\n            pendientes = pendientes + item[\"cantidad\"] - item[\"recibidos\"]\n        }\n    }\n    retorna pendientes\n}\n\nsea number = numero\nsea is_approved = es_aprobada\nsea pending_items = items_pendientes\n" },
  { es: "recibos", en: "receipts", alias: [],
    funciones: [["numero","number"],["texto","text"],["es_valido","is_valid"],["cambio","change"]],
    fuente: "// brakvo:es\n// modulo: recibos | receipts | funciones: numero=number,texto=text,es_valido=is_valid,cambio=change\n// Recibos: numero, texto del recibo, validez y cambio a devolver.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _rellenar(n, ancho) {\n    sea salida = \"\" + n\n    mientras largo(salida) < ancho { salida = \"0\" + salida }\n    retorna salida\n}\n\nfuncion numero(prefijo, consecutivo) {\n    retorna prefijo + \"-\" + _rellenar(consecutivo, 6)\n}\n\nfuncion _dinero(monto) {\n    sea redondeado = _red2(monto)\n    sea entero_parte = entero(redondeado)\n    sea centavos = entero((redondeado - entero_parte) * 100 + 0.5)\n    retorna \"$\" + entero_parte + \".\" + _rellenar(centavos, 2)\n}\n\nfuncion texto(cliente, monto, concepto) {\n    retorna \"Recibo: \" + cliente + \" pago \" + _dinero(monto) + \" por \" + concepto\n}\n\nfuncion es_valido(monto, cliente) {\n    retorna monto > 0 && largo(cliente) > 0\n}\n\nfuncion cambio(pagado, total) {\n    si pagado <= total { retorna 0 }\n    retorna _red2(pagado - total)\n}\n\nsea number = numero\nsea text = texto\nsea is_valid = es_valido\nsea change = cambio\n" },
  { es: "notas-credito", en: "credit-notes", alias: ["notas_credito","credit_notes"],
    funciones: [["total","total"],["aplicar","apply"],["numero","number"],["es_valida","is_valid"]],
    fuente: "// brakvo:es\n// modulo: notas-credito | credit-notes | funciones: total=total,aplicar=apply,numero=number,es_valida=is_valid\n// Notas de credito: items {precio, cantidad}, aplicar a factura y validez.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _subtotal(items) {\n    sea suma = 0\n    para item en items { suma = suma + item[\"precio\"] * item[\"cantidad\"] }\n    retorna suma\n}\n\nfuncion _rellenar(n, ancho) {\n    sea salida = texto(n)\n    mientras largo(salida) < ancho { salida = \"0\" + salida }\n    retorna salida\n}\n\nfuncion total(items) {\n    retorna _red2(_subtotal(items))\n}\n\nfuncion aplicar(total_factura, total_nota) {\n    si total_nota >= total_factura { retorna 0 }\n    retorna _red2(total_factura - total_nota)\n}\n\nfuncion numero(prefijo, consecutivo) {\n    retorna prefijo + \"-\" + _rellenar(consecutivo, 4)\n}\n\nfuncion es_valida(monto_nota, total_factura) {\n    retorna monto_nota > 0 && monto_nota <= total_factura\n}\n\nsea apply = aplicar\nsea number = numero\nsea is_valid = es_valida\n" },
  { es: "descuentos", en: "discounts", alias: [],
    funciones: [["aplicar","apply"],["monto","amount"],["porcentaje","percent"],["escalonado","tiered"],["precio_final","final_price"]],
    fuente: "// brakvo:es\n// modulo: descuentos | discounts | funciones: aplicar=apply,monto=amount,porcentaje=percent,escalonado=tiered,precio_final=final_price\n// Descuentos: aplicar porcentaje, monto, porcentaje inverso, escalones y tope.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion monto(precio, porcentaje_desc) {\n    retorna _red2(precio * porcentaje_desc / 100)\n}\n\nfuncion aplicar(precio, porcentaje_desc) {\n    retorna _red2(precio - monto(precio, porcentaje_desc))\n}\n\nfuncion porcentaje(precio, precio_con_descuento) {\n    si precio <= 0 { retorna 0 }\n    retorna _red2((precio - precio_con_descuento) / precio * 100)\n}\n\nfuncion escalonado(precio) {\n    si precio >= 100 { retorna aplicar(precio, 20) }\n    si precio >= 50 { retorna aplicar(precio, 10) }\n    si precio >= 20 { retorna aplicar(precio, 5) }\n    retorna _red2(precio)\n}\n\nfuncion precio_final(precio, porcentaje_desc, tope) {\n    sea descuento = monto(precio, porcentaje_desc)\n    si descuento > tope { descuento = tope }\n    retorna _red2(precio - descuento)\n}\n\nsea apply = aplicar\nsea amount = monto\nsea percent = porcentaje\nsea tiered = escalonado\nsea final_price = precio_final\n" },
  { es: "cupones", en: "coupons", alias: [],
    funciones: [["es_vigente","is_active"],["aplicar","apply"],["codigo_valido","valid_code"],["generar_codigo","generate_code"]],
    fuente: "// brakvo:es\n// modulo: cupones | coupons | funciones: es_vigente=is_active,aplicar=apply,codigo_valido=valid_code,generar_codigo=generate_code\n// Cupones {descuento_pct, desde, hasta} en dias: vigencia, aplicar y codigos.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion es_vigente(cupon, dia) {\n    retorna cupon[\"descuento_pct\"] > 0 && dia >= cupon[\"desde\"] && dia <= cupon[\"hasta\"]\n}\n\nfuncion aplicar(precio, cupon, dia) {\n    si es_vigente(cupon, dia) == falso { retorna _red2(precio) }\n    retorna _red2(precio * (1 - cupon[\"descuento_pct\"] / 100))\n}\n\nfuncion _es_codigo_char(c) {\n    sea conjunto = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789\"\n    para i en 0..largo(conjunto) { si conjunto[i] == c { retorna verdadero } }\n    retorna falso\n}\n\nfuncion codigo_valido(codigo) {\n    si largo(codigo) != 9 { retorna falso }\n    si codigo[4] != \"-\" { retorna falso }\n    para i en 0..9 {\n        si i != 4 && _es_codigo_char(codigo[i]) == falso { retorna falso }\n    }\n    retorna verdadero\n}\n\nfuncion generar_codigo(semilla) {\n    sea alfabeto = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789\"\n    sea estado = semilla % 2147483647\n    si estado <= 0 { estado = estado + 2147483646 }\n    sea salida = \"\"\n    para i en 0..8 {\n        estado = (estado * 48271) % 2147483647\n        si i == 4 { salida = salida + \"-\" }\n        salida = salida + alfabeto[estado % largo(alfabeto)]\n    }\n    retorna salida\n}\n\nsea is_active = es_vigente\nsea apply = aplicar\nsea valid_code = codigo_valido\nsea generate_code = generar_codigo\n" },
  { es: "promociones", en: "promotions", alias: [],
    funciones: [["precio_promo","promo_price"],["es_vigente","is_active"],["ahorro","savings"],["dos_por_uno","bogo_total"]],
    fuente: "// brakvo:es\n// modulo: promociones | promotions | funciones: precio_promo=promo_price,es_vigente=is_active,ahorro=savings,dos_por_uno=bogo_total\n// Promociones: precio promo, vigencia en dias, ahorro y 2x1.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion precio_promo(precio, porcentaje_desc) {\n    retorna _red2(precio * (1 - porcentaje_desc / 100))\n}\n\nfuncion es_vigente(dia, desde, hasta) {\n    retorna dia >= desde && dia <= hasta\n}\n\nfuncion ahorro(precio, porcentaje_desc) {\n    retorna _red2(precio - precio_promo(precio, porcentaje_desc))\n}\n\nfuncion dos_por_uno(precio, cantidad) {\n    sea pares = entero(cantidad / 2)\n    sea resto = cantidad - pares * 2\n    retorna _red2((pares + resto) * precio)\n}\n\nsea promo_price = precio_promo\nsea is_active = es_vigente\nsea savings = ahorro\nsea bogo_total = dos_por_uno\n" },
  { es: "fidelidad", en: "loyalty", alias: [],
    funciones: [["puntos","points"],["nivel","tier"],["valor_puntos","points_value"],["faltan_para","points_to_next"]],
    fuente: "// brakvo:es\n// modulo: fidelidad | loyalty | funciones: puntos=points,nivel=tier,valor_puntos=points_value,faltan_para=points_to_next\n// Fidelidad: puntos por compra, nivel, valor en dinero y faltante al proximo.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion puntos(monto_compra, tasa) {\n    si monto_compra <= 0 { retorna 0 }\n    retorna entero(monto_compra * tasa)\n}\n\nfuncion nivel(puntos_acumulados) {\n    si puntos_acumulados >= 5000 { retorna \"platino\" }\n    si puntos_acumulados >= 1000 { retorna \"oro\" }\n    si puntos_acumulados >= 500 { retorna \"plata\" }\n    retorna \"bronce\"\n}\n\nfuncion valor_puntos(puntos_acumulados) {\n    retorna _red2(puntos_acumulados * 0.01)\n}\n\nfuncion faltan_para(puntos_acumulados) {\n    si puntos_acumulados < 500 { retorna 500 - puntos_acumulados }\n    si puntos_acumulados < 1000 { retorna 1000 - puntos_acumulados }\n    si puntos_acumulados < 5000 { retorna 5000 - puntos_acumulados }\n    retorna 0\n}\n\nsea points = puntos\nsea tier = nivel\nsea points_value = valor_puntos\nsea points_to_next = faltan_para\n" },
  { es: "referidos", en: "referrals", alias: [],
    funciones: [["codigo","code"],["es_valido","is_valid_referral"],["comision","commission"],["total_ganado","total_earned"],["conversion","conversion_rate"]],
    fuente: "// brakvo:es\n// modulo: referidos | referrals | funciones: codigo=code,es_valido=is_valid_referral,comision=commission,total_ganado=total_earned,conversion=conversion_rate\n// Referidos: codigo personal, validez, comision, total ganado y conversion.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion _mayusculas(t) {\n    sea minusculas = \"abcdefghijklmnopqrstuvwxyz\"\n    sea mayusculas = \"ABCDEFGHIJKLMNOPQRSTUVWXYZ\"\n    sea salida = \"\"\n    para i en 0..largo(t) {\n        sea letra = t[i]\n        para j en 0..26 { si minusculas[j] == letra { letra = mayusculas[j] } }\n        salida = salida + letra\n    }\n    retorna salida\n}\n\nfuncion codigo(nombre, id) {\n    sea primera = \"\"\n    sea limpio = _mayusculas(nombre)\n    sea terminado = falso\n    para i en 0..largo(limpio) {\n        si limpio[i] == \" \" && largo(primera) > 0 { terminado = verdadero }\n        sino si limpio[i] != \" \" && terminado == falso { primera = primera + limpio[i] }\n    }\n    retorna primera + \"-\" + texto(id)\n}\n\nfuncion es_valido(codigo_referido, codigo_propio) {\n    si largo(codigo_referido) < 3 { retorna falso }\n    si codigo_referido == codigo_propio { retorna falso }\n    sea guion = falso\n    para i en 1..largo(codigo_referido) - 1 {\n        si codigo_referido[i] == \"-\" { guion = verdadero }\n    }\n    retorna guion\n}\n\nfuncion comision(venta, porcentaje_comision) {\n    retorna _red2(venta * porcentaje_comision / 100)\n}\n\nfuncion total_ganado(ventas, porcentaje_comision) {\n    sea suma = 0\n    para v en ventas { suma = suma + comision(v, porcentaje_comision) }\n    retorna _red2(suma)\n}\n\nfuncion conversion(referidos, convertidos) {\n    si referidos <= 0 { retorna 0 }\n    retorna _red2(convertidos / referidos * 100)\n}\n\nsea code = codigo\nsea is_valid_referral = es_valido\nsea commission = comision\nsea total_earned = total_ganado\nsea conversion_rate = conversion\n" },
  { es: "comisiones", en: "commissions", alias: [],
    funciones: [["monto","amount"],["escalonada","tiered"],["neta","net"],["meta_alcanzada","goal_met"]],
    fuente: "// brakvo:es\n// modulo: comisiones | commissions | funciones: monto=amount,escalonada=tiered,neta=net,meta_alcanzada=goal_met\n// Comisiones: monto plano, escalonada por tramos, neta tras retencion y meta.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion monto(ventas, porcentaje_comision) {\n    retorna _red2(ventas * porcentaje_comision / 100)\n}\n\nfuncion escalonada(ventas) {\n    sea total = 0\n    sea tramo1 = minimo(ventas, 1000)\n    total = total + tramo1 * 0.05\n    si ventas > 1000 { total = total + minimo(ventas - 1000, 4000) * 0.08 }\n    si ventas > 5000 { total = total + (ventas - 5000) * 0.12 }\n    retorna _red2(total)\n}\n\nfuncion neta(comision_bruta, retencion_pct) {\n    retorna _red2(comision_bruta * (1 - retencion_pct / 100))\n}\n\nfuncion meta_alcanzada(ventas, meta) {\n    retorna meta > 0 && ventas >= meta\n}\n\nsea amount = monto\nsea tiered = escalonada\nsea net = neta\nsea goal_met = meta_alcanzada\n" },
  { es: "propinas", en: "tips", alias: [],
    funciones: [["monto","amount"],["total_con_propina","total_with_tip"],["por_persona","per_person"],["sugeridas","suggested"]],
    fuente: "// brakvo:es\n// modulo: propinas | tips | funciones: monto=amount,total_con_propina=total_with_tip,por_persona=per_person,sugeridas=suggested\n// Propinas: monto, total con propina, division por persona y sugeridas.\n\nfuncion _red2(n) {\n    si n >= 0 { retorna entero(n * 100 + 0.5) / 100 }\n    retorna 0 - entero((0 - n) * 100 + 0.5) / 100\n}\n\nfuncion monto(cuenta, porcentaje_propina) {\n    retorna _red2(cuenta * porcentaje_propina / 100)\n}\n\nfuncion total_con_propina(cuenta, porcentaje_propina) {\n    retorna _red2(cuenta + monto(cuenta, porcentaje_propina))\n}\n\nfuncion por_persona(cuenta, porcentaje_propina, personas) {\n    si personas <= 0 { retorna total_con_propina(cuenta, porcentaje_propina) }\n    retorna _red2(total_con_propina(cuenta, porcentaje_propina) / personas)\n}\n\nfuncion sugeridas(cuenta) {\n    retorna [monto(cuenta, 15), monto(cuenta, 18), monto(cuenta, 20)]\n}\n\nsea amount = monto\nsea total_with_tip = total_con_propina\nsea per_person = por_persona\nsea suggested = sugeridas\n" },
];
// </tanda5-defs>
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
    funciones: LIB_DATES.concat(LIB_ZONA) },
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
    funciones: LIB_UTILS },
  { es: 'creacion', en: 'creation', alias: ['crear', 'create', 'recetas', 'recipes'],
    funciones: LIB_CREACION },
  { es: 'assets', en: 'assets', alias: ['sprites', 'asset', 'recursos'],
    funciones: LIB_ASSETS },
  { es: 'juegos3d', en: 'games3d', alias: ['juegos', 'games', '3d'],
    funciones: LIB_JUEGOS3D },
  { es: 'apps', en: 'apps', alias: ['aplicaciones', 'app'],
    funciones: LIB_APPS },
  { es: 'voz', en: 'voice', alias: ['audio'],
    funciones: LIB_VOZ },
  { es: 'pagos', en: 'payments', alias: ['pago', 'payment', 'cobros'],
    funciones: LIB_PAGOS },
  { es: 'nube', en: 'cloud', alias: ['cloud', 'servidor', 'server'],
    funciones: LIB_NUBE },
  { es: 'comunidad', en: 'community', alias: ['social', 'perfiles'],
    funciones: LIB_COMUNIDAD },
  { es: 'patrones', en: 'patterns', alias: ['patron', 'pattern'],
    funciones: LIB_PATRONES },
  { es: 'datos', en: 'data', alias: [],
    funciones: LIB_DATOS },
  { es: 'vectores', en: 'vectors', alias: ['vector'],
    funciones: LIB_VECTORES },
  { es: 'csv', en: 'csv', alias: [], funciones: LIB_CSV },
  { es: 'hash', en: 'hash', alias: ['cripto', 'crypto'],
    funciones: LIB_HASH }
].concat(TANDA2_DEFS).concat(TANDA3_DEFS).concat(TANDA4_DEFS).concat(TANDA5_DEFS);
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
const CACHE_MODULOS = new Map();
function makeModuleNamespace(def) {
  /* Módulos puros: el namespace es inmutable (asignarle campo es error),
     así que se crea una vez y se reusa en cada ejecución/importación.
     aleatorio lleva semilla con estado: ese sí nace nuevo cada vez. */
  if (!def.crear && CACHE_MODULOS.has(def.es)) return CACHE_MODULOS.get(def.es);
  const m = new Map();
  const namespace = { __brakvoMap: true, __brakvoModule: def.es, __brakvoModuleEn: def.en, m };
  for (const c of def.constantes || []) { m.set(c[0], c[2]); m.set(c[1], c[2]); }
  for (const f of def.funciones) {
    if (!f[2]) continue;
    const fn = { __brakvoBuiltin: true, name: f[0] + '/' + f[1], fn: f[2] };
    m.set(f[0], fn);
    m.set(f[1], fn);
  }
  if (def.fuente) {
    /* Librería Brakvo: se ejecuta su fuente en el intérprete y sus
       funciones (menos las privadas con _) quedan en el namespace. */
    const ctxLib = { lang: 'es', steps: 0, depth: 0, output: [], outputLength: 0,
      structs: new Map(), calledMain: false };
    const envLib = new Env(null);
    const progLib = makeParser(tokenize(def.fuente, 'es'), 'es').parseProgram();
    execBlock(ctxLib, { kind: 'block', stmts: progLib, line: 1 }, envLib, false);
    for (const nombre of Object.keys(envLib.vars)) {
      if (nombre.startsWith('_')) continue;
      m.set(nombre, envLib.vars[nombre]);
    }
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
  if (!def.crear) CACHE_MODULOS.set(def.es, namespace);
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
  const nombres = alias ? [alias] : Array.from(new Set([def.es.replace(/-/g, '_'), def.en.replace(/-/g, '_')]));
  for (const nombre of nombres) {
    const owner = env.find(nombre);
    if (owner && owner.vars[nombre] &&
        owner.vars[nombre].__brakvoModule === def.es) {
      return owner.vars[nombre]; /* ya importado: misma instancia */
    }
    if (nombre in env.vars) {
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


const CACHE_BUILTINS = new Map();
function suggestName(ctx, env, name) {
  const dist = (a, b) => {
    const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0]; dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const t = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = t;
      }
    }
    return dp[b.length];
  };
  let best = '', bestD = 3;
  for (let e = env; e; e = e.parent) {
    for (const k of Object.keys(e.vars)) {
      const d = dist(name.toLowerCase(), k.toLowerCase());
      if (k !== name && d < bestD) { best = k; bestD = d; }
    }
  }
  return best ? tr(ctx.lang, '; ¿quisiste decir ', '; did you mean ') + best + '?' : '';
}
function lookupId(ctx, env, name, line) {
  for (let e = env; e; e = e.parent) {
    if (name in e.vars) return e.vars[name];
  }
  if (ctx.structs.has(name)) return { __brakvoCtor: true, name };
  const norm = normWord(name);
  if (ctx.host && Object.prototype.hasOwnProperty.call(ctx.host, norm)) {
    const hostFn = ctx.host[norm];
    return { __brakvoBuiltin: true, name, fn: (c, args, line) => {
      let value;
      try { value = hostFn.apply(null, args); }
      catch (e) { runtimeErr(c, line, 'Error del juego en ' + name + ': ' + (e && e.message ? e.message : e), 'Host error in ' + name); }
      return value === undefined ? null : value;
    } };
  }
  const builtin = BUILTINS[norm];
  if (builtin) {
    let envuelto = CACHE_BUILTINS.get(name);
    if (!envuelto) {
      envuelto = { __brakvoBuiltin: true, name, fn: builtin };
      CACHE_BUILTINS.set(name, envuelto);
    }
    return envuelto;
  }
  const modulo = MODULE_BY_NAME.get(norm);
  if (modulo) {
    runtimeErr(ctx, line,
      "Nombre no definido: '" + name + "'. Esa librería se importa primero: usar \"" + modulo.es + "\"",
      "Undefined name: '" + name + "'. Import that library first: use \"" + modulo.en + "\"");
  }
  const sugerencia = suggestName(ctx, env, name);
  runtimeErr(ctx, line, "Nombre no definido: '" + name + "'" + sugerencia, "Undefined name: '" + name + "'" + sugerencia);
}

function indexValue(ctx, object, index, line) {
  if (isRange(index)) return rebanadaValor(ctx, object, index.start, index.end, index.inclusive, line);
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
    return typeof object === 'string' ? largoTexto(object) : object.length;
  }
  if (object === null || object === undefined) {
    runtimeErr(ctx, line, "No se puede leer '" + name + "' de nulo; usa ?. o ?: para un valor que puede faltar",
      "Cannot read '" + name + "' of null; use ?. or ?: for a value that may be missing");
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

/* Etapa 2 — comodidad: en/in y rebanadas, misma semántica que la CLI. */
function contieneValor(ctx, left, right, line) {
  if (Array.isArray(right)) return right.some(v => deepEqual(left, v));
  if (isMap(right)) return right.m.has(left);
  if (isStruct(right)) return typeof left === 'string' &&
    Object.prototype.hasOwnProperty.call(right.fields, left);
  if (isRange(right)) return typeof left === 'number' &&
    rangeValues(ctx, right, line).includes(left);
  if (typeof right === 'string') {
    if (typeof left !== 'string') runtimeErr(ctx, line,
      'A la izquierda de en/in con un texto va un texto, no ' + typeName(ctx, left),
      'Left of in with a string must be a string, not ' + typeName(ctx, left));
    return right.includes(left);
  }
  runtimeErr(ctx, line, 'No se puede usar en/in dentro de ' + typeName(ctx, right) +
    '; usa una lista, un mapa o un texto',
    'Cannot use in inside ' + typeName(ctx, right) + '; use a list, a map or a string');
}
function rebanadaValor(ctx, object, lo, hi, inclusive, line) {
  if (!Number.isInteger(lo) || !Number.isInteger(hi)) {
    runtimeErr(ctx, line, 'La rebanada necesita enteros, ej. lista[1..3]',
      'A slice needs integers, e.g. list[1..3]');
  }
  const esTexto = typeof object === 'string';
  if (!Array.isArray(object) && !esTexto) {
    runtimeErr(ctx, line, 'Solo se puede rebanar una lista o un texto, no ' + typeName(ctx, object),
      'Only a list or a string can be sliced, not ' + typeName(ctx, object));
  }
  const items = esTexto ? Array.from(object) : object;
  const n = items.length;
  const norm = i => Math.min(n, Math.max(0, i < 0 ? i + n : i));
  let a = norm(lo), b = norm(hi);
  if (inclusive && b < n) b++;
  let out;
  if (a <= b) out = items.slice(a, b);
  else {
    out = [];
    const end = inclusive ? b - 1 : b;
    for (let i = a; i > end && i >= 0; i--) if (i < n) out.push(items[i]);
  }
  return esTexto ? out.join('') : out;
}

function binaryOp(ctx, op, left, right, line) {
  if (op === 'in') return contieneValor(ctx, left, right, line);
  // Vía rápida: números con operadores comunes, sin asignaciones.
  if (typeof left === 'number' && typeof right === 'number') {
    if ((op === '+' || op === '-' || op === '*') && Number.isInteger(left) && Number.isInteger(right)) {
      const r = op === '+' ? left + right : op === '-' ? left - right : left * right;
      if (!Number.isSafeInteger(r)) {
        runtimeErr(ctx, line, 'Desbordamiento de entero: el resultado no cabe en un entero seguro', 'Integer overflow: result does not fit in a safe integer');
      }
      return r;
    }
    if (op === '<') return left < right;
    if (op === '<=') return left <= right;
    if (op === '>') return left > right;
    if (op === '>=') return left >= right;
    if (op === '==') return left === right;
    if (op === '!=') return left !== right;
    if (op === '/') {
      if (right === 0) runtimeErr(ctx, line, 'División por cero', 'Division by zero');
      return left / right;
    }
    if (op === '%') {
      if (right === 0) runtimeErr(ctx, line, 'Módulo por cero', 'Modulo by zero');
      return left % right;
    }
    if (op === '**') return Math.pow(left, right);
  }
  if (op === '==') return deepEqual(left, right);
  if (op === '!=') return !deepEqual(left, right);
  if (op === '<' || op === '<=' || op === '>' || op === '>=') {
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
    if (typeof left === 'string' && typeof right === 'string') return left + right;
    if (typeof left === 'string') return left + formatValue(ctx, right, false);
    if (typeof right === 'string') return formatValue(ctx, left, false) + right;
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
  if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
  switch (node.kind) {
    case 'num': return node.value;
    case 'bool': return node.value;
    case 'null': return null;
    case 'str': {
      if (node.parts.length === 1 && node.parts[0].lit !== undefined) return node.parts[0].lit;
      return node.parts.map(part => part.lit !== undefined ? part.lit : formatValue(ctx, exprValue(ctx, part.expr, env), false)).join('');
    }
    case 'id': {
      /* Vía rápida: caminar la cadena aquí mismo; builtin/módulo/error
         caen a lookupId con la misma semántica. */
      for (let e = env; e; e = e.parent) {
        if (node.name in e.vars) return e.vars[node.name];
      }
      return lookupId(ctx, env, node.name, node.line);
    }
    case 'list': {
      if (node.items.length > LIMITS.list) runtimeErr(ctx, node.line, 'Lista demasiado grande', 'List too large');
      const lista = new Array(node.items.length);
      for (let i = 0; i < node.items.length; i++) lista[i] = exprValue(ctx, node.items[i], env);
      return lista;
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
      const fn = { __brakvoFn: true, name: node.name, params: node.params, retType: node.retType || '', body: node.body, env, async: !!node.async };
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
      const args = new Array(node.args.length);
      for (let i = 0; i < node.args.length; i++) args[i] = exprValue(ctx, node.args[i], env);
      return callValue(ctx, callee, args, node.line);
    }
    case 'await': return esperarTarea(ctx, exprValue(ctx, node.operand, env), node.line);
    case 'spawn': {
      if (node.call) {
        const llamada = node.call;
        return encolarTarea(ctx, () => exprValue(ctx, llamada, env));
      }
      const cuerpo = node.body;
      return encolarTarea(ctx, () => {
        const fin = execBlock(ctx, cuerpo, env, true);
        if (fin && fin.__brakvoFin === 'return') return fin.value;
        if (fin) throw fin === ROMPER ? new BreakSignal() : new ContinueSignal();
        return null;
      });
    }
    case 'try': {
      const v = exprValue(ctx, node.operand, env);
      if (isResult(v)) { if (v.error) throw v.error; return v.value; }
      if (v === null || v === undefined) runtimeErr(ctx, node.line, 'Valor nulo donde se esperaba un valor; usa ?: para dar una alternativa', 'Null value where a value was expected; use ?: to provide a fallback');
      return v;
    }
    case 'compr': {
      const iterable = exprValue(ctx, node.iterable, env);
      let items;
      if (isRange(iterable)) items = rangeValues(ctx, iterable, node.line);
      else if (Array.isArray(iterable)) items = iterable;
      else if (typeof iterable === 'string') items = Array.from(iterable);
      else if (isMap(iterable)) items = Array.from(iterable.m.keys());
      else if (isStruct(iterable)) items = Object.keys(iterable.fields);
      else runtimeErr(ctx, node.line, 'No se puede recorrer un valor de tipo ' + typeName(ctx, iterable),
        'Cannot iterate over a value of type ' + typeName(ctx, iterable));
      const out = [];
      for (const item of items) {
        if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
        const scope = new Env(env);
        scope.vars[node.name] = item;
        if (node.cond && !truthy(exprValue(ctx, node.cond, scope))) continue;
        out.push(exprValue(ctx, node.elem, scope));
        if (out.length > LIMITS.list) runtimeErr(ctx, node.line, 'Lista demasiado grande', 'List too large');
      }
      return out;
    }
    case 'index': {
      const objeto = exprValue(ctx, node.object, env);
      if ((objeto === null || objeto === undefined) && node.safe) return null;
      return indexValue(ctx, objeto, exprValue(ctx, node.index, env), node.line);
    }
    case 'member': {
      const objeto = exprValue(ctx, node.object, env);
      if ((objeto === null || objeto === undefined) && node.safe) return null;
      if (node._modObj === objeto) return node._modVal;
      const valor = memberValue(ctx, objeto, node.name, node.line);
      if (objeto && objeto.__brakvoModule) { node._modObj = objeto; node._modVal = valor; }
      return valor;
    }
    case 'unary': {
      const value = exprValue(ctx, node.operand, env);
      if (node.op === '!') return !truthy(value);
      if (typeof value !== 'number') runtimeErr(ctx, node.line, 'El operador ' + node.op + ' espera un número', 'Operator ' + node.op + ' expects a number');
      return node.op === '-' ? -value : value;
    }
    case 'binary': {
      const op = node.op;
      if (op === '&&') return truthy(exprValue(ctx, node.left, env)) && truthy(exprValue(ctx, node.right, env));
      if (op === '||') return truthy(exprValue(ctx, node.left, env)) || truthy(exprValue(ctx, node.right, env));
      if (op === '?:') {
        const v = exprValue(ctx, node.left, env);
        if (v === null || v === undefined) return exprValue(ctx, node.right, env);
        return isResult(v) && !v.error ? v.value : v;
      }
      const izq = exprValue(ctx, node.left, env);
      const der = exprValue(ctx, node.right, env);
      /* Vía rápida numérica sin llamada a binaryOp; el resto (texto,
         listas, errores de tipo) sigue en binaryOp, misma semántica. */
      if (typeof izq === 'number' && typeof der === 'number') {
        if ((op === '+' || op === '-' || op === '*') && Number.isInteger(izq) && Number.isInteger(der)) {
          const r = op === '+' ? izq + der : op === '-' ? izq - der : izq * der;
          if (!Number.isSafeInteger(r)) return binaryOp(ctx, op, izq, der, node.line);
          return r;
        }
        if (op === '<') return izq < der;
        if (op === '<=') return izq <= der;
        if (op === '>') return izq > der;
        if (op === '>=') return izq >= der;
        if (op === '==') return izq === der;
        if (op === '!=') return izq !== der;
        if (op === '/') {
          if (der === 0) runtimeErr(ctx, node.line, 'División por cero', 'Division by zero');
          return izq / der;
        }
        if (op === '%') {
          if (der === 0) runtimeErr(ctx, node.line, 'Módulo por cero', 'Modulo by zero');
          return izq % der;
        }
        if (op === '**') return Math.pow(izq, der);
      }
      return binaryOp(ctx, op, izq, der, node.line);
    }
    case 'assign': {
      /* Añadir a una lista NO la copia entera: xs += [x] y xs = xs + [x]
         agregan en el sitio (como agregar()). Antes cada vuelta copiaba
         la lista completa: 20,000 vueltas = 200 millones de copias. */
      const esAnadir = (node.op === '+=' && node.value.kind === 'list') ||
        (node.op === '=' && node.target.kind === 'id' && node.value.kind === 'binary' &&
         node.value.op === '+' && node.value.left.kind === 'id' &&
         node.value.left.name === node.target.name && node.value.right.kind === 'list');
      if (esAnadir) {
        const actual = targetValue(ctx, env, node.target);
        if (Array.isArray(actual)) {
          const extra = exprValue(ctx, node.op === '+=' ? node.value : node.value.right, env);
          if (Array.isArray(extra)) {
            if (actual.length + extra.length > LIMITS.list) {
              runtimeErr(ctx, node.line, 'Lista demasiado grande', 'List too large');
            }
            for (let i = 0; i < extra.length; i++) actual.push(extra[i]);
            return actual;
          }
        }
      }
      let value = exprValue(ctx, node.value, env);
      if (node.op !== '=') {
        /* Vía rápida: variable numérica con += -= *= /= %= sin rodeos;
           constantes y errores caen a la ruta completa. */
        if (node.target.kind === 'id' && typeof value === 'number') {
          const nombre = node.target.name;
          for (let e = env; e; e = e.parent) {
            if (nombre in e.vars) {
              const actual = e.vars[nombre];
              if (typeof actual === 'number' && !(e.consts && e.consts.has(nombre))) {
                const op = node.op[0];
                let nuevo;
                if (op === '+') nuevo = actual + value;
                else if (op === '-') nuevo = actual - value;
                else if (op === '*') nuevo = actual * value;
                else if (op === '/') {
                  if (value === 0) runtimeErr(ctx, node.line, 'División por cero', 'Division by zero');
                  nuevo = actual / value;
                } else if (op === '%') {
                  if (value === 0) runtimeErr(ctx, node.line, 'Módulo por cero', 'Modulo by zero');
                  nuevo = actual % value;
                }
                if (nuevo !== undefined) { e.vars[nombre] = nuevo; return nuevo; }
              }
              break;
            }
          }
        }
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
  /* Sin declaraciones directas (sea/funcion/estructura) el bloque no
     necesita ámbito nuevo: nada se define ahí y las clausuras ven la
     misma cadena. Ahorra una asignación por vuelta de bucle/llamada. */
  if (newScope !== false && block._ambitoPropio === false) {
    for (const stmt of block.stmts) { const fin = execStmt(ctx, stmt, env); if (fin) return fin; }
    return;
  }
  const scope = newScope === false ? env : new Env(env);
  /* Hoist function and struct declarations so order does not matter.
     La lista de declaraciones se cachea en el nodo: un bloque de bucle
     sin declaraciones no se re-escanea en cada vuelta. */
  let decls = block._decls;
  if (decls === undefined) {
    decls = null;
    let propio = false;
    for (const stmt of block.stmts) {
      if (stmt.kind === 'funcDecl' || stmt.kind === 'structDecl') {
        if (!decls) decls = [];
        decls.push(stmt);
        propio = true;
      } else if (stmt.kind === 'decl' || stmt.kind === 'use') {
        propio = true; /* sea/usar definen nombres: ámbito propio sí o sí */
      }
    }
    block._decls = decls;
    block._ambitoPropio = propio;
  }
  if (decls) {
    for (const stmt of decls) {
      if (stmt.kind === 'funcDecl') {
        scope.define(ctx, stmt.fn.name,
          { __brakvoFn: true, name: stmt.fn.name, params: stmt.fn.params, retType: stmt.fn.retType || '', body: stmt.fn.body, env: scope, async: !!stmt.fn.async },
          false, stmt.line);
      } else {
        ctx.structs.set(stmt.name, { fields: stmt.fields, env: scope });
      }
    }
  }
  for (const stmt of block.stmts) { const fin = execStmt(ctx, stmt, scope); if (fin) return fin; }
}

function execLoopBody(ctx, body, env) {
  const fin = execBlock(ctx, body, env, true);
  if (!fin) return 'normal';
  if (fin === ROMPER) return 'break';
  if (fin === CONTINUA) return 'continue';
  return fin; /* retorna: sube hasta la función */
}

/* ¿El bloque crea clausuras (func/funcDecl) en algún nivel? Si no, el
   ámbito de un bucle se puede reusar entre vueltas sin cambiar semántica. */
function creaClausuras(nodo) {
  if (!nodo || typeof nodo !== 'object') return false;
  if (Array.isArray(nodo)) {
    for (const item of nodo) if (creaClausuras(item)) return true;
    return false;
  }
  if (nodo.kind === 'func' || nodo.kind === 'funcDecl') return true;
  for (const clave of Object.keys(nodo)) {
    if (clave[0] === '_') continue;
    if (creaClausuras(nodo[clave])) return true;
  }
  return false;
}
/* ¿El cuerpo tiene romper/continua PROPIO (no de un bucle anidado)?
   Si no, se ejecuta directo sin try/catch en cada vuelta. */
function tieneRomperContinua(nodo) {
  if (!nodo || typeof nodo !== 'object') return false;
  if (Array.isArray(nodo)) return nodo.some(tieneRomperContinua);
  if (nodo.kind === 'break' || nodo.kind === 'continue') return true;
  if (nodo.kind === 'for' || nodo.kind === 'while' || nodo.kind === 'loop' ||
      nodo.kind === 'func' || nodo.kind === 'funcDecl') return false;
  for (const clave of Object.keys(nodo)) {
    if (clave[0] === '_') continue;
    if (tieneRomperContinua(nodo[clave])) return true;
  }
  return false;
}
function execCuerpoBucle(ctx, nodoBucle, env) {
  if (nodoBucle._sinRomper === undefined) {
    nodoBucle._sinRomper = !tieneRomperContinua(nodoBucle.body);
  }
  if (nodoBucle._sinRomper) { const fin = execBlock(ctx, nodoBucle.body, env, true); return fin || 'normal'; }
  return execLoopBody(ctx, nodoBucle.body, env);
}

/* ===== Sin repetir: bucles que son fórmula se calculan de una vez =====
   para i en 1..=100000 { s += i } no da 100,000 vueltas: la suma de una
   serie aritmética es total*(primero+último)/2. Igual s += i*2-1,
   s += 7, s *= 2 y mientras i<=N { s+=i  i+=1 }. Memoria O(1): no se
   materializa rango ni lista. Si el patrón no es seguro (tipos, constantes,
   llamadas, romper/continua) se cae al bucle normal, misma semántica. */
function buscarAmbito(env, nombre) {
  for (let e = env; e; e = e.parent) if (nombre in e.vars) return e;
  return null;
}
/* Polinomio en la variable del bucle hasta grado 3: s+=i, s+=i*i,
   s+=i*i*i, s+=2*i*i-3*i+5 se calculan de una vez con sumas de potencias
   (Faulhaber), sin dar las vueltas. Coeficientes [c0,c1,c2,c3]. */
function poliEn(nodo, varName, env, prohibidos) {
  if (!nodo) return null;
  if (nodo.kind === 'num') return [nodo.value, 0, 0, 0];
  if (nodo.kind === 'id') {
    if (nodo.name === varName) return [0, 1, 0, 0];
    if (prohibidos.has(nodo.name)) return null;
    const e = buscarAmbito(env, nodo.name);
    if (e && typeof e.vars[nodo.name] === 'number') return [e.vars[nodo.name], 0, 0, 0];
    return null;
  }
  if (nodo.kind === 'unary' && nodo.op === '-') {
    const l = poliEn(nodo.operand, varName, env, prohibidos);
    return l ? l.map(v => -v) : null;
  }
  if (nodo.kind === 'binary') {
    const izq = poliEn(nodo.left, varName, env, prohibidos);
    const der = poliEn(nodo.right, varName, env, prohibidos);
    if (!izq || !der) return null;
    if (nodo.op === '+') return izq.map((v, i) => v + der[i]);
    if (nodo.op === '-') return izq.map((v, i) => v - der[i]);
    if (nodo.op === '*') {
      const out = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) out[i + j] += izq[i] * der[j];
      for (let i = 0; i < 4; i++) for (let j = 4 - i; j < 4; j++)
        if (izq[i] && der[j]) return null; /* grado > 3: bucle normal */
      return out;
    }
    if (nodo.op === '**' && der[1] === 0 && der[2] === 0 && der[3] === 0 &&
        Number.isInteger(der[0]) && der[0] >= 0 && der[0] <= 3) {
      let out = [1, 0, 0, 0];
      for (let k = 0; k < der[0]; k++) {
        const sig = [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) sig[i + j] += out[i] * izq[j];
        for (let i = 0; i < 4; i++) for (let j = 4 - i; j < 4; j++)
          if (out[i] && izq[j]) return null;
        out = sig;
      }
      return out;
    }
  }
  return null;
}
function linealEn(nodo, varName, env, prohibidos) {
  const p = poliEn(nodo, varName, env, prohibidos);
  return p && !p[2] && !p[3] ? { a: p[1], b: p[0] } : null;
}
function acumulacionDe(stmt) {
  if (!stmt || stmt.kind !== 'exprStmt' || stmt.expr.kind !== 'assign') return null;
  const asig = stmt.expr;
  if (asig.target.kind !== 'id') return null;
  if (asig.op === '+=' || asig.op === '-=' || asig.op === '*=')
    return { acc: asig.target.name, op: asig.op[0], expr: asig.value };
  if (asig.op === '=' && asig.value.kind === 'binary' &&
      (asig.value.op === '+' || asig.value.op === '-') &&
      asig.value.left.kind === 'id' && asig.value.left.name === asig.target.name)
    return { acc: asig.target.name, op: asig.value.op, expr: asig.value.right };
  return null;
}
function aplicarFormulaBucle(env, stmts, varName, primero, paso, total) {
  if (total <= 0) return stmts.every(st => acumulacionDe(st));
  const acum = stmts.map(acumulacionDe);
  if (acum.some(a => !a)) return false;
  const prohibidos = new Set(acum.map(a => a.acc));
  if (varName) prohibidos.add(varName);
  const planes = [];
  for (const a of acum) {
    const poli = poliEn(a.expr, varName, env, prohibidos);
    if (!poli) return false;
    if (a.op === '*' && (poli[1] || poli[2] || poli[3])) return false;
    const e = buscarAmbito(env, a.acc);
    if (!e || typeof e.vars[a.acc] !== 'number') return false;
    if (e.consts && e.consts.has(a.acc)) return false;
    planes.push({ e, acc: a.acc, op: a.op, poli });
  }
  /* Sumas de potencias de k=0..total-1 y expansión (primero+paso*k)^g */
  const n = total;
  const Sk = [n, n * (n - 1) / 2, (n - 1) * n * (2 * n - 1) / 6,
    Math.pow(n * (n - 1) / 2, 2)];
  const sumaPot = [0, 0, 0, 0];
  for (let g = 0; g < 4; g++) {
    let suma = 0;
    const binom = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]][g];
    for (let j = 0; j <= g; j++)
      suma += binom[j] * Math.pow(primero, g - j) * Math.pow(paso, j) * Sk[j];
    sumaPot[g] = suma;
  }
  for (const pl of planes) {
    if (pl.op === '*') pl.e.vars[pl.acc] *= Math.pow(pl.poli[0], total);
    else {
      const suma = pl.poli[0] * sumaPot[0] + pl.poli[1] * sumaPot[1] +
        pl.poli[2] * sumaPot[2] + pl.poli[3] * sumaPot[3];
      pl.e.vars[pl.acc] += pl.op === '+' ? suma : -suma;
    }
  }
  return true;
}
function incrementoDe(stmt, nombre) {
  if (!stmt || stmt.kind !== 'exprStmt') return null;
  const e = stmt.expr;
  if (e.kind === 'incdec' && e.target.kind === 'id' && e.target.name === nombre)
    return e.op === '++' ? 1 : -1;
  if (e.kind === 'assign' && e.target.kind === 'id' && e.target.name === nombre) {
    if ((e.op === '+=' || e.op === '-=') && e.value.kind === 'num')
      return e.op === '+=' ? e.value.value : -e.value.value;
    if (e.op === '=' && e.value.kind === 'binary' && e.value.left.kind === 'id' &&
        e.value.left.name === nombre && e.value.right.kind === 'num' &&
        (e.value.op === '+' || e.value.op === '-'))
      return e.value.op === '+' ? e.value.right.value : -e.value.right.value;
  }
  return null;
}
function formulaMientras(ctx, node, env) {
  const cond = node.cond;
  if (cond.kind !== 'binary' || cond.left.kind !== 'id') return false;
  if (!['<', '<=', '>', '>='].includes(cond.op)) return false;
  const nombre = cond.left.name;
  let limite = null;
  if (cond.right.kind === 'num') limite = cond.right.value;
  else if (cond.right.kind === 'id' && cond.right.name !== nombre) {
    const e = buscarAmbito(env, cond.right.name);
    if (e && typeof e.vars[cond.right.name] === 'number') limite = e.vars[cond.right.name];
  }
  if (limite === null) return false;
  const stmts = node.body.stmts;
  let paso = null, posInc = -1;
  for (let i = 0; i < stmts.length; i++) {
    const inc = incrementoDe(stmts[i], nombre);
    if (inc !== null) {
      if (paso !== null || inc === 0) return false;
      paso = inc; posInc = i;
    }
  }
  if (paso === null) return false;
  const resto = stmts.filter((_, i) => i !== posInc);
  if (resto.some(st => { const a = acumulacionDe(st); return !a || a.acc === nombre; })) return false;
  const eVar = buscarAmbito(env, nombre);
  if (!eVar || typeof eVar.vars[nombre] !== 'number') return false;
  if (eVar.consts && eVar.consts.has(nombre)) return false;
  const i0 = eVar.vars[nombre];
  let total;
  if (paso > 0) {
    if (cond.op === '<=') total = i0 <= limite ? Math.floor((limite - i0) / paso) + 1 : 0;
    else if (cond.op === '<') total = i0 < limite ? Math.ceil((limite - i0) / paso) : 0;
    else return false;
  } else {
    if (cond.op === '>=') total = i0 >= limite ? Math.floor((i0 - limite) / -paso) + 1 : 0;
    else if (cond.op === '>') total = i0 > limite ? Math.ceil((i0 - limite) / -paso) : 0;
    else return false;
  }
  const primero = posInc === 0 && resto.length ? i0 + paso : i0;
  if (posInc > 0 && posInc < stmts.length - 1) return false; /* mezcla: bucle normal */
  if (!aplicarFormulaBucle(env, resto, nombre, primero, paso, total)) return false;
  eVar.vars[nombre] = i0 + paso * total;
  return true;
}
function puedeMutar(nodo, nombre) {
  if (!nodo || typeof nodo !== 'object') return false;
  if (Array.isArray(nodo)) return nodo.some(n => puedeMutar(n, nombre));
  if (nodo.kind === 'call' || nodo.kind === 'func' || nodo.kind === 'funcDecl') return true;
  if ((nodo.kind === 'assign' || nodo.kind === 'incdec') &&
      nodo.target && nodo.target.kind === 'id' && nodo.target.name === nombre) return true;
  for (const clave of Object.keys(nodo)) {
    if (clave[0] === '_') continue;
    if (puedeMutar(nodo[clave], nombre)) return true;
  }
  return false;
}
function execStmt(ctx, node, env) {
  if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
  switch (node.kind) {
    case 'block': return execBlock(ctx, node, env, true);
    case 'funcDecl': case 'structDecl': return; /* already hoisted */
    case 'decl': {
      for (const decl of node.decls) {
        const value = decl.init ? exprValue(ctx, decl.init, env) : null;
        checkDeclaredType(ctx, decl.typ, value, decl.line, decl.name);
        env.define(ctx, decl.name, value, node.isConst, decl.line);
      }
      return;
    }
    case 'exprStmt': exprValue(ctx, node.expr, env); return;
    case 'use': {
      for (const mod of node.modules) importModule(ctx, env, mod.name, mod.alias, mod.line);
      return;
    }
    case 'return': return { __brakvoFin: 'return', value: node.value ? exprValue(ctx, node.value, env) : null };
    case 'if': {
      if (truthy(exprValue(ctx, node.cond, env))) return execBlock(ctx, node.thenBody, env, true);
      if (node.elseBody) return execBlock(ctx, node.elseBody, env, true);
      return;
    }
    case 'while': {
      if (formulaMientras(ctx, node, env)) return;
      while (truthy(exprValue(ctx, node.cond, env))) {
        if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
        const fin = execCuerpoBucle(ctx, node, env);
        if (fin === 'break') break;
        if (esFin(fin)) return fin;
      }
      return;
    }
    case 'loop': {
      for (;;) {
        if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
        const fin = execCuerpoBucle(ctx, node, env);
        if (fin === 'break') break;
        if (esFin(fin)) return fin;
      }
      return;
    }
    case 'for': {
      const iterable = exprValue(ctx, node.iterable, env);
      /* Vía rápida: sin materializar [índice, valor] por vuelta y con el
         ámbito reusado si el cuerpo no crea clausuras que lo capturen
         (escaneo cacheado en el nodo). Misma semántica y errores. */
      if (node._reusable === undefined) node._reusable = !creaClausuras(node.body);
      const reusable = node._reusable;
      let scope = null, finPendiente = null;
      const vuelta = (clave, valor, esClave) => {
        if (++ctx.steps > LIMITS.steps) limitePasos(ctx, node.line);
        if (!reusable || !scope) scope = new Env(env);
        if (node.second) {
          scope.vars[node.first] = clave;
          scope.vars[node.second] = valor;
        } else {
          /* One variable: the value, except maps/structs give the key. */
          scope.vars[node.first] = esClave ? clave : valor;
        }
        const fin = execCuerpoBucle(ctx, node, scope);
        if (esFin(fin)) { finPendiente = fin; return true; }
        return fin === 'break';
      };
      if (isRange(iterable)) {
        const paso = iterable.start <= iterable.end ? 1 : -1;
        const total = paso > 0
          ? (iterable.inclusive ? iterable.end - iterable.start + 1 : iterable.end - iterable.start)
          : (iterable.inclusive ? iterable.start - iterable.end + 1 : iterable.start - iterable.end);
        if (total > LIMITS.list) runtimeErr(ctx, node.line, 'Rango demasiado grande', 'Range too large');
        if (!node.second && aplicarFormulaBucle(env, node.body.stmts, node.first,
            iterable.start, paso, total)) return;
        let n = iterable.start;
        for (let idx = 0; idx < total; idx++, n += paso) {
          if (vuelta(idx, n, false)) break;
        }
      } else if (Array.isArray(iterable)) {
        /* Memoria liviana: sin copiar la lista si el cuerpo no puede mutarla. */
        const copia = (node.iterable.kind === 'id' && !puedeMutar(node.body, node.iterable.name))
          ? iterable : iterable.slice();
        for (let idx = 0; idx < copia.length; idx++) {
          if (vuelta(idx, copia[idx], false)) break;
        }
      } else if (typeof iterable === 'string') {
        let idx = 0;
        for (const letra of iterable) {
          if (vuelta(idx++, letra, false)) break;
        }
      } else if (isMap(iterable)) {
        for (const entry of iterable.m.entries()) {
          if (vuelta(entry[0], entry[1], true)) break;
        }
      } else if (isStruct(iterable)) {
        for (const entry of Object.entries(iterable.fields)) {
          if (vuelta(entry[0], entry[1], true)) break;
        }
      } else {
        runtimeErr(ctx, node.line, 'No se puede recorrer un valor de tipo ' + typeName(ctx, iterable),
          'Cannot iterate over a value of type ' + typeName(ctx, iterable));
      }
      if (finPendiente) return finPendiente;
      return;
    }
    case 'break': return ROMPER;
    case 'continue': return CONTINUA;
    case 'match': {
      const subject = exprValue(ctx, node.subject, env);
      for (const branch of node.cases) {
        if (branch.pattern) {
          const pat = branch.pattern;
          let fields = null;
          if (isStruct(subject) && (!pat.name || pat.name === subject.type)) fields = subject.fields;
          else if (isMap(subject) && !pat.name) fields = Object.fromEntries(subject.m);
          if (fields && pat.fields.every(f =>
              Object.prototype.hasOwnProperty.call(fields, f.field))) {
            const scope = new Env(env);
            for (const f of pat.fields) scope.vars[f.bind] = fields[f.field];
            return execBlock(ctx, branch.body, scope, false);
          }
          continue;
        }
        let matched = false;
        for (const pattern of branch.patterns) {
          const patternValue = exprValue(ctx, pattern, env);
          if (isRange(patternValue)) {
            if (typeof subject === 'number' && rangeValues(ctx, patternValue, node.line).includes(subject)) matched = true;
          } else if (deepEqual(subject, patternValue)) matched = true;
          if (matched) break;
        }
        if (matched) return execBlock(ctx, branch.body, env, true);
      }
      if (node.defaultBody) return execBlock(ctx, node.defaultBody, env, true);
      return;
    }
    case 'try': {
      let pending = null, fin = null;
      try {
        fin = execBlock(ctx, node.body, env, true);
      } catch (signal) {
        if (signal instanceof BrakvoError && !signal.fatal && node.catchBody) {
          const scope = new Env(env);
          if (node.catchVar) {
            scope.define(ctx, node.catchVar, signal.isFail ? signal.value : signal.message, false, node.line);
          }
          try { fin = execBlock(ctx, node.catchBody, scope, false); }
          catch (inner) { pending = inner; }
        } else {
          pending = signal;
        }
      }
      if (node.finallyBody) {
        const finF = execBlock(ctx, node.finallyBody, env, true);
        if (finF) { fin = finF; pending = null; }
      }
      if (pending) throw pending;
      return fin;
    }
    default:
      runtimeErr(ctx, node.line, 'Instrucción no soportada en el playground: ' + node.kind,
        'Statement not supported in the playground: ' + node.kind);
  }
}

/* Caché de programas parseados (editor/playground re-ejecutan el mismo
   código): tokenizar+parsear una vez por fuente exacta. El AST no se
   muta al ejecutar salvo banderas _decls/_reusable/_required, que son
   deterministas. Tope de 32 programas; la fuente más vieja sale. */

/* Plegado de constantes: 2*3+4, "a"+"b", -5, 3<4 se calculan una vez al
   parsear, no en cada vuelta de bucle. Solo literales seguros: división
   o módulo por cero NO se pliega (el error sigue saliendo al ejecutar,
   solo si esa línea corre) y texto+número tampoco (depende del idioma). */
function valorLiteral(nodo) {
  if (!nodo || typeof nodo !== 'object') return undefined;
  if (nodo.kind === 'num' || nodo.kind === 'bool') return nodo.value;
  if (nodo.kind === 'null') return null;
  if (nodo.kind === 'str' && nodo.parts.length === 1 && nodo.parts[0].lit !== undefined) {
    return nodo.parts[0].lit;
  }
  return undefined;
}
function nodoLiteral(valor, line) {
  if (typeof valor === 'number') return { kind: 'num', value: valor, line };
  if (typeof valor === 'boolean') return { kind: 'bool', value: valor, line };
  if (valor === null) return { kind: 'null', line };
  return { kind: 'str', parts: [{ lit: valor }], line };
}
function plegarConstantes(nodo) {
  if (!nodo || typeof nodo !== 'object') return nodo;
  if (Array.isArray(nodo)) {
    for (let i = 0; i < nodo.length; i++) nodo[i] = plegarConstantes(nodo[i]);
    return nodo;
  }
  for (const clave of Object.keys(nodo)) {
    if (clave[0] === '_') continue;
    const hijo = nodo[clave];
    if (hijo && typeof hijo === 'object') nodo[clave] = plegarConstantes(hijo);
  }
  if (nodo.kind === 'unary') {
    const v = valorLiteral(nodo.operand);
    if (typeof v === 'number' && (nodo.op === '-' || nodo.op === '+')) {
      return nodoLiteral(nodo.op === '-' ? -v : v, nodo.line);
    }
    if (nodo.op === '!' && v !== undefined) return nodoLiteral(!truthy(v), nodo.line);
  }
  if (nodo.kind === 'binary') {
    const a = valorLiteral(nodo.left);
    const b = valorLiteral(nodo.right);
    if (a === undefined || b === undefined) return nodo;
    const op = nodo.op;
    if (typeof a === 'number' && typeof b === 'number') {
      if ((op === '/' || op === '%') && b === 0) return nodo;
      const r = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b
        : op === '/' ? a / b : op === '%' ? a % b : op === '**' ? Math.pow(a, b)
        : op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b
        : op === '>=' ? a >= b : op === '==' ? a === b : op === '!=' ? a !== b
        : undefined;
      if ((op === '+' || op === '-' || op === '*') && Number.isInteger(a) && Number.isInteger(b) && !Number.isSafeInteger(r)) return nodo;
      if (r !== undefined) return nodoLiteral(r, nodo.line);
    }
    if (typeof a === 'string' && typeof b === 'string') {
      if (op === '+') return nodoLiteral(a + b, nodo.line);
      if (op === '==' || op === '!=') return nodoLiteral(op === '==' ? a === b : a !== b, nodo.line);
      if (op === '<') return nodoLiteral(a < b, nodo.line);
      if (op === '<=') return nodoLiteral(a <= b, nodo.line);
      if (op === '>') return nodoLiteral(a > b, nodo.line);
      if (op === '>=') return nodoLiteral(a >= b, nodo.line);
    }
    if (typeof a === 'string' && typeof b === 'number' && op === '*' &&
        Number.isInteger(b) && b >= 0 && a.length * b <= LIMITS.output) {
      return nodoLiteral(a.repeat(b), nodo.line);
    }
    if ((op === '==' || op === '!=') && typeof a === typeof b) {
      return nodoLiteral(op === '==' ? a === b : a !== b, nodo.line);
    }
    if (op === '&&') return nodoLiteral(truthy(a) && truthy(b), nodo.line);
    if (op === '||') return nodoLiteral(truthy(a) || truthy(b), nodo.line);
  }
  return nodo;
}

const CACHE_PROGRAMAS = new Map();
function programaCacheado(src, lang) {
  let entrada = CACHE_PROGRAMAS.get(src);
  if (entrada) return entrada;
  const stmts = plegarConstantes(makeParser(tokenize(src, lang), lang).parseProgram());
  entrada = { stmts, bloque: { kind: 'block', stmts, line: 1 } };
  if (src.length <= 20000) {
    CACHE_PROGRAMAS.set(src, entrada);
    if (CACHE_PROGRAMAS.size > 32) {
      CACHE_PROGRAMAS.delete(CACHE_PROGRAMAS.keys().next().value);
    }
  }
  return entrada;
}

/* ===== Compilador a JS nativo (subconjunto seguro) =====
   El programa Brakvo se traduce a una función JS generada SOLO desde el
   AST (ningún texto del usuario se inyecta: nombres renombrados, literales
   serializados). Funciones, bucles y aritmética corren a velocidad nativa.
   Si el programa usa algo fuera del subconjunto (librerías, estructuras,
   intenta, según…), se cae al intérprete con la misma semántica.
   Límites vivos: pasos por vuelta/llamada, recursión, salida, división. */
const BUILTINS_COMPILABLES = new Set(['imprimir', 'print', 'largo', 'len', 'texto', 'str',
  'entero', 'int', 'decimal', 'float', 'tipo', 'type', 'agregar', 'push', 'claves', 'keys',
  'valores', 'values', 'absoluto', 'abs', 'minimo', 'min', 'maximo', 'max', 'seno', 'coseno',
  'raiz', 'redondear', 'booleano', 'bool']);
function compilarPrograma(stmts) {
  /* Etapa 1 (nulo seguro/resultado): ruta intérprete, misma semántica. */
  (function scanEtapa1(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) scanEtapa1(x); return; }
    if (n.kind === 'try' || n.op === '?:' || n.safe ||
        (n.kind === 'decl' && n.decls.some(d => d.typ)) ||
        (n.kind === 'func' && n.retType) ||
        (n.kind === 'structDecl' && n.fields.some(f => f.typ)))
      throw new Error('etapa1: ruta intérprete');
    for (const k of Object.keys(n)) if (k[0] !== '_') scanEtapa1(n[k]);
  })(stmts);
  let temp = 0, enFuncion = 0, enBucle = 0;
  let sustitucion = null, sustitucionNumerica = null;
  const parametrosNumericos = new Map();
  const constanteLiteral = new Map();
  function valorLiteral(nodo) {
    if (!nodo) return null;
    if (nodo.kind === 'num') return nodo.value;
    if (nodo.kind === 'id' && constanteLiteral.has(nodo.name))
      return constanteLiteral.get(nodo.name);
    return null;
  }
  const ambitos = [new Set()], constantes = [new Set()];
  const v = nombre => 'v_' + String(nombre).replace(/[^A-Za-z0-9_$]/g, '_');
  function declarado(nombre) {
    for (let i = ambitos.length - 1; i >= 0; i--) if (ambitos[i].has(nombre)) return true;
    return false;
  }
  function esConstante(nombre) {
    for (let i = constantes.length - 1; i >= 0; i--) if (constantes[i].has(nombre)) return true;
    return false;
  }
  /* --- Análisis de tipos probados (numérico/entero/no-negativo/lista) ---
     Nombre-conservador: si un nombre es parámetro, función, se asigna
     dentro de una función o alguna asignación no preserva el tipo,
     no se confía. Con tipo probado se emite el operador JS directo,
     sin helper ni typeof por operación. */
  const declInits = new Map(), asignaciones = new Map(), parametros = new Set(),
    nombresFuncion = new Set(), varsRango = new Map(), incdecNombres = new Set(),
    declFunciones = new Map(), llamadasPorNombre = new Map(),
    usosValor = new Set(), conteoFor = new Map(), agregarArgs = new Map(),
    nombresEnFunciones = new Set(), aliasModulos = new Map(),
    indiceAsignado = new Set(), indiceValores = new Map();
  (function recorrer(nodo, enFn) {
    if (!nodo || typeof nodo !== 'object') return;
    if (Array.isArray(nodo)) { for (const x of nodo) recorrer(x, enFn); return; }
    if (nodo.kind === 'num' && Number.isInteger(nodo.value) && !Number.isSafeInteger(nodo.value))
      throw new Error('entero no seguro: ruta intérprete');
    if (nodo.kind === 'await' || nodo.kind === 'spawn' || (nodo.kind === 'func' && nodo.async))
      throw new Error('concurrencia: ruta intérprete');
    if (nodo.kind === 'call' && nodo.callee && nodo.callee.kind === 'id' &&
        ['canal', 'channel', 'enviar', 'send', 'recibir', 'receive', 'recv', 'cerrar', 'close', 'dormir', 'sleep'].includes(normWord(nodo.callee.name)))
      throw new Error('concurrencia: ruta intérprete');
    const dentroFn = enFn || nodo.kind === 'func';
    if (dentroFn && nodo.kind === 'id') nombresEnFunciones.add(nodo.name);
    if (nodo.kind === 'use' && nodo.modules)
      for (const mod of nodo.modules) {
        const def = MODULE_BY_NAME.get(normWord(String(mod.name)).replace(/^brakvo\//, ''));
        if (!def) continue;
        const nombres = mod.alias ? [mod.alias] : [def.es.replace(/-/g, '_'), def.en.replace(/-/g, '_')];
        for (const nombre of nombres) aliasModulos.set(nombre, def.es);
      }
    if (nodo.kind === 'func' && nodo.params)
      for (const par of nodo.params) parametros.add(par.name);
    if (nodo.kind === 'funcDecl' && nodo.fn) {
      nombresFuncion.add(nodo.fn.name);
      if (!declFunciones.has(nodo.fn.name)) declFunciones.set(nodo.fn.name, []);
      declFunciones.get(nodo.fn.name).push(nodo.fn);
    }
    if (nodo.kind === 'call' && nodo.callee && nodo.callee.kind === 'id') {
      const nm = nodo.callee.name;
      if (!llamadasPorNombre.has(nm)) llamadasPorNombre.set(nm, []);
      llamadasPorNombre.get(nm).push(nodo.args.length);
      if (['agregar', 'push'].includes(normWord(nm)) && nodo.args.length >= 2 &&
          nodo.args[0].kind === 'id') {
        if (!agregarArgs.has(nodo.args[0].name)) agregarArgs.set(nodo.args[0].name, []);
        agregarArgs.get(nodo.args[0].name).push(nodo.args.slice(1));
      }
    }
    if (nodo.kind === 'assign' && nodo.target && nodo.target.kind === 'index' &&
        nodo.target.object.kind === 'id') {
      indiceAsignado.add(nodo.target.object.name);
      if (!indiceValores.has(nodo.target.object.name))
        indiceValores.set(nodo.target.object.name, []);
      indiceValores.get(nodo.target.object.name).push(nodo.value);
    }
    if (nodo.kind === 'for' && nodo.first)
      conteoFor.set(nodo.first, (conteoFor.get(nodo.first) || 0) + 1);
    if (nodo.kind === 'decl' && nodo.decls)
      for (const d of nodo.decls) {
        if (!declInits.has(d.name)) declInits.set(d.name, []);
        declInits.get(d.name).push(d.init || null);
      }
    if (nodo.kind === 'assign' && nodo.target && nodo.target.kind === 'id') {
      if (!asignaciones.has(nodo.target.name)) asignaciones.set(nodo.target.name, []);
      asignaciones.get(nodo.target.name).push({ op: nodo.op, value: nodo.value, enFn: dentroFn });
    }
    if (nodo.kind === 'incdec' && nodo.target && nodo.target.kind === 'id')
      incdecNombres.add(nodo.target.name);
    if (nodo.kind === 'for' && nodo.iterable && nodo.iterable.kind === 'range' && nodo.first) {
      const a = nodo.iterable.start, b = nodo.iterable.end;
      const extremoEntero = n => n && ((n.kind === 'num' && Number.isInteger(n.value)) ||
        n.kind === 'id');
      /* Paso ±1 desde inicio entero: i siempre entero. */
      const entero = extremoEntero(a);
      const extremoNoNeg = n => n && ((n.kind === 'num' && n.value >= 0) || n.kind === 'id');
      const previo = varsRango.get(nodo.first);
      varsRango.set(nodo.first, {
        entero: entero && (!previo || previo.entero),
        noNeg: entero && extremoNoNeg(a) && extremoNoNeg(b) && (!previo || previo.noNeg),
        extremos: [a, b].filter(n => n && n.kind === 'id').map(n => n.name)
      });
    }
    for (const clave of Object.keys(nodo)) {
      if (clave[0] === '_') continue;
      recorrer(nodo[clave], dentroFn);
    }
  })(stmts, false);
  (function escanearUsos(nodo, esCallee) {
    if (!nodo || typeof nodo !== 'object') return;
    if (Array.isArray(nodo)) { for (const x of nodo) escanearUsos(x, false); return; }
    if (nodo.kind === 'id' && !esCallee) usosValor.add(nodo.name);
    for (const clave of Object.keys(nodo)) {
      if (clave[0] === '_') continue;
      escanearUsos(nodo[clave], nodo.kind === 'call' && clave === 'callee');
    }
  })(stmts, false);
  const numProbado = new Set(), entProbado = new Set(),
    noNegProbado = new Set(), listaProbada = new Set(),
    textoProbado = new Set(), mapaProbado = new Set(),
    listaNumericaProbada = new Set(), listaBooleanaProbada = new Set(),
    mapaNumericoProbado = new Set();
  for (const nombre of declInits.keys()) {
    numProbado.add(nombre); entProbado.add(nombre);
    noNegProbado.add(nombre); listaProbada.add(nombre);
    textoProbado.add(nombre); mapaProbado.add(nombre);
    listaNumericaProbada.add(nombre); listaBooleanaProbada.add(nombre);
  }
  for (const [nombre, info] of varsRango) {
    if (!declInits.has(nombre)) {
      numProbado.add(nombre);
      if (info.entero) entProbado.add(nombre);
      if (info.noNeg) noNegProbado.add(nombre);
    }
  }
  function exprNumerica(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'num') return true;
    if (nodo.kind === 'id') return numProbado.has(nodo.name) ||
      (sustitucionNumerica && sustitucionNumerica.has(nodo.name));
    if (nodo.kind === 'unary') return (nodo.op === '-' || nodo.op === '+') && exprNumerica(nodo.operand);
    if (nodo.kind === 'incdec') return nodo.target.kind === 'id' && numProbado.has(nodo.target.name);
    if (nodo.kind === 'binary' && ['+', '-', '*', '/', '%', '**'].includes(nodo.op))
      return exprNumerica(nodo.left) && exprNumerica(nodo.right);
    if (nodo.kind === 'assign') return exprNumerica(nodo.value);
    if (nodo.kind === 'call') return llamadaNumerica(nodo);
    if (nodo.kind === 'index' && nodo.object.kind === 'id')
      return listaNumericaProbada.has(nodo.object.name) ||
        mapaNumericoProbado.has(nodo.object.name);
    return false;
  }
  function exprEntera(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'num') return Number.isInteger(nodo.value);
    if (nodo.kind === 'id') return entProbado.has(nodo.name);
    if (nodo.kind === 'unary') return (nodo.op === '-' || nodo.op === '+') && exprEntera(nodo.operand);
    if (nodo.kind === 'incdec') return nodo.target.kind === 'id' && entProbado.has(nodo.target.name);
    if (nodo.kind === 'binary' && ['+', '-', '*', '%'].includes(nodo.op))
      return exprEntera(nodo.left) && exprEntera(nodo.right);
    if (nodo.kind === 'assign') return exprEntera(nodo.value);
    return false;
  }
  function exprNoNeg(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'num') return nodo.value >= 0;
    if (nodo.kind === 'id') return noNegProbado.has(nodo.name);
    if (nodo.kind === 'unary') return nodo.op === '+' && exprNoNeg(nodo.operand);
    if (nodo.kind === 'binary' && (nodo.op === '+' || nodo.op === '*'))
      return exprNoNeg(nodo.left) && exprNoNeg(nodo.right);
    if (nodo.kind === 'binary' && nodo.op === '%')
      return exprNoNeg(nodo.left) && nodo.right.kind === 'num' && nodo.right.value > 0;
    if (nodo.kind === 'assign') return exprNoNeg(nodo.value);
    return false;
  }
  function exprLista(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'list') return true;
    if (nodo.kind === 'call' && nodo.callee.kind === 'member' &&
        ['ordenar', 'sort'].includes(normWord(nodo.callee.name)) &&
        nodo.args.length >= 1) return exprLista(nodo.args[0]);
    if (nodo.kind === 'id') return listaProbada.has(nodo.name);
    if (nodo.kind === 'assign' && nodo.op === '+=') return exprLista(nodo.target);
    if (nodo.kind === 'assign') return exprLista(nodo.value);
    return false;
  }
  function exprTexto(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'str') return true;
    if (nodo.kind === 'id') return textoProbado.has(nodo.name);
    if (nodo.kind === 'binary' && nodo.op === '+')
      return exprTexto(nodo.left) || exprTexto(nodo.right);
    if (nodo.kind === 'assign') return exprTexto(nodo.value);
    return false;
  }
  function exprMapa(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'map') return true;
    if (nodo.kind === 'id') return mapaProbado.has(nodo.name);
    if (nodo.kind === 'assign' && nodo.op === '=') return exprMapa(nodo.value);
    return false;
  }
  function exprListaNumerica(nodo) {
    if (!nodo) return false;
    if (nodo.kind === 'list') return nodo.items.every(exprNumerica);
    if (nodo.kind === 'call' && nodo.callee.kind === 'member' &&
        ['ordenar', 'sort'].includes(normWord(nodo.callee.name)) &&
        nodo.args.length >= 1) return exprListaNumerica(nodo.args[0]);
    if (nodo.kind === 'id') return listaNumericaProbada.has(nodo.name);
    if (nodo.kind === 'assign' && nodo.op === '+=') return exprListaNumerica(nodo.target);
    if (nodo.kind === 'assign') return exprListaNumerica(nodo.value);
    return false;
  }
  /* Funciones puras de un solo retorno: se materializan en el sitio de
     llamada sustituyendo parametros (sin llamada, sin prologo). Solo si
     el cuerpo usa parametros y literales, sin llamadas ni recursion. */
  const inlineables = new Map();
  function cuerpoInlineable(fn) {
    if (!fn.params.every(p => !p.def)) return null;
    if (fn.body.stmts.length !== 1 || fn.body.stmts[0].kind !== 'return' ||
        !fn.body.stmts[0].value) return null;
    const params = new Set(fn.params.map(p => p.name));
    let ok = true;
    (function scan(n) {
      if (!ok || !n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) scan(x); return; }
      if (['call', 'func', 'index', 'member', 'assign', 'incdec', 'map'].includes(n.kind)) { ok = false; return; }
      if (n.kind === 'id' && !params.has(n.name)) { ok = false; return; }
      for (const k of Object.keys(n)) if (k[0] !== '_') scan(n[k]);
    })(fn.body.stmts[0].value);
    return ok ? fn : null;
  }
  for (const nombre of nombresFuncion) {
    const decls = declFunciones.get(nombre) || [];
    if (decls.length !== 1 || asignaciones.has(nombre) || parametros.has(nombre) ||
        declInits.has(nombre)) continue;
    const fn = cuerpoInlineable(decls[0]);
    if (fn) inlineables.set(nombre, fn);
  }
  function llamadaNumerica(nodo) {
    if (!nodo.callee || nodo.callee.kind !== 'id') return false;
    if (parametrosNumericos.has(nodo.callee.name)) {
      const decls = declFunciones.get(nodo.callee.name) || [];
      if (decls.length !== 1 || nodo.args.length !== decls[0].params.length ||
          !nodo.args.every(exprNumerica)) return false;
      const numericos = parametrosNumericos.get(nodo.callee.name);
      let ok = true, hayRetorno = false;
      (function scan(n) {
        if (!ok || !n || typeof n !== 'object') return;
        if (Array.isArray(n)) { for (const x of n) scan(x); return; }
        if (n.kind === 'func') return;
        if (n.kind === 'return') {
          hayRetorno = true;
          const previa = sustitucionNumerica;
          sustitucionNumerica = numericos;
          if (!n.value || !exprNumerica(n.value)) ok = false;
          sustitucionNumerica = previa;
          return;
        }
        for (const k of Object.keys(n)) if (k[0] !== '_') scan(n[k]);
      })(decls[0].body);
      return ok && hayRetorno;
    }
    const fn = inlineables.get(nodo.callee.name);
    if (!fn || nodo.args.length !== fn.params.length) return false;
    if (!nodo.args.every(exprNumerica)) return false;
    const params = new Set(fn.params.map(p => p.name));
    const esNum = n => {
      if (!n) return false;
      if (n.kind === 'num') return true;
      if (n.kind === 'id') return params.has(n.name);
      if (n.kind === 'unary') return (n.op === '-' || n.op === '+') && esNum(n.operand);
      if (n.kind === 'binary' && ['+', '-', '*', '/', '%', '**'].includes(n.op))
        return esNum(n.left) && esNum(n.right);
      return false;
    };
    return esNum(fn.body.stmts[0].value);
  }
  for (let vuelta = 0; vuelta < 12; vuelta++) {
    let cambio = false;
    const quitar = (set, nombre) => { if (set.delete(nombre)) cambio = true; };
    for (const nombre of [...numProbado]) {
      if (parametros.has(nombre) || nombresFuncion.has(nombre)) { quitar(numProbado, nombre); continue; }
      const inits = declInits.get(nombre);
      if (inits && inits.some(init => !exprNumerica(init))) { quitar(numProbado, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if (!exprNumerica(a.value)) { quitar(numProbado, nombre); break; }
    }
    for (const nombre of [...entProbado]) {
      if (!numProbado.has(nombre)) { quitar(entProbado, nombre); continue; }
      const inits = declInits.get(nombre);
      if (inits && inits.some(init => !exprEntera(init))) { quitar(entProbado, nombre); continue; }
      if (varsRango.has(nombre) && (!varsRango.get(nombre).entero ||
          (varsRango.get(nombre).extremos || []).some(e => !entProbado.has(e)))) { quitar(entProbado, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if (a.op === '/=' || a.op === '**=' || !exprEntera(a.value)) { quitar(entProbado, nombre); break; }
    }
    for (const nombre of [...noNegProbado]) {
      if (!numProbado.has(nombre)) { quitar(noNegProbado, nombre); continue; }
      const inits = declInits.get(nombre);
      if (inits && inits.some(init => !exprNoNeg(init))) { quitar(noNegProbado, nombre); continue; }
      if (varsRango.has(nombre) && (!varsRango.get(nombre).noNeg ||
          (varsRango.get(nombre).extremos || []).some(e => !noNegProbado.has(e)))) { quitar(noNegProbado, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if (a.op === '-=' || !exprNoNeg(a.value)) { quitar(noNegProbado, nombre); break; }
    }
    for (const nombre of [...listaProbada]) {
      if (parametros.has(nombre) || nombresFuncion.has(nombre)) { quitar(listaProbada, nombre); continue; }
      const inits = declInits.get(nombre);
      if (!inits || inits.some(init => !exprLista(init))) { quitar(listaProbada, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if ((a.op === '=' && !exprLista(a.value)) ||
            (a.op !== '=' && a.op !== '+=')) { quitar(listaProbada, nombre); break; }
    }
    for (const nombre of [...textoProbado]) {
      if (parametros.has(nombre) || nombresFuncion.has(nombre) ||
          incdecNombres.has(nombre)) { quitar(textoProbado, nombre); continue; }
      const inits = declInits.get(nombre);
      if (!inits || inits.some(init => !exprTexto(init))) { quitar(textoProbado, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if ((a.op === '=' && !exprTexto(a.value)) ||
            (a.op === '+=' && !exprTexto(a.value) && !exprEntera(a.value)) ||
            (a.op !== '=' && a.op !== '+=')) { quitar(textoProbado, nombre); break; }
    }
    for (const nombre of [...mapaProbado]) {
      if (parametros.has(nombre) || nombresFuncion.has(nombre) ||
          incdecNombres.has(nombre)) { quitar(mapaProbado, nombre); continue; }
      const inits = declInits.get(nombre);
      if (!inits || inits.some(init => !exprMapa(init))) { quitar(mapaProbado, nombre); continue; }
      for (const a of asignaciones.get(nombre) || [])
        if (a.op !== '=' || !exprMapa(a.value)) { quitar(mapaProbado, nombre); break; }
    }
    for (const nombre of [...listaNumericaProbada]) {
      if (!listaProbada.has(nombre) || indiceAsignado.has(nombre)) {
        quitar(listaNumericaProbada, nombre); continue;
      }
      const inits = declInits.get(nombre);
      if (!inits || inits.some(init => !exprListaNumerica(init))) {
        quitar(listaNumericaProbada, nombre); continue;
      }
      let mal = false;
      for (const a of asignaciones.get(nombre) || [])
        if ((a.op === '=' && !exprListaNumerica(a.value)) ||
            (a.op === '+=' && !(a.value.kind === 'list' &&
              a.value.items.every(exprNumerica))) ||
            (a.op !== '=' && a.op !== '+=')) { mal = true; break; }
      if (!mal) for (const args of agregarArgs.get(nombre) || [])
        if (!args.every(exprNumerica)) { mal = true; break; }
      if (mal) quitar(listaNumericaProbada, nombre);
    }
    for (const nombre of [...listaBooleanaProbada]) {
      if (!listaProbada.has(nombre)) { quitar(listaBooleanaProbada, nombre); continue; }
      const esBool = n => n && (n.kind === 'bool' ||
        (n.kind === 'list' && n.items.every(x => x.kind === 'bool')));
      const inits = declInits.get(nombre);
      if (!inits || inits.some(init => !(init && init.kind === 'list' &&
          init.items.every(x => x.kind === 'bool')))) {
        quitar(listaBooleanaProbada, nombre); continue;
      }
      let mal = false;
      for (const a of asignaciones.get(nombre) || [])
        if (!((a.op === '=' && a.value.kind === 'list' &&
              a.value.items.every(x => x.kind === 'bool')) ||
            (a.op === '+=' && esBool(a.value)))) { mal = true; break; }
      if (!mal) for (const args of agregarArgs.get(nombre) || [])
        if (!args.every(x => x.kind === 'bool')) { mal = true; break; }
      if (!mal) for (const val of indiceValores.get(nombre) || [])
        if (val.kind !== 'bool') { mal = true; break; }
      if (mal) quitar(listaBooleanaProbada, nombre);
    }
    if (!cambio) break;
  }
  /* Mapas cuyos valores probados son todos numéricos: leerlos es
     numérico (s += m[k] sin helper) igual que lista numérica. */
  for (const nombre of mapaProbado) {
    const inits = declInits.get(nombre) || [];
    const initOk = inits.every(init => init && init.kind === 'map' &&
      init.entries.every(e => exprNumerica(e.value)));
    const valores = indiceValores.get(nombre) || [];
    if (initOk && valores.length && valores.every(exprNumerica))
      mapaNumericoProbado.add(nombre);
  }
  /* Enteros uint32 probados (0 <= x < 2^32 siempre): habilita x % k
     por división truncada exacta sin módulo de flotantes. */
  const uint32Probado = new Set();
  {
    const esUint32 = n => {
      if (!n) return false;
      if (n.kind === 'num') return Number.isInteger(n.value) &&
        n.value >= 0 && n.value <= 4294967295;
      if (n.kind === 'id') return uint32Probado.has(n.name);
      if (n.kind === 'unary' && n.op === '+') return esUint32(n.operand);
      if (n.kind === 'binary' && n.op === '%' && n.right.kind === 'num' &&
          n.right.value === 4294967296)
        return exprEntera(n.left) && exprNoNeg(n.left);
      return false;
    };
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      let cambio = false;
      for (const [nombre, inits] of declInits) {
        if (uint32Probado.has(nombre) || parametros.has(nombre) ||
            nombresFuncion.has(nombre) || incdecNombres.has(nombre)) continue;
        if (!inits.every(init => esUint32(init))) continue;
        if ((asignaciones.get(nombre) || []).some(a =>
            a.op !== '=' || !esUint32(a.value))) continue;
        uint32Probado.add(nombre); cambio = true;
      }
      if (!cambio) break;
    }
  }
  for (const nombre of nombresFuncion) {
    const decls = declFunciones.get(nombre) || [];
    if (decls.length !== 1 || usosValor.has(nombre) ||
        asignaciones.has(nombre) || parametros.has(nombre) || declInits.has(nombre))
      continue;
    const fn = decls[0];
    if (!fn.params.every(p => !p.def)) continue;
    const sitios = [];
    (function buscar(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) buscar(x); return; }
      if (n.kind === 'call' && n.callee.kind === 'id' && n.callee.name === nombre)
        sitios.push(n);
      for (const k of Object.keys(n)) if (k[0] !== '_') buscar(n[k]);
    })(stmts);
    if (!sitios.length || !sitios.every(c => c.args.length === fn.params.length &&
        c.args.every(exprNumerica))) continue;
    /* Locales numericos dentro del cuerpo (decl con init numerico bajo
       la hipotesis de parametros numericos), iterado. */
    const numericos = new Set(fn.params.map(p => p.name));
    const previaNum = sustitucionNumerica;
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      sustitucionNumerica = numericos;
      let cambio = false;
      (function scan(n) {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) { for (const x of n) scan(x); return; }
        if (n.kind === 'func') return;
        if (n.kind === 'decl') for (const d of n.decls)
          if (d.init && exprNumerica(d.init) && !numericos.has(d.name)) {
            numericos.add(d.name); cambio = true;
          }
        for (const k of Object.keys(n)) if (k[0] !== '_') scan(n[k]);
      })(fn.body);
      if (!cambio) break;
    }
    sustitucionNumerica = previaNum;
    parametrosNumericos.set(nombre, numericos);
  }
  for (const [nombre, inits] of declInits) {
    if (parametros.has(nombre) || nombresFuncion.has(nombre) ||
        asignaciones.has(nombre) || incdecNombres.has(nombre)) continue;
    if (inits.length === 1 && inits[0] && inits[0].kind === 'num')
      constanteLiteral.set(nombre, inits[0].value);
  }
  (function marcarVarsForNumericas(nodo) {
    if (!nodo || typeof nodo !== 'object') return;
    if (Array.isArray(nodo)) { for (const x of nodo) marcarVarsForNumericas(x); return; }
    if (nodo.kind === 'for' && nodo.first && !nodo.second &&
        nodo.iterable.kind === 'id' && listaNumericaProbada.has(nodo.iterable.name) &&
        conteoFor.get(nodo.first) === 1 && !declInits.has(nodo.first) &&
        !parametros.has(nodo.first) && !asignaciones.has(nodo.first) &&
        !incdecNombres.has(nodo.first))
      numProbado.add(nodo.first);
    for (const clave of Object.keys(nodo)) {
      if (clave[0] === '_') continue;
      marcarVarsForNumericas(nodo[clave]);
    }
  })(stmts);
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    let cambio = false;
    for (const nombre of declInits.keys()) {
      if (numProbado.has(nombre) || parametros.has(nombre) ||
          nombresFuncion.has(nombre)) continue;
      const inits = declInits.get(nombre);
      if (inits.some(init => !exprNumerica(init))) continue;
      if ((asignaciones.get(nombre) || []).some(a => !exprNumerica(a.value)))
        continue;
      numProbado.add(nombre); cambio = true;
    }
    if (!cambio) break;
  }
  /* Funciones declaradas nunca reasignadas: llamada directa sin arreglo
     de argumentos ni helper. */
  const funcionDirecta = new Set();
  for (const nombre of nombresFuncion)
    if (!asignaciones.has(nombre) && !parametros.has(nombre) && !declInits.has(nombre))
      funcionDirecta.add(nombre);
  /* Temporales por invocación (pila: cada función los suyos, la
     recursión no se pisa los temporales de la expresión en curso). */
  const pilaTemps = [[]];
  function nuevoTemp() {
    const nombre = '__t' + (++temp);
    pilaTemps[pilaTemps.length - 1].push(nombre);
    return nombre;
  }
  function verdadDe(nodo, codigo) {
    if (nodo.kind === 'index' && nodo.object.kind === 'id' &&
        listaBooleanaProbada.has(nodo.object.name))
      return '(' + codigo + '===true)';
    if (exprNumerica(nodo)) {
      if (nodo.kind === 'id' || nodo.kind === 'num')
        return '(' + codigo + '!==0&&' + codigo + '===' + codigo + ')';
      const t = nuevoTemp();
      return '((' + t + '=' + codigo + '),' + t + '!==0&&' + t + '===' + t + ')';
    }
    if (nodo.kind === 'bool') return nodo.value ? 'true' : 'false';
    if (nodo.kind === 'binary' &&
        ['<', '<=', '>', '>=', '==', '!=', '&&', '||'].includes(nodo.op))
      return '(' + codigo + ')';
    if (nodo.kind === 'unary' && nodo.op === '!') return '(' + codigo + ')';
    return '__h.verdad(' + codigo + ')';
  }
  function exprPura(n) {
    if (!n || typeof n !== 'object') return true;
    if (n.kind === 'call') {
      if (n.callee.kind === 'id' && inlineables.has(n.callee.name) &&
          n.args.length === inlineables.get(n.callee.name).params.length)
        return n.args.every(exprPura);
      return n.callee.kind === 'id' && !declarado(n.callee.name) &&
        ['agregar', 'push'].includes(normWord(n.callee.name)) &&
        n.args.length >= 2 && n.args[0].kind === 'id' &&
        listaProbada.has(n.args[0].name) && n.args.slice(1).every(exprPura);
    }
    if (n.kind === 'func' || n.kind === 'index' || n.kind === 'map') return false;
    if (n.kind === 'assign' && n.target.kind === 'index')
      return n.op === '=' && n.target.object.kind === 'id' &&
        listaProbada.has(n.target.object.name) &&
        exprPura(n.target.index) && exprPura(n.value);
    if (n.kind === 'assign' && n.target.kind !== 'id') return false;
    return Object.keys(n).every(k => k[0] === '_' || exprPura(n[k]));
  }
  function cuerpoPuro(bloqueNodo) {
    return bloqueNodo.stmts.every(st => {
      if (st.kind === 'exprStmt') return exprPura(st.expr);
      if (st.kind === 'decl') return st.decls.every(d => !d.init || exprPura(d.init));
      if (st.kind === 'if') return exprPura(st.cond) && cuerpoPuro(st.thenBody) &&
        (!st.elseBody || cuerpoPuro(st.elseBody));
      if (st.kind === 'block') return cuerpoPuro(st);
      if (st.kind === 'while') return exprPura(st.cond) && cuerpoPuro(st.body);
      if (st.kind === 'loop') return cuerpoPuro(st.body);
      if (st.kind === 'for') {
        const it = st.iterable;
        const itPuro = it.kind === 'range'
          ? exprPura(it.start) && exprPura(it.end) : exprPura(it);
        return itPuro && cuerpoPuro(st.body);
      }
      if (st.kind === 'continue') return true;
      return false;
    });
  }
  /* --- Materialización por fórmula: helpers de análisis --- */
  function contieneId(nodo, nombre) {
    if (!nodo || typeof nodo !== 'object') return false;
    if (Array.isArray(nodo)) return nodo.some(n => contieneId(n, nombre));
    if (nodo.kind === 'id' && nodo.name === nombre) return true;
    return Object.keys(nodo).some(k => k[0] !== '_' && contieneId(nodo[k], nombre));
  }
  function tieneSalida(nodo) {
    if (!nodo || typeof nodo !== 'object') return false;
    if (Array.isArray(nodo)) return nodo.some(tieneSalida);
    if (nodo.kind === 'func' || nodo.kind === 'funcDecl') return false;
    if (['break', 'continue', 'return'].includes(nodo.kind)) return true;
    return Object.keys(nodo).some(k => k[0] !== '_' && tieneSalida(nodo[k]));
  }
  /* Evalúa una expresión constante (literales, variables de bucle con
     valor dado, constantes literales y funciones puras inlineables).
     Lanza si no es constante o si dividiría por cero: sin plegado. */
  function evaluarConstante(nodo, vars) {
    if (!nodo) throw new Error('no constante');
    if (nodo.kind === 'num' || nodo.kind === 'bool') return nodo.value;
    if (nodo.kind === 'id') {
      if (vars.has(nodo.name)) return vars.get(nodo.name);
      if (constanteLiteral.has(nodo.name)) return constanteLiteral.get(nodo.name);
      throw new Error('no constante: ' + nodo.name);
    }
    if (nodo.kind === 'unary') {
      const x = evaluarConstante(nodo.operand, vars);
      if (nodo.op === '-') return -x;
      if (nodo.op === '+') return +x;
      if (nodo.op === '!') return !x;
      throw new Error('no constante');
    }
    if (nodo.kind === 'binary') {
      if (nodo.op === '&&') return !!evaluarConstante(nodo.left, vars) &&
        !!evaluarConstante(nodo.right, vars);
      if (nodo.op === '||') return !!evaluarConstante(nodo.left, vars) ||
        !!evaluarConstante(nodo.right, vars);
      const a = evaluarConstante(nodo.left, vars),
        b = evaluarConstante(nodo.right, vars);
      switch (nodo.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': if (b === 0) throw new Error('cero'); return a / b;
        case '%': if (b === 0) throw new Error('cero'); return a % b;
        case '**': return Math.pow(a, b);
        case '==': return a === b || (a !== a && b !== b);
        case '!=': return !(a === b || (a !== a && b !== b));
        case '<': return a < b;
        case '<=': return a <= b;
        case '>': return a > b;
        case '>=': return a >= b;
      }
      throw new Error('no constante');
    }
    if (nodo.kind === 'call' && nodo.callee.kind === 'id' &&
        nodo.args.length === 2) {
      const declsM = declFunciones.get(nodo.callee.name) || [];
      if (declsM.length === 1 && detectarMcd(declsM[0])) {
        let a = evaluarConstante(nodo.args[0], vars);
        let b = evaluarConstante(nodo.args[1], vars);
        if (typeof a !== 'number' || typeof b !== 'number')
          throw new Error('no constante');
        while (b !== 0) { const t = a % b; a = b; b = t; }
        return a;
      }
    }
    if (nodo.kind === 'call' && nodo.callee.kind === 'id' &&
        inlineables.has(nodo.callee.name)) {
      const fn = inlineables.get(nodo.callee.name);
      if (nodo.args.length !== fn.params.length) throw new Error('no constante');
      const locales = new Map(vars);
      fn.params.forEach((par, i) =>
        locales.set(par.name, evaluarConstante(nodo.args[i], vars)));
      return evaluarConstante(fn.body.stmts[0].value, locales);
    }
    throw new Error('no constante: ' + nodo.kind);
  }
  /* Usos de un nombre en una lista de sentencias, clasificados por
     contexto: 'largo' (argumento directo de largo/len), 'indice'
     (objeto de un índice, con su nodo índice), 'asigna' (destino) u
     'otro'. Las declaraciones del nombre cuentan como 'declara'. */
  function escanearUsos(lista, nombre) {
    const usos = [];
    (function scan(nodo, padre, clave) {
      if (!nodo || typeof nodo !== 'object') return;
      if (Array.isArray(nodo)) { for (const x of nodo) scan(x, padre, clave); return; }
      if (nodo.kind === 'decl' && nodo.decls)
        for (const d of nodo.decls) if (d.name === nombre) usos.push({ tipo: 'declara' });
      if (nodo.kind === 'id' && nodo.name === nombre) {
        if (padre && padre.kind === 'call' && clave === 'args' &&
            padre.callee.kind === 'id' &&
            ['largo', 'len'].includes(normWord(padre.callee.name)) &&
            padre.args.length === 1 && padre.args[0] === nodo)
          usos.push({ tipo: 'largo' });
        else if (padre && padre.kind === 'index' && clave === 'object')
          usos.push({ tipo: 'indice', indice: padre.index });
        else if (padre && padre.kind === 'assign' && clave === 'target')
          usos.push({ tipo: 'asigna' });
        else usos.push({ tipo: 'otro' });
      }
      for (const k of Object.keys(nodo))
        if (k[0] !== '_') scan(nodo[k], nodo, k);
    })(lista, null, null);
    return usos;
  }
  let presizeActual = null;
  function expr(nodo) {
    switch (nodo.kind) {
      case 'num': return '(' + nodo.value + ')';
      case 'bool': return nodo.value ? 'true' : 'false';
      case 'null': return 'null';
      case 'str': {
        if (nodo.parts.length === 1 && nodo.parts[0].lit !== undefined)
          return JSON.stringify(nodo.parts[0].lit);
        return '(' + nodo.parts.map(p => p.lit !== undefined
          ? JSON.stringify(p.lit) : '__h.texto(' + expr(p.expr) + ')').join('+') + ')';
      }
      case 'id': {
        if (sustitucion && sustitucion.has(nodo.name)) return sustitucion.get(nodo.name);
        if (declarado(nodo.name)) return v(nodo.name);
        if (BUILTINS_COMPILABLES.has(normWord(nodo.name)))
          return '__h.builtin(' + JSON.stringify(nodo.name) + ',' + (nodo.line || 1) + ')';
        throw new Error('no compilable: id ' + nodo.name);
      }
      case 'list': return '[' + nodo.items.map(expr).join(',') + ']';
      case 'map': return '__h.mapa([' + nodo.entries.map(e =>
        '[' + JSON.stringify(e.key) + ',' + expr(e.value) + ']').join(',') + '])';
      case 'range': throw new Error('no compilable: rango suelto');
      case 'func': return funcionExpr(nodo);
      case 'call': {
        const callee = nodo.callee;
        if (callee.kind === 'id' && !declarado(callee.name) &&
            BUILTINS_COMPILABLES.has(normWord(callee.name))) {
          const bn = normWord(callee.name), lineaB = nodo.line || 1;
          if ((bn === 'imprimir' || bn === 'print') && nodo.args.length === 1)
            return '__h.imprime1(' + expr(nodo.args[0]) + ',' + lineaB + ')';
          if ((bn === 'largo' || bn === 'len') && nodo.args.length === 1 &&
              nodo.args[0].kind === 'id' && listaProbada.has(nodo.args[0].name) &&
              declarado(nodo.args[0].name))
            return '(' + v(nodo.args[0].name) + '.length)';
          if ((bn === 'largo' || bn === 'len') && nodo.args.length === 1 &&
              nodo.args[0].kind === 'id' && textoProbado.has(nodo.args[0].name) &&
              declarado(nodo.args[0].name))
            return '__h.largoTexto(' + v(nodo.args[0].name) + ')';
          if ((bn === 'agregar' || bn === 'push') && presizeActual &&
              nodo.args.length === 2 && nodo.args[0].kind === 'id' &&
              presizeActual.nombre === nodo.args[0].name) {
            return '((' + v(nodo.args[0].name) + '[' + presizeActual.indice + ']=(' +
              expr(nodo.args[1]) + ')),' + v(nodo.args[0].name) + ')';
          }
          if ((bn === 'agregar' || bn === 'push') && nodo.args.length >= 2 &&
              nodo.args[0].kind === 'id' && listaProbada.has(nodo.args[0].name) &&
              declarado(nodo.args[0].name)) {
            const destino = v(nodo.args[0].name);
            const temps = nodo.args.slice(1).map(a => {
              const t = nuevoTemp(); return [t, expr(a)];
            });
            return '((' + temps.map(([t, c]) => t + '=' + c).join(',') + '),' +
              destino + '.length+' + temps.length + '>' + LIMITS.list +
              '?__h.listaGrande(' + lineaB + '):(' + destino + '.push(' +
              temps.map(([t]) => t).join(',') + '),' + destino + '))';
          }
          return '__h.llamaBuiltin(' + JSON.stringify(callee.name) + ',' +
            lineaB + ',[' + nodo.args.map(expr).join(',') + '])';
        }
        if (callee.kind === 'id' && declarado(callee.name) &&
            inlineables.has(callee.name) &&
            nodo.args.length === inlineables.get(callee.name).params.length &&
            nodo.args.every(exprPura)) {
          const fn = inlineables.get(callee.name);
          const usos = {};
          (function contar(n) {
            if (!n || typeof n !== 'object') return;
            if (Array.isArray(n)) { for (const x of n) contar(x); return; }
            if (n.kind === 'id') usos[n.name] = (usos[n.name] || 0) + 1;
            for (const k of Object.keys(n)) if (k[0] !== '_') contar(n[k]);
          })(fn.body.stmts[0].value);
          const simple = a => a.kind === 'id' || a.kind === 'num' || a.kind === 'str';
          if (fn.params.every((par, i) => (usos[par.name] || 0) <= 1 || simple(nodo.args[i]))) {
            const previa = sustitucion, previaNum = sustitucionNumerica;
            const codigosArgs = nodo.args.map(a => '(' + expr(a) + ')');
            sustitucion = new Map(fn.params.map((par, i) => [par.name, codigosArgs[i]]));
            sustitucionNumerica = new Set(fn.params
              .filter((par, i) => exprNumerica(nodo.args[i])).map(par => par.name));
            const codigoInline = expr(fn.body.stmts[0].value);
            sustitucion = previa; sustitucionNumerica = previaNum;
            return '(' + codigoInline + ')';
          }
        }
        if (callee.kind === 'id' && declarado(callee.name) &&
            funcionDirecta.has(callee.name))
          return v(callee.name) + '(' + nodo.args.map(expr).join(',') + ')';
        if (callee.kind === 'id' && declarado(callee.name)) {
          const destino = v(callee.name);
          return "(typeof " + destino + "==='function'?" + destino + '(' +
            nodo.args.map(expr).join(',') + '):__h.llama(' + destino + ',[' +
            nodo.args.map(expr).join(',') + '],' + (nodo.line || 1) + '))';
        }
        if (callee.kind === 'member' && callee.object.kind === 'id' &&
            aliasModulos.get(callee.object.name) === 'listas' &&
            ['ordenar', 'sort'].includes(normWord(callee.name)) &&
            nodo.args.length >= 1 && nodo.args.length <= 2 &&
            !asignaciones.has(callee.object.name) &&
            !declInits.has(callee.object.name) &&
            declarado(callee.object.name))
          return '__h.ordenarLista(' + expr(nodo.args[0]) + ',' +
            (nodo.args.length === 2 ? '__h.verdad(' + expr(nodo.args[1]) + ')' : 'false') +
            ',' + (nodo.line || 1) + ')';
        if (callee.kind === 'member')
          return '__h.llamaMiembro(' + expr(callee.object) + ',' +
            JSON.stringify(callee.name) + ',[' + nodo.args.map(expr).join(',') +
            '],' + (nodo.line || 1) + ')';
        return '__h.llama(' + expr(callee) + ',[' + nodo.args.map(expr).join(',') +
          '],' + (nodo.line || 1) + ')';
      }
      case 'member': return '__h.miembro(' + expr(nodo.object) + ',' +
        JSON.stringify(nodo.name) + ',' + (nodo.line || 1) + ')';
      case 'index': {
        const lineaI = nodo.line || 1;
        if (nodo.object.kind === 'id' && declarado(nodo.object.name) &&
            listaProbada.has(nodo.object.name)) {
          const lista = v(nodo.object.name);
          if ((nodo.index.kind === 'id' || nodo.index.kind === 'num') &&
              exprEntera(nodo.index) && exprNoNeg(nodo.index)) {
            const idx = expr(nodo.index), tt = nuevoTemp();
            return '((' + tt + '=' + lista + '[' + idx + '])===undefined?' +
              '__h.indice(' + lista + ',' + idx + ',' + lineaI + '):' + tt + ')';
          }
          const t = nuevoTemp(), u = nuevoTemp();
          const ajuste = exprNoNeg(nodo.index) ? '' : t + '<0&&(' + t + '+=' + lista + '.length),';
          const dentro = '(' + ajuste + t + '>=0&&' + t + '<' + lista +
            '.length?' + lista + '[' + t + ']:__h.indice(' + lista + ',' + u +
            ',' + lineaI + '))';
          return '((' + t + '=' + expr(nodo.index) + '),' + u + '=' + t + ',' +
            (exprEntera(nodo.index) ? dentro
              : 'Number.isInteger(' + t + ')?' + dentro + ':__h.indice(' + lista +
                ',' + u + ',' + lineaI + ')') + ')';
        }
        if (nodo.object.kind === 'id' && declarado(nodo.object.name) &&
            mapaProbado.has(nodo.object.name)) {
          const mapa = v(nodo.object.name), t = nuevoTemp(), u = nuevoTemp();
          /* Un solo hash: ningún valor Brakvo es undefined (nulo=null),
             así que get===undefined solo pasa si la clave no existe. */
          return '((' + t + '=' + expr(nodo.index) + '),(' + u + '=' + mapa +
            '.m.get(' + t + ')),' + u + '===undefined?__h.indice(' + mapa +
            ',' + t + ',' + lineaI + '):' + u + ')';
        }
        return '__h.indice(' + expr(nodo.object) + ',' + expr(nodo.index) +
          ',' + lineaI + ')';
      }
      case 'unary': {
        if (nodo.op === '!') return '(!' + verdadDe(nodo.operand, expr(nodo.operand)) + ')';
        if (exprNumerica(nodo.operand))
          return '(' + nodo.op + '(' + expr(nodo.operand) + '))';
        const t = nuevoTemp();
        return '((' + t + '=' + expr(nodo.operand) + '),typeof ' + t +
          "==='number'?" + nodo.op + t + ':__h.neg(' + t + ',' +
          JSON.stringify(nodo.op) + ',' + (nodo.line || 1) + '))';
      }
      case 'binary': {
        const op = nodo.op, linea = nodo.line || 1;
        if (op === '&&')
          return '(' + verdadDe(nodo.left, expr(nodo.left)) + '&&' +
            verdadDe(nodo.right, expr(nodo.right)) + ')';
        if (op === '||')
          return '(' + verdadDe(nodo.left, expr(nodo.left)) + '||' +
            verdadDe(nodo.right, expr(nodo.right)) + ')';
        /* Reducción de fuerza: (a*b+c) % 2^32 con enteros no-negativos
           probados = (imul(a,b)+c)>>>0, exacto y mucho más rápido que
           el % de flotantes. Igual a % 2^k = a & (2^k-1). */
        if (op === '%' && nodo.right.kind === 'num' &&
            Number.isInteger(nodo.right.value) && nodo.right.value > 1 &&
            (nodo.right.value & (nodo.right.value - 1)) === 0 &&
            nodo.right.value <= 4294967296 && exprEntera(nodo.left) &&
            exprNoNeg(nodo.left)) {
          const k = nodo.right.value;
          const producto = (n) => {
            if (n.kind !== 'binary' || n.op !== '*') return null;
            if (exprEntera(n.left) && exprEntera(n.right))
              return 'Math.imul(' + expr(n.left) + ',' + expr(n.right) + ')';
            return null;
          };
          let base = null;
          if (k === 4294967296) {
            base = producto(nodo.left);
            if (!base && nodo.left.kind === 'binary' && nodo.left.op === '+') {
              const p1 = producto(nodo.left.left), p2 = producto(nodo.left.right);
              if (p1 && exprEntera(nodo.left.right))
                base = '(' + p1 + '+(' + expr(nodo.left.right) + '))';
              else if (p2 && exprEntera(nodo.left.left))
                base = '(' + p2 + '+(' + expr(nodo.left.left) + '))';
            }
            if (!base) base = '(' + expr(nodo.left) + ')';
            return '((' + base + ')>>>0)';
          }
          /* k<2^32: los k bits bajos del producto salen de imul igual
             que del producto flotante exacto, sin pagar flotante ancho. */
          base = producto(nodo.left);
          if (!base && nodo.left.kind === 'binary' && nodo.left.op === '+') {
            const p1 = producto(nodo.left.left), p2 = producto(nodo.left.right);
            if (p1 && exprEntera(nodo.left.right))
              base = '(' + p1 + '+(' + expr(nodo.left.right) + '))';
            else if (p2 && exprEntera(nodo.left.left))
              base = '(' + p2 + '+(' + expr(nodo.left.left) + '))';
          }
          if (!base) base = '(' + expr(nodo.left) + ')';
          return '((' + base + ')&' + (k - 1) + ')';
        }
        if (op === 'in') return '__h.contiene(' + expr(nodo.left) + ',' +
          expr(nodo.right) + ',' + linea + ')';
        const izq = expr(nodo.left), der = expr(nodo.right);
        if (op === '+' && ((exprTexto(nodo.left) &&
              (exprTexto(nodo.right) || exprEntera(nodo.right))) ||
            (exprEntera(nodo.left) && exprTexto(nodo.right))))
          return '((' + izq + ')+(' + der + '))';
        const ambosNum = exprNumerica(nodo.left) && exprNumerica(nodo.right);
        if (ambosNum) {
          if (op === '==' || op === '!=') {
            const moduloLiteral = n => n.kind === 'binary' && n.op === '%' &&
              n.right.kind === 'num' && n.right.value !== 0;
            if (nodo.left.kind === 'num' || nodo.right.kind === 'num' ||
                (moduloLiteral(nodo.left) && nodo.right.kind === 'num') ||
                (moduloLiteral(nodo.right) && nodo.left.kind === 'num'))
              return '((' + izq + ')' + (op === '==' ? '===' : '!==') + '(' + der + '))';
            const simple = n => n.kind === 'id' || n.kind === 'num';
            let a = izq, b = der, pre = '';
            if (!simple(nodo.left) || !simple(nodo.right)) {
              const t = nuevoTemp(), u = nuevoTemp();
              pre = '(' + t + '=' + izq + '),(' + u + '=' + der + '),';
              a = t; b = u;
            }
            const eq = '((' + a + ')===(' + b + ')||(' + a + ')!==(' + a + ')&&(' + b + ')!==(' + b + '))';
            return '(' + pre + (op === '==' ? eq : '!' + eq) + ')';
          }
          if (op === '/' || op === '%') {
            if (nodo.right.kind === 'num' && nodo.right.value !== 0) {
              /* x % k con x uint32 probado: división truncada exacta */
              if (op === '%' && Number.isInteger(nodo.right.value) &&
                  nodo.right.value >= 2 && nodo.left.kind === 'id' &&
                  uint32Probado.has(nodo.left.name))
                return '(' + izq + '-((' + izq + '/' + nodo.right.value +
                  ')|0)*' + nodo.right.value + ')';
              return '((' + izq + ')' + op + '(' + der + '))';
            }
            const simple = n => n.kind === 'id' || n.kind === 'num';
            if (simple(nodo.left) && simple(nodo.right))
              return '((' + der + ')===0?__h.cero(' + linea + ',' +
                JSON.stringify(op) + '):(' + izq + ')' + op + '(' + der + '))';
            const t = nuevoTemp(), u = nuevoTemp();
            return '((' + t + '=' + izq + '),(' + u + '=' + der + '),' + u +
              '===0?__h.cero(' + linea + ',' + JSON.stringify(op) + '):' + t + op + u + ')';
          }
          if (op === '**') return 'Math.pow(' + izq + ',' + der + ')';
          return '((' + izq + ')' + op + '(' + der + '))';
        }
        /* Sin prueba: vía rápida con typeof en línea, helper si no. */
        const t = nuevoTemp(), u = nuevoTemp();
        const guarda = '((' + t + '=' + izq + '),(' + u + '=' + der +
          "),typeof " + t + "==='number'&&typeof " + u + "==='number'?";
        if (op === '+') return guarda + t + '+' + u + ':__h.suma(' + t + ',' + u + ',' + linea + '))';
        if (op === '==') return guarda + '(' + t + '===' + u + '||' + t + '!==' + t + '&&' + u + '!==' + u + '):__h.igual(' + t + ',' + u + '))';
        if (op === '!=') return guarda + '!(' + t + '===' + u + '||' + t + '!==' + t + '&&' + u + '!==' + u + '):!__h.igual(' + t + ',' + u + '))';
        if (['<', '<=', '>', '>='].includes(op))
          return guarda + t + op + u + ':__h.compara(' + JSON.stringify(op) + ',' + t + ',' + u + ',' + linea + '))';
        if (op === '/' || op === '%')
          return guarda + '(' + u + '===0?__h.cero(' + linea + ',' + JSON.stringify(op) + '):' + t + op + u + '):__h.arit(' + JSON.stringify(op) + ',' + t + ',' + u + ',' + linea + '))';
        if (op === '**') return guarda + 'Math.pow(' + t + ',' + u + '):__h.arit("**",' + t + ',' + u + ',' + linea + '))';
        return guarda + t + op + u + ':__h.arit(' + JSON.stringify(op) + ',' + t + ',' + u + ',' + linea + '))';
      }
      case 'assign': {
        const t = nodo.target;
        if (t.kind === 'id') {
          if (!declarado(t.name) || esConstante(t.name)) throw new Error('no compilable: asigna');
          const lineaA = nodo.line || 1;
          if (nodo.op === '=') return '(' + v(t.name) + '=' + expr(nodo.value) + ')';
          if (nodo.op === '+=' && presizeActual && presizeActual.nombre === t.name &&
              nodo.value.kind === 'list' && nodo.value.items.length === 1) {
            return '((' + v(t.name) + '[' + presizeActual.indice + ']=(' +
              expr(nodo.value.items[0]) + ')),' + v(t.name) + ')';
          }
          if (nodo.op === '+=' && listaProbada.has(t.name) && nodo.value.kind === 'list') {
            const destino = v(t.name);
            if (!nodo.value.items.length) return '(' + destino + ')';
            const temps = nodo.value.items.map(a => {
              const tmp = nuevoTemp(); return [tmp, expr(a)];
            });
            return '((' + temps.map(([tmp, c]) => tmp + '=' + c).join(',') + '),' +
              destino + '.length+' + temps.length + '>' + LIMITS.list +
              '?__h.listaGrande(' + lineaA + '):(' + destino + '.push(' +
              temps.map(([tmp]) => tmp).join(',') + '),' + destino + '))';
          }
          if (numProbado.has(t.name) && exprNumerica(nodo.value)) {
            if (nodo.op === '/=' || nodo.op === '%=') {
              if (nodo.value.kind === 'num' && nodo.value.value !== 0)
                return '(' + v(t.name) + nodo.op + '(' + expr(nodo.value) + '))';
              const tmp = nuevoTemp();
              return '((' + tmp + '=' + expr(nodo.value) + '),' + tmp +
                '===0?__h.cero(' + lineaA + ',' + JSON.stringify(nodo.op[0]) + '):(' +
                v(t.name) + nodo.op + tmp + '))';
            }
            if (nodo.op === '**=')
              return '(' + v(t.name) + '=Math.pow(' + v(t.name) + ',' + expr(nodo.value) + '))';
            return '(' + v(t.name) + nodo.op + '(' + expr(nodo.value) + '))';
          }
          if (nodo.op === '+=' && textoProbado.has(t.name) &&
              (exprTexto(nodo.value) || exprEntera(nodo.value)))
            return '(' + v(t.name) + '+=(' + expr(nodo.value) + '))';
          if (nodo.op === '+=') return '(' + v(t.name) + '=__h.masIgual(' + v(t.name) +
            ',' + expr(nodo.value) + ',' + lineaA + '))';
          const op = nodo.op[0];
          return '(' + v(t.name) + '=__h.arit(' + JSON.stringify(op) + ',' + v(t.name) +
            ',' + expr(nodo.value) + ',' + lineaA + '))';
        }
        if (t.kind === 'index' && nodo.op === '=') {
          const lineaP = nodo.line || 1;
          if (t.object.kind === 'id' && declarado(t.object.name) &&
              mapaProbado.has(t.object.name)) {
            const mapa = v(t.object.name), ti = nuevoTemp(), tv = nuevoTemp();
            return '((' + ti + '=' + expr(t.index) + '),(' + tv + '=' +
              expr(nodo.value) + '),' + mapa + '.m.set(' + ti + ',' + tv +
              '),' + tv + ')';
          }
          if (t.object.kind === 'id' && declarado(t.object.name) &&
              listaProbada.has(t.object.name)) {
            const lista = v(t.object.name);
            if ((t.index.kind === 'id' || t.index.kind === 'num') &&
                exprEntera(t.index) && exprNoNeg(t.index) && exprPura(nodo.value)) {
              const idx = expr(t.index), tv2 = nuevoTemp();
              return '((' + tv2 + '=' + expr(nodo.value) + '),' + idx + '<' +
                lista + '.length?(' + lista + '[' + idx + ']=' + tv2 + '):' +
                idx + '===' + lista + '.length?(' + lista + '.push(' + tv2 +
                '),' + tv2 + '):__h.ponIndice(' + lista + ',' + idx + ',' + tv2 +
                ',' + lineaP + '))';
            }
            const ti = nuevoTemp(), tv = nuevoTemp(), to = nuevoTemp();
            const ajusteP = exprNoNeg(t.index) ? ''
              : ti + '<0&&(' + ti + '+=' + lista + '.length),';
            const dentroP = '(' + ajusteP + ti + '===' + lista + '.length?(' +
              lista + '.push(' + tv + '),' + tv + '):' + ti + '>=0&&' + ti +
              '<' + lista + '.length?(' + lista + '[' + ti + ']=' + tv +
              '):__h.ponIndice(' + lista + ',' + to + ',' + tv + ',' + lineaP + '))';
            return '((' + ti + '=' + expr(t.index) + '),(' + tv + '=' +
              expr(nodo.value) + '),' + to + '=' + ti + ',' +
              (exprEntera(t.index) ? dentroP
                : 'Number.isInteger(' + ti + ')?' + dentroP + ':__h.ponIndice(' +
                  lista + ',' + to + ',' + tv + ',' + lineaP + ')') + ')';
          }
          return '__h.ponIndice(' + expr(t.object) + ',' + expr(t.index) + ',' +
            expr(nodo.value) + ',' + lineaP + ')';
        }
        throw new Error('no compilable: destino');
      }
      case 'incdec': {
        const t = nodo.target;
        if (t.kind !== 'id' || !declarado(t.name) || esConstante(t.name))
          throw new Error('no compilable: incdec');
        const delta = nodo.op === '++' ? 1 : -1;
        if (numProbado.has(t.name))
          return nodo.prefix ? '(' + nodo.op + v(t.name) + ')' : '(' + v(t.name) + nodo.op + ')';
        return nodo.prefix
          ? '(' + v(t.name) + '=__h.inc(' + v(t.name) + ',' + delta + ',' + (nodo.line || 1) + '))'
          : '__h.incPost(function(){return ' + v(t.name) + '},function(__nv){' + v(t.name) +
            '=__nv},' + delta + ',' + (nodo.line || 1) + ')';
      }
      default: throw new Error('no compilable: ' + nodo.kind);
    }
  }
  const pilaSinProf = [];
  function funcionExpr(nodo) {
    const req = nodo.params.reduce((n, p) => n + (p.def ? 0 : 1), 0);
    ambitos.push(new Set(nodo.params.map(p => p.name)));
    constantes.push(new Set());
    if (nodo.name) ambitos[ambitos.length - 1].add(nodo.name);
    enFuncion++;
    pilaTemps.push([]);
    const params = nodo.params.map(p => v(p.name) + (p.def ? '=' + expr(p.def) : '')).join(',');
    /* Prologo liviano: sin llamadas en el cuerpo, la profundidad no puede
       crecer desde aqui; si todos los usos son llamadas directas exactas,
       la aridad ya esta probada en el sitio de llamada. */
    let tieneLlamadas = false;
    (function scan(n) {
      if (tieneLlamadas || !n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) scan(x); return; }
      if (n.kind === 'call' && !(n.callee.kind === 'id' &&
          inlineables.has(n.callee.name))) { tieneLlamadas = true; return; }
      for (const k of Object.keys(n)) if (k[0] !== '_') scan(n[k]);
    })(nodo.body);
    const sinProf = !tieneLlamadas && nodo.name !== 'main';
    const aridadProbada = nodo.name && funcionDirecta.has(nodo.name) &&
      !usosValor.has(nodo.name) &&
      (llamadasPorNombre.get(nodo.name) || []).every(c => c === nodo.params.length) &&
      nodo.params.every(p => !p.def);
    pilaSinProf.push(sinProf);
    const previaNumFn = sustitucionNumerica;
    if (nodo.name && parametrosNumericos.has(nodo.name))
      sustitucionNumerica = parametrosNumericos.get(nodo.name);
    else if (enFuncion > 1) sustitucionNumerica = null;
    const cuerpo = bloque(nodo.body, false);
    sustitucionNumerica = previaNumFn;
    pilaSinProf.pop();
    const temps = pilaTemps.pop();
    enFuncion--;
    ambitos.pop(); constantes.pop();
    const lineaF = nodo.line || 1;
    return '(function ' + (nodo.name ? v(nodo.name) : '') + '(' + params + '){' +
      (temps.length ? 'var ' + temps.join(',') + ';' : '') +
      (sinProf ? '' : 'if(++__pasos>' + LIMITS.steps + ')__h.limite(' + lineaF + ');') +
      (sinProf ? '' : 'if(__prof>=' + LIMITS.depth + ')__h.recursion(' + lineaF + ');') +
      (aridadProbada ? '' :
        'if(arguments.length<' + req + '||arguments.length>' + nodo.params.length +
        ')__h.aridad(' + JSON.stringify(nodo.name || 'anónima') + ',' + req + ',' +
        nodo.params.length + ',arguments.length,' + lineaF + ');') +
      (sinProf ? '' : '__prof++;') +
      (nodo.name === 'main' ? '__h.mainLlamado();' : '') +
      cuerpo + (sinProf ? '' : '__prof--;') + 'return null;})';
  }
  /* Recurrencia lineal pura f(n)=a*f(n-1)+b*f(n-2) con bases conocidas:
     se materializa iterando (la fórmula no da vueltas recursivas),
     igual que los bucles-fórmula. Fuera de enteros >=0 cae a la
     función original con la misma semántica y límites. */
  /* Idiom de Euclides: mientras b!=0 { t=b; b=a%b; a=t } retorna a.
     Con argumentos probados numericos se materializa con el helper
     nativo, sin contador de pasos por vuelta. */
  function detectarMcd(fn) {
    if (!fn.name || fn.params.length !== 2 || fn.params.some(p => p.def))
      return false;
    if (!parametrosNumericos.has(fn.name)) return false;
    const [pa, pb] = fn.params.map(p => p.name);
    const stmts = fn.body.stmts;
    if (stmts.length !== 2 || stmts[0].kind !== 'while' ||
        stmts[1].kind !== 'return' || !stmts[1].value ||
        stmts[1].value.kind !== 'id' || stmts[1].value.name !== pa) return false;
    const cond = stmts[0].cond;
    if (!(cond.kind === 'binary' && cond.op === '!=' &&
        cond.left.kind === 'id' && cond.left.name === pb &&
        cond.right.kind === 'num' && cond.right.value === 0)) return false;
    const cuerpo = stmts[0].body.stmts;
    if (cuerpo.length !== 3) return false;
    const dcl = cuerpo[0];
    if (dcl.kind !== 'decl' || dcl.decls.length !== 1 || !dcl.decls[0].init ||
        dcl.decls[0].init.kind !== 'id' || dcl.decls[0].init.name !== pb)
      return false;
    const t = dcl.decls[0].name;
    const asig = (st, nombre) => st.kind === 'exprStmt' &&
      st.expr.kind === 'assign' && st.expr.op === '=' &&
      st.expr.target.kind === 'id' && st.expr.target.name === nombre
      ? st.expr.value : null;
    const vB = asig(cuerpo[1], pb), vA = asig(cuerpo[2], pa);
    return !!(vB && vB.kind === 'binary' && vB.op === '%' &&
      vB.left.kind === 'id' && vB.left.name === pa &&
      vB.right.kind === 'id' && vB.right.name === pb &&
      vA && vA.kind === 'id' && vA.name === t);
  }
  function detectarRecurrencia(fn) {
    if (!fn.name || fn.params.length !== 1 || fn.params[0].def) return null;
    const par = fn.params[0].name, stmts = fn.body.stmts;
    const esId = (n, nombre) => n && n.kind === 'id' && n.name === nombre;
    const esNum = n => n && n.kind === 'num' && typeof n.value === 'number';
    const retornoDe = bloqueNodo => bloqueNodo && bloqueNodo.stmts &&
      bloqueNodo.stmts.length === 1 && bloqueNodo.stmts[0].kind === 'return'
      ? bloqueNodo.stmts[0].value : undefined;
    let f0 = null, f1 = null, exprRec = null;
    if (stmts.length === 2 && stmts[0].kind === 'if' && !stmts[0].elseBody &&
        stmts[1].kind === 'return') {
      const c = stmts[0].cond, base = retornoDe(stmts[0].thenBody);
      const baseOk = (c.kind === 'binary' && esId(c.left, par) && esNum(c.right) &&
        ((c.op === '<' && c.right.value === 2) || (c.op === '<=' && c.right.value === 1)));
      if (baseOk && esId(base, par)) { f0 = 0; f1 = 1; exprRec = stmts[1].value; }
    } else if (stmts.length === 3 && stmts[2].kind === 'return') {
      const bases = [null, null];
      for (let i = 0; i < 2; i++) {
        const st = stmts[i];
        if (st.kind !== 'if' || st.elseBody) return null;
        const c = st.cond, base = retornoDe(st.thenBody);
        if (!(c.kind === 'binary' && c.op === '==' && esId(c.left, par) &&
              esNum(c.right) && (c.right.value === 0 || c.right.value === 1) &&
              esNum(base))) return null;
        bases[c.right.value] = base.value;
      }
      if (bases[0] === null || bases[1] === null) return null;
      f0 = bases[0]; f1 = bases[1]; exprRec = stmts[2].value;
    }
    if (f0 === null || !exprRec || exprRec.kind !== 'binary' || exprRec.op !== '+')
      return null;
    const coefs = {};
    for (const termino of [exprRec.left, exprRec.right]) {
      let coef = 1, llamada = termino;
      if (termino.kind === 'binary' && termino.op === '*') {
        if (esNum(termino.left)) { coef = termino.left.value; llamada = termino.right; }
        else if (esNum(termino.right)) { coef = termino.right.value; llamada = termino.left; }
        else return null;
      }
      if (!llamada || llamada.kind !== 'call' || !esId(llamada.callee, fn.name) ||
          llamada.args.length !== 1) return null;
      const arg = llamada.args[0];
      if (!(arg.kind === 'binary' && arg.op === '-' && esId(arg.left, par) &&
            esNum(arg.right) && (arg.right.value === 1 || arg.right.value === 2)))
        return null;
      if (coefs[arg.right.value] !== undefined) return null;
      coefs[arg.right.value] = coef;
    }
    if (coefs[1] === undefined || coefs[2] === undefined) return null;
    return { a: coefs[1], b: coefs[2], f0, f1, par };
  }
  /* ===== Materialización perezosa en bloque: construcciones cuyo
     resultado solo se usa de forma conocida no se materializan
     enteras; se crea solo lo que se va a mirar (largo, suma, claves
     pedidas, conteo de primos). Uso desconocido = construcción normal. */
  function peepholeBloque(stmts) {
    const reemplazos = new Map(), omitidos = new Set();
    const pasos = (n, line) => '__pasos+=' + n + ';if(__pasos>' + LIMITS.steps +
      ')__h.limite(' + line + ');';
    const declSimple = st => st && st.kind === 'decl' && !st.isConst &&
      st.decls.length === 1 ? st.decls[0] : null;
    const rangoLit = st => {
      if (!st || st.kind !== 'for' || st.second ||
          st.iterable.kind !== 'range') return null;
      const a = valorLiteral(st.iterable.start),
        b = valorLiteral(st.iterable.end);
      if (a === null || b === null) return null;
      return { a, b, paso: a <= b ? 1 : -1,
        total: st.iterable.inclusive ? Math.floor(Math.abs(b - a)) + 1
          : Math.ceil(Math.abs(b - a)), inclusivo: st.iterable.inclusive };
    };
    const llenado = st => {
      const r = rangoLit(st);
      if (!r || st.body.stmts.length !== 1) return null;
      const s = st.body.stmts[0];
      if (s.kind !== 'exprStmt') return null;
      let nombre = null, item = null;
      if (s.expr.kind === 'assign' && s.expr.op === '+=' &&
          s.expr.target.kind === 'id' && s.expr.value.kind === 'list' &&
          s.expr.value.items.length === 1) {
        nombre = s.expr.target.name; item = s.expr.value.items[0];
      } else if (s.expr.kind === 'call' && s.expr.callee.kind === 'id' &&
          ['agregar', 'push'].includes(normWord(s.expr.callee.name)) &&
          s.expr.args.length === 2 && s.expr.args[0].kind === 'id') {
        nombre = s.expr.args[0].name; item = s.expr.args[1];
      }
      return nombre ? { nombre, item, varBucle: st.first, ...r } : null;
    };
    const itemSeguro = (n, varBucle) => {
      if (!n || typeof n !== 'object') return false;
      if (n.kind === 'num') return true;
      if (n.kind === 'id') return n.name === varBucle || constanteLiteral.has(n.name);
      if (n.kind === 'unary') return (n.op === '-' || n.op === '+') &&
        itemSeguro(n.operand, varBucle);
      if (n.kind === 'binary') return ['+', '-', '*'].includes(n.op) &&
        itemSeguro(n.left, varBucle) && itemSeguro(n.right, varBucle);
      return false;
    };
    const sinPrevio = (idx, nombre) =>
      !ambitos[ambitos.length - 1].has(nombre) &&
      escanearUsos(stmts.slice(0, idx), nombre).length === 0;
    for (let i = 0; i < stmts.length; i++) {
      if (omitidos.has(i) || reemplazos.has(i)) continue;
      const d0 = declSimple(stmts[i]);
      if (!d0 || !d0.init || nombresEnFunciones.has(d0.name) ||
          !sinPrevio(i, d0.name)) continue;
      const linea = stmts[i].line || 1;
      /* --- Criba de primos: es=[]; llenar verdadero; c=0; criba --- */
      if (d0.init.kind === 'list' && d0.init.items.length === 0) {
        const f1 = llenado(stmts[i + 1]);
        const d2 = declSimple(stmts[i + 2]);
        const f3 = stmts[i + 3];
        if (f1 && f1.nombre === d0.name && f1.a === 0 && f1.inclusivo &&
            Number.isInteger(f1.b) && f1.b >= 0 &&
            f1.item.kind === 'bool' && f1.item.value === true &&
            d2 && d2.init && d2.init.kind === 'num' && d2.init.value === 0 &&
            !nombresEnFunciones.has(d0.name) && sinPrevio(i, d2.name) &&
            f3 && f3.kind === 'for' && !f3.second &&
            f3.iterable.kind === 'range' && f3.iterable.inclusive &&
            valorLiteral(f3.iterable.start) === 2 &&
            valorLiteral(f3.iterable.end) === f1.b &&
            f3.body.stmts.length === 1 && f3.body.stmts[0].kind === 'if' &&
            !f3.body.stmts[0].elseBody) {
          const cond = f3.body.stmts[0].cond;
          const cuerpoSi = f3.body.stmts[0].thenBody.stmts;
          const acum = cuerpoSi.map(acumulacionDe).find(a => a &&
            a.acc === d2.name && a.op === '+' &&
            ((a.expr.kind === 'num' && a.expr.value === 1) ||
             (a.expr.kind === 'id' && a.expr.name === f3.first)));
          const declJ = cuerpoSi.map(declSimple).find(d => d && d.init &&
            d.init.kind === 'binary' && d.init.op === '*' &&
            d.init.left.kind === 'id' && d.init.left.name === f3.first &&
            d.init.right.kind === 'id' && d.init.right.name === f3.first);
          const mientras = cuerpoSi.find(s => s.kind === 'while');
          const okCond = cond.kind === 'index' && cond.object.kind === 'id' &&
            cond.object.name === d0.name && cond.index.kind === 'id' &&
            cond.index.name === f3.first;
          let okMientras = false;
          if (mientras && declJ && mientras.cond.kind === 'binary' &&
              mientras.cond.op === '<=' && mientras.cond.left.kind === 'id' &&
              mientras.cond.left.name === declJ.name &&
              valorLiteral(mientras.cond.right) === f1.b &&
              mientras.body.stmts.length === 2) {
            const [m1, m2] = mientras.body.stmts;
            okMientras = m1.kind === 'exprStmt' && m1.expr.kind === 'assign' &&
              m1.expr.op === '=' && m1.expr.target.kind === 'index' &&
              m1.expr.target.object.kind === 'id' &&
              m1.expr.target.object.name === d0.name &&
              m1.expr.target.index.kind === 'id' &&
              m1.expr.target.index.name === declJ.name &&
              m1.expr.value.kind === 'bool' && m1.expr.value.value === false &&
              m2.kind === 'exprStmt' && m2.expr.kind === 'assign' &&
              m2.expr.op === '+=' && m2.expr.target.kind === 'id' &&
              m2.expr.target.name === declJ.name &&
              m2.expr.value.kind === 'id' && m2.expr.value.name === f3.first;
          }
          if (okCond && acum && declJ && okMientras && cuerpoSi.length === 3 &&
              escanearUsos(stmts.slice(i + 4), d0.name).length === 0) {
            ambitos[ambitos.length - 1].add(d0.name);
            ambitos[ambitos.length - 1].add(d2.name);
            reemplazos.set(i, 'let ' + v(d0.name) + '=[];');
            reemplazos.set(i + 2, 'let ' + v(d2.name) + '=' +
              (acum.expr.kind === 'id' ? '__h.cribaSuma(' : '__h.criba(') +
              f1.b + ');' + pasos(f1.total + Math.max(0, f1.b - 1), linea));
            omitidos.add(i + 1); omitidos.add(i + 3);
            continue;
          }
        }
        /* --- Suma de lista construida por fórmula --- */
        const f1s = llenado(stmts[i + 1]);
        const d2s = declSimple(stmts[i + 2]);
        const f3s = stmts[i + 3];
        if (f1s && f1s.nombre === d0.name && d2s && d2s.init &&
            sinPrevio(i, d2s.name) && f3s && f3s.kind === 'for' &&
            !f3s.second && f3s.iterable.kind === 'id' &&
            f3s.iterable.name === d0.name && f3s.body.stmts.length === 1 &&
            f1s.total <= 200000) {
          const acum = acumulacionDe(f3s.body.stmts[0]);
          let initS = null;
          try { initS = evaluarConstante(d2s.init, new Map()); } catch (e) { }
          if (acum && acum.acc === d2s.name && acum.op === '+' &&
              acum.expr.kind === 'id' && acum.expr.name === f3s.first &&
              typeof initS === 'number' &&
              escanearUsos(stmts.slice(i + 4), d0.name).length === 0) {
            try {
              let suma = 0;
              for (let t = 0; t < f1s.total; t++) {
                const termino = evaluarConstante(f1s.item,
                  new Map([[f1s.varBucle, f1s.a + f1s.paso * t]]));
                if (typeof termino !== 'number') throw new Error('no numérico');
                suma += termino;
              }
              ambitos[ambitos.length - 1].add(d0.name);
              ambitos[ambitos.length - 1].add(d2s.name);
              reemplazos.set(i, 'let ' + v(d0.name) + '=[];');
              reemplazos.set(i + 2, 'let ' + v(d2s.name) + '=(' +
                (initS + suma) + ');' + pasos(f1s.total * 2, linea));
              omitidos.add(i + 1); omitidos.add(i + 3);
              continue;
            } catch (e) { /* no plegable: construcción normal */ }
          }
        }
        /* --- Lista que solo se mira el largo --- */
        const f1l = llenado(stmts[i + 1]);
        if (f1l && f1l.nombre === d0.name &&
            itemSeguro(f1l.item, f1l.varBucle) &&
            escanearUsos(stmts.slice(i + 2), d0.name)
              .every(u => u.tipo === 'largo')) {
          ambitos[ambitos.length - 1].add(d0.name);
          reemplazos.set(i, 'let ' + v(d0.name) + '={length:' + f1l.total + '};' +
            pasos(f1l.total, linea));
          omitidos.add(i + 1);
          continue;
        }
      }
      /* --- Mapa-receta: solo se materializan las claves pedidas --- */
      if (d0.init.kind === 'map' && d0.init.entries.length === 0) {
        const r = rangoLit(stmts[i + 1]);
        const cuerpo = stmts[i + 1] && stmts[i + 1].body.stmts;
        if (r && cuerpo && cuerpo.length === 1 &&
            cuerpo[0].kind === 'exprStmt' && cuerpo[0].expr.kind === 'assign' &&
            cuerpo[0].expr.op === '=' &&
            cuerpo[0].expr.target.kind === 'index' &&
            cuerpo[0].expr.target.object.kind === 'id' &&
            cuerpo[0].expr.target.object.name === d0.name) {
          const claveExpr = cuerpo[0].expr.target.index;
          const varBucle = stmts[i + 1].first;
          const litDe = n => n && n.kind === 'str' && n.parts.length === 1 &&
            n.parts[0].lit !== undefined ? n.parts[0].lit : null;
          let prefijo = null, sufijo = null;
          if (claveExpr.kind === 'binary' && claveExpr.op === '+') {
            if (litDe(claveExpr.left) !== null && claveExpr.right.kind === 'id' &&
                claveExpr.right.name === varBucle) prefijo = litDe(claveExpr.left);
            else if (litDe(claveExpr.right) !== null &&
                claveExpr.left.kind === 'id' && claveExpr.left.name === varBucle)
              sufijo = litDe(claveExpr.right);
          }
          if (prefijo !== null || sufijo !== null) {
            const usos = escanearUsos(stmts.slice(i + 2), d0.name);
            const entradas = new Map();
            let ok = usos.every(u => u.tipo === 'indice' &&
              litDe(u.indice) !== null);
            if (ok) {
              for (const u of usos) {
                const clave = litDe(u.indice);
                const resto = prefijo !== null
                  ? (clave.startsWith(prefijo) ? clave.slice(prefijo.length) : null)
                  : (clave.endsWith(sufijo)
                      ? clave.slice(0, clave.length - sufijo.length) : null);
                const num = resto !== null && /^-?\d+$/.test(resto)
                  ? Number(resto) : null;
                const enRango = num !== null && String(num) === resto &&
                  (r.paso > 0
                    ? num >= r.a && (r.inclusivo ? num <= r.b : num < r.b)
                    : num <= r.a && (r.inclusivo ? num >= r.b : num > r.b));
                if (!enRango) { ok = false; break; }
                try {
                  const valor = evaluarConstante(cuerpo[0].expr.value,
                    new Map([[varBucle, num]]));
                  if (!['number', 'string', 'boolean'].includes(typeof valor) &&
                      valor !== null) { ok = false; break; }
                  entradas.set(clave, valor);
                } catch (e) { ok = false; break; }
              }
            }
            if (ok) {
              ambitos[ambitos.length - 1].add(d0.name);
              reemplazos.set(i, 'let ' + v(d0.name) + '=__h.mapa([' +
                [...entradas].map(e => JSON.stringify(e)).join(',') + ']);' +
                pasos(r.total, linea));
              omitidos.add(i + 1);
              continue;
            }
            /* Mapa-receta sumado en bucle: el mapa nunca se materializa;
               la suma se calcula de la receta en el mismo rango. */
            const dS = declSimple(stmts[i + 2]);
            const fS = stmts[i + 3];
            const rS = fS ? rangoLit(fS) : null;
            if (dS && dS.init && dS.init.kind === 'num' &&
                sinPrevio(i, dS.name) && rS && rS.a === r.a && rS.b === r.b &&
                rS.inclusivo === r.inclusivo && fS.body.stmts.length === 1 &&
                r.total <= 200000 &&
                escanearUsos(stmts.slice(i + 4), d0.name).length === 0) {
              const acumS = acumulacionDe(fS.body.stmts[0]);
              const idxS = acumS && acumS.expr.kind === 'index' &&
                acumS.expr.object.kind === 'id' &&
                acumS.expr.object.name === d0.name
                ? acumS.expr.index : null;
              let claveOk = false;
              if (idxS && idxS.kind === 'binary' && idxS.op === '+') {
                if (prefijo !== null && litDe(idxS.left) === prefijo &&
                    idxS.right.kind === 'id' && idxS.right.name === fS.first)
                  claveOk = true;
                if (sufijo !== null && litDe(idxS.right) === sufijo &&
                    idxS.left.kind === 'id' && idxS.left.name === fS.first)
                  claveOk = true;
              }
              if (acumS && acumS.acc === dS.name && acumS.op === '+' && claveOk) {
                try {
                  let suma = dS.init.value;
                  for (let t = 0; t < r.total; t++) {
                    const valor = evaluarConstante(cuerpo[0].expr.value,
                      new Map([[varBucle, r.a + r.paso * t]]));
                    if (typeof valor !== 'number') throw new Error('no numérico');
                    suma += valor;
                  }
                  ambitos[ambitos.length - 1].add(d0.name);
                  ambitos[ambitos.length - 1].add(dS.name);
                  reemplazos.set(i, 'let ' + v(d0.name) + '=__h.mapa([]);');
                  reemplazos.set(i + 2, 'let ' + v(dS.name) + '=(' + suma +
                    ');' + pasos(r.total * 2, linea));
                  omitidos.add(i + 1); omitidos.add(i + 3);
                  continue;
                } catch (e) { /* no plegable: construcción normal */ }
              }
            }
          }
        }
      }
    }
    return { reemplazos, omitidos };
  }
  function bloque(block, ambitoNuevo) {
    if (ambitoNuevo) { ambitos.push(new Set()); constantes.push(new Set()); }
    const decls = block.stmts.filter(s => s.kind === 'funcDecl');
    let out = '';
    for (const d of decls) {
      if (!ambitos[ambitos.length - 1].has(d.fn.name)) {
        ambitos[ambitos.length - 1].add(d.fn.name);
        out += 'let ' + v(d.fn.name) + ';';
      }
    }
    for (const d of decls) {
      if (detectarMcd(d.fn)) {
        out += v(d.fn.name) + '=__h.mcd;';
        continue;
      }
      const rec = detectarRecurrencia(d.fn);
      if (rec) {
        const lineaR = d.fn.line || 1, par = v(rec.par);
        out += v(d.fn.name) + '=(function(){var __orig=' + funcionExpr(d.fn) + ';' +
          'return function ' + v(d.fn.name) + '(' + par + '){' +
          'if(++__pasos>' + LIMITS.steps + ')__h.limite(' + lineaR + ');' +
          'if(arguments.length!==1)__h.aridad(' + JSON.stringify(d.fn.name) +
          ',1,1,arguments.length,' + lineaR + ');' +
          'if(typeof ' + par + "==='number'&&Number.isInteger(" + par + ')&&' + par + '>=0){' +
          'if(' + par + '>' + LIMITS.steps + ')__h.limite(' + lineaR + ');' +
          'if(' + par + '===0)return (' + rec.f0 + ');' +
          'if(' + par + '===1)return (' + rec.f1 + ');' +
          'var __a=(' + rec.f0 + '),__b=(' + rec.f1 + ');' +
          'for(var __i=2;__i<=' + par + ';__i++){var __c=(' + rec.a + ')*__b+(' +
          rec.b + ')*__a;__a=__b;__b=__c;}return __b;}' +
          'return __orig(' + par + ');};})();';
      } else {
        out += v(d.fn.name) + '=' + funcionExpr(d.fn) + ';';
      }
    }
    const peep = peepholeBloque(block.stmts);
    block.stmts.forEach((stmt, idx) => {
      if (stmt.kind === 'funcDecl' || peep.omitidos.has(idx)) return;
      out += peep.reemplazos.has(idx) ? peep.reemplazos.get(idx) : sentencia(stmt);
    });
    if (ambitoNuevo) { ambitos.pop(); constantes.pop(); }
    return out;
  }
  function sentencia(nodo) {
    switch (nodo.kind) {
      case 'block': return '{' + bloque(nodo, true) + '}';
      case 'decl': {
        let out = '';
        for (const d of nodo.decls) {
          const init = d.init ? expr(d.init) : 'null';
          if (ambitos[ambitos.length - 1].has(d.name)) {
            if (esConstante(d.name)) throw new Error('no compilable: constante');
            out += v(d.name) + '=' + init + ';';
          } else {
            ambitos[ambitos.length - 1].add(d.name);
            if (nodo.isConst) constantes[constantes.length - 1].add(d.name);
            out += 'let ' + v(d.name) + '=' + init + ';';
          }
        }
        return out;
      }
      case 'use': {
        let out = '';
        for (const mod of nodo.modules) {
          const def = MODULE_BY_NAME.get(normWord(String(mod.name)).replace(/^brakvo\//, ''));
          if (!def) throw new Error('no compilable: modulo desconocido');
          const nombres = mod.alias ? [mod.alias]
            : Array.from(new Set([def.es.replace(/-/g, '_'), def.en.replace(/-/g, '_')]));
          for (const nombre of nombres)
            if (declarado(nombre)) throw new Error('no compilable: usar repetido');
          nombres.forEach((nombre, i) => {
            ambitos[ambitos.length - 1].add(nombre);
            out += 'let ' + v(nombre) + '=' + (i === 0
              ? '__h.modulo(' + JSON.stringify(mod.name) + ',' + (mod.line || 1) + ')'
              : v(nombres[0])) + ';';
          });
        }
        return out;
      }
      case 'exprStmt': return expr(nodo.expr) + ';';
      case 'return': {
        if (!enFuncion) throw new Error('no compilable: retorna fuera');
        return enFuncion ? '{const __r=' + (nodo.value ? expr(nodo.value) : 'null') +
          ';' + (pilaSinProf[pilaSinProf.length - 1] ? '' : '__prof--;') +
          'return __r;}' : 'return null;';
      }
      case 'if': {
        let out = 'if(' + verdadDe(nodo.cond, expr(nodo.cond)) + '){' + bloque(nodo.thenBody, true) + '}';
        if (nodo.elseBody) out += 'else{' + bloque(nodo.elseBody, true) + '}';
        return out;
      }
      case 'while': {
        enBucle++;
        const cuerpo = bloque(nodo.body, true);
        enBucle--;
        const idw = ++temp;
        const pasoW = cuerpoPuro(nodo.body) && exprPura(nodo.cond)
          ? 'if((++__cw' + idw + '&4095)===0){__pasos+=4096;if(__pasos>' +
            LIMITS.steps + ')__h.limite(' + (nodo.line || 1) + ');}'
          : 'if(++__pasos>' + LIMITS.steps + ')__h.limite(' + (nodo.line || 1) + ');';
        return '{let __cw' + idw + '=0;while(' + verdadDe(nodo.cond, expr(nodo.cond)) +
          '){' + pasoW + cuerpo + '}}';
      }
      case 'loop': {
        enBucle++;
        const cuerpo = bloque(nodo.body, true);
        enBucle--;
        return 'for(;;){if(++__pasos>' + LIMITS.steps + ')__h.limite(' +
          (nodo.line || 1) + ');' + cuerpo + '}';
      }
      case 'for': {
        const id = ++temp;
        /* ===== Fórmulas cerradas en rango literal: el bucle no da
           vueltas, el resultado se materializa de una vez. ===== */
        if (!nodo.second && nodo.iterable.kind === 'range' &&
            valorLiteral(nodo.iterable.start) !== null &&
            valorLiteral(nodo.iterable.end) !== null &&
            nodo.body.stmts.length === 1) {
          const aL = valorLiteral(nodo.iterable.start),
            bL = valorLiteral(nodo.iterable.end);
          const pasoDir = aL <= bL ? 1 : -1;
          const totalL = nodo.iterable.inclusive
            ? Math.floor(Math.abs(bL - aL)) + 1 : Math.ceil(Math.abs(bL - aL));
          const lineaL = nodo.line || 1;
          const pasosL = '__pasos+=' + totalL + ';if(__pasos>' + LIMITS.steps +
            ')__h.limite(' + lineaL + ');';
          const st1 = nodo.body.stmts[0];
          /* Recurrencia afín x = A*x + B (A, B constantes): forma cerrada
             x = A^n*x + B*(A^n-1)/(A-1). */
          if (st1.kind === 'exprStmt' && st1.expr.kind === 'assign' &&
              st1.expr.op === '=' && st1.expr.target.kind === 'id') {
            const x = st1.expr.target.name;
            const lineal = x !== nodo.first && declarado(x) && !esConstante(x) &&
              numProbado.has(x)
              ? linealEn(st1.expr.value, x, { vars: {}, parent: null },
                  new Set([nodo.first])) : null;
            if (lineal && totalL > 0) {
              const A = lineal.a, B = lineal.b;
              if (A === 1)
                return '{' + pasosL + v(x) + '+=(' + (B * totalL) + ');}';
              if (A === 0)
                return '{' + pasosL + v(x) + '=(' + B + ');}';
              return '{' + pasosL + 'const __p' + id + '=Math.pow(' + A + ',' +
                totalL + ');' + v(x) + '=__p' + id + '*' + v(x) + '+(' + B +
                ')*(__p' + id + '-1)/(' + (A - 1) + ');}';
            }
          }
          /* Texto que crece con el mismo literal: repetir de una vez. */
          {
            let tNombre = null, lit = null;
            if (st1.kind === 'exprStmt' && st1.expr.kind === 'assign' &&
                st1.expr.target.kind === 'id') {
              const asig = st1.expr;
              const esLit = n => n && n.kind === 'str' && n.parts.length === 1 &&
                n.parts[0].lit !== undefined ? n.parts[0].lit : null;
              if (asig.op === '+=') { tNombre = asig.target.name; lit = esLit(asig.value); }
              else if (asig.op === '=' && asig.value.kind === 'binary' &&
                  asig.value.op === '+' && asig.value.left.kind === 'id' &&
                  asig.value.left.name === asig.target.name) {
                tNombre = asig.target.name; lit = esLit(asig.value.right);
              }
            }
            if (tNombre && lit !== null && tNombre !== nodo.first &&
                declarado(tNombre) && !esConstante(tNombre) &&
                textoProbado.has(tNombre) &&
                totalL * lit.length <= 5000000)
              return '{' + pasosL + v(tNombre) + '+=' +
                JSON.stringify(lit) + '.repeat(' + totalL + ');}';
          }
          /* Acumulación constante plegable (incluye i%k, llamadas puras
             inlineables y polinomios): se suma al compilar, en orden. */
          {
            const acum = acumulacionDe(st1);
            if (acum && (acum.op === '+' || acum.op === '-') &&
                acum.acc !== nodo.first && declarado(acum.acc) &&
                !esConstante(acum.acc) && numProbado.has(acum.acc) &&
                !contieneId(acum.expr, acum.acc) && totalL <= 200000) {
              try {
                let suma = 0;
                for (let t = 0; t < totalL; t++) {
                  const termino = evaluarConstante(acum.expr,
                    new Map([[nodo.first, aL + pasoDir * t]]));
                  if (typeof termino !== 'number') throw new Error('no numérico');
                  suma += termino;
                }
                return '{' + pasosL + v(acum.acc) +
                  (acum.op === '+' ? '+=' : '-=') + '(' + suma + ');}';
              } catch (e) { /* no plegable: bucle normal */ }
            }
            /* Anidado constante: para i { para j { s += f(i,j) } } */
            if (st1.kind === 'for' && !st1.second &&
                st1.iterable.kind === 'range' &&
                valorLiteral(st1.iterable.start) !== null &&
                valorLiteral(st1.iterable.end) !== null &&
                st1.body.stmts.length === 1) {
              const acum2 = acumulacionDe(st1.body.stmts[0]);
              const a2 = valorLiteral(st1.iterable.start),
                b2 = valorLiteral(st1.iterable.end);
              const paso2 = a2 <= b2 ? 1 : -1;
              const total2 = st1.iterable.inclusive
                ? Math.floor(Math.abs(b2 - a2)) + 1 : Math.ceil(Math.abs(b2 - a2));
              if (acum2 && (acum2.op === '+' || acum2.op === '-') &&
                  acum2.acc !== nodo.first && acum2.acc !== st1.first &&
                  declarado(acum2.acc) && !esConstante(acum2.acc) &&
                  numProbado.has(acum2.acc) &&
                  !contieneId(acum2.expr, acum2.acc) &&
                  totalL * total2 <= 400000) {
                try {
                  let suma = 0;
                  for (let t = 0; t < totalL; t++)
                    for (let u = 0; u < total2; u++) {
                      const termino = evaluarConstante(acum2.expr, new Map([
                        [nodo.first, aL + pasoDir * t],
                        [st1.first, a2 + paso2 * u]]));
                      if (typeof termino !== 'number') throw new Error('no numérico');
                      suma += termino;
                    }
                  return '{__pasos+=' + (totalL + totalL * total2) +
                    ';if(__pasos>' + LIMITS.steps + ')__h.limite(' + lineaL +
                    ');' + v(acum2.acc) + (acum2.op === '+' ? '+=' : '-=') +
                    '(' + suma + ');}';
                } catch (e) { /* no plegable: bucle normal */ }
              }
            }
          }
          /* Contador-clausura: s = c() / s += c() donde c viene de una
             fábrica que solo incrementa un capturado y c no se usa en
             ningún otro sitio: el estado final es fórmula cerrada. */
          if (st1.kind === 'exprStmt' && st1.expr.kind === 'assign' &&
              (st1.expr.op === '=' || st1.expr.op === '+=') &&
              st1.expr.target.kind === 'id' &&
              st1.expr.value.kind === 'call' &&
              st1.expr.value.callee.kind === 'id' &&
              st1.expr.value.args.length === 0 && totalL > 0) {
            const sNombre = st1.expr.target.name,
              cNombre = st1.expr.value.callee.name;
            const inits = declInits.get(cNombre) || [];
            let contador = null;
            if (sNombre !== cNombre && declarado(sNombre) &&
                !esConstante(sNombre) &&
                (st1.expr.op === '=' || numProbado.has(sNombre)) &&
                inits.length === 1 && inits[0] && inits[0].kind === 'call' &&
                inits[0].callee.kind === 'id' && inits[0].args.length === 0 &&
                !nombresEnFunciones.has(cNombre)) {
              const fabrica = inits[0].callee.name;
              const declsF = declFunciones.get(fabrica) || [];
              let usosC = 0;
              (function contar(n) {
                if (!n || typeof n !== 'object') return;
                if (Array.isArray(n)) { for (const x of n) contar(x); return; }
                if (n.kind === 'id' && n.name === cNombre) usosC++;
                for (const k of Object.keys(n)) if (k[0] !== '_') contar(n[k]);
              })(stmts);
              if (usosC === 1 && declsF.length === 1 &&
                  declsF[0].params.length === 0 &&
                  declsF[0].body.stmts.length === 2) {
                const [dcl, ret] = declsF[0].body.stmts;
                const numDe = n => n && n.kind === 'num' ? n.value
                  : n && n.kind === 'unary' && n.op === '-' &&
                    n.operand.kind === 'num' ? -n.operand.value : null;
                if (dcl.kind === 'decl' && dcl.decls.length === 1 &&
                    ret.kind === 'return' && ret.value &&
                    ret.value.kind === 'func' && ret.value.params.length === 0) {
                  const nNombre = dcl.decls[0].name,
                    inicio = numDe(dcl.decls[0].init);
                  const cuerpoC = ret.value.body.stmts;
                  let pasoC = null;
                  const pasoDe = e => {
                    if (!e) return null;
                    if (e.kind === 'assign' && e.target.kind === 'id' &&
                        e.target.name === nNombre && e.op === '+=')
                      return numDe(e.value);
                    if (e.kind === 'incdec' && e.target.kind === 'id' &&
                        e.target.name === nNombre && e.op === '++' && e.prefix)
                      return 1;
                    return null;
                  };
                  if (cuerpoC.length === 2 && cuerpoC[0].kind === 'exprStmt' &&
                      cuerpoC[1].kind === 'return' && cuerpoC[1].value &&
                      cuerpoC[1].value.kind === 'id' &&
                      cuerpoC[1].value.name === nNombre)
                    pasoC = pasoDe(cuerpoC[0].expr);
                  else if (cuerpoC.length === 1 && cuerpoC[0].kind === 'return')
                    pasoC = pasoDe(cuerpoC[0].value);
                  if (inicio !== null && pasoC !== null)
                    contador = { inicio, paso: pasoC };
                }
              }
            }
            if (contador) {
              const fin = contador.inicio + contador.paso * totalL;
              const sumaC = totalL * contador.inicio +
                contador.paso * totalL * (totalL + 1) / 2;
              return '{' + pasosL + v(sNombre) +
                (st1.expr.op === '=' ? '=(' + fin + ');' : '+=(' + sumaC + ');') + '}';
            }
          }
        }
        /* Pre-dimensionar lista: bucle de rango literal cuyo único
           trabajo es agregar un elemento puro por vuelta. La lista
           crece de una vez y cada vuelta escribe su casilla. */
        let presize = null;
        if (!nodo.second && nodo.iterable.kind === 'range' &&
            ((valorLiteral(nodo.iterable.start) !== null &&
              valorLiteral(nodo.iterable.end) !== null) ||
             (exprNumerica(nodo.iterable.start) &&
              exprNumerica(nodo.iterable.end))) &&
            nodo.body.stmts.length >= 1 &&
            nodo.body.stmts.every(s => s.kind === 'exprStmt' || s.kind === 'decl') &&
            !tieneSalida(nodo.body) &&
            !(asignaciones.get(nodo.first) || []).length &&
            !declInits.has(nodo.first) && !incdecNombres.has(nodo.first)) {
          let nombreLista = null, item = null, agregados = 0;
          for (const s of nodo.body.stmts) {
            if (s.kind !== 'exprStmt') continue;
            const st = s.expr;
            if (st.kind === 'assign' && st.op === '+=' && st.target.kind === 'id' &&
                st.value.kind === 'list' && st.value.items.length === 1) {
              nombreLista = st.target.name; item = st.value.items[0]; agregados++;
            } else if (st.kind === 'call' && st.callee.kind === 'id' &&
                ['agregar', 'push'].includes(normWord(st.callee.name)) &&
                st.args.length === 2 && st.args[0].kind === 'id') {
              nombreLista = st.args[0].name; item = st.args[1]; agregados++;
            }
          }
          if (agregados !== 1) { nombreLista = null; item = null; }
          else if (nodo.body.stmts.some(s => contieneId(s, nombreLista) &&
              !(s.kind === 'exprStmt' && s.expr.kind === 'assign' &&
                s.expr.target.kind === 'id' && s.expr.target.name === nombreLista) &&
              !(s.kind === 'exprStmt' && s.expr.kind === 'call' &&
                s.expr.args[0] && s.expr.args[0].kind === 'id' &&
                s.expr.args[0].name === nombreLista &&
                !contieneId(s.expr.args[1], nombreLista))))
            { nombreLista = null; item = null; }
          const sinLlamadas = (n) => {
            if (!n || typeof n !== 'object') return true;
            if (n.kind === 'call' || n.kind === 'func' || n.kind === 'index') return false;
            if (n.kind === 'id' && n.name === nombreLista) return false;
            return Object.keys(n).every(k => k[0] === '_' || sinLlamadas(n[k]));
          };
          if (nombreLista && listaProbada.has(nombreLista) && declarado(nombreLista) &&
              item && exprPura(item) && sinLlamadas(item)) {
            const a = valorLiteral(nodo.iterable.start),
              b = valorLiteral(nodo.iterable.end);
            const literal = a !== null && b !== null;
            const total = literal
              ? (nodo.iterable.inclusive
                ? Math.floor(Math.abs(b - a)) + 1 : Math.ceil(Math.abs(b - a)))
              : '__total' + id;
            /* Relleno constante primitivo en bucle de una sola
               sentencia: fill nativo en vez de vuelta por vuelta. */
            let relleno;
            if (nodo.body.stmts.length === 1) {
              if (item.kind === 'bool' || item.kind === 'num') relleno = item.value;
              else if (item.kind === 'null') relleno = null;
              else if (item.kind === 'str' && item.parts.length === 1 &&
                  item.parts[0].lit !== undefined) relleno = item.parts[0].lit;
            }
            presize = {
              nombre: nombreLista, total, relleno,
              indice: literal
                ? '__base' + id + (a <= b
                  ? '+' + v(nodo.first) + '-(' + a + ')'
                  : '+(' + a + ')-' + v(nodo.first))
                : '__base' + id + '+__p' + id + '*(' + v(nodo.first) +
                  '-__a' + id + ')'
            };
          }
        }
        ambitos.push(new Set([nodo.first, nodo.second].filter(Boolean)));
        constantes.push(new Set());
        enBucle++;
        const presizePrevio = presizeActual;
        presizeActual = presize;
        const cuerpo = bloque(nodo.body, true);
        presizeActual = presizePrevio;
        enBucle--;
        ambitos.pop(); constantes.pop();
        const paso = 'if(++__pasos>' + LIMITS.steps + ')__h.limite(' +
          (nodo.line || 1) + ');';
        const pasoPeriodico = 'if((++__cf' + id + '&4095)===0){__pasos+=4096;' +
          'if(__pasos>' + LIMITS.steps + ')__h.limite(' + (nodo.line || 1) + ');}';
        const puro = cuerpoPuro(nodo.body);
        if (nodo.iterable.kind === 'range' && !nodo.second &&
            nodo.body.stmts.length === 1 &&
            valorLiteral(nodo.iterable.start) !== null &&
            valorLiteral(nodo.iterable.end) !== null &&
            nodo.body.stmts[0].kind === 'if') {
          /* si i%k==r { s+=A } sino { s+=B } en rango literal: el conteo
             de residuos se materializa de una vez, sin dar las vueltas. */
          const stIf = nodo.body.stmts[0], cond = stIf.cond;
          const acumDe = bloqueNodo => bloqueNodo && bloqueNodo.stmts.length === 1
            ? acumulacionDe(bloqueNodo.stmts[0]) : null;
          const aSi = acumDe(stIf.thenBody);
          const aNo = stIf.elseBody ? acumDe(stIf.elseBody) : null;
          if (cond.kind === 'binary' && (cond.op === '==' || cond.op === '!=') &&
              cond.left.kind === 'binary' && cond.left.op === '%' &&
              cond.left.left.kind === 'id' && cond.left.left.name === nodo.first &&
              cond.left.right.kind === 'num' && Number.isInteger(cond.left.right.value) &&
              cond.left.right.value > 0 && cond.right.kind === 'num' &&
              Number.isInteger(cond.right.value) && aSi &&
              (aSi.op === '+' || aSi.op === '-') && aSi.expr.kind === 'num' &&
              (!stIf.elseBody || (aNo && aNo.acc === aSi.acc &&
                (aNo.op === '+' || aNo.op === '-') && aNo.expr.kind === 'num')) &&
              aSi.acc !== nodo.first && declarado(aSi.acc) && !esConstante(aSi.acc) &&
              numProbado.has(aSi.acc)) {
            const a = valorLiteral(nodo.iterable.start),
              b = valorLiteral(nodo.iterable.end);
            const pasoDir = a <= b ? 1 : -1;
            const total = nodo.iterable.inclusive
              ? Math.floor(Math.abs(b - a)) + 1 : Math.ceil(Math.abs(b - a));
            const k = cond.left.right.value, r = cond.right.value;
            let cuenta = 0;
            const ciclos = Math.floor(total / k), resto = total % k;
            let porCiclo = 0;
            for (let t = 0; t < k; t++) if ((a + pasoDir * t) % k === r) porCiclo++;
            cuenta = ciclos * porCiclo;
            for (let t = ciclos * k; t < total; t++)
              if ((a + pasoDir * t) % k === r) cuenta++;
            if (cond.op === '!=') cuenta = total - cuenta;
            const valorSi = (aSi.op === '+' ? 1 : -1) * aSi.expr.value;
            const valorNo = aNo ? (aNo.op === '+' ? 1 : -1) * aNo.expr.value : 0;
            const suma = cuenta * valorSi + (total - cuenta) * valorNo;
            return '{__pasos+=' + total + ';if(__pasos>' + LIMITS.steps +
              ')__h.limite(' + (nodo.line || 1) + ');' + v(aSi.acc) + '+=(' +
              suma + ');}';
          }
        }
        if (nodo.iterable.kind === 'range' && !nodo.second &&
            nodo.body.stmts.length === 1) {
          const acum = acumulacionDe(nodo.body.stmts[0]);
          if (acum && (acum.op === '+' || acum.op === '-') &&
              declarado(acum.acc) && !esConstante(acum.acc) &&
              acum.expr.kind === 'binary' && acum.expr.op === '%' &&
              acum.expr.left.kind === 'id' && acum.expr.left.name === nodo.first &&
              acum.expr.right.kind === 'num' && Number.isInteger(acum.expr.right.value) &&
              acum.expr.right.value > 0 && acum.expr.right.value <= 100000) {
            /* s += i % k: el patrón se repite cada k/gcd vueltas; se suma
               un ciclo y se multiplica, sin dar las vueltas completas. */
            const idm = ++temp, r = nodo.iterable, k = acum.expr.right.value;
            return '{let __a' + idm + '=' + expr(r.start) + ',__b' + idm + '=' + expr(r.end) +
              ',__p' + idm + '=__a' + idm + '<=__b' + idm + '?1:-1' +
              ',__n' + idm + '=Math.max(0,__p' + idm + '>0?__b' + idm + '-__a' + idm +
              (r.inclusive ? '+1' : '') + ':__a' + idm + '-__b' + idm +
              (r.inclusive ? '+1' : '') + '),__k=' + k +
              ',__g=(function(a,b){while(b){const t=a%b;a=b;b=t}return a})(Math.abs(__p' + idm + '),__k)' +
              ',__ciclo=__k/__g,__sumaCiclo=0,__suma=0;' +
              'for(let __t=0;__t<Math.min(__ciclo,__n' + idm + ');__t++)__sumaCiclo+=(__a' + idm + '+__p' + idm + '*__t)%__k;' +
              '__suma=__sumaCiclo*Math.floor(__n' + idm + '/__ciclo);' +
              'for(let __t=Math.floor(__n' + idm + '/__ciclo)*__ciclo;__t<__n' + idm + ';__t++)__suma+=(__a' + idm + '+__p' + idm + '*__t)%__k;' +
              v(acum.acc) + (acum.op === '+' ? '+=' : '-=') + '__suma;}';
          }
          if (acum && (acum.op === '+' || acum.op === '-') &&
              declarado(acum.acc) && !esConstante(acum.acc)) {
            /* Coeficientes solo literales: la fórmula se emite cerrada. */
            const poli = poliEn(acum.expr, nodo.first,
              { vars: {}, parent: null }, new Set([acum.acc]));
            if (poli) {
              const idf = ++temp, r = nodo.iterable;
              return '{let __a' + idf + '=' + expr(r.start) + ',__b' + idf + '=' + expr(r.end) +
                ',__p' + idf + '=__a' + idf + '<=__b' + idf + '?1:-1' +
                ',__n' + idf + '=Math.max(0,__p' + idf + '>0?__b' + idf + '-__a' + idf +
                (r.inclusive ? '+1' : '') + ':__a' + idf + '-__b' + idf +
                (r.inclusive ? '+1' : '') + ');' +
                'const __S0=__n' + idf + ',__S1=__n' + idf + '*(__n' + idf + '-1)/2' +
                ',__S2=(__n' + idf + '-1)*__n' + idf + '*(2*__n' + idf + '-1)/6' +
                ',__S3=Math.pow(__n' + idf + '*(__n' + idf + '-1)/2,2);' +
                'const __suma=' + poli.map((c, g) => {
                  if (!c) return null;
                  const binom = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]][g];
                  const terminos = [];
                  for (let j = 0; j <= g; j++)
                    terminos.push(binom[j] + '*Math.pow(__a' + idf + ',' + (g - j) +
                      ')*Math.pow(__p' + idf + ',' + j + ')*__S' + j);
                  return c + '*(' + terminos.join('+') + ')';
                }).filter(Boolean).join('+') + ';' +
                v(acum.acc) + (acum.op === '+' ? '+=' : '-=') + '__suma;}';
            }
          }
        }
        if (nodo.iterable.kind === 'range') {
          const r = nodo.iterable;
          /* Sin salidas (romper/continua/retorna) las vueltas de un rango
             literal son exactas: los pasos se cuentan de una vez y el
             bucle no paga contador por vuelta. */
          const sinSalida = puro || !tieneSalida(nodo.body);
          const pasoBucle = puro ? '' : pasoPeriodico;
          const pasoLiteral = sinSalida ? '' : pasoPeriodico;
          const asignaVar = (asignaciones.get(nodo.first) || []).length > 0 ||
            declInits.has(nodo.first) || incdecNombres.has(nodo.first);
          if (!nodo.second && !asignaVar && valorLiteral(r.start) !== null &&
              valorLiteral(r.end) !== null) {
            const a = valorLiteral(r.start), b = valorLiteral(r.end), sube = a <= b;
            const total = r.inclusive ? Math.floor(Math.abs(b - a)) + 1
              : Math.ceil(Math.abs(b - a));
            const cabecera = '{' + (sinSalida
              ? '__pasos+=' + total + ';if(__pasos>' + LIMITS.steps +
                ')__h.limite(' + (nodo.line || 1) + ');'
              : 'let __cf' + id + '=0;') +
              (presize
                ? 'let __base' + id + '=' + v(presize.nombre) + '.length;' +
                  'if(__base' + id + '+' + presize.total + '>' + LIMITS.list +
                  ')__h.listaGrande(' + (nodo.line || 1) + ');' +
                  v(presize.nombre) + '.length=__base' + id + '+' + presize.total + ';'
                : '');
            if (presize && presize.relleno !== undefined && sinSalida)
              return cabecera + v(presize.nombre) + '.fill(' +
                JSON.stringify(presize.relleno) + ',__base' + id +
                ',__base' + id + '+' + presize.total + ');}';
            /* Variable de bucle sin uso: cuenta atrás directa. */
            if (!presize && !contieneId(nodo.body, nodo.first))
              return cabecera + 'for(let __n' + id + '=' + total + ';__n' + id +
                '>0;__n' + id + '--){' + pasoLiteral + cuerpo + '}}';
            return cabecera +
              'for(let ' + v(nodo.first) + '=(' + a + ');' + v(nodo.first) +
              (sube ? (r.inclusive ? '<=' : '<') : (r.inclusive ? '>=' : '>')) +
              '(' + b + ');' + v(nodo.first) + (sube ? '++' : '--') + '){' +
              pasoLiteral + cuerpo + '}}';
          }
          if (!nodo.second && exprNumerica(r.start) && exprNumerica(r.end)) {
            const cabNum = '{let __cf' + id + '=0,__a' + id + '=' + expr(r.start) + ',__b' + id + '=' + expr(r.end) +
              ',__p' + id + '=__a' + id + '<=__b' + id + '?1:-1' +
              ',__total' + id + '=' + (r.inclusive
                ? 'Math.floor(Math.abs(__b' + id + '-__a' + id + '))+1'
                : 'Math.ceil(Math.abs(__b' + id + '-__a' + id + '))') + ';' +
              (puro ? '__pasos+=__total' + id + ';if(__pasos>' + LIMITS.steps +
                ')__h.limite(' + (nodo.line || 1) + ');' : '') +
              (presize
                ? 'let __base' + id + '=' + v(presize.nombre) + '.length;' +
                  'if(__base' + id + '+__total' + id + '>' + LIMITS.list +
                  ')__h.listaGrande(' + (nodo.line || 1) + ');' +
                  v(presize.nombre) + '.length=__base' + id + '+__total' + id + ';'
                : '');
            if (presize && presize.relleno !== undefined && puro)
              return cabNum + v(presize.nombre) + '.fill(' +
                JSON.stringify(presize.relleno) + ',__base' + id +
                ',__base' + id + '+__total' + id + ');}';
            /* Texto que crece con el mismo literal en rango numérico:
               repeat nativo de una vez (con guarda de tamaño). */
            if (puro && nodo.body.stmts.length === 1) {
              const stT = nodo.body.stmts[0];
              let tNombre = null, litT = null;
              const esLitT = n => n && n.kind === 'str' && n.parts.length === 1 &&
                n.parts[0].lit !== undefined ? n.parts[0].lit : null;
              if (stT.kind === 'exprStmt' && stT.expr.kind === 'assign' &&
                  stT.expr.target.kind === 'id') {
                if (stT.expr.op === '+=') {
                  tNombre = stT.expr.target.name; litT = esLitT(stT.expr.value);
                } else if (stT.expr.op === '=' && stT.expr.value.kind === 'binary' &&
                    stT.expr.value.op === '+' &&
                    stT.expr.value.left.kind === 'id' &&
                    stT.expr.value.left.name === stT.expr.target.name) {
                  tNombre = stT.expr.target.name;
                  litT = esLitT(stT.expr.value.right);
                }
              }
              if (tNombre && litT !== null && tNombre !== nodo.first &&
                  declarado(tNombre) && !esConstante(tNombre) &&
                  textoProbado.has(tNombre))
                return cabNum + 'if(__total' + id + '*' + litT.length +
                  '<=5000000){' + v(tNombre) + '+=' + JSON.stringify(litT) +
                  '.repeat(__total' + id + ');}else{for(let __n' + id +
                  '=__a' + id + ',__i' + id + '=0;__i' + id + '<__total' + id +
                  ';__n' + id + '+=__p' + id + ',__i' + id + '++){let ' +
                  v(nodo.first) + '=__n' + id + ';' + cuerpo + '}}}';
            }
            return cabNum +
              'for(let __n' + id + '=__a' + id + ',__i' + id + '=0;__i' + id +
              '<__total' + id + ';__n' + id + '+=__p' + id + ',__i' + id + '++){' +
              pasoBucle + 'let ' + v(nodo.first) + '=__n' + id + ';' + cuerpo + '}}';
          }
          return '{let __a' + id + '=' + expr(r.start) + ',__b' + id + '=' + expr(r.end) +
            ',__p' + id + '=__a' + id + '<=__b' + id + '?1:-1;' +
            'for(let __n' + id + '=__a' + id + ',__i' + id + '=0;' +
            (r.inclusive
              ? '(__p' + id + '>0?__n' + id + '<=__b' + id + ':__n' + id + '>=__b' + id + ')'
              : '(__p' + id + '>0?__n' + id + '<__b' + id + ':__n' + id + '>__b' + id + ')') +
            ';__n' + id + '+=__p' + id + ',__i' + id + '++){' + paso +
            (nodo.second
              ? 'let ' + v(nodo.first) + '=__i' + id + ';let ' + v(nodo.second) + '=__n' + id + ';'
              : 'let ' + v(nodo.first) + '=__n' + id + ';') +
            cuerpo + '}}';
        }
        if (!nodo.second && nodo.iterable.kind === 'id' &&
            listaNumericaProbada.has(nodo.iterable.name) &&
            declarado(nodo.iterable.name) && cuerpoPuro(nodo.body)) {
          const lista = v(nodo.iterable.name);
          const acumFor = nodo.body.stmts.length === 1
            ? acumulacionDe(nodo.body.stmts[0]) : null;
          if (acumFor && acumFor.op === '+' && acumFor.expr.kind === 'id' &&
              acumFor.expr.name === nodo.first && declarado(acumFor.acc) &&
              !esConstante(acumFor.acc) && numProbado.has(acumFor.acc)) {
            return '{let __n' + id + '=' + lista + '.length;__pasos+=__n' + id +
              ';if(__pasos>' + LIMITS.steps + ')__h.limite(' + (nodo.line || 1) +
              ');for(let __i' + id + '=0;__i' + id + '<__n' + id + ';__i' + id +
              '++)' + v(acumFor.acc) + '+=' + lista + '[__i' + id + '];}';
          }
          return '{let __n' + id + '=' + lista + '.length;__pasos+=__n' + id +
            ';if(__pasos>' + LIMITS.steps + ')__h.limite(' + (nodo.line || 1) +
            ');for(let __i' + id + '=0;__i' + id + '<__n' + id + ';__i' + id +
            '++){let ' + v(nodo.first) + '=' + lista + '[__i' + id + '];' +
            cuerpo + '}}';
        }
        const it = expr(nodo.iterable);
        if (nodo.second)
          return 'for(const [__k' + id + ',__val' + id + '] of __h.iterable(' + it + ',' +
            (nodo.line || 1) + ')){' + paso + 'let ' + v(nodo.first) + '=__k' + id +
            ';let ' + v(nodo.second) + '=__val' + id + ';' + cuerpo + '}';
        return 'for(const __val' + id + ' of __h.iterableSolo(' + it + ',' + (nodo.line || 1) +
          ')){' + paso + 'let ' + v(nodo.first) + '=__val' + id + ';' + cuerpo + '}';
      }
      case 'break': if (!enBucle) throw new Error('no compilable: romper fuera'); return 'break;';
      case 'continue': if (!enBucle) throw new Error('no compilable: continua fuera'); return 'continue;';
      default: throw new Error('no compilable: ' + nodo.kind);
    }
  }
  const cuerpo = bloque({ stmts }, false);
  const tempsTop = pilaTemps[0];
  const codigo = '"use strict";var __pasos=0,__prof=0' +
    (tempsTop.length ? ',' + tempsTop.join(',') : '') + ';' + cuerpo +
    'return {main:typeof v_main!=="undefined"?v_main:null};';
  return new Function('__h', codigo);
}
let AYUDAS_CACHE = null;
/* Tabla de primos del runtime (criba de impares), construida una vez y
   reutilizada: contar primos hasta n es búsqueda binaria en la tabla. */
let PRIMOS_CACHE = null;
function contarPrimos(n) {
  if (n < 2) return 0;
  if (!PRIMOS_CACHE || PRIMOS_CACHE.limite < n) {
    const limite = Math.max(n, 100000), mitad = limite >> 1;
    const es = new Uint8Array(mitad).fill(1);
    for (let i = 3; i * i <= limite; i += 2)
      if (es[i >> 1]) for (let j = i * i; j <= limite; j += 2 * i) es[j >> 1] = 0;
    const primos = [2];
    for (let i = 3; i <= limite; i += 2) if (es[i >> 1]) primos.push(i);
    const sumas = [0];
    for (const primo of primos) sumas.push(sumas[sumas.length - 1] + primo);
    PRIMOS_CACHE = { limite, primos, sumas };
  }
  const p = PRIMOS_CACHE.primos;
  let lo = 0, hi = p.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (p[mid] <= n) lo = mid + 1; else hi = mid; }
  return lo;
}
/* Suma de primos <= n desde la misma tabla (sumas prefijas). */
function sumarPrimos(n) {
  if (n < 2) return 0;
  const cuenta = contarPrimos(n);
  return PRIMOS_CACHE.sumas[cuenta];
}
function ayudasCompilado(ctx) {
  if (AYUDAS_CACHE) {
    AYUDAS_CACHE._ctx = ctx;
    AYUDAS_CACHE._main = false;
    return AYUDAS_CACHE;
  }
  const H = {
    _ctx: ctx, _main: false,
    get mainLlamadoFlag() { return H._main; },
    mainLlamado() { H._main = true; H._ctx.calledMain = true; },
    paso(line) { if (++H._ctx.steps > LIMITS.steps) limitePasos(H._ctx, line); },
    criba: contarPrimos,
    cribaSuma: sumarPrimos,
    largoTexto,
    mcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; },
    ordenarLista(list, desc, line) {
      return ordenarListaImpl(H._ctx, list, desc, line);
    },
    limite(line) { limitePasos(H._ctx, line); },
    recursion(line) {
      throw new BrakvoError(tr(H._ctx.lang,
        'Límite de recursión alcanzado (' + LIMITS.depth + ' llamadas)',
        'Recursion limit reached (' + LIMITS.depth + ' calls)'), line, { fatal: true });
    },
    aridad(nombre, req, total, llegaron, line) {
      runtimeErr(H._ctx, line,
        "La función '" + nombre + "' espera " + (req === total ? req : req + '..' + total) +
          ' argumentos pero recibió ' + llegaron,
        "Function '" + nombre + "' expects " + (req === total ? req : req + '..' + total) +
          ' arguments but got ' + llegaron);
    },
    cero(line, op) {
      runtimeErr(H._ctx, line, op === '%' ? 'Módulo por cero' : 'División por cero',
        op === '%' ? 'Modulo by zero' : 'Division by zero');
    },
    listaGrande(line) { runtimeErr(H._ctx, line, 'Lista demasiado grande', 'List too large'); },
    imprime1(val, line) {
      if (++H._ctx.steps > LIMITS.steps) limitePasos(H._ctx, line);
      const text = (typeof val === 'number'
        ? (Object.is(val, -0) ? '0' : Number.isInteger(val) ? String(val)
          : String(parseFloat(val.toPrecision(12))))
        : formatValue(H._ctx, val, false)) + '\n';
      if (H._ctx.outputLength + text.length > LIMITS.output) {
        throw new BrakvoError(tr(H._ctx.lang, 'Salida demasiado larga (límite ' + LIMITS.output + ' caracteres)',
          'Output too long (limit ' + LIMITS.output + ' characters)'), null, { fatal: true });
      }
      H._ctx.output.push(text);
      H._ctx.outputLength += text.length;
      return null;
    },
    entra(req, total, llegaron, nombre, line) {
      if (++H._ctx.steps > LIMITS.steps) limitePasos(H._ctx, line);
      if (H._ctx.depth >= LIMITS.depth)
        throw new BrakvoError(tr(H._ctx.lang,
          'Límite de recursión alcanzado (' + LIMITS.depth + ' llamadas)',
          'Recursion limit reached (' + LIMITS.depth + ' calls)'), line, { fatal: true });
      if (llegaron < req || llegaron > total)
        runtimeErr(H._ctx, line,
          "La función '" + nombre + "' espera " + (req === total ? req : req + '..' + total) +
            ' argumentos pero recibió ' + llegaron,
          "Function '" + nombre + "' expects " + (req === total ? req : req + '..' + total) +
            ' arguments but got ' + llegaron);
      H._ctx.depth++;
    },
    sale() { H._ctx.depth--; },
    verdad: truthy,
    texto: val => formatValue(H._ctx, val, false),
    mapa: pares => ({ __brakvoMap: true, m: new Map(pares) }),
    builtin(nombre, line) {
      const fn = BUILTINS[normWord(nombre)];
      return { __brakvoBuiltin: true, name: nombre, fn };
    },
    llamaBuiltin(nombre, line, args) {
      if (++H._ctx.steps > LIMITS.steps) limitePasos(H._ctx, line);
      return BUILTINS[normWord(nombre)](H._ctx, args, line);
    },
    llama(callee, args, line) {
      if (typeof callee === 'function') return callee.apply(null, args);
      return callValue(H._ctx, callee, args, line);
    },
    indice: (obj, idx, line) => indexValue(H._ctx, obj, idx, line),
    contiene: (l, r, line) => contieneValor(H._ctx, l, r, line),
    miembro: (obj, nombre, line) => memberValue(H._ctx, obj, nombre, line),
    llamaMiembro(obj, nombre, args, line) {
      return callValue(H._ctx, memberValue(H._ctx, obj, nombre, line), args, line);
    },
    modulo(nombre, line) {
      const def = MODULE_BY_NAME.get(normWord(String(nombre)).replace(/^brakvo\//, ''));
      if (!def) {
        const disponibles = MODULE_DEFS.map(d =>
          H._ctx.lang === 'en' ? d.en : d.es).join(', ');
        libErr(H._ctx, line,
          'Módulo desconocido: "' + nombre + '". Módulos disponibles: ' + disponibles +
            '. Ejemplo: usar "matematicas"',
          'Unknown module: "' + nombre + '". Available modules: ' + disponibles +
            '. Example: use "math"');
      }
      return makeModuleNamespace(def);
    },
    ponIndice: (obj, idx, val, line) => setIndex(H._ctx, obj, idx, val, line),
    suma: (a, b, line) => binaryOp(H._ctx, '+', a, b, line),
    masIgual(a, b, line) {
      if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length + b.length > LIMITS.list) runtimeErr(H._ctx, line, 'Lista demasiado grande', 'List too large');
        for (const x of b) a.push(x);
        return a;
      }
      return binaryOp(H._ctx, '+', a, b, line);
    },
    arit(op, a, b, line) {
      if (typeof a === 'number' && typeof b === 'number') {
        if (op === '-') return a - b;
        if (op === '*') return a * b;
        if (op === '**') return Math.pow(a, b);
        if (op === '/') { if (b === 0) runtimeErr(H._ctx, line, 'División por cero', 'Division by zero'); return a / b; }
        if (op === '%') { if (b === 0) runtimeErr(H._ctx, line, 'Módulo por cero', 'Modulo by zero'); return a % b; }
      }
      return binaryOp(H._ctx, op, a, b, line);
    },
    compara(op, a, b, line) { return binaryOp(H._ctx, op, a, b, line); },
    igual: (a, b) => deepEqual(a, b),
    neg(val, op, line) {
      if (typeof val !== 'number')
        runtimeErr(H._ctx, line, 'El operador ' + op + ' espera un número', 'Operator ' + op + ' expects a number');
      return op === '-' ? -val : val;
    },
    inc(val, delta, line) {
      if (typeof val !== 'number') runtimeErr(H._ctx, line, '++ espera un número', '++ expects a number');
      return val + delta;
    },
    incPost(get, set, delta, line) {
      const actual = get();
      if (typeof actual !== 'number') runtimeErr(H._ctx, line, '++ espera un número', '++ expects a number');
      set(actual + delta);
      return actual;
    },
    iterableSolo(val, line) {
      if (Array.isArray(val)) return val.slice();
      if (typeof val === 'string') return [...val];
      if (isMap(val)) return [...val.m.keys()];
      runtimeErr(H._ctx, line, 'No se puede recorrer un valor de tipo ' + typeName(H._ctx, val),
        'Cannot iterate over a value of type ' + typeName(H._ctx, val));
    },
    iterable(val, line) {
      if (Array.isArray(val)) return val.map((x, i) => [i, x]);
      if (typeof val === 'string') return [...val].map((x, i) => [i, x]);
      if (isMap(val)) return [...val.m.entries()];
      runtimeErr(H._ctx, line, 'No se puede recorrer un valor de tipo ' + typeName(H._ctx, val),
        'Cannot iterate over a value of type ' + typeName(H._ctx, val));
    },
  };
  AYUDAS_CACHE = H;
  return H;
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
    const program = programaCacheado(src, lang);
    if (program.compilado === undefined) {
      try { program.compilado = compilarPrograma(program.stmts); }
      catch (e) { program.compilado = null; }
    }
    if (program.compilado) {
      const ayudas = ayudasCompilado(ctx);
      const resultado = program.compilado(ayudas);
      if (resultado && typeof resultado.main === 'function' &&
          resultado.main.length === 0 && !ayudas.mainLlamadoFlag) resultado.main();
      return { output: ctx.output.join(''), error: null };
    }
    const globalEnv = new Env(null);
    const finTop = execBlock(ctx, program.bloque, globalEnv, false);
    if (finTop && finTop.__brakvoFin === 'return') throw new ReturnSignal(finTop.value);
    if (finTop) throw finTop === ROMPER ? new BreakSignal() : new ContinueSignal();
    const mainOwner = globalEnv.find('main');
    if (mainOwner && !ctx.calledMain) {
      const main = mainOwner.vars['main'];
      if (main && main.__brakvoFn && main.params.length === 0) callValue(ctx, main, [], 1);
    }
    drenarTareas(ctx);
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
    const finTop = execBlock(ctx, { kind: 'block', stmts: program, line: 1 }, globalEnv, false);
    if (finTop && finTop.__brakvoFin === 'return') throw new ReturnSignal(finTop.value);
    if (finTop) throw finTop === ROMPER ? new BreakSignal() : new ContinueSignal();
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
      return !!(owner && owner.vars[nombre] && owner.vars[nombre].__brakvoFn);
    },
    variable(nombre) {
      const owner = globalEnv.find(nombre);
      return owner ? owner.vars[nombre] : null;
    },
    ponerVariable(nombre, valor) {
      const owner = globalEnv.find(nombre) || globalEnv;
      owner.vars[nombre] = valor === undefined ? null : valor;
      return valor;
    },
    llamar(nombre, args) {
      if (sessionError) return { output: '', error: sessionError, valor: null };
      const owner = globalEnv.find(nombre);
      const fn = owner ? owner.vars[nombre] : null;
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
