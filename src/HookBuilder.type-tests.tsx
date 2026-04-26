// Compile-time regression tests for the HookBuilder<H> type contract.
// This file is never executed; `tsc --noEmit` (run via `npm run typecheck`)
// is the assertion. Each `expectTypeOf(...)` call and each `@ts-expect-error`
// directive will fail the typecheck if the contract regresses.
//
// `void (<HookBuilder ... />)` is a compile-only JSX assertion: TypeScript still
// checks the props against `HookBuilderProps<H>`, but `void` discards the
// element so nothing renders and React is never invoked.

import { expectTypeOf } from "expect-type";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { HookBuilder, type HookBuilderProps } from "./HookBuilder";

// `true` when key K is optional on type T (no value assignable when omitted).
type IsOptional<T, K extends keyof T> =
  Record<string, never> extends Pick<T, K> ? true : false;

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
  void (
    <HookBuilder hook={useGreeting} args={[]}>
      {(g) => g}
    </HookBuilder>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Required-arg hook → `args` is required and tuple-typed.
// ─────────────────────────────────────────────────────────────────────────────
{
  const useDoubled = (n: number): number => n * 2;
  type P = HookBuilderProps<typeof useDoubled>;

  expectTypeOf<P["args"]>().toEqualTypeOf<[number]>();
  expectTypeOf<P["children"]>().toEqualTypeOf<(result: number) => ReactNode>();

  void (
    <HookBuilder hook={useDoubled} args={[3]}>
      {(v) => v}
    </HookBuilder>
  );

  // @ts-expect-error — `args` is required when the hook has required parameters.
  void (<HookBuilder hook={useDoubled}>{(v) => v}</HookBuilder>);

  void (
    (
      // @ts-expect-error — `args` element type must match the hook's parameter type.
      <HookBuilder hook={useDoubled} args={["3"]}>
        {(v) => v}
      </HookBuilder>
    )
  );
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
  void (
    <HookBuilder hook={useMaybeCount} args={[]}>
      {(v) => v}
    </HookBuilder>
  );
  void (
    <HookBuilder hook={useMaybeCount} args={[7]}>
      {(v) => v}
    </HookBuilder>
  );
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

  void (
    <HookBuilder hook={usePair} args={["x", 1]}>
      {(t) => t.join("-")}
    </HookBuilder>
  );

  void (
    (
      // @ts-expect-error — wrong slot order is rejected.
      <HookBuilder hook={usePair} args={[1, "x"]}>
        {(t) => t.join("-")}
      </HookBuilder>
    )
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Overloaded hooks collapse to the LAST DECLARED overload.
// Why: pins the documented caveat in README so a future TS release that
// considers all overloads will break this test loudly.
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

// ─────────────────────────────────────────────────────────────────────────────
// 7. Real-world overload example: React's useState wrapped via useCounter.
// Why: the README workaround must keep working against the real useState
// signatures, not just our synthesised overload set above.
// ─────────────────────────────────────────────────────────────────────────────
{
  // Wrapper — pins useState<number> behind a non-overloaded function.
  const useCounter = () => useState<number>(0);
  type WP = HookBuilderProps<typeof useCounter>;

  expectTypeOf<IsOptional<WP, "args">>().toEqualTypeOf<true>();
  expectTypeOf<Parameters<WP["children"]>[0]>().toEqualTypeOf<
    [number, Dispatch<SetStateAction<number>>]
  >();

  void (
    <HookBuilder hook={useCounter}>
      {([count, setCount]) => (
        <button onClick={() => setCount(count + 1)}>{count}</button>
      )}
    </HookBuilder>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Generic hooks need a wrapper to pin the type parameter.
// Why: HookBuilder does not forward type parameters, so a direct pass
// resolves T to its default (often unknown). Mirrors the TanStack Query
// pattern in README.
// ─────────────────────────────────────────────────────────────────────────────
{
  // Body is a stub — this file is compile-only and never executes. The
  // fetcher is referenced via `void` purely so the parameter doesn't read
  // as unfinished work.
  function useResource<T>(fetcher: () => Promise<T>): {
    data: T | null;
    loading: boolean;
  } {
    void fetcher;
    return { data: null, loading: true };
  }

  type User = { id: number; name: string };
  const fetchUser = (): Promise<User> => Promise.resolve({ id: 1, name: "" });

  // Workaround — wrap at the desired instantiation.
  const useUserResource = () => useResource<User>(fetchUser);
  type WP = HookBuilderProps<typeof useUserResource>;
  expectTypeOf<Parameters<WP["children"]>[0]>().toEqualTypeOf<{
    data: User | null;
    loading: boolean;
  }>();

  // Without the wrapper, T is unbound and the children payload widens to
  // `unknown`. We pin this behaviour so that future type-system improvements
  // (e.g. a TS feature that forwards type parameters through Parameters<H>)
  // would surface as a test break.
  type DirectP = HookBuilderProps<typeof useResource>;
  expectTypeOf<Parameters<DirectP["children"]>[0]>().toEqualTypeOf<{
    data: unknown;
    loading: boolean;
  }>();
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Object-shape hooks (values + methods).
//
// Most real hooks return an object mixing data fields and updater methods —
// e.g. `useDisclosure() => { isOpen, open, close, toggle }` or TanStack
// Query's `{ data, isLoading, refetch }`. The children render-prop must
// preserve method signatures so callers can invoke them inside JSX with
// full parameter checking.
// ─────────────────────────────────────────────────────────────────────────────
{
  type Disclosure = {
    isOpen: boolean;
    open: () => void;
    close: () => void;
    setLabel: (label: string) => void;
  };

  const useDisclosure = (initialOpen: boolean): Disclosure => ({
    isOpen: initialOpen,
    open: () => {},
    close: () => {},
    setLabel: (_label: string) => {},
  });

  type P = HookBuilderProps<typeof useDisclosure>;

  // The full object shape — including method signatures — flows through.
  expectTypeOf<Parameters<P["children"]>[0]>().toEqualTypeOf<Disclosure>();
  expectTypeOf<Parameters<P["children"]>[0]["setLabel"]>().toEqualTypeOf<
    (label: string) => void
  >();

  // Methods can be invoked inside children with full parameter checking.
  void (
    <HookBuilder hook={useDisclosure} args={[false]}>
      {({ isOpen, open, close, setLabel }) => (
        <>
          <button onClick={open} disabled={isOpen}>
            open
          </button>
          <button onClick={close} disabled={!isOpen}>
            close
          </button>
          <button onClick={() => setLabel("ready")}>label</button>
        </>
      )}
    </HookBuilder>
  );

  // Negative cases — `@ts-expect-error` cannot reach into multi-line JSX,
  // so we assert against the payload type via an unnamed arrow expression.
  // The expression is type-checked but never invoked or assigned to a name,
  // so no "unused" diagnostic is raised.
  type ChildrenPayload = Parameters<P["children"]>[0];
  void ((payload: ChildrenPayload) => {
    // @ts-expect-error — wrong argument type to a method on the payload.
    payload.setLabel(123);
    // @ts-expect-error — accessing a non-existent field on the payload.
    payload.nonexistent;
  });
}
