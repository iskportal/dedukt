"""Sphinx configuration for the official DeduKt documentation."""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "_ext"))

project = "DeduKt"
author = "Independent Society of Knowledge (ISK)"
copyright = "2026, Independent Society of Knowledge (ISK)"
version = "0.9"
release = "0.9.6"

extensions = [
    "myst_parser",
    "sphinx.ext.mathjax",
    "sphinx_copybutton",
    "dedukt_lexer",
    "dedukt_domain",
]

myst_enable_extensions = [
    "colon_fence",
    "deflist",
    "dollarmath",
    "amsmath",
    "tasklist",
    "attrs_inline",
]
myst_heading_anchors = 3

source_suffix = {
    ".md": "markdown",
    ".rst": "restructuredtext",
}
master_doc = "index"
exclude_patterns = ["_build", "Thumbs.db", ".DS_Store"]

# Custom NuKleus theme
html_theme = "nukleus"
html_theme_path = [str(ROOT / "_themes")]
html_static_path = ["_static"]
html_title = f"DeduKt {release} Documentation"
html_copy_source = False
html_show_sourcelink = False

html_theme_options = {
    "website_url": "https://dedukt-lang.org",
    "repo_url": "https://github.com/independent-society-of-knowledge/dedukt",
    "spec_version": "v0.9 Draft rev 3.6",
    "release_version": release,
}

# MathJax 3 configuration aligned with Spec v0.9 rev 3.6
mathjax3_config = {
    "tex": {
        "inlineMath": [["$", "$"], ["\\(", "\\)"]],
        "displayMath": [["$$", "$$"], ["\\[", "\\]"]],
        "macros": {
            "Prop": r"\mathsf{Prop}",
            "Type": r"\mathsf{Type}",
            "Core": r"\mathsf{Core}",
            "Notation": r"\mathsf{Notation}",
            "Proof": r"\mathsf{Proof}",
        },
    }
}

# Copybutton strips shell prompts cleanly
copybutton_prompt_text = r"\$ "
copybutton_prompt_is_regexp = True

# Suppress non-blocking footnote/ref warnings from auto-converted LaTeX appendices
suppress_warnings = ["myst.xref_missing", "myst.header", "ref.ref"]
