# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `HookBuilder<H>` component with type-inferred `args` and `children` props.
- Conditional `args` typing: required only when the hook has required parameters.
- Compile-time regression tests covering nine scenarios: no-arg / required-arg /
  all-optional-arg hooks, exact `children` payload type, tuple positional
  preservation, the overloaded-hook caveat, real `useState` overload via a
  wrapper, generic-hook wrapper pattern, and object-shape hooks with mixed
  values + methods (including method invocation inside `children`).
- README "Type-system caveats" section documenting the overload and generic
  wrapper workarounds with `useState<number>` and `useQuery<TData>` examples.
- Async integration test using a synthetic `useAsyncResource<T>` fixture.
- Subtree-isolation stability test proving hook state survives parent
  re-renders, sibling subtrees stay isolated, and `args` array identity is
  not what gates remount.
- `example/` Vite playground with three sections: no-arg `useCurrentTime`,
  arg-bearing `useDoubled`, and a TanStack Query section using a wrapped
  `useTodoQuery` against jsonplaceholder.
- ESLint flat config with `eslint-plugin-react-hooks`; HookBuilder-aware
  fixtures in `src/__lint__/` plus a fixtures runner that confirms the
  `rules-of-hooks` violation is actually flagged.
- Prettier config with `eslint-config-prettier` to keep lint and format
  rules in sync.
- GitHub Actions CI matrix on Node 20.x and 22.x running typecheck, lint,
  fixtures, format check, tests, build, dist verification, and example
  build. `ci:local` script reproduces the same pipeline locally.
- Build-output gates: `verify-dist` (asserts `dist/index.{js,cjs,d.ts}`
  ship and re-export the public symbols), `check-package-meta`
  (asserts the npm publish fields are populated), `check-ci-yaml`
  (asserts the workflow's matrix and step shape).

## [0.1.0] — TBD

Initial public release.
