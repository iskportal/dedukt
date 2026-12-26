# Chapter 7: Program Execution and Entry Points

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Programs, Declarations, and Modules
```

## Running a File

(dk-rule-exec-run-001)=
- `[EXEC-RUN-001]` *Running* a file type-checks it and everything it depends on, then executes its script: the statements of its unnamed contexts in textual order.

(dk-rule-exec-run-002)=
- `[EXEC-RUN-002]` A named context executes only when it is used.

(dk-rule-exec-run-003)=
- `[EXEC-RUN-003]` Importing a file MUST NOT execute its script.

(dk-rule-exec-run-004)=
- `[EXEC-RUN-004]` Running a named context constructs it, which evaluates its concrete members. It MUST have no abstract members (`E3011`).

## Initialization

(dk-rule-exec-init-001)=
- `[EXEC-INIT-001]` A top-level value declaration is initialized on first use by another file, or in textual order by its own file's script. A cycle is an error (`E3002`).

(dk-rule-exec-init-002)=
- `[EXEC-INIT-002]` Initializers of top-level values outside the invoked file's script MUST be `@pure`.

## Termination

(dk-rule-exec-end-001)=
- `[EXEC-END-001]` Completion of the script gives exit status 0. An uncaught `Throwable` prints a trace and gives a non-zero status. There is no mandatory or distinguished `main` function.
