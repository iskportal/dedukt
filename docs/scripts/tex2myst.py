#!/usr/bin/env python3
"""
tex2myst.py — Deterministic converter from DeduKt LaTeX Specification
(spec/dedukt-spec-v0.9-rev3.6.tex) to Sphinx MyST Markdown files under docs/spec/.

Single Source of Truth:
- Preserves all 7 Parts, 36 Chapters, and Appendices A-F.
- Extracts normative rule identifiers ([LEX-IDENT-002], [TYPE-LIT-002], etc.)
  and registers explicit Sphinx cross-reference targets `(dk-rule-<id>)=`.
- Converts lstlisting blocks to fenced ```dedukt / ```antlr blocks.
- Preserves LaTeX math environments (display/inline) for MathJax 3.
- Converts tabular/tabularx/longtable environments into clean Markdown tables.
"""

from __future__ import annotations

import re
import shutil
import sys
from pathlib import Path


def slugify(text: str) -> str:
    clean = re.sub(r"\\[a-zA-Z]+\{([^}]*)\}", r"\1", text)
    clean = re.sub(r"[^a-zA-Z0-9]+", "-", clean).strip("-").lower()
    return clean or "section"


def clean_inline_tex(s: str) -> str:
    # Unescape common LaTeX escapes
    s = s.replace(r"\_", "_").replace(r"\%", "%").replace(r"\&", "&").replace(r"\#", "#")
    s = s.replace(r"\textasciicircum{}", "^").replace(r"\textasciicircum", "^")
    s = s.replace(r"\textbackslash{}", "\\").replace(r"\textbackslash", "\\")
    s = s.replace(r"\allowbreak{}", "").replace(r"\allowbreak", "")
    s = s.replace("~", " ")
    s = s.replace("---", "—").replace("--", "–")
    s = s.replace("``", '"').replace("''", '"')
    s = re.sub(r"\\noindent\s*", "", s)
    s = re.sub(r"\\normalfont\s*", "", s)
    s = re.sub(r"\\footnotesize\s*", "", s)

    # \texttt{...} -> `...`
    def repl_tt(m: re.Match) -> str:
        inner = m.group(1)
        return f"`{inner}`"

    for _ in range(3):
        s = re.sub(r"\\texttt\{([^{}]*)\}", repl_tt, s)
        s = re.sub(r"\\textbf\{([^{}]*)\}", r"**\1**", s)
        s = re.sub(r"\\emph\{([^{}]*)\}", r"*\1*", s)
        s = re.sub(r"\\textit\{([^{}]*)\}", r"*\1*", s)
        s = re.sub(r"\\textsc\{([^{}]*)\}", r"\1", s)
        s = re.sub(r"\\ref\{([^}]*)\}", r"`§\1`", s)
        s = re.sub(r"\\label\{[^}]*\}", "", s)

    # Strip leftover simple formatting commands
    s = re.sub(r"\\(?:par|smallskip|medskip|bigskip|quad|qquad)\b", " ", s)
    return s


def convert_table(body: str) -> str:
    # Remove column spec & booktabs commands
    body = re.sub(r"\\caption\{([^}]*)\}", "", body)
    body = re.sub(r"\\label\{[^}]*\}", "", body)
    body = re.sub(r"\\centering\b", "", body)
    body = re.sub(r"\\(?:toprule|midrule|bottomrule|hline|endhead|endfirsthead|endfoot|endlastfoot)\b", "", body)
    # Strip \begin{tabular*}{...} or \begin{tabularx}{\textwidth}{...} or \begin{longtable}{...}
    body = re.sub(r"\\begin\{(?:tabularx?|longtable)\}(?:\[[^\]]*\])?(?:\{[^}]*\})*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}", "", body)
    body = re.sub(r"\\end\{(?:tabularx?|longtable)\}", "", body)

    raw_rows = re.split(r"\\\\(?:\[[^\]]*\])?", body)
    rows: list[list[str]] = []
    for raw in raw_rows:
        line = " ".join(raw.strip().splitlines()).strip()
        if not line or line.startswith("%"):
            continue
        # Split on unescaped &
        cells = [clean_inline_tex(c.strip()).replace("|", "\\|") for c in re.split(r"(?<!\\)&", line)]
        if any(cells):
            rows.append(cells)

    if not rows:
        return ""

    ncols = max(len(r) for r in rows)
    norm_rows = [r + [""] * (ncols - len(r)) for r in rows]
    out = []
    out.append("| " + " | ".join(norm_rows[0]) + " |")
    out.append("| " + " | ".join(["---"] * ncols) + " |")
    for r in norm_rows[1:]:
        out.append("| " + " | ".join(r) + " |")
    return "\n".join(out) + "\n"


def convert_body(tex: str, seen_rules: set[str]) -> str:
    # Strip LaTeX comments (lines starting with %)
    lines = [ln for ln in tex.splitlines() if not ln.lstrip().startswith("%")]
    text = "\n".join(lines)

    # Protect lstlisting blocks first
    code_blocks: list[str] = []

    def repl_listing(m: re.Match) -> str:
        opts = m.group(1) or ""
        code = m.group(2).strip("\n")
        lang = "dedukt"
        if "antlr" in opts.lower() or "g4" in opts.lower():
            lang = "antlr"
        elif "ebnf" in opts.lower():
            lang = "text"
        idx = len(code_blocks)
        code_blocks.append(f"\n```{lang}\n{code}\n```\n")
        return f"\n@@CODEBLOCK_{idx}@@\n"

    text = re.sub(
        r"\\begin\{lstlisting\}(?:\[([^\]]*)\])?(.*?)\\end\{lstlisting\}",
        repl_listing,
        text,
        flags=re.DOTALL,
    )

    # Protect display math blocks (\[...\], equation, align, gather)
    math_blocks: list[str] = []

    def repl_math(m: re.Match) -> str:
        inner = m.group(1).strip()
        idx = len(math_blocks)
        math_blocks.append(f"\n$$\n{inner}\n$$\n")
        return f"\n@@MATHBLOCK_{idx}@@\n"

    text = re.sub(r"\\\[(.*?)\\\]", repl_math, text, flags=re.DOTALL)
    for env in ("equation", "equation*", "align", "align*", "gather", "gather*"):
        text = re.sub(
            rf"\\begin\{{{re.escape(env)}\}}(.*?)\\end\{{{re.escape(env)}\}}",
            lambda m: repl_math(m),
            text,
            flags=re.DOTALL,
        )

    # Convert tables
    table_blocks: list[str] = []

    def repl_table(m: re.Match) -> str:
        md = convert_table(m.group(0))
        idx = len(table_blocks)
        table_blocks.append("\n" + md + "\n")
        return f"\n@@TABLEBLOCK_{idx}@@\n"

    text = re.sub(r"\\begin\{table\}(?:\[[^\]]*\])?.*?\\end\{table\}", repl_table, text, flags=re.DOTALL)
    text = re.sub(r"\\begin\{longtable\}.*?\\end\{longtable\}", repl_table, text, flags=re.DOTALL)
    text = re.sub(r"\\begin\{tabularx?\}.*?\\end\{tabularx?\}", repl_table, text, flags=re.DOTALL)

    # Unwrap center/quote/minipage wrappers
    text = re.sub(r"\\(?:begin|end)\{(?:center|quote|flushleft)\}", "", text)

    # Sections and subsections
    text = re.sub(
        r"\\section\*?\{([^}]*)\}",
        lambda m: f"\n## {clean_inline_tex(m.group(1))}\n",
        text,
    )
    text = re.sub(
        r"\\subsection\*?\{([^}]*)\}",
        lambda m: f"\n### {clean_inline_tex(m.group(1))}\n",
        text,
    )
    text = re.sub(
        r"\\subsubsection\*?\{([^}]*)\}",
        lambda m: f"\n#### {clean_inline_tex(m.group(1))}\n",
        text,
    )

    # Lists
    text = re.sub(r"\\begin\{(?:itemize|enumerate|description)\}(?:\[[^\]]*\])?", "\n", text)
    text = re.sub(r"\\end\{(?:itemize|enumerate|description)\}", "\n", text)
    text = re.sub(r"^\s*\\item(?:\[([^\]]*)\])?\s*", lambda m: f"- **{clean_inline_tex(m.group(1))}**: " if m.group(1) else "- ", text, flags=re.MULTILINE)

    # Inline formatting
    text = clean_inline_tex(text)

    # Register Sphinx anchors for normative rule definitions like `[LEX-IDENT-002]`
    out_lines: list[str] = []
    rule_pat = re.compile(r"`\[([A-Z][A-Z0-9]+-[A-Z0-9-]+)\]`")
    for ln in text.splitlines():
        m = rule_pat.search(ln)
        if m and (ln.lstrip().startswith("- ") or ln.lstrip().startswith("`[")):
            rid = m.group(1)
            if rid not in seen_rules:
                seen_rules.add(rid)
                out_lines.append("")
                out_lines.append(f"(dk-rule-{rid.lower()})=")
        out_lines.append(ln)
    text = "\n".join(out_lines)

    # Restore protected blocks
    for i, blk in enumerate(table_blocks):
        text = text.replace(f"@@TABLEBLOCK_{i}@@", blk)
    for i, blk in enumerate(math_blocks):
        text = text.replace(f"@@MATHBLOCK_{i}@@", blk)
    for i, blk in enumerate(code_blocks):
        text = text.replace(f"@@CODEBLOCK_{i}@@", blk)

    # Collapse excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n"


def convert_spec(tex_path: Path, pdf_path: Path | None, out_dir: Path, static_spec_dir: Path) -> None:
    raw = tex_path.read_text(encoding="utf-8")
    doc_start = raw.find(r"\begin{document}")
    doc_end = raw.find(r"\end{document}")
    body = raw[doc_start + len(r"\begin{document}") : doc_end] if doc_start != -1 else raw

    # Copy official PDF into _static/spec/
    if pdf_path and pdf_path.exists():
        static_spec_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(pdf_path, static_spec_dir / pdf_path.name)

    out_dir.mkdir(parents=True, exist_ok=True)

    # Split into parts / chapters / appendices
    token_re = re.compile(r"(\\part\{[^}]*\}|\\appendix\b|\\chapter\{[^}]*\})")
    tokens = list(token_re.finditer(body))

    current_part = "Front Matter"
    in_appendix = False
    chap_num = 0
    app_idx = 0
    seen_rules: set[str] = set()
    generated_files: list[tuple[str, str, str]] = [] # (part, filename, title)

    for i, tok in enumerate(tokens):
        cmd = tok.group(0)
        start = tok.end()
        end = tokens[i + 1].start() if i + 1 < len(tokens) else len(body)
        chunk = body[start:end]

        if cmd.startswith(r"\part{"):
            current_part = clean_inline_tex(cmd[6:-1])
            continue
        if cmd.startswith(r"\appendix"):
            in_appendix = True
            current_part = "Appendices"
            continue
        if cmd.startswith(r"\chapter{"):
            title_raw = cmd[9:-1]
            title = clean_inline_tex(title_raw)
            if in_appendix:
                letter = chr(ord("A") + app_idx)
                app_idx += 1
                fname = f"appendix-{letter.lower()}-{slugify(title)[:40]}.md"
                heading = f"Appendix {letter}: {title}"
            else:
                chap_num += 1
                fname = f"ch{chap_num:02d}-{slugify(title)[:40]}.md"
                heading = f"Chapter {chap_num}: {title}"

            md_body = convert_body(chunk, seen_rules)
            content = (
                f"# {heading}\n\n"
                f"```{{dk-status}} normative\n"
                f":spec: v0.9 Draft rev 3.6\n"
                f"Part: {current_part}\n"
                f"```\n\n"
                f"{md_body}"
            )
            (out_dir / fname).write_text(content, encoding="utf-8")
            generated_files.append((current_part, fname, heading))

    # Write docs/spec/index.md with grouped toctrees
    parts_order: list[str] = []
    by_part: dict[str, list[tuple[str, str]]] = {}
    for part, fname, heading in generated_files:
        if part not in by_part:
            parts_order.append(part)
            by_part[part] = []
        by_part[part].append((fname, heading))

    index_lines = [
        "# Language Specification",
        "",
        "```{dk-status} normative",
        ":spec: Version 0.9 Draft, Revision 3.6 (25 December 2026)",
        "This section is generated directly from the authoritative LaTeX specification (`spec/dedukt-spec-v0.9-rev3.6.tex`). "
        "Normative rule identifiers (`[RULE-ID]`) are anchored for cross-referencing across tutorials and reference pages.",
        "```",
        "",
        "- **Download Official PDF:** [DeduKt Language Specification v0.9 Draft rev 3.6 (147 pages)](../_static/spec/dedukt-spec-v0.9-rev3.6.pdf)",
        "- **Conformance Profiles:** {dk-profile}`Core` ⊂ {dk-profile}`Notation` ⊂ {dk-profile}`Proof`",
        f"- **Indexed Normative Chapters & Appendices:** {len(generated_files)} documents, {len(seen_rules)} anchored rule definitions.",
        "",
    ]

    for part in parts_order:
        index_lines.append(f"## {part}")
        index_lines.append("")
        index_lines.append("```{toctree}")
        index_lines.append(":maxdepth: 1")
        index_lines.append("")
        for fname, _ in by_part[part]:
            index_lines.append(fname.removesuffix(".md"))
        index_lines.append("```")
        index_lines.append("")

    (out_dir / "index.md").write_text("\n".join(index_lines), encoding="utf-8")
    print(f"Converted {len(generated_files)} spec chapters/appendices and anchored {len(seen_rules)} normative rules.")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: tex2myst.py <spec.tex> <out_spec_dir> [spec.pdf] [static_spec_dir]")
        sys.exit(1)
    tex_p = Path(sys.argv[1])
    out_p = Path(sys.argv[2])
    pdf_p = Path(sys.argv[3]) if len(sys.argv) > 3 else None
    static_p = Path(sys.argv[4]) if len(sys.argv) > 4 else out_p.parent / "_static" / "spec"
    convert_spec(tex_p, pdf_p, out_p, static_p)
