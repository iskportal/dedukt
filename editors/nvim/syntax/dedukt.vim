" Vim/Neovim syntax file for DeduKt (.dk) — Specification v0.9.3
" Covers Ch. 3 ignored-text prose vs. column-1 `{` / `:= {` code contexts,
" all 31 hard keywords, annotations, literals, nested comments, macros,
" braced scripts, circumfix delimiters, backticks, and built-in types.

if exists('b:current_syntax')
  finish
endif

" Top-level lines outside column-1 `{ ... }` / `Name := { ... }` contexts are ignored prose
syntax match deduktProse "^.*$"

" Active code contexts (column-1 `{` or `Name := {` ... column-1 `}`)
syntax region deduktContext
  \ start="^\(\(local\s\+\)\?[A-Za-z_][A-Za-z0-9_]*\(\.[A-Za-z_][A-Za-z0-9_]*\)*\s*:=\s*\)\?{"
  \ end="^}"
  \ contains=@deduktCodeElements,deduktNestedBlock
  \ fold keepend

syntax region deduktNestedBlock
  \ start="{" end="}"
  \ contained
  \ contains=@deduktCodeElements,deduktNestedBlock
  \ fold

" Comments (line comments + nested /* ... */ block comments)
syntax match deduktLineComment "//.*$" contained
syntax region deduktBlockComment
  \ start="/\*" end="\*/"
  \ contained
  \ contains=deduktBlockComment

" All 31 hard keywords from spec/DeduKtLexer.g4
syntax keyword deduktKeyword contained
  \ package using local lazy mut return
  \ if else when while for in is
  \ break continue try catch finally throw
  \ sealed enum out forall exists axiom
  \ quote splice do notation

syntax keyword deduktBoolean contained true false

" Built-in types (core, numeric, symbolic, concurrency)
syntax keyword deduktType contained
  \ Any Nothing Unit Bool Char String
  \ Nat Int Int32 Int64 UInt32 UInt64
  \ Rational Real Float32 Float64
  \ Tuple List Option Result Throwable
  \ Prop Type Level Expr
  \ Task TaskScope Atomic Mutex Channel
  \ CancellationError ScopeClosedError LockError ChannelClosedError RuntimeError
  \ Sendable Sync EqDec Liftable

" Annotations (@pure, @total, @eff, ...)
syntax match deduktAnnotation "@\(pure\|total\|eff\|[A-Za-z_][A-Za-z0-9_]*\)" contained

" Numeric literals (Hex, Oct, Bin, Float/Exact decimal, Int with '_' separators)
syntax match deduktNumber "\<\(0[xX][0-9A-Fa-f]\(_\?[0-9A-Fa-f]\)*\|0[oO][0-7]\(_\?[0-7]\)*\|0[bB][01]\(_\?[01]\)*\)\([uU]\(32\|64\)\?\|[iI]\(32\|64\)\)\?\>" contained
syntax match deduktFloat "\<[0-9]\(_\?[0-9]\)*\(\.[0-9]\(_\?[0-9]\)*\([eE][+-]\?[0-9]\(_\?[0-9]\)*\)\?\(f32\|f64\|[fF]\)\?\|[eE][+-]\?[0-9]\(_\?[0-9]\)*\(f32\|f64\|[fF]\)\?\|\(f32\|f64\|[fF]\)\)\>" contained
syntax match deduktNumber "\<[0-9]\(_\?[0-9]\)*\([uU]\(32\|64\)\?\|[iI]\(32\|64\)\)\?\>" contained

" Escape sequences (\u{...}, \n, \r, \t, \0, \\, \', \")
syntax match deduktEscape "\\\(u{[0-9A-Fa-f]\{1,6\}}\|[nrt0\\'"]\)" contained

" Strings (multiline """ and single-line ") and Char literals
syntax region deduktMultilineString start='"""' end='"""' contained contains=deduktEscape
syntax region deduktString start='"' skip='\\.' end='"' contained contains=deduktEscape
syntax match deduktChar "'\\\?\(u{[0-9A-Fa-f]\{1,6\}}\|[^'\\]\)'" contained

" Composite macro symbols (\alpha, \nabla, \partial, ...)
syntax match deduktMacro "\\[A-Za-z_][A-Za-z0-9_]*" contained

" Braced scripts (O4): _{...} and ^{...}
syntax region deduktBracedScript start="[_^]{" end="}" contained contains=@deduktCodeElements

" Circumfix delimiters (|...|, ‖...‖, ⟨...⟩) and sequential backtick (`)
syntax match deduktCircumfix "[‖⟨⟩|]" contained
syntax match deduktBacktick "`" contained

" Multi-char & math operators
syntax match deduktOperator "\(:=\|<-\|->\|::\|<:\|:>\|??\|<=\|>=\|!=\|==\|&&\|||\|[+\-*/%!$#^=<>∂∇∑∏∫√∞≈≠≤≥±×÷∘⊗⊕∈∉⊂⊆∪∩∀∃⇒⇔¬∧∨→←↦λ]\)" contained

syntax cluster deduktCodeElements contains=
  \ deduktLineComment,
  \ deduktBlockComment,
  \ deduktMultilineString,
  \ deduktString,
  \ deduktChar,
  \ deduktKeyword,
  \ deduktBoolean,
  \ deduktType,
  \ deduktAnnotation,
  \ deduktFloat,
  \ deduktNumber,
  \ deduktMacro,
  \ deduktBracedScript,
  \ deduktCircumfix,
  \ deduktBacktick,
  \ deduktOperator

highlight default link deduktProse Comment
highlight default link deduktLineComment Comment
highlight default link deduktBlockComment Comment
highlight default link deduktKeyword Keyword
highlight default link deduktBoolean Boolean
highlight default link deduktType Type
highlight default link deduktAnnotation PreProc
highlight default link deduktNumber Number
highlight default link deduktFloat Float
highlight default link deduktString String
highlight default link deduktMultilineString String
highlight default link deduktChar Character
highlight default link deduktEscape SpecialChar
highlight default link deduktMacro Function
highlight default link deduktBracedScript Special
highlight default link deduktCircumfix Delimiter
highlight default link deduktBacktick Operator
highlight default link deduktOperator Operator

let b:current_syntax = 'dedukt'
