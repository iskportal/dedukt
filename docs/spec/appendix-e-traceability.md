# Appendix E: Traceability

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

## Resolved Decisions

| Decision | Rules | Section | Examples |
| --- | --- | --- | --- |
| B-01a | `[GEN-INST-001]`, `[GEN-INST-002]`, `[GEN-INST-004]` | 12.2 | X11 X12 |
| B-01b | `[TYPE-VAR-005]`, `[TYPE-VAR-006]` | 12.3 | X13 X14 |
| B-01c | `[PROP-WIT-002]`, `[PROP-WIT-006]`, `[PROP-WIT-007]`, `[PROP-WIT-008]` | 14.2 | X16 |
| B-01d | `[UNIV-INF-001]`, `[UNIV-INF-003]`, `[UNIV-INF-004]` | 10.2 | X15 |
| B-02 | `[KERN-NEST-001]`, `[KERN-NEST-004]` | 24.6 | X24 |
| B-03 | `[TRAN-WHEN-001]`, `[TRAN-REC-003]`, `[KERN-EXCL-002]` | 24.10 | X25 X26 |
| B-04 | `[INTF-AST-005]` | 34.2 | — |
| B-05 | `[REAL-LOG-001]`, `[REAL-DEN-001]`, `[REAL-DEN-003]`, `[NUM-REAL-008]` | 13.1 | X22 |
| B-06 | `[CONF-VER-001]`, `[CONF-STATUS-001]` | 36.2 | — |
| B-07 | `[PATL-DECL-001]`, `[PATL-TICK-001]`, `[PATL-FIX-001]`, `[PATL-SYM-001]`, `[PATL-ACT-001]` | 20.2 | X06 X07 X08 |
| B-08 | `[CONC-TASK-003]`, `[CONC-EXN-002]`, `[CONC-SYNC-003]`, `[CONC-HB-002]` | 32.1 | X27 X28 |
| B-09 | `[CERT-MATH-001]`, `[CERT-COMP-001]`, `[CERT-REL-001]`, `[CERT-OP-001]` | 13.2 | X21 X22 |
| B-10 | `[IND-VAR-001]`, `[IND-VAR-003]`, `[IND-VAR-004]` | 25.2 | X18 |
| D-21 | `[LEX-NUM-005]`, `[ELAB-JUX-001]`, `[LEX-IDENT-005]` | 2.4 | X01 X02 |
| D-22 | `[EFF-TYPE-001]`, `[EFF-SUB-001]` | 30.1 | X17 X30 |
| D-23 | `[GEN-INST-001]`, `[OVL-RES-007]` | 12.2 | X11 |
| D-24 | `[PAR-BRACE-001]`, `[PAR-DIAG-001]` | 4.6 | X05 |
| D-25 | `[NOT-INSP-001]`, `[NOT-INSP-002]` | 20.3 | X09 |
| D-26 | `[PAR-WILD-001]` | 4.6 | X04 |
| D-27 | `[SRC-REG-007]` | 3.1 | X03 |
| D-28 | `[PAT-RANGE-001]`, `[PAT-RANGE-002]` | 34.2 | X29 |
| D-29 | `[DECL-MULTI-001]`, `[DECL-MULTI-002]` | 5.2 | X10 |
| D-30 | `[SRC-FILE-001]`, `[MOD-PROJ-001]`, `[EXEC-END-001]`, `[CTX-INST-004]` | 3.1 | X19 X32 |
| D-31 | `[KERN-QUOTE-002]` | 24.8 | X23 |

## Construct Chain

\scriptsize

| Construct | Grammar | AST | Elaboration | Runtime | Kernel | Codes | Lean | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Source text | (scanner) | — | — | skip ignored text | — | E1006 | — | source tests, X03 |
| Notation declaration | notation\-Declaration | no node | notation pool | none | none | E5010–11 | O-PAT, O-NOTATION | X07, X08 |
| Operator chain, juxtaposition, backtick | operator\-Chain, chain\-Segment, juxta\-Chain | Call\-Expr | ELAB-JUX-001, Steps 1–5 | as call | as call | E5001–09 | O-ELAB-$\ast$ | X02, X06 |
| Generic call | type\-Args, call\-Args | Call\-Expr | GEN-INST-* | types erased | explicit arguments | E4060–62 | O-GEN | X11, X12 |
| Effect contract | annotation, type\-Expr, typeArg | PiType.eff | EFF-INF-001 | none | effects ignored; totality required | E7001–02 | O-EFF | X17, X30 |
| Multi-name binding | definition\-Statement | MultiBind\-Stmt | DECL-MULTI-001 | evaluate once | let and projections | E4050–51 | O-CORE-SAFE | X10 |
| Sealed variants | definition\-Statement (sealed) | Sealed\-Decl, Inject\-Expr | IND-VAR-003 | identity on values | constructors of $S$ | E4002 | O-VARIANT | X18 |
| Matching | when\-Expr, pattern | When\-Expr | PAT-*, TRAN-WHEN-* | branch selection | eliminators | E4020, E6006 | O-TRAN | X04, X25, X29 |
| Recursion | definition\-Statement | Val\-Decl | TRAN-REC-* | call | eliminators, Acc | E6002 | O-TRAN | X26 |
| Nested inductive | definition\-Statement | Sealed\-Decl | positivity | constructors | nested $\iota$ | E6001, E6005 | O-ELIM-NESTED | X24 |
| Quotation | quote\-Expr, splice\-Expr | Quote\-Expr, Splice\-Expr | KERN-QUOTE-002 | builds code value | opaque | E4045, E6003 | O-KERN-* | X23, X31 |
| Real and certificates | (library) | Call\-Expr | CERT-OP-* | oracle operations | constants and axioms | E4040–42, E6003–04 | O-REAL-*, O-CERT | X20–X22 |
| Concurrency | (library) | Call\-Expr | library typing | opsem, tasks | excluded | E4030 | O-CONC-* | X27, X28 |
| Inspection | inspection\-Expr | List\-Expr | NOT-INSP-001 | compile time only | none | E4053 | — | X09 |

## Rule Index

362 rules are defined; 87 have corpus examples and 275 do not.

| Rule | Section | Corpus example (rejected code) |
| --- | --- | --- |
| `[VER-COMP-001]` | 1.5 | — |
| `[VER-COMP-002]` | 1.5 | — |
| `[VER-COMP-003]` | 1.5 | — |
| `[PROF-CONF-001]` | 1.6 | — |
| `[PROF-CONF-003]` | 1.6 | — |
| `[PROF-CONF-002]` | 1.6 | — |
| `[CORE-EQ-001]` | 1.6 | — |
| `[LEX-ENC-001]` | 2.1 | — |
| `[LEX-ENC-002]` | 2.1 | — |
| `[LEX-ENC-003]` | 2.1 | — |
| `[LEX-ENC-004]` | 2.1 | — |
| `[LEX-ENC-005]` | 2.1 | — |
| `[LEX-ENC-006]` | 2.1 | — |
| `[LEX-IDENT-001]` | 2.3 | — |
| `[LEX-IDENT-002]` | 2.3 | — |
| `[LEX-IDENT-003]` | 2.3 | — |
| `[LEX-IDENT-004]` | 2.3 | — |
| `[LEX-IDENT-005]` | 2.3 | X02 (`E5007`) |
| `[LEX-NUM-001]` | 2.4 | — |
| `[LEX-NUM-002]` | 2.4 | — |
| `[LEX-NUM-003]` | 2.4 | — |
| `[LEX-NUM-005]` | 2.4 | X01 (`E1004`) |
| `[LEX-NUM-004]` | 2.4 | — |
| `[LEX-STR-001]` | 2.4 | — |
| `[LEX-OP-001]` | 2.5 | — |
| `[LEX-OP-002]` | 2.5 | — |
| `[LEX-OP-003]` | 2.5 | — |
| `[LEX-OP-004]` | 2.5 | — |
| `[LEX-OP-005]` | 2.5 | — |
| `[LEX-OP-006]` | 2.5 | — |
| `[LEX-OP-007]` | 2.5 | — |
| `[LEX-COM-001]` | 2.8 | — |
| `[LEX-COM-002]` | 2.8 | — |
| `[LEX-COM-003]` | 2.8 | — |
| `[LEX-COM-004]` | 2.8 | — |
| `[LEX-ERR-002]` | 2.9 | — |
| `[LEX-ERR-003]` | 2.9 | — |
| `[SRC-FILE-001]` | 3.1 | X32 (`E1006`) |
| `[SRC-REG-001]` | 3.1 | X03 (`E1006`) |
| `[SRC-REG-002]` | 3.1 | — |
| `[SRC-REG-003]` | 3.1 | — |
| `[SRC-REG-004]` | 3.1 | — |
| `[SRC-REG-005]` | 3.1 | — |
| `[SRC-REG-006]` | 3.1 | — |
| `[SRC-REG-007]` | 3.1 | X03 (`E1006`) |
| `[SRC-UNN-001]` | 3.3 | — |
| `[SRC-UNN-002]` | 3.3 | — |
| `[PAR-ARCH-001]` | 4.1 | — |
| `[PAR-UNIT-001]` | 4.2 | — |
| `[PAR-STMT-001]` | 4.2 | — |
| `[PAR-STMT-002]` | 4.2 | — |
| `[PAR-STMT-003]` | 4.2 | — |
| `[PAR-STMT-004]` | 4.2 | — |
| `[PAR-CONS-001]` | 4.3 | — |
| `[PAR-CONS-002]` | 4.3 | — |
| `[PAR-TYPE-001]` | 4.4 | — |
| `[PAR-TYPE-002]` | 4.4 | — |
| `[PAR-OP-001]` | 4.5 | — |
| `[PAR-JUX-001]` | 4.5 | — |
| `[PAR-CIRC-001]` | 4.5 | — |
| `[PAR-TARG-001]` | 4.5 | — |
| `[PAR-TARG-002]` | 4.5 | — |
| `[PAR-CALL-001]` | 4.6 | — |
| `[PAR-BLOCK-001]` | 4.6 | — |
| `[PAR-BLOCK-002]` | 4.6 | — |
| `[PAR-LIST-001]` | 4.6 | — |
| `[PAR-BRACE-001]` | 4.6 | X05 (`E2004`) |
| `[PAR-DIAG-001]` | 4.6 | X05 (`E2004`) |
| `[PAR-LEX-001]` | 4.6 | — |
| `[PAR-WILD-001]` | 4.6 | X04 (`E2005`) |
| `[PAR-EFF-001]` | 4.6 | X30 (`E7002`) |
| `[DECL-MULTI-001]` | 5.2 | X10 (`E4050`) |
| `[DECL-MULTI-002]` | 5.2 | X10 (`E4050`) |
| `[DECL-SCOPE-001]` | 5.3 | — |
| `[DECL-SCOPE-002]` | 5.3 | — |
| `[DECL-SCOPE-003]` | 5.3 | — |
| `[DECL-SHADOW-001]` | 5.3 | — |
| `[DECL-VIS-001]` | 5.4 | — |
| `[DECL-VIS-002]` | 5.4 | — |
| `[DECL-VIS-003]` | 5.4 | — |
| `[DECL-VIS-004]` | 5.4 | — |
| `[MOD-PROJ-001]` | 6.0 | X32 (`E1006`) |
| `[MOD-ROOT-001]` | 6.1 | — |
| `[MOD-ROOT-002]` | 6.1 | — |
| `[MOD-LOOK-001]` | 6.1 | — |
| `[MOD-LOOK-002]` | 6.1 | — |
| `[MOD-PKG-001]` | 6.2 | — |
| `[MOD-PKG-002]` | 6.2 | — |
| `[MOD-PKG-003]` | 6.2 | — |
| `[MOD-USE-001]` | 6.3 | — |
| `[MOD-USE-002]` | 6.3 | — |
| `[MOD-USE-003]` | 6.3 | — |
| `[MOD-CYC-001]` | 6.3 | — |
| `[MOD-CYC-002]` | 6.3 | — |
| `[EXEC-RUN-001]` | 7.1 | — |
| `[EXEC-RUN-002]` | 7.1 | — |
| `[EXEC-RUN-003]` | 7.1 | — |
| `[EXEC-RUN-004]` | 7.1 | — |
| `[EXEC-INIT-001]` | 7.2 | — |
| `[EXEC-INIT-002]` | 7.2 | — |
| `[EXEC-END-001]` | 7.3 | X32 (`E1006`) |
| `[CTX-MODE-001]` | 8.1 | — |
| `[CTX-MODE-002]` | 8.1 | — |
| `[CTX-MODE-003]` | 8.1 | — |
| `[CTX-INST-004]` | 8.2 | X19 (`E3011`) |
| `[CTX-INST-001]` | 8.2 | — |
| `[CTX-INST-002]` | 8.2 | — |
| `[CTX-INST-003]` | 8.2 | — |
| `[CTX-ID-001]` | 8.3 | — |
| `[CTX-ID-002]` | 8.3 | — |
| `[CTX-ID-003]` | 8.3 | — |
| `[CTX-EXT-001]` | 8.4 | — |
| `[CTX-EXT-002]` | 8.4 | — |
| `[CTX-EXT-003]` | 8.4 | — |
| `[CTX-INIT-001]` | 8.5 | — |
| `[CTX-INIT-002]` | 8.5 | — |
| `[CTX-INIT-003]` | 8.5 | — |
| `[CTX-SUB-001]` | 8.6 | — |
| `[CTX-SUB-002]` | 8.6 | — |
| `[CTX-SUB-003]` | 8.6 | — |
| `[CTX-SUB-004]` | 8.6 | — |
| `[TYPE-BIDIR-001]` | 9.1 | — |
| `[TYPE-BIDIR-002]` | 9.1 | — |
| `[TYPE-BIDIR-003]` | 9.1 | — |
| `[TYPE-LUB-001]` | 9.2 | — |
| `[TYPE-LUB-002]` | 9.2 | — |
| `[TYPE-LUB-003]` | 9.2 | — |
| `[TYPE-UNIV-001]` | 10.1 | — |
| `[TYPE-UNIV-002]` | 10.1 | — |
| `[TYPE-UNIV-003]` | 10.1 | — |
| `[UNIV-INF-001]` | 10.2 | X15 (`E4070`) |
| `[UNIV-INF-002]` | 10.2 | X15 (`E4070`) |
| `[UNIV-INF-003]` | 10.2 | — |
| `[UNIV-INF-004]` | 10.2 | X15 (`E4070`) |
| `[UNIV-INF-005]` | 10.2 | — |
| `[TYPE-DEP-001]` | 10.3 | — |
| `[TYPE-DEP-002]` | 10.3 | — |
| `[TYPE-DEP-003]` | 10.3 | — |
| `[TYPE-IRR-001]` | 10.4 | — |
| `[TYPE-ELIM-001]` | 10.4 | — |
| `[TYPE-ELIM-002]` | 10.4 | — |
| `[TYPE-CONV-001]` | 11.2 | — |
| `[TYPE-CONV-002]` | 11.2 | — |
| `[TYPE-CONV-003]` | 11.2 | — |
| `[GEN-INST-001]` | 12.2 | X11 (`E4060`) |
| `[GEN-INST-002]` | 12.2 | X12 (`E4061`) |
| `[GEN-INST-003]` | 12.2 | — |
| `[GEN-INST-004]` | 12.2 | X11 (`E4060`) |
| `[GEN-INST-005]` | 12.2 | — |
| `[TYPE-VAR-001]` | 12.3 | — |
| `[TYPE-VAR-002]` | 12.3 | X13 (`E4063`) |
| `[TYPE-VAR-003]` | 12.3 | X14 (`E4063`) |
| `[TYPE-VAR-004]` | 12.3 | — |
| `[TYPE-VAR-005]` | 12.3 | X13 (`E4063`) |
| `[TYPE-VAR-006]` | 12.3 | X14 (`E4063`) |
| `[TYPE-HKT-001]` | 12.4 | — |
| `[NUM-REAL-002]` | 13.0 | — |
| `[NUM-REAL-003]` | 13.0 | — |
| `[NUM-REAL-004]` | 13.0 | — |
| `[NUM-REAL-005]` | 13.0 | — |
| `[NUM-REAL-006]` | 13.0 | — |
| `[NUM-REAL-008]` | 13.0 | X22 (`E6003`) |
| `[NUM-REAL-007]` | 13.0 | — |
| `[NUM-REAL-009]` | 13.0 | — |
| `[REAL-LOG-001]` | 13.1 | X21 (`E6004`) |
| `[REAL-DEN-001]` | 13.1 | X22 (`E6003`) |
| `[REAL-DEN-002]` | 13.1 | — |
| `[REAL-DEN-003]` | 13.1 | — |
| `[REAL-DEN-004]` | 13.1 | — |
| `[REAL-DEN-005]` | 13.1 | — |
| `[CERT-MATH-001]` | 13.2 | X21 (`E6004`) |
| `[CERT-COMP-001]` | 13.2 | — |
| `[CERT-REL-001]` | 13.2 | X22 (`E6003`) |
| `[CERT-OP-001]` | 13.2 | X21 (`E6004`) |
| `[CERT-OP-002]` | 13.2 | X21 (`E6004`) |
| `[CERT-OP-003]` | 13.2 | — |
| `[PROP-WIT-001]` | 14.2 | — |
| `[PROP-WIT-002]` | 14.2 | X16 (`E4011`) |
| `[PROP-WIT-006]` | 14.2 | X16 (`E4011`) |
| `[PROP-WIT-007]` | 14.2 | X16 (`E4011`) |
| `[PROP-WIT-008]` | 14.2 | X16 (`E4011`) |
| `[PROP-WIT-003]` | 14.2 | — |
| `[PROP-WIT-004]` | 14.2 | — |
| `[PROP-WIT-005]` | 14.2 | — |
| `[PROP-LAW-001]` | 14.3 | — |
| `[PROP-LAW-002]` | 14.3 | — |
| `[EXPR-ORD-001]` | 15.1 | — |
| `[EXPR-ORD-002]` | 15.1 | — |
| `[EXPR-ORD-003]` | 15.1 | — |
| `[EXPR-IDX-001]` | 15.2 | — |
| `[EXPR-SCR-001]` | 15.2 | — |
| `[EXPR-BLK-001]` | 16.1 | — |
| `[EXPR-BLK-002]` | 16.1 | — |
| `[EXPR-IF-001]` | 16.2 | — |
| `[EXPR-WHEN-001]` | 16.2 | — |
| `[EXPR-PAT-001]` | 16.2 | — |
| `[EXPR-LOOP-001]` | 16.2 | — |
| `[EXPR-RET-001]` | 16.2 | — |
| `[EXPR-VIA-001]` | 16.3 | — |
| `[EXPR-VIA-002]` | 16.3 | — |
| `[EXPR-VIA-003]` | 16.3 | — |
| `[FUNC-CALL-001]` | 17.1 | — |
| `[FUNC-CALL-002]` | 17.1 | — |
| `[FUNC-CALL-003]` | 17.1 | — |
| `[FUNC-CLOS-001]` | 17.2 | — |
| `[FUNC-CLOS-002]` | 17.2 | — |
| `[OVL-RES-001]` | 18.2 | — |
| `[OVL-RES-002]` | 18.2 | — |
| `[OVL-RES-003]` | 18.2 | — |
| `[OVL-RES-004]` | 18.2 | — |
| `[OVL-RES-005]` | 18.2 | — |
| `[OVL-RES-006]` | 18.2 | — |
| `[OVL-RES-007]` | 18.2 | X17 (`E7001`) |
| `[TYPE-WHEN-001]` | 19.3 | — |
| `[TYPE-FOR-001]` | 19.3 | — |
| `[TYPE-LIT-001]` | 19.3 | — |
| `[TYPE-LIT-002]` | 19.3 | X20 (`E4040`) |
| `[NOT-FIX-001]` | 20.1 | — |
| `[NOT-PREC-001]` | 20.1 | — |
| `[NOT-PREC-002]` | 20.1 | — |
| `[NOT-EQ-001]` | 20.1 | — |
| `[PATL-DECL-001]` | 20.2 | X07 (`E5010`) |
| `[PATL-DECL-002]` | 20.2 | X07 (`E5010`) |
| `[PATL-DECL-003]` | 20.2 | — |
| `[PATL-MATCH-001]` | 20.2 | X07 (`E5010`) |
| `[PATL-MATCH-002]` | 20.2 | — |
| `[PATL-TRAN-001]` | 20.2 | X07 (`E5010`) |
| `[PATL-TRAN-002]` | 20.2 | X07 (`E5010`) |
| `[PATL-TRAN-003]` | 20.2 | X07 (`E5010`) |
| `[PATL-ACT-001]` | 20.2 | X08 (`E5008`) |
| `[PATL-ACT-002]` | 20.2 | X08 (`E5008`) |
| `[PATL-TICK-001]` | 20.2 | X06 (`E2000`) |
| `[PATL-TICK-002]` | 20.2 | X06 (`E2000`) |
| `[PATL-TICK-003]` | 20.2 | X06 (`E2000`) |
| `[PATL-FIX-001]` | 20.2 | X08 (`E5008`) |
| `[PATL-SYM-001]` | 20.2 | — |
| `[PATL-SYM-002]` | 20.2 | — |
| `[NOT-INSP-001]` | 20.3 | X09 (`E4053`) |
| `[NOT-INSP-002]` | 20.3 | X09 (`E4053`) |
| `[ELAB-JUX-001]` | 21.0 | X02 (`E5007`) |
| `[ELAB-CORRECT-001]` | 21.0 | — |
| `[ELAB-DESUGAR-001]` | 21.2 | — |
| `[ELAB-MEAS-001]` | 21.2 | — |
| `[ELAB-ALT-001]` | 21.2 | — |
| `[ELAB-TERM-001]` | 21.2 | — |
| `[ELAB-TERM-002]` | 21.2 | — |
| `[ELAB-CONV-001]` | 21.2 | — |
| `[PROOF-EQ-001]` | 22.2 | — |
| `[PROOF-EQ-002]` | 22.2 | — |
| `[PROOF-EQ-003]` | 22.2 | — |
| `[PROOF-EQ-004]` | 22.2 | — |
| `[PROOF-KERN-001]` | 23.1 | — |
| `[PROOF-KERN-002]` | 23.1 | — |
| `[PROOF-KERN-003]` | 23.1 | — |
| `[PROOF-KERN-004]` | 23.1 | — |
| `[PROOF-AX-001]` | 23.2 | — |
| `[PROOF-ERASE-001]` | 23.2 | — |
| `[PROOF-SCOPE-001]` | 23.2 | — |
| `[KERN-UNIV-001]` | 24.2 | — |
| `[KERN-CUM-001]` | 24.2 | — |
| `[KERN-SUB-001]` | 24.3 | — |
| `[KERN-SUB-002]` | 24.3 | — |
| `[KERN-IND-001]` | 24.6 | — |
| `[KERN-IND-002]` | 24.6 | — |
| `[KERN-POS-001]` | 24.6 | — |
| `[KERN-ELIM-001]` | 24.6 | — |
| `[KERN-ELIM-002]` | 24.6 | — |
| `[KERN-IND-003]` | 24.6 | — |
| `[KERN-NEST-001]` | 24.6 | X24 (`E6001`) |
| `[KERN-NEST-002]` | 24.6 | X24 (`E6001`) |
| `[KERN-NEST-003]` | 24.6 | X24 (`E6001`) |
| `[KERN-NEST-004]` | 24.6 | X24 (`E6001`) |
| `[KERN-NEST-005]` | 24.6 | X24 (`E6001`) |
| `[KERN-EQ-001]` | 24.7 | — |
| `[KERN-QUOTE-002]` | 24.8 | X23 (`E6003`) |
| `[KERN-QUOTE-001]` | 24.8 | — |
| `[KERN-EXCL-001]` | 24.9 | — |
| `[KERN-EXCL-002]` | 24.9 | X25 (`E4020`) |
| `[TRAN-WHEN-001]` | 24.10 | X25 (`E4020`) |
| `[TRAN-WHEN-002]` | 24.10 | X25 (`E4020`) |
| `[TRAN-REC-001]` | 24.10 | X26 (`E6002`) |
| `[TRAN-REC-002]` | 24.10 | X26 (`E6002`) |
| `[TRAN-REC-003]` | 24.10 | X26 (`E6002`) |
| `[TRAN-REC-004]` | 24.10 | X26 (`E6002`) |
| `[IND-VAR-001]` | 25.2 | X18 (`E4002`) |
| `[IND-VAR-002]` | 25.2 | X18 (`E4002`) |
| `[IND-VAR-003]` | 25.2 | X18 (`E4002`) |
| `[IND-VAR-004]` | 25.2 | X18 (`E4002`) |
| `[IND-VAR-005]` | 25.2 | — |
| `[IND-VAR-006]` | 25.2 | X18 (`E4002`) |
| `[IND-VAR-007]` | 25.2 | — |
| `[PROOF-POS-001]` | 25.3 | — |
| `[PROOF-POS-002]` | 25.3 | — |
| `[PROOF-POS-003]` | 25.3 | — |
| `[TERM-SEP-001]` | 26.1 | — |
| `[TERM-SEP-002]` | 26.1 | — |
| `[TERM-PROF-001]` | 26.1 | — |
| `[TERM-CHK-001]` | 26.2 | — |
| `[TERM-CHK-002]` | 26.2 | — |
| `[TERM-CHK-003]` | 26.2 | — |
| `[TERM-EXN-001]` | 26.2 | — |
| `[SYM-QUOT-001]` | 27.1 | X31 (`E4045`) |
| `[SYM-SPLICE-001]` | 27.1 | X31 (`E4045`) |
| `[SYM-REWR-001]` | 27.1 | — |
| `[CTFE-001]` | 28.0 | — |
| `[CTFE-002]` | 28.0 | — |
| `[OPSEM-SEQ-001]` | 29.2 | — |
| `[OPSEM-ABR-001]` | 29.2 | — |
| `[OPSEM-SOUND-001]` | 29.6 | — |
| `[EFF-TYPE-001]` | 30.1 | X17 (`E7001`) |
| `[EFF-SUB-001]` | 30.1 | X17 (`E7001`) |
| `[EFF-INF-001]` | 30.1 | X17 (`E7001`) |
| `[EFF-OVL-001]` | 30.1 | — |
| `[EFF-CORE-001]` | 30.1 | — |
| `[EFF-PURE-001]` | 30.2 | — |
| `[EFF-PURE-002]` | 30.2 | — |
| `[EFF-ALIAS-001]` | 30.2 | — |
| `[RUN-MEM-001]` | 31.1 | — |
| `[RUN-MEM-002]` | 31.1 | — |
| `[RUN-MEM-003]` | 31.1 | — |
| `[RUN-EXN-001]` | 31.2 | — |
| `[RUN-EXN-002]` | 31.2 | — |
| `[RUN-LAZY-001]` | 31.3 | — |
| `[RUN-LAZY-002]` | 31.3 | — |
| `[RUN-LAZY-003]` | 31.3 | — |
| `[CONC-TASK-001]` | 32.1 | X27 (`E4030`) |
| `[CONC-TASK-002]` | 32.1 | — |
| `[CONC-TASK-003]` | 32.1 | X27 (`E4030`) |
| `[CONC-EXN-001]` | 32.1 | — |
| `[CONC-EXN-002]` | 32.1 | — |
| `[CONC-EXN-003]` | 32.1 | X27 (`E4030`) |
| `[CONC-CAN-001]` | 32.1 | X27 (`E4030`) |
| `[CONC-CAN-002]` | 32.1 | — |
| `[CONC-SCHED-001]` | 32.1 | — |
| `[CONC-SYNC-001]` | 32.2 | X28 (`E4030`) |
| `[CONC-SYNC-002]` | 32.2 | X28 (`E4030`) |
| `[CONC-SYNC-003]` | 32.2 | X28 (`E4030`) |
| `[CONC-SHARE-001]` | 32.2 | X28 (`E4030`) |
| `[CONC-HB-001]` | 32.3 | X28 (`E4030`) |
| `[CONC-HB-002]` | 32.3 | X28 (`E4030`) |
| `[NUM-INT-001]` | 33.1 | — |
| `[NUM-INT-002]` | 33.1 | — |
| `[NUM-FLT-001]` | 33.1 | — |
| `[NUM-FLT-002]` | 33.1 | — |
| `[NUM-REAL-001]` | 33.1 | — |
| `[NUM-TEN-001]` | 33.2 | — |
| `[NUM-TEN-002]` | 33.2 | — |
| `[NUM-PAR-001]` | 33.2 | — |
| `[INTF-AST-001]` | 34.2 | — |
| `[INTF-AST-002]` | 34.2 | — |
| `[INTF-AST-003]` | 34.2 | — |
| `[INTF-AST-005]` | 34.2 | — |
| `[INTF-AST-004]` | 34.2 | — |
| `[PAT-CTOR-001]` | 34.2 | — |
| `[PAT-RANGE-001]` | 34.2 | X29 (`E4030`) |
| `[PAT-RANGE-002]` | 34.2 | X29 (`E4030`) |
| `[PAT-EXPR-001]` | 34.2 | — |
| `[PAT-MULTI-001]` | 34.2 | — |
| `[INTF-FFI-001]` | 34.3 | — |
| `[CONF-STATUS-001]` | 36.2 | — |
| `[CONF-VER-001]` | 36.2 | — |
| `[CONF-REL-001]` | 36.2 | — |
