# DeduKt for JupyterLab (CodeMirror 6)

CodeMirror 6 `StreamParser` syntax highlighter for `.dk` notebooks and cells, compatible with the core Jupyter kernel `language_info`:

- **MIME type:** `text/x-dedukt`
- **File extension:** `.dk`
- **Mode:** `dedukt`

## Usage in JupyterLab / CodeMirror 6
```ts
import { StreamLanguage } from '@codemirror/language';
import { deduktStreamParser, deduktLanguageInfo } from './dedukt_codemirror.ts';

export const deduktLanguage = StreamLanguage.define(deduktStreamParser);
```
