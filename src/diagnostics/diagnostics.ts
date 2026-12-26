import type { SourceSpan } from './SourceSpan.ts';
import type { DiagnosticCode } from './DiagnosticCode.ts';
import type { DiagnosticSpec } from './DiagnosticSpec.ts';
import type { Diagnostic } from './Diagnostic.ts';

export const DIAGNOSTIC_CATALOG: Readonly<Record<DiagnosticCode, DiagnosticSpec>> = {
  E0001: { severity: 'error', phase: 'profile', summary: 'construct not available in the profile' },

  E1001: { severity: 'error', phase: 'source-lexer', summary: 'invalid UTF-8' },
  E1002: { severity: 'error', phase: 'source-lexer', summary: 'unterminated comment, string or character literal' },
  E1003: { severity: 'error', phase: 'source-lexer', summary: 'invalid escape or unrecognized character' },
  E1004: { severity: 'error', phase: 'source-lexer', summary: 'malformed or out-of-range numeric literal' },
  E1006: { severity: 'error', phase: 'source-lexer', summary: 'unclosed context' },
  W1001: { severity: 'warning', phase: 'source-lexer', summary: 'code-like line inside ignored text' },

  E2000: { severity: 'error', phase: 'parser', summary: 'other syntax error' },
  E2001: { severity: 'error', phase: 'parser', summary: 'missing semicolon' },
  E2002: { severity: 'error', phase: 'parser', summary: 'unclosed delimiter at end of file' },
  E2003: { severity: 'error', phase: 'parser', summary: 'invalid statement in a local block' },
  E2004: { severity: 'error', phase: 'parser', summary: 'malformed contents of an identified brace construct' },
  E2005: { severity: 'error', phase: 'parser', summary: '_ in expression position' },

  E3001: { severity: 'error', phase: 'scope-context', summary: 'duplicate declaration' },
  E3002: { severity: 'error', phase: 'scope-context', summary: 'use before initialization, or initialization cycle' },
  E3003: { severity: 'error', phase: 'scope-context', summary: 'local leaked by a public signature' },
  E3004: { severity: 'error', phase: 'scope-context', summary: 'ambiguous import' },
  E3005: { severity: 'error', phase: 'scope-context', summary: 'cyclic library dependency' },
  E3006: { severity: 'error', phase: 'scope-context', summary: 'undefined name' },
  E3010: { severity: 'error', phase: 'scope-context', summary: 'return, break or continue without a valid target' },
  E3011: { severity: 'error', phase: 'scope-context', summary: 'missing, unknown or abstract member at construction or run' },
  E3012: { severity: 'error', phase: 'scope-context', summary: 'invalid override' },
  E3013: { severity: 'error', phase: 'scope-context', summary: 'unresolved diamond collision' },
  W3001: { severity: 'warning', phase: 'scope-context', summary: 'unreachable code' },
  W3002: { severity: 'warning', phase: 'scope-context', summary: 'shadowed package location' },

  E4001: { severity: 'error', phase: 'types', summary: 'under-constrained type, or missing annotation on recursion' },
  E4002: { severity: 'error', phase: 'types', summary: 'type mismatch' },
  E4008: { severity: 'error', phase: 'types', summary: 'conversion fuel exhausted' },
  E4010: { severity: 'error', phase: 'types', summary: 'missing witness' },
  E4011: { severity: 'error', phase: 'types', summary: 'ambiguous witness' },
  E4012: { severity: 'error', phase: 'types', summary: 'cyclic witness' },
  E4020: { severity: 'error', phase: 'types', summary: 'non-exhaustive when' },
  E4021: { severity: 'error', phase: 'types', summary: 'missing return' },
  E4030: { severity: 'error', phase: 'types', summary: 'no applicable overload' },
  E4031: { severity: 'error', phase: 'types', summary: 'ambiguous overload' },
  E4040: { severity: 'error', phase: 'types', summary: 'Real/float mixing' },
  E4041: { severity: 'error', phase: 'types', summary: 'shape mismatch' },
  E4042: { severity: 'error', phase: 'types', summary: 'undecidable Real comparison' },
  E4045: { severity: 'error', phase: 'types', summary: 'splice outside a quotation' },
  E4050: { severity: 'error', phase: 'types', summary: 'multi-name arity or non-product' },
  E4051: { severity: 'error', phase: 'types', summary: 'multi-name component type mismatch' },
  E4053: { severity: 'error', phase: 'types', summary: 'compile-time metadata used at run time' },
  E4060: { severity: 'error', phase: 'types', summary: 'unresolved generic instantiation' },
  E4061: { severity: 'error', phase: 'types', summary: 'conflicting generic instantiation' },
  E4062: { severity: 'error', phase: 'types', summary: 'ambiguous generic instantiation' },
  E4063: { severity: 'error', phase: 'types', summary: 'variance annotation violated' },
  E4070: { severity: 'error', phase: 'types', summary: 'inconsistent universe constraints' },
  E4071: { severity: 'error', phase: 'types', summary: 'unresolved universe constraints' },

  E5001: { severity: 'error', phase: 'notation-elaboration', summary: 'precedence cycle' },
  E5002: { severity: 'error', phase: 'notation-elaboration', summary: 'incomparable precedence or mixed associativity' },
  E5003: { severity: 'error', phase: 'notation-elaboration', summary: 'rebinding =' },
  E5004: { severity: 'error', phase: 'notation-elaboration', summary: 'no juxtaposition reading' },
  E5005: { severity: 'error', phase: 'notation-elaboration', summary: 'no operator split' },
  E5006: { severity: 'error', phase: 'notation-elaboration', summary: 'non-associative chaining' },
  E5007: { severity: 'error', phase: 'notation-elaboration', summary: 'no typed reading' },
  E5008: { severity: 'error', phase: 'notation-elaboration', summary: 'ambiguous elaboration' },
  E5009: { severity: 'error', phase: 'notation-elaboration', summary: 'exploration budget exhausted' },
  E5010: { severity: 'error', phase: 'notation-elaboration', summary: 'non-linear notation' },
  E5011: { severity: 'error', phase: 'notation-elaboration', summary: 'unevaluable notation constraint' },

  E6001: { severity: 'error', phase: 'kernel', summary: 'positivity violation' },
  E6002: { severity: 'error', phase: 'kernel', summary: 'termination violation' },
  E6003: { severity: 'error', phase: 'kernel', summary: 'term not admissible in the kernel' },
  E6004: { severity: 'error', phase: 'kernel', summary: 'logical (certificate-taking) operation in executed code' },
  E6005: { severity: 'error', phase: 'kernel', summary: 'infinite nested closure' },
  E6006: { severity: 'error', phase: 'kernel', summary: 'unsolved index unification' },

  E7001: { severity: 'error', phase: 'effects-ffi', summary: 'side effect or foreign call where @pure is required' },
  E7002: { severity: 'error', phase: 'effects-ffi', summary: 'effect annotation on a non-function type' },

  E8001: { severity: 'error', phase: 'pkg', summary: 'reserved dedukt.* namespace violation' },
  E8002: { severity: 'error', phase: 'pkg', summary: 'irreconcilable dependency version or commit conflict' },
  E8003: { severity: 'error', phase: 'pkg', summary: 'unaliased package namespace or local directory collision' },
  E8004: { severity: 'error', phase: 'pkg', summary: 'package integrity violation (commit SHA, tree_hash, symlink, or submodule)' },
  E8005: { severity: 'error', phase: 'pkg', summary: 'missing cache entry or lockfile drift in --offline/--locked mode' },
  E8006: { severity: 'error', phase: 'pkg', summary: 'disallowed path: dependency in transitive package' },
  E8007: { severity: 'error', phase: 'pkg', summary: 'unverified FFI artifact hash or missing root FFI consent' },
};

export function createDiagnostic(
  code: DiagnosticCode,
  span: SourceSpan,
  message?: string,
): Diagnostic {
  const spec = DIAGNOSTIC_CATALOG[code];
  return {
    code,
    severity: spec.severity,
    message: message ?? spec.summary,
    span,
  };
}

export function formatSpan(span: SourceSpan): string {
  const prefix = span.file ? `${span.file}:` : '';
  return `${prefix}${span.line}:${span.col}`;
}
