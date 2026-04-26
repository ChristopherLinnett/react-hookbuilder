// Compile-time regression tests for the HookBuilder<H> type contract.
// This file is never executed; `tsc --noEmit` (run via `npm run typecheck`)
// is the assertion. Each `expectTypeOf(...)` call and each `@ts-expect-error`
// directive will fail the typecheck if the contract regresses.
//
// `void (<HookBuilder ... />)` is a compile-only JSX assertion: TypeScript still
// checks the props against `HookBuilderProps<H>`, but `void` discards the
// element so nothing renders and React is never invoked.

import { expectTypeOf } from "expect-type";
import type { ReactNode } from "react";
import { HookBuilder, type HookBuilderProps } from "./HookBuilder";

// `true` when key K is optional on type T (no value assignable when omitted).
type IsOptional<T, K extends keyof T> = Record<string, never> extends Pick<T, K>
  ? true
  : false;

// ─────────────────────────────────────────────────────────────────────────────
// 1. No-arg hook → `args` is optional and (if present) the empty tuple.
// ─────────────────────────────────────────────────────────────────────────────
{
  const useGreeting = (): string => "hi";
  type P = HookBuilderProps<typeof useGreeting>;

  expectTypeOf<P["hook"]>().toEqualTypeOf<typeof useGreeting>();
  expectTypeOf<P["children"]>().toEqualTypeOf<(result: string) => ReactNode>();
  expectTypeOf<IsOptional<P, "args">>().toEqualTypeOf<true>();
  // When present, `args` must be the empty tuple — not `unknown[]` or wider.
  expectTypeOf<NonNullable<P["args"]>>().toEqualTypeOf<[]>();

  // Both call sites compile.
  void (<HookBuilder hook={useGreeting}>{(g) => g}</HookBuilder>);
  void (<HookBuilder hook={useGreeting} args={[]}>{(g) => g}</HookBuilder>);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Required-arg hook → `args` is required and tuple-typed.
// ─────────────────────────────────────────────────────────────────────────────
{
  const useDoubled = (n: number): number => n * 2;
  type P = HookBuilderProps<typeof useDoubled>;

  expectTypeOf<P["args"]>().toEqualTypeOf<[number]>();
  expectTypeOf<P["children"]>().toEqualTypeOf<(result: number) => ReactNode>();

  void (<HookBuilder hook={useDoubled} args={[3]}>{(v) => v}</HookBuilder>);

  // @ts-expect-error — `args` is required when the hook has required parameters.
  void (<HookBuilder hook={useDoubled}>{(v) => v}</HookBuilder>);

  // @ts-expect-error — `args` element type must match the hook's parameter type.
  void (<HookBuilder hook={useDoubled} args={["3"]}>{(v) => v}</HookBuilder>);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. All-optional-args hook → `args` is optional.
// ─────────────────────────────────────────────────────────────────────────────
{
  const useMaybeCount = (n?: number): number => n ?? 0;
  type P = HookBuilderProps<typeof useMaybeCount>;

  // `args` key is optional even though the hook accepts a parameter, because
  // every parameter is itself optional.
  expectTypeOf<IsOptional<P, "args">>().toEqualTypeOf<true>();

  void (<HookBuilder hook={useMaybeCount}>{(v) => v}</HookBuilder>);
  void (<HookBuilder hook={useMaybeCount} args={[]}>{(v) => v}</HookBuilder>);
  void (<HookBuilder hook={useMaybeCount} args={[7]}>{(v) => v}</HookBuilder>);
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. `children` payload is exactly `ReturnType<H>` — not `unknown`, not widened.
// ─────────────────────────────────────────────────────────────────────────────
{
  const useStringify = (n: number): string => n.toString();
  type P = HookBuilderProps<typeof useStringify>;

  // Equality (not just assignability) — guards against widening to `unknown`.
  expectTypeOf<Parameters<P["children"]>[0]>().toEqualTypeOf<string>();

  // Object payloads keep their exact shape.
  const useUser = (id: number): { id: number; name: string } => ({ id, name: "" });
  type UserP = HookBuilderProps<typeof useUser>;
  expectTypeOf<Parameters<UserP["children"]>[0]>().toEqualTypeOf<{
    id: number;
    name: string;
  }>();
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Tuple positional preservation — `args` keeps slot types, never widens.
// ─────────────────────────────────────────────────────────────────────────────
{
  const usePair = (a: string, b: number): [string, number] => [a, b];
  type P = HookBuilderProps<typeof usePair>;

  // Slot types preserved positionally.
  expectTypeOf<P["args"]>().toEqualTypeOf<[string, number]>();
  // Specifically NOT widened to a union array.
  expectTypeOf<P["args"]>().not.toEqualTypeOf<(string | number)[]>();

  void (<HookBuilder hook={usePair} args={["x", 1]}>{(t) => t.join("-")}</HookBuilder>);

  // @ts-expect-error — wrong slot order is rejected.
  void (<HookBuilder hook={usePair} args={[1, "x"]}>{(t) => t.join("-")}</HookBuilder>);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Overloaded hooks — DOCUMENTED CAVEAT.
//
// `Parameters<H>` and `ReturnType<H>` collapse to the LAST DECLARED overload.
// Earlier overloads are invisible. Consumers must either wrap the overloaded
// hook in a non-overloaded helper, or cast the prop to the desired signature.
// If a future TS release teaches Parameters/ReturnType to consider all
// overloads, the assertions below will break loudly — at which point delete
// the documented caveat in README instead of ignoring the win.
// ─────────────────────────────────────────────────────────────────────────────
{
  function useOverloaded(): string;
  function useOverloaded(n: number): number;
  function useOverloaded(n?: number): string | number {
    return n ?? "default";
  }

  type P = HookBuilderProps<typeof useOverloaded>;

  expectTypeOf<P["args"]>().toEqualTypeOf<[number]>();
  expectTypeOf<Parameters<P["children"]>[0]>().toEqualTypeOf<number>();

  // Workaround: cast to the desired single signature.
  const useNoArgOverload = useOverloaded as () => string;
  type WP = HookBuilderProps<typeof useNoArgOverload>;
  expectTypeOf<IsOptional<WP, "args">>().toEqualTypeOf<true>();
  expectTypeOf<Parameters<WP["children"]>[0]>().toEqualTypeOf<string>();
}
