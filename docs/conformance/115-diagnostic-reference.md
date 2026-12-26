# 115. Diagnostic Reference

| Range | Phase | Status |
| :--- | :--- | :--- |
| `E0001–E0999` | Profile & version | Normative |
| `E1001–E1999`, `W1001` | Source scanner & lexer | Normative |
| `E2000–E2999` | Pass-1 parser | Normative |
| `E3001–E3999`, `W3001–W3002` | Scope, modules & contexts | Normative |
| `E4001–E4999` | Types, generics, witnesses, universes | Normative |
| `E5001–E5999` | Notation & Pass-2 elaboration | Normative |
| `E6001–E6999` | Proof kernel (`DeduKt-CIC`) | Normative |
| `E7001–E7999` | Effects & FFI | Normative |
| `E8001–E8999` | Package manager (`dedukt pkg`) | Experimental (v0.9.6) |

(dk-diag-e0001)=
- **`E0001`** — Construct unavailable in active profile (including `=` outside `Proof`, {dk-rule}`CORE-EQ-001`).
(dk-diag-e1001)=
- **`E1001`** — Invalid UTF-8.
(dk-diag-e1002)=
- **`E1002`** — Unterminated comment, string, or char literal.
(dk-diag-e1003)=
- **`E1003`** — Invalid escape or unrecognized character.
(dk-diag-e1004)=
- **`E1004`** — Malformed or out-of-range numeric literal.
(dk-diag-e1006)=
- **`E1006`** — Unclosed context.
(dk-diag-w1001)=
- **`W1001`** — Code-like ignored prose line ({dk-rule}`SRC-WARN-001`).
(dk-diag-e2000)=
- **`E2000`** — General Pass-1 syntax error.
(dk-diag-e2001)=
- **`E2001`** — Missing `;`.
(dk-diag-e2002)=
- **`E2002`** — Unclosed delimiter at EOF.
(dk-diag-e2003)=
- **`E2003`** — Invalid statement in `local` block.
(dk-diag-e2004)=
- **`E2004`** — Malformed brace construct.
(dk-diag-e2005)=
- **`E2005`** — Bare `_` in expression position.
(dk-diag-e3001)=
- **`E3001`** — Duplicate declaration.
(dk-diag-e3002)=
- **`E3002`** — Use before initialization or init cycle.
(dk-diag-e3003)=
- **`E3003`** — `local` leaked by public signature.
(dk-diag-e3004)=
- **`E3004`** — Ambiguous import.
(dk-diag-e3005)=
- **`E3005`** — Cyclic library or package dependency.
(dk-diag-e3010)=
- **`E3010`** — `return`/`break`/`continue` without valid target.
(dk-diag-e3011)=
- **`E3011`** — Missing, unknown, or abstract member.
(dk-diag-e3012)=
- **`E3012`** — Invalid override.
(dk-diag-e3013)=
- **`E3013`** — Unresolved diamond collision.
(dk-diag-w3001)=
- **`W3001`** — Unreachable code.
(dk-diag-w3002)=
- **`W3002`** — Shadowed package location.
(dk-diag-e4001)=
- **`E4001`** — Under-constrained type or missing annotation on recursion.
(dk-diag-e4002)=
- **`E4002`** — Type mismatch.
(dk-diag-e4008)=
- **`E4008`** — Conversion fuel exhausted.
(dk-diag-e4010)=
- **`E4010`** — Missing witness.
(dk-diag-e4011)=
- **`E4011`** — Ambiguous witness within winning tier.
(dk-diag-e4012)=
- **`E4012`** — Cyclic witness search.
(dk-diag-e4020)=
- **`E4020`** — Non-exhaustive `when` (or immutable reassignment in native checker).
(dk-diag-e4021)=
- **`E4021`** — Missing return value.
(dk-diag-e4030)=
- **`E4030`** — No applicable overload.
(dk-diag-e4031)=
- **`E4031`** — Ambiguous overload.
(dk-diag-e4040)=
- **`E4040`** — Illegal `Real`/float mixing.
(dk-diag-e4041)=
- **`E4041`** — Tensor shape mismatch.
(dk-diag-e4042)=
- **`E4042`** — Undecidable `Real` comparison.
(dk-diag-e4045)=
- **`E4045`** — `splice` outside `quote`.
(dk-diag-e4050)=
- **`E4050`** — Multi-name binding arity / non-product RHS.
(dk-diag-e4051)=
- **`E4051`** — Multi-name binding component type mismatch.
(dk-diag-e4053)=
- **`E4053`** — Compile-time metadata used at run time.
(dk-diag-e4060)=
- **`E4060`** — Unresolved generic instantiation.
(dk-diag-e4061)=
- **`E4061`** — Conflicting generic bounds.
(dk-diag-e4062)=
- **`E4062`** — Ambiguous generic instantiation.
(dk-diag-e4063)=
- **`E4063`** — Variance annotation violated.
(dk-diag-e4070)=
- **`E4070`** — Inconsistent universe constraints (positive-weight cycle).
(dk-diag-e4071)=
- **`E4071`** — Unresolved universe constraints.
(dk-diag-e5001)=
- **`E5001`** — Precedence cycle.
(dk-diag-e5002)=
- **`E5002`** — Incomparable operator precedence.
(dk-diag-e5003)=
- **`E5003`** — Attempt to rebind `=`.
(dk-diag-e5004)=
- **`E5004`** — No juxtaposition reading.
(dk-diag-e5005)=
- **`E5005`** — No operator split.
(dk-diag-e5006)=
- **`E5006`** — Non-associative operator chaining.
(dk-diag-e5007)=
- **`E5007`** — No typed reading.
(dk-diag-e5008)=
- **`E5008`** — Ambiguous elaboration.
(dk-diag-e5009)=
- **`E5009`** — Exploration budget exhausted.
(dk-diag-e5010)=
- **`E5010`** — Non-linear notation pattern.
(dk-diag-e5011)=
- **`E5011`** — Unevaluable notation guard constraint.
(dk-diag-e6001)=
- **`E6001`** — Strict positivity violation.
(dk-diag-e6002)=
- **`E6002`** — Termination check failure.
(dk-diag-e6003)=
- **`E6003`** — Term inadmissible in proof kernel.
(dk-diag-e6004)=
- **`E6004`** — Logical `Real` operation used without computational witness.
(dk-diag-e6005)=
- **`E6005`** — Infinite nested closure or kernel definitional-equality failure.
(dk-diag-e6006)=
- **`E6006`** — Unsolved index unification.
(dk-diag-e7001)=
- **`E7001`** — Side effect or foreign call in `@pure` context.
(dk-diag-e7002)=
- **`E7002`** — Effect annotation on non-function type.
(dk-diag-e8001)=
- **`E8001`** — Malformed `dedukt.deps` or `dedukt.lock`.
(dk-diag-e8002)=
- **`E8002`** — MVS version/commit conflict.
(dk-diag-e8003)=
- **`E8003`** — Local alias collision.
(dk-diag-e8004)=
- **`E8004`** — Tree hash mismatch, moved tag, symlink, or `.gitmodules`.
(dk-diag-e8005)=
- **`E8005`** — `--locked` check failed.
(dk-diag-e8006)=
- **`E8006`** — Invalid package locator or SemVer.
(dk-diag-e8007)=
- **`E8007`** — FFI dependency missing `allow_ffi` approval.
