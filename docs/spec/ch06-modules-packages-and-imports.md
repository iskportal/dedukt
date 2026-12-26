# Chapter 6: Modules, Packages, and Imports

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Programs, Declarations, and Modules
```

(dk-rule-mod-proj-001)=
- `[MOD-PROJ-001]` A project is a directory tree. There is no build system, and no manifest is required or consulted to define, check or run a project.

## Project Root and Lookup

(dk-rule-mod-root-001)=
- `[MOD-ROOT-001]` The project root is the nearest ancestor directory of the invoked file that contains `root.dk`. Without one, it is the directory of the invoked file.

(dk-rule-mod-root-002)=
- `[MOD-ROOT-002]` All `.dk` files under the root, outside `.dedukt/`, belong to the project.

(dk-rule-mod-look-001)=
- `[MOD-LOOK-001]` A package is searched for in this order: the local libraries `.dedukt/libs` under the root; the global libraries `dedukt/libs` in the installation (location implementation-defined); the project tree. The first location that provides the package wins, and an implementation SHOULD warn when a later location also provides it (`W3002`).

(dk-rule-mod-look-002)=
- `[MOD-LOOK-002]` `dedukt.core` is reserved and MUST NOT be provided by a library or project.

## Package Declarations

(dk-rule-mod-pkg-001)=
- `[MOD-PKG-001]` A file MAY declare at most one package, as the first statement of its first context: `package a.b;`. Otherwise it belongs to the default package.

(dk-rule-mod-pkg-002)=
- `[MOD-PKG-002]` Files declaring the same package share one scope. Duplicate non-overloadable public names are an error (`E3001`).

(dk-rule-mod-pkg-003)=
- `[MOD-PKG-003]` A package name is taken from the declaration, not from the file path.

## `using
 and Imports`

(dk-rule-mod-use-001)=
- `[MOD-USE-001]` `using e;` brings the public members of the package or context `e` into the current scope.

(dk-rule-mod-use-002)=
- `[MOD-USE-002]` `using` in one file's unnamed context affects only that file. Inside a named context it re-exports unless written `local using`.

(dk-rule-mod-use-003)=
- `[MOD-USE-003]` A declared name shadows an imported one. An unqualified reference to a name imported from two sources is ambiguous (`E3004`).

(dk-rule-mod-cyc-001)=
- `[MOD-CYC-001]` Packages MAY refer to each other. A cycle among value initializers is an error (`E3002`).

(dk-rule-mod-cyc-002)=
- `[MOD-CYC-002]` Dependencies between libraries MUST be acyclic (`E3005`).
