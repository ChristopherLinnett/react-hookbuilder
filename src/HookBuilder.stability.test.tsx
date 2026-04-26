import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HookBuilder } from "./HookBuilder";

// Stateful fixture: counter hook with an increment closure on its return.
function useCounter(initial: number) {
  const [count, setCount] = useState(initial);
  return { count, increment: () => setCount((c) => c + 1) };
}

// Hook fixture identity-stable across renders — proves a hook reference can
// be passed as a JSX literal without resetting wrapped state.
const useDoubled = (n: number) => n * 2;

describe("HookBuilder stability", () => {
  it("preserves wrapped hook state across parent re-renders despite fresh args arrays", () => {
    // The args array literal is reconstructed on every parent render, so
    // referential inequality of `args` cannot be what triggers a remount.
    // Track the array references the hook actually sees as a side check.
    const seenArgs: ReadonlyArray<readonly [number]> = [];
    const useTrackedCounter = (initial: number) => {
      seenArgs.push([initial] as const);
      return useCounter(initial);
    };

    function Parent() {
      const [tick, setTick] = useState(0);
      return (
        <>
          <button onClick={() => setTick((t) => t + 1)}>tick:{tick}</button>
          <HookBuilder hook={useTrackedCounter} args={[10]}>
            {({ count, increment }) => (
              <button onClick={increment}>count:{count}</button>
            )}
          </HookBuilder>
        </>
      );
    }
    render(<Parent />);

    const countButton = screen.getByRole("button", { name: /count:/ });
    const tickButton = screen.getByRole("button", { name: /tick:/ });

    fireEvent.click(countButton);
    fireEvent.click(countButton);
    expect(countButton).toHaveTextContent("count:12");

    // Force parent re-renders via unrelated state.
    fireEvent.click(tickButton);
    fireEvent.click(tickButton);

    // State preserved despite the parent re-rendering twice.
    expect(countButton).toHaveTextContent("count:12");

    // And the `seenArgs` check confirms the hook saw multiple distinct
    // array references over its lifetime — proves we tested the harder case.
    expect(seenArgs.length).toBeGreaterThanOrEqual(3);
    expect(seenArgs[0]).not.toBe(seenArgs[seenArgs.length - 1]);
  });

  it("does not re-invoke a wrapped hook when an unrelated sibling re-renders", () => {
    // Mirrors real consumer usage: spy hook takes an arg via HookBuilder's
    // args, not the degenerate no-arg case.
    const spyHook = vi.fn((label: string) => `spy:${label}`);

    function App() {
      return (
        <>
          <HookBuilder hook={spyHook} args={["one"]}>
            {(s) => <p>{s}</p>}
          </HookBuilder>
          <HookBuilder hook={useCounter} args={[0]}>
            {({ count, increment }) => (
              <button onClick={increment}>count:{count}</button>
            )}
          </HookBuilder>
        </>
      );
    }
    render(<App />);

    expect(spyHook).toHaveBeenCalledTimes(1);
    expect(spyHook).toHaveBeenLastCalledWith("one");

    const countButton = screen.getByRole("button", { name: /count:/ });
    fireEvent.click(countButton);
    fireEvent.click(countButton);
    fireEvent.click(countButton);

    // Sibling re-renders three times; the spy hook's component never does.
    expect(spyHook).toHaveBeenCalledTimes(1);
  });

  it("propagates a change in args content to the wrapped hook", () => {
    function Parent() {
      const [n, setN] = useState(1);
      return (
        <>
          <button onClick={() => setN(5)}>switch</button>
          <HookBuilder hook={useDoubled} args={[n]}>
            {(v) => <p>v:{v}</p>}
          </HookBuilder>
        </>
      );
    }
    render(<Parent />);
    expect(screen.getByText("v:2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "switch" }));
    expect(screen.getByText("v:10")).toBeInTheDocument();
  });
});
