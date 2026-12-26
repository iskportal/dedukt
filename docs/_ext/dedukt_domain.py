"""
Custom Sphinx extension for DeduKt documentation:
- :dk-rule:`RULE-ID` -> cross-reference to a normative specification rule [RULE-ID]
- :dk-diag:`E4011` -> cross-reference to a diagnostic code in Conformance -> Diagnostic Reference
- :dk-profile:`Core` -> styled profile badge (Core, Notation, Proof)
- .. dk-status:: -> NuKleus-styled dual-axis status banner tracking Spec & Implementation independently
"""

from docutils import nodes
from docutils.parsers.rst import Directive, directives
from sphinx.addnodes import pending_xref
from sphinx.util.docutils import SphinxRole


STATUS_META = {
    "normative": ("NORMATIVE", "status-normative"),
    "implemented": ("IMPLEMENTED", "status-implemented"),
    "implemented-ts": ("IMPLEMENTED (TS)", "status-implemented-ts"),
    "partial": ("PARTIALLY IMPLEMENTED", "status-implemented-ts"),
    "experimental": ("EXPERIMENTAL", "status-experimental"),
    "specified-unimplemented": ("SPECIFIED · UNIMPLEMENTED", "status-unimplemented"),
    "planned": ("PLANNED", "status-planned"),
    "unverified": ("UNVERIFIED", "status-experimental"),
}


class DkRuleRole(SphinxRole):
    def run(self):
        rule_id = self.text.strip().strip("[]")
        target_id = f"dk-rule-{rule_id.lower()}"
        pxref = pending_xref(
            "",
            refdomain="std",
            reftype="ref",
            reftarget=target_id,
            refexplicit=True,
            refwarn=False,
        )
        pxref += nodes.literal(f"[{rule_id}]", f"[{rule_id}]", classes=["dk-rule-code"])
        return [pxref], []


class DkDiagRole(SphinxRole):
    def run(self):
        diag_id = self.text.strip()
        target_id = f"dk-diag-{diag_id.lower()}"
        pxref = pending_xref(
            "",
            refdomain="std",
            reftype="ref",
            reftarget=target_id,
            refexplicit=True,
            refwarn=False,
        )
        pxref += nodes.literal(diag_id, diag_id, classes=["dk-diag-code"])
        return [pxref], []


class DkProfileRole(SphinxRole):
    def run(self):
        profile = self.text.strip()
        cls = f"dk-profile-badge dk-profile--{profile.lower()}"
        return [nodes.inline(profile, profile, classes=cls.split())], []


class DkStatusDirective(Directive):
    """
    Dual-axis feature status banner tracking Specification and Implementation independently.

    Usage:
        .. dk-status:: implemented
           :profile: Core
           :spec-status: Normative (v0.9 rev 3.6)
           :impl-status: Implemented (TS + Native dkc)
           :spec: Chapters 8, 25

           Optional note.
    """

    required_arguments = 1
    optional_arguments = 0
    has_content = True
    option_spec = {
        "profile": directives.unchanged,
        "spec": directives.unchanged,
        "spec-status": directives.unchanged,
        "impl-status": directives.unchanged,
    }

    def run(self):
        key = self.arguments[0].strip().lower()
        label, css_class = STATUS_META.get(key, (key.upper(), "status-neutral"))

        container = nodes.container(classes=["dk-status-banner", css_class])
        header = nodes.container(classes=["dk-status-banner__head"])
        header += nodes.inline(label, label, classes=["dk-status-badge"])

        for opt, prefix in (
            ("profile", "PROFILE"),
            ("spec-status", "SPEC"),
            ("impl-status", "IMPL"),
            ("spec", "REF"),
        ):
            if opt in self.options:
                val = self.options[opt].strip()
                header += nodes.inline(
                    f"{prefix}: {val}",
                    f"{prefix}: {val}",
                    classes=["dk-status-meta"],
                )

        container += header

        if self.content:
            body = nodes.container(classes=["dk-status-banner__body"])
            self.state.nested_parse(self.content, self.content_offset, body)
            container += body

        return [container]


def setup(app):
    app.add_role("dk-rule", DkRuleRole())
    app.add_role("dk-diag", DkDiagRole())
    app.add_role("dk-profile", DkProfileRole())
    app.add_directive("dk-status", DkStatusDirective)
    return {
        "version": "0.9.6",
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
