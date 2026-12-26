/** LSP 3.17 completion item. */
export interface LspCompletionItem {
  readonly label: string;
  /** Standard LSP CompletionItemKind (3=Function, 6=Variable, 7=Class, 13=Enum, 14=Keyword, 20=EnumMember, 24=Operator). */
  readonly kind: number;
  readonly detail?: string;
  readonly documentation?: string;
}
