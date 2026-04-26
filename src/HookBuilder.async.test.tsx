import { useEffect, useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HookBuilder } from "./HookBuilder";

// Test fixture: a generic async hook representative of useSWR / useQuery
// behaviour without pulling in either dependency.
function useAsyncResource<T>(promiseFactory: () => Promise<T>): {
  data: T | null;
  loading: boolean;
} {
  const [state, setState] = useState<{ data: T | null; loading: boolean }>({
    data: null,
    loading: true,
  });
  useEffect(() => {
    let cancelled = false;
    promiseFactory().then((data) => {
      if (cancelled) return;
      setState({ data, loading: false });
    });
    return () => {
      cancelled = true;
    };
    // promiseFactory is intentionally captured once: re-firing on every
    // identity change would defeat HookBuilder's stability guarantee.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

// Single wrapper used across all tests — pins T to string so HookBuilder's
// children payload is `{ data: string | null; loading: boolean }`. The
// per-test factory comes through HookBuilder's args.
const useStringResource = (factory: () => Promise<string>) => useAsyncResource(factory);

const LOADING_TEXT = "Loading…";

describe("HookBuilder + async hook", () => {
  it("renders the loading state on first render", () => {
    // Pending promise so no state update follows — keeps the assertion
    // synchronous and avoids leaking an act() warning into other tests.
    const pending = new Promise<string>(() => {});
    render(
      <HookBuilder hook={useStringResource} args={[() => pending]}>
        {({ data, loading }) => <p>{loading ? LOADING_TEXT : data}</p>}
      </HookBuilder>,
    );
    expect(screen.getByText(LOADING_TEXT)).toBeInTheDocument();
  });

  it("renders the resolved data after the promise settles", async () => {
    render(
      <HookBuilder hook={useStringResource} args={[() => Promise.resolve("hello")]}>
        {({ data, loading }) => <p>{loading ? LOADING_TEXT : data}</p>}
      </HookBuilder>,
    );
    await waitFor(() => expect(screen.getByText("hello")).toBeInTheDocument());
  });

  it("infers the children payload type as { data: T | null; loading: boolean }", async () => {
    // `data?.toUpperCase()` is both a compile-time and runtime gate: it
    // type-errors if T widens to unknown, and produces "HELLO" only if the
    // typed string method actually ran on the resolved value.
    render(
      <HookBuilder hook={useStringResource} args={[() => Promise.resolve("hello")]}>
        {({ data, loading }) => (
          <p>{data?.toUpperCase() ?? (loading ? LOADING_TEXT : "none")}</p>
        )}
      </HookBuilder>,
    );
    await waitFor(() => expect(screen.getByText("HELLO")).toBeInTheDocument());
  });

  it("does not re-fire the promise on parent re-render", async () => {
    const factory = vi.fn(() => Promise.resolve("hello"));

    const { rerender } = render(
      <HookBuilder hook={useStringResource} args={[factory]}>
        {({ data, loading }) => <p>{loading ? LOADING_TEXT : data}</p>}
      </HookBuilder>,
    );
    await waitFor(() => expect(screen.getByText("hello")).toBeInTheDocument());
    expect(factory).toHaveBeenCalledTimes(1);

    rerender(
      <HookBuilder hook={useStringResource} args={[factory]}>
        {({ data, loading }) => <p>{loading ? LOADING_TEXT : data}</p>}
      </HookBuilder>,
    );
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
