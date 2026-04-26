import type { ReactNode } from "react";

export type AnyHook = (...args: never[]) => unknown;

type HasNoRequiredArgs<H extends AnyHook> =
  Parameters<H> extends []
    ? true
    : Partial<Parameters<H>> extends Parameters<H>
      ? true
      : false;

type ArgsProp<H extends AnyHook> =
  HasNoRequiredArgs<H> extends true ? { args?: Parameters<H> } : { args: Parameters<H> };

export type HookBuilderProps<H extends AnyHook> = {
  hook: H;
  children: (result: ReturnType<H>) => ReactNode;
} & ArgsProp<H>;

export function HookBuilder<H extends AnyHook>(props: HookBuilderProps<H>): ReactNode {
  const { hook, children } = props;
  const args =
    ("args" in props ? props.args : undefined) ?? ([] as unknown as Parameters<H>);
  const result = hook(...args) as ReturnType<H>;
  return children(result);
}
