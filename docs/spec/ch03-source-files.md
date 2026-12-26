# Chapter 3: Source Files

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Language Foundations
```

The only source files are `.dk` files. A `.dk` file is a sequence of *program text* (contexts) and *ignored text* (free prose between them). There is no separate extraction format, tool or stage: the rules below are part of lexing.

## Program Text and Ignored Text

(dk-rule-src-file-001)=
- `[SRC-FILE-001]` A source file MUST have the suffix `.dk`. No other source format is supported; in particular there are no `.dk.md` or `.dk.tex` files.

(dk-rule-src-reg-001)=
- `[SRC-REG-001]` A context *opens* on a line that begins in column 1 with a character other than whitespace or `\`, and whose last non-whitespace, non-comment character is \texttt{\{}. The line MUST be either \texttt{\{} alone (an *unnamed context*) or end in \texttt{:= \{} (a declaration header: a *named context*).

(dk-rule-src-reg-002)=
- `[SRC-REG-002]` A line that ends in \texttt{\{} and starts in column 1 but matches neither form is ignored text.

(dk-rule-src-warn-001)=
- `[SRC-WARN-001]` Compilers MUST emit warning `W1001` whenever an ignored-text region contains code-like lines (e.g.\ indented \texttt{:= \{}, `sealed`, `notation`, or balanced braces), to catch accidentally mis-indented contexts (resolving O11).

(dk-rule-src-reg-003)=
- `[SRC-REG-003]` A context *closes* at the first subsequent line that begins in column 1 with `\`} and contains only `\`} or `\`;}, ignoring trailing whitespace and comments. Lines that begin inside a block comment or multiline string are not considered.

(dk-rule-src-reg-004)=
- `[SRC-REG-004]` Lines beginning with `@` in column 1 that immediately precede an opening line belong to the context.

(dk-rule-src-reg-005)=
- `[SRC-REG-005]` A context still open at end of file is an error (`E1006`) reported at its opening line.

(dk-rule-src-reg-006)=
- `[SRC-REG-006]` Ignored text produces no tokens. Line and column numbers in diagnostics refer to the original file.

(dk-rule-src-reg-007)=
- `[SRC-REG-007]` Text outside every context is not part of the program. It has no lexical structure: quotes and comment openers in it have no effect. A declaration or statement meant to be part of the program is written inside a context. Pass 1 receives the whole file and applies these rules itself.

## Example

```dedukt
The squared norm of a plane vector is |p|^2 = x^2 + y^2.

Point := {
    x : Float64;
    y : Float64;
    normSq : Float64 := x * x + y * y;
};

We evaluate it for one point.

{
    p : Point := Point{3.0, 4.0};
    println{p.normSq};
}
```

## Unnamed Contexts

(dk-rule-src-unn-001)=
- `[SRC-UNN-001]` An unnamed context does not create a namespace: its declarations join the package scope of the file.

(dk-rule-src-unn-002)=
- `[SRC-UNN-002]` Its statements form the file's *script*, executed as described in Chapter `§ch:execution`.
