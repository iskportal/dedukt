# 117. Language Conformance (`X01–X32`)

`tests/conformance/` contains 32 paired positive (`Xnn-ok.dk`) and negative (`Xnn-E<code >.dk`) conformance tests (64 files) enforcing normative rules from Specification Appendix C across `Core`, `Notation`, and `Proof`. Known v0.9.6 deviations: `for`/`break`/`continue`/`enum`/`lazy`/`local` blocks raise `UnsupportedNodeError` in the TS `CoreLowerer`, while `dedukt pkg` (`E8001–E8007`) and `dedukt build` (HPC/GPU) are implemented ahead of formal specification.
