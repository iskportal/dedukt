import { CharStream, Token, BaseErrorListener } from 'antlr4ng';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';

export function lex(src: string) {
  src = src.normalize('NFC');               // simplification: literals are not exempted
  const errors: string[] = [];
  const lx = new DeduKtLexer(CharStream.fromString(src));
  lx.removeErrorListeners();
  class L extends BaseErrorListener { syntaxError() { errors.push('E1003'); } }
  lx.addErrorListener(new L());
  const all = lx.getAllTokens();
  const name = (t: Token) => DeduKtLexer.symbolicNames[t.type]!;
  all.forEach((t, i) => {
    const n = name(t), x = t.text!;
    if (n === 'MALFORMED_NUMBER') errors.push('E1004');
    if (n === 'BAD_STRING' || n === 'BAD_CHAR') errors.push('E1003');
    if (n === 'UNTERMINATED_STRING' || n === 'UNTERMINATED_CHAR') errors.push('E1002');
    if (n === 'BLOCK_COMMENT' || n === 'DOC_COMMENT') {   // [LEX-COM-002] nesting balance
      let d = 0;
      for (let k = 0; k < x.length - 1; k++) {
        const two = x.slice(k, k + 2);
        if (two === '/*') { d++; k++; } else if (two === '*/') { d--; k++; }
      }
      if (d !== 0) errors.push('E1002');
    }
    if (n === 'SYMBOL' && x === '/' && all[i + 1]?.text === '*' && all[i + 1].start === t.stop + 1) errors.push('E1002');
    if (n === 'CHAR_LITERAL' || n === 'STRING_LITERAL')
      for (const m of x.matchAll(/\\\\|\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g)) {
        if (!m[1] && !m[2]) continue;
        const c = parseInt(m[1] ?? m[2], 16);
        if (c > 0x10ffff || (c >= 0xd800 && c <= 0xdfff)) errors.push('E1003');
      }
  });
  return {tokens: all.filter(t => t.channel === 0).map(t => [name(t), t.text!]), errors: [...new Set(errors)]};
}
