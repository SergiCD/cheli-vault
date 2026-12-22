# Contributing

How code gets into `main`. Read it once before your first pull request.

## Setup

Node 22 or newer.

```bash
npm install
npm run dev     # http://localhost:5173
npm run check   # types, lint, formatting and tests: what CI runs
```

## How work flows

1. **Branch from `main`**, named by intent: `feat/rolling-counter`,
   `fix/search-empty-state`, `docs/registry`, `chore/ci`.
2. **Commit in small steps** using
   [Conventional Commits](https://www.conventionalcommits.org): `feat`, `fix`,
   `refactor`, `docs`, `test`, `style`, `chore`, with an optional scope
   (`feat(registry): …`).
3. **Open a small pull request** with the template filled in: one feature or
   fix, around **400 changed lines at most**, not counting the lockfile or
   generated files. Adding one component to the library is one pull request.
4. **CI must pass** before merging. A review from @yolanda-moreno is requested
   automatically; it is welcome but never required. `main` is protected:
   nobody pushes to it directly.
5. **Merge with a merge commit** and delete the branch.

## Project layout

| Folder       | What lives there                                                                             |
| ------------ | -------------------------------------------------------------------------------------------- |
| `src/routes` | One file per page. The router builds `src/routeTree.gen.ts` from them; never edit that file. |
| `src/`       | The site itself: layout, search, the detail page.                                            |
| `registry/`  | The library: one folder per component, with its code and its `meta.ts`.                      |

Each component is also published at `/r/<slug>.json`, the file the install
command downloads. The build makes it from the folder (`registry/install.ts`),
so there is nothing to write or update by hand.

Imports use `@/…` for `src/` and `@registry/…` for the library.

## Components from other authors

A component adapted from someone else's work keeps its original licence, and its `meta.ts` names the author,
the source and the licence. Paid or unclear-licence components are not added.
