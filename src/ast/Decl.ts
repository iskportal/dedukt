import type { ContextDecl } from './ContextDecl.ts';
import type { SealedDecl } from './SealedDecl.ts';
import type { DefDecl } from './DefDecl.ts';
import type { AbstractDecl } from './AbstractDecl.ts';
import type { UsingDecl } from './UsingDecl.ts';
import type { NotationDecl } from './NotationDecl.ts';

export type Decl =
  | ContextDecl
  | SealedDecl
  | DefDecl
  | AbstractDecl
  | UsingDecl
  | NotationDecl;
