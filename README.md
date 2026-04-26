# react-hookbuilder

A tiny, fully type-safe render-prop wrapper that invokes a React hook on render and exposes its result to children.

```tsx
import { HookBuilder } from "react-hookbuilder";

<HookBuilder hook={useCurrentTime}>
  {(currentTime) => <p>The current time is {currentTime}</p>}
</HookBuilder>
```

## Why

You sometimes want to call a hook **only** when a particular subtree renders, scope its result locally to avoid re-rendering an entire parent, or call a hook *per item* in a list — none of which is possible if the hook is invoked at the parent level. `HookBuilder` lets you pass a hook *reference* (not its invocation) and runs it inside its own component, where the rules of hooks are honoured.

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
</HookBuilder>
```

## Develop

```sh
npm install
npm test
npm run example   # runs the playground app under example/
```

## License

MIT
