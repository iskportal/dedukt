# 116. Testing DeduKt Programs

- Run all 36 TypeScript reference & differential suites: `npm run check`.
- Run zero-Node self-hosted native bootstrap & native test suite: `make bootstrap && make test-native`.
- Verify proofs explicitly with `dkc check --proof <file.dk>` or `npm run dedukt -- check --proof <file.dk>`.
