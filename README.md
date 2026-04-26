# react-hookbuilder

A tiny, fully type-safe render-prop wrapper that invokes a React hook on render and exposes its result to children.

```tsx
import { HookBuilder } from "react-hookbuilder";

<HookBuilder hook={useCurrentTime}>
  {(currentTime) => <p>The current time is {currentTime}</p>}
</HookBuilder>;
```

## Why

You sometimes want to call a hook **only** when a particular subtree renders, scope its result locally to avoid re-rendering an entire parent, or call a hook _per item_ in a list — none of which is possible if the hook is invoked at the parent level. `HookBuilder` lets you pass a hook _reference_ (not its invocation) and runs it inside its own component, where the rules of hooks are honoured.

## Features

- Pass any hook by reference — `HookBuilder` calls it for you on render.
- Argument types are inferred from the hook's signature; `args` is **required** only when the hook actually requires arguments.
- Children render-prop is typed to the hook's `ReturnType`.
- Zero runtime dependencies. ESM + CJS + `.d.ts`.

## Install

```sh
npm install react-hookbuilder
```

## Usage

```tsx
function useDoubled(n: number): number {
  return n * 2;
}

<HookBuilder hook={useDoubled} args={[21]}>
  {(value) => <p>{value}</p>}
</HookBuilder>;
```

Hooks that return objects mixing values and methods work the same way — destructure them in `children` and the methods keep their full type signatures:

```tsx
import { useState } from "react";

function useDisclosure(initialOpen: boolean) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };
}

<HookBuilder hook={useDisclosure} args={[false]}>
  {({ isOpen, open, close }) => (
    <button onClick={isOpen ? close : open}>{isOpen ? "Close" : "Open"}</button>
  )}
</HookBuilder>;
```

## Type-system caveats

Two TypeScript limitations affect how some hooks must be passed to `HookBuilder`. Both have a one-line workaround.

### 1. Overloaded hooks

`Parameters<H>` and `ReturnType<H>` see only the **last declared overload** of a function — earlier overloads are invisible. `useState` is the canonical example: its last overload is the no-arg variant, so passing it directly widens the children payload to `unknown`.

```tsx
// ❌ Direct — children receives [unknown, Dispatch<SetStateAction<unknown>>]
<HookBuilder hook={useState}>{...}</HookBuilder>

// ✅ Wrapper — pin the instantiation in a regular hook
const useCounter = () => useState<number>(0);

<HookBuilder hook={useCounter}>
  {([count, setCount]) => (
    <button onClick={() => setCount(count + 1)}>{count}</button>
  )}
</HookBuilder>
```

If you can't add a wrapper, cast the prop instead: `hook={useState as (init: number) => [number, Dispatch<SetStateAction<number>>]}`.

### 2. Generic hooks (e.g. TanStack Query)

`HookBuilder` does not forward type parameters, so a generic hook passed directly resolves `T` to its default (often `unknown`). Wrap the hook at the desired instantiation:

```tsx
// ❌ Direct — query.data is typed as unknown
<HookBuilder hook={useQuery} args={[{ queryKey: ["user"], queryFn: fetchUser }]}>
  {(query) => ...}
</HookBuilder>

// ✅ Wrapper — pin TData in a regular hook
const useUserQuery = () => useQuery<User>({ queryKey: ["user"], queryFn: fetchUser });

<HookBuilder hook={useUserQuery}>
  {(query) => query.isLoading ? <Spinner /> : <p>{query.data?.name}</p>}
</HookBuilder>
```

The wrapper is generally preferable to a cast — it gives the hook a clear name at the consumer's call site and makes it reusable.

## Develop

```sh
npm install
npm test
npm run example   # runs the playground app under example/
```

## Publish

`prepublishOnly` runs `npm run publish:check` (which is `npm run verify` plus a tarball check). The tarball check asserts the `.tgz` contains exactly `dist/`, `README.md`, `LICENSE`, and `package.json`, and that the unpacked size is under 50 KB. A regression to the `files` field, an accidentally-committed build artefact, or a stray internal file in the tarball will fail the publish locally before it can ship.

To preview what would be published:

```sh
npm pack --dry-run
```

## License

MIT
