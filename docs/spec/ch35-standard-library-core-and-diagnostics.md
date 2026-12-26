# Chapter 35: Standard Library Core and Diagnostics

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Interfaces, Diagnostics, and Conformance
```

## Primitives and Library Components

A *language primitive* is one the typing or runtime rules refer to by name; an implementation cannot replace it by library code. *Library* components are ordinary declarations.

| Component | Kind | Profile | Depends on |
| --- | --- | --- | --- |
| `Any`, `Nothing`, `Unit`, `Bool`, `Char`, `String`, `Nat`, `Int`, fixed-width and float types | primitive | Core | literals, core operators |
| `Rational`, `Real` and its operations | primitive | Core | `Nat`, `Int` |
| `List<T>`, `Iterator<T>` | primitive type, library members | Core | `for`, list literals |
| `Throwable` and runtime errors | primitive | Core | `throw`, `try` |
| `Option`, `Result` | library | Core | sealed types |
| `EqDec<T>` | library, used by `==` and patterns | Core | `Bool` |
| `Tensor<T,Shape>` | library | Core | value generics |
| `println`, `toString` | library over `@extern` | Core | `String` |
| `TaskScope`, `Task`, `Atomic`, `Mutex`, `Channel` | primitive runtime | Core | memory model |
| `Notation<F>`, `Precedence`, `Fixity`, `NotationInfo`, `NotationDetail` | primitive (read by elaboration) | Notation | `List`, `String` |
| `Prop`, `Eq`, `False`, `Acc` | primitive kernel | Proof | calculus |
| `And`, `Or`, `Not`, `Exists`, `Decidable`, `subst`, `cong` | library (`dedukt.proof`) | Proof | `Eq`, `False` |
| `Expr<T>` | primitive | Proof | canonical AST |
| `Real` axioms, certificates, witnesses | primitive axioms | Proof (witnesses: Core) | `Real` |

Signatures of the concurrency components are in Chapter `§ch:concurrency`, of the certificates in Section `§sec:certificates`, of the proof primitives in Section `§sec:core-proof-sigs`.

## Required `dedukt.core
 Surface`

`dedukt.core` is available without `using`. It defines `Any`, `Nothing`, `Unit`, `Bool`, `Char`, `String`, the numeric types, `Option`, `Result`, `List`, `Tensor` and `Throwable`. The following members are the required minimum.

```dedukt
println<T> : (value : T) -> Unit;
toString<T> : (value : T) -> String;

sealed Option<out T> := Some<T> + None;
sealed Result<out T, out E> := Ok<T> + Err<E>;

// members of List<T>
length : () -> Int64;
get : (i : Int64) -> T;                     // throws IndexOutOfBoundsError
iterator : () -> Iterator<T>;
map<U> : (f : T -> U) -> List<U>;
filter : (p : T -> Bool) -> List<T>;
fold<A> : (init : A, f : (acc : A, x : T) -> A) -> A;
append : (x : T) -> List<T>;                // returns a new list

// members of Iterator<T>
hasNext : () -> Bool;
next : () -> T;

// numeric
until : (self : Int64, end : Int64) -> List<Int64>;   // half open
toFloat64 : (self : Int64) -> Float64;
toInt64 : (self : Nat) -> Int64;            // throws ArithmeticOverflowError
sqrt, exp, log, sin, cos : (x : Float64) -> Float64;
sum : (self : List<Float64>) -> Float64;
```

## Normative Diagnostic Error Code Ranges

To support portable tooling, IDEs, and conformance testing, implementations MUST categorize diagnostics under the normative code ranges in Table `§tab:error-codes` and report exact file path, 1-indexed line, and 1-indexed Unicode scalar column.

| \begin{table}[htbp]      Range | Phase |
| --- | --- |
| `E0001–E0999` | profile and version |
| `E1001–E1999` | source and lexer |
| `E2000–E2999` | Pass-1 parser |
| `E3001–E3999` | scope and contexts |
| `E4001–E4999` | types |
| `E5001–E5999` | notation and elaboration |
| `E6001–E6999` | kernel |
| `E7001–E7999` | effects and FFI |
| \end{table} |  |

| Code | Condition |
| --- | --- |
| E0001 | construct not available in the profile |
| E1001 | invalid UTF-8 |
| E1002 | unterminated comment, string or character literal |
| E1003 | invalid escape or unrecognized character |
| E1004 | malformed or out-of-range numeric literal |
| E1006 | unclosed context |
| E2000 | other syntax error |
| E2001 | missing `;` |
| E2002 | unclosed delimiter at end of file |
| E2003 | invalid statement in a `local` block |
| E2004 | malformed contents of an identified brace construct |
| E2005 | `_` in expression position |
| E3001 | duplicate declaration |
| E3002 | use before initialization, or initialization cycle |
| E3003 | `local` leaked by a public signature |
| E3004 | ambiguous import |
| E3005 | cyclic library dependency |
| E3010 | `return`, `break` or `continue` without a valid target |
| E3011 | missing, unknown or abstract member at construction or run |
| E3012 | invalid override |
| E3013 | unresolved diamond collision |
| E4001 | under-constrained type, or missing annotation on recursion |
| E4002 | type mismatch |
| E4008 | conversion fuel exhausted |
| E4010, E4011, E4012 | missing, ambiguous, cyclic witness |
| E4020, E4021 | non-exhaustive `when`; missing return |
| E4030, E4031 | no applicable overload; ambiguous overload |
| E4040, E4041, E4042 | `Real`/float mixing; shape mismatch; undecidable `Real` comparison |
| E4045 | `splice` outside a quotation |
| E4050, E4051 | multi-name arity or non-product; component type |
| E4053 | compile-time metadata used at run time |
| E4060, E4061, E4062 | unresolved, conflicting, ambiguous generic instantiation |
| E4063 | variance annotation violated |
| E4070, E4071 | inconsistent, unresolved universe constraints |
| E5001, E5002, E5003 | precedence cycle; incomparable precedence; rebinding `=` |
| E5004, E5005, E5006 | no juxtaposition reading; no operator split; non-associative chaining |
| E5007, E5008, E5009 | no typed reading; ambiguity; exploration budget exhausted |
| E5010, E5011 | non-linear notation; unevaluable notation constraint |
| E6001, E6002, E6003 | positivity; termination; term not admissible in the kernel |
| E6004 | logical (certificate-taking) operation in executed code |
| E6005, E6006 | infinite nested closure; unsolved index unification |
| E7001 | side effect or foreign call where `@pure` is required |
| E7002 | effect annotation on a non-function type |

Warnings: `W3001` unreachable code, `W3002` shadowed package location.
