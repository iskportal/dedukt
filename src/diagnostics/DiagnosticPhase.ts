export type DiagnosticPhase =
  | 'profile'
  | 'source-lexer'
  | 'parser'
  | 'scope-context'
  | 'types'
  | 'notation-elaboration'
  | 'kernel'
  | 'effects-ffi'
  | 'pkg';
