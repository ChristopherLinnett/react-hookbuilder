import { useEffect, useState } from "react";
import { HookBuilder } from "react-hookbuilder";

function useCurrentTime(): string {
  const [now, setNow] = useState(() => new Date().toLocaleTimeString());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function useDoubled(n: number): number {
  return n * 2;
}

export function App() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <h1>react-hookbuilder</h1>

      <section>
        <h2>No-arg hook</h2>
        <HookBuilder hook={useCurrentTime}>
          {(time) => <p>The current time is {time}</p>}
        </HookBuilder>
      </section>

      <section>
        <h2>Hook with args</h2>
        <HookBuilder hook={useDoubled} args={[21]}>
          {(value) => <p>21 doubled is {value}</p>}
        </HookBuilder>
      </section>
    </main>
  );
}
