// Fixture: canonical HookBuilder usage that must pass `npm run lint`.
// Confirms react-hooks/rules-of-hooks does NOT flag passing a hook
// reference via HookBuilder's `hook` prop.

import { useState } from "react";
import { HookBuilder } from "../HookBuilder";

const useThing = () => useState(0);

export function GoodComponent() {
  return (
    <HookBuilder hook={useThing}>
      {([count, setCount]) => (
        <button onClick={() => setCount(count + 1)}>{count}</button>
      )}
    </HookBuilder>
  );
}
