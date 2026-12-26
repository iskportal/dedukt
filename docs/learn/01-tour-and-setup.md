# 1. A Tour of DeduKt & Setup

Most scientific workflows fracture across three incompatible tools: a computer algebra system for symbolic derivations, a proof assistant for formal correctness, and a compiled systems language for fast numerical execution. Translating equations by hand between those worlds is where subtle bugs enter.

DeduKt is designed so that **exposition, symbolic math, executable computation, and formal proof live in the same `.dk` file**, checked by one type system and one independent proof kernel.

## Choosing Your Toolchain

DeduKt v0.9.6 ships two complementary toolchains from the same repository, and both accept the same `.dk` source files:

| Toolchain | Command | Requirements | Best For |
| :--- | :--- | :--- | :--- |
| **Self-Hosted Native Compiler** | `build/dkc` | C11 compiler (`gcc` or `clang`) + `make` | Fast native binaries, C `.so`/`.a` libraries, OpenMP/SIMD/GPU, `--proof` checking, zero Node.js |
| **TypeScript Reference Toolchain** | `npm run dedukt --` | Node.js 22+ | Full `Notation` & `Expr<T>` elaboration, interpreter, `.dk` → `.tex` rendering, and IDE Language Server (LSP) |

### Installing the Native Compiler (`dkc`)

From the repository root:

```bash
$ make bootstrap
$ make test-native
```

`make bootstrap` compiles the C11 bootstrap seed, self-compiles the DeduKt compiler through multiple stages, verifies bit-for-byte SHA-256 identity between stages, and writes the standalone binary to `build/dkc`. To create a relocatable distribution bundle under `dist/dedukt-native/`:

```bash
$ make dist
```

### Installing the TypeScript Reference Toolchain & LSP

```bash
$ npm install
$ npm run check
```

This generates the ANTLR4 Pass-1 parser, runs TypeScript type-checking, and executes all test suites. You can then run CLI commands with `npm run dedukt -- <subcommand>` or start the editor Language Server with `npm run lsp`.

## Your First Literate `.dk` Program

Every DeduKt file is **literate by default** ({dk-rule}`SRC-IGN-001`): any text outside column-1 `{ ... }` or `Name := { ... }` code contexts is ignored by the compiler. You do not need special comment fences to write mathematical prose, derivation notes, or documentation alongside executable code.

Create a file named `hello.dk`:

```dedukt
DeduKt Literate Program — Hello World

Prose outside column-1 braces is ignored by the compiler, allowing mathematical
exposition and executable code to live in the same .dk file.

{
  greeting : String := "Hello, DeduKt";
  println{greeting};
}
```

Run it with either toolchain:

```bash
$ build/dkc run hello.dk
Hello, DeduKt
```

Notice three syntactic conventions immediately:

1. **Bindings use `:=`**, with optional type annotations (`name : Type := value;`).
2. **Function calls use braces `{...}`**, not parentheses (`println{greeting}`). Parentheses `(...)` are reserved for grouping expressions and parameter lists, which leaves juxtaposition and mathematical notation unambiguous.
3. **Statements terminate with `;`**.

### Catching Accidental Unbraced Code (`W1001`)

Because text outside column-1 `{ ... }` is ignored, forgetting an opening brace could silently turn code into prose. To prevent that trap, the scanner inspects ignored lines and emits warning {dk-diag}`W1001` ({dk-rule}`SRC-WARN-001`) whenever an ignored line resembles DeduKt code (such as `x : Int := 5;`).

## Multi-File Projects Without Boilerplate

DeduKt does not require a project manifest or a mandatory `main` function. Instead, modules resolve directly from your directory tree (Specification Chapter 6):

```text
my-project/
├── math/
│ └── arith.dk
└── app.dk
```

In `math/arith.dk`:

```dedukt
{
  package math.arith;
  triple : (x : Int) -> Int := { x * 3; };
}
```

In `app.dk`:

```dedukt
{
  using math.arith;
  println{triple{7}};
}
```

Running `build/dkc run app.dk` automatically resolves `math.arith` to `math/arith.dk`, checks both files, executes the top-level unnamed context in `app.dk`, and prints `21`.

```{tip}
Top-level unnamed `{ ... }` contexts execute as a script in file order. When you only want to verify types without running code, use `dkc check app.dk` (or `dkc check --proof app.dk` for proof verification).
```

## What's Next

Now that you can build and run `.dk` files, [Chapter 2: Values, Bindings, and Control Flow](02-values-types-and-control-flow) introduces DeduKt's immutable-by-default bindings, exact vs. floating-point numeric types, expression blocks, and loops.
