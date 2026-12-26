# 9. Language Overview

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Reference + Native dkc)
:spec: Chapters 1, 34
```

DeduKt separates **extensible surface syntax** from a **minimal, statically typed canonical representation**:

```text
.dk source -> Ignored-Text Scan (W1001) -> Pass-1 Lex/Parse -> Pass-2 Elaboration
           -> Name Resolution -> Bidirectional Typecheck -> [Optional: DeduKt-CIC Kernel]
           -> Proof Erasure -> Interpreter OR DK-IR -> C11 / Native Binary / .so / .a / GPU
```

Three nested conformance profiles ({dk-rule}`PROF-CONF-001`, {dk-rule}`PROF-CONF-002`): {dk-profile}`Core` $\subset$ {dk-profile}`Notation` $\subset$ {dk-profile}`Proof`. Higher profiles never alter the types or runtime behavior of a well-formed `Core` program.

See also: [Specification Chapter 1](../spec/ch01-introduction-and-language-philosophy) · [Theory: Mathematical Foundations](../theory/46-mathematical-foundations).
