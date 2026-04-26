import { useState } from "react";
import { render, screen, act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HookBuilder } from "./HookBuilder";

describe("HookBuilder", () => {
  it("invokes a no-arg hook and renders its result via children", () => {
    const useGreeting = (): string => "hello";

    render(
      <HookBuilder hook={useGreeting}>
        {(greeting) => <p>{greeting}</p>}
      </HookBuilder>,
    );

    expect(screen.getByText("hello")).toBeInTheDocument();
  });

  it("forwards args to the hook", () => {
    const useSum = (a: number, b: number): number => a + b;

    render(
      <HookBuilder hook={useSum} args={[2, 3]}>
        {(total) => <p>total:{total}</p>}
      </HookBuilder>,
    );

    expect(screen.getByText("total:5")).toBeInTheDocument();
  });

  it("re-runs the hook when args change", () => {
    const useDouble = (n: number): number => n * 2;

    const { rerender } = render(
      <HookBuilder hook={useDouble} args={[2]}>
        {(v) => <p>v:{v}</p>}
      </HookBuilder>,
    );
    expect(screen.getByText("v:4")).toBeInTheDocument();

    rerender(
      <HookBuilder hook={useDouble} args={[5]}>
        {(v) => <p>v:{v}</p>}
      </HookBuilder>,
    );
    expect(screen.getByText("v:10")).toBeInTheDocument();
  });

  it("supports hooks that use state internally", () => {
    let setCountExternal: ((n: number) => void) | null = null;
    const useCounter = (initial: number) => {
      const [count, setCount] = useState(initial);
      setCountExternal = setCount;
      return count;
    };

    render(
      <HookBuilder hook={useCounter} args={[1]}>
        {(c) => <p>c:{c}</p>}
      </HookBuilder>,
    );
    expect(screen.getByText("c:1")).toBeInTheDocument();

    act(() => setCountExternal?.(7));
    expect(screen.getByText("c:7")).toBeInTheDocument();
  });
});
