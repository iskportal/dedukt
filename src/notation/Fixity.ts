// ============================================================================
// Core Notation Types (Ch. 20.1 & Ch. 20.3)
// ============================================================================

export type Fixity =
  | 'Prefix'
  | 'InfixLeft'
  | 'InfixRight'
  | 'InfixNonAssoc'
  | 'Postfix'
  | 'Circumfix'
  | 'Subscript'
  | 'Superscript'
  | 'Juxtapose';
