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
  if (isMap(v)) return es ? 'mapa' : 'map';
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
    if (!object.m.has(index)) {
      runtimeErr(ctx, line, 'Clave no existe en el mapa: ' + formatValue(ctx, index, true),
        'Key does not exist in map: ' + formatValue(ctx, index, true));
    }
    return object.m.get(index);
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
    if (!object.m.has(name)) {
      runtimeErr(ctx, line, "Clave no existe en el mapa: '" + name + "'", "Key does not exist in map: '" + name + "'");
    }
    return object.m.get(name);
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
  if (isMap(object)) { object.m.set(index, value); return value; }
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
  if (isMap(object)) { object.m.set(name, value); return value; }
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

globalThis.BrakvoPlayground = { runBrakvo, createSession, examples: BRAKVO_EXAMPLES };
