import { useEffect, useRef, useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { HookBuilder } from "react-hookbuilder";
import { useTodoQuery } from "./useTodoQuery";
import { useUserQuery } from "./useUserQuery";

// ─────────────────────────────────────────────────────────────────────────────
// Tiny utilities used by the demo sections.
// ─────────────────────────────────────────────────────────────────────────────

function useCurrentTime(): string {
  const [now, setNow] = useState(() => new Date().toLocaleTimeString());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// Counts every render of the calling component. StrictMode runs the body
// twice in dev, so the absolute number is doubled — what matters is whether
// it INCREASES when an unrelated section's data changes.
function useRenderTick(): number {
  const ref = useRef(0);
  ref.current += 1;
  return ref.current;
}

function Section({
  title,
  lede,
  children,
}: {
  title: string;
  lede: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      style={{
        border: "1px solid #ddd",
        borderRadius: 8,
        padding: 16,
        marginBottom: 16,
        background: "#fff",
      }}
    >
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <p style={{ color: "#555" }}>{lede}</p>
      {children}
    </section>
  );
}

function QueryView<T>({
  query,
  render,
}: {
  query: UseQueryResult<T, Error>;
  render: (data: T) => ReactNode;
}) {
  switch (query.status) {
    case "pending":
      return <p style={{ color: "#999" }}>Loading…</p>;
    case "error":
      return <p style={{ color: "crimson" }}>Error: {query.error.message}</p>;
    case "success":
      return <>{render(query.data)}</>;
  }
}

function RenderBadge({ label, count }: { label: string; count: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 999,
        background: "#eef",
        color: "#446",
        fontSize: 12,
        marginRight: 8,
      }}
      title="Number of times this component re-rendered"
    >
      {label}: {count}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export function App() {
  const pageRenders = useRenderTick();
  const [showUser, setShowUser] = useState(false);
  const [todoId, setTodoId] = useState(1);

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        padding: 24,
        maxWidth: 820,
        margin: "0 auto",
        background: "#fafafa",
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ marginBottom: 4 }}>react-hookbuilder demo</h1>
        <RenderBadge label="App render" count={pageRenders} />
        <span style={{ color: "#666", fontSize: 13 }}>
          Watch this number — it stays put as section data loads, because each{" "}
          <code>HookBuilder</code> subtree owns its own state.
        </span>
        <div style={{ marginTop: 8 }}>
          <HookBuilder hook={useCurrentTime}>
            {(time) => (
              <span style={{ color: "#888", fontSize: 13 }}>
                Page-level clock (its own subtree, ticks every second):{" "}
                <strong>{time}</strong>
              </span>
            )}
          </HookBuilder>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────── */}
      <Section
        title="1. Conditional rendering = conditional hook execution"
        lede={
          <>
            Hooks are <em>not</em> allowed to be called conditionally inside a component.
            The traditional fix is calling the hook unconditionally with{" "}
            <code>{"useQuery({ enabled: showUser })"}</code> and hiding the result. With{" "}
            <code>HookBuilder</code> you simply don&apos;t render the wrapper — the hook
            is never invoked, no network request is made until the user opts in.
          </>
        }
      >
        <button onClick={() => setShowUser((v) => !v)}>
          {showUser ? "Hide user" : "Show user (mounts the hook)"}
        </button>
        {showUser && (
          <div style={{ marginTop: 12 }}>
            <HookBuilder hook={useUserQuery} args={[1]}>
              {(query) => (
                <QueryView
                  query={query}
                  render={(user) => (
                    <p>
                      👤 <strong>{user.name}</strong>{" "}
                      <span style={{ color: "#888" }}>({user.email})</span>
                    </p>
                  )}
                />
              )}
            </HookBuilder>
          </div>
        )}
      </Section>

      {/* ─────────────────────────────────────────────────────────────────── */}
      <Section
        title="2. Chained hooks — Hook B uses Hook A's data"
        lede={
          <>
            The user query for the todo&apos;s owner is only mounted (and only fires its
            network request) <em>after</em> the todo has loaded. No <code>enabled</code>{" "}
            gating, no optional-chained <code>userId</code> guards — nesting one{" "}
            <code>HookBuilder</code> inside another&apos;s <code>children</code> is the
            dependency declaration.
          </>
        }
      >
        <HookBuilder hook={useTodoQuery} args={[1]}>
          {(todoQuery) => (
            <QueryView
              query={todoQuery}
              render={(todo) => (
                <>
                  <p>
                    📋 Todo #{todo.id}: <strong>{todo.title}</strong>
                  </p>
                  <div style={{ marginLeft: 24, color: "#555" }}>
                    <HookBuilder hook={useUserQuery} args={[todo.userId]}>
                      {(userQuery) => (
                        <QueryView
                          query={userQuery}
                          render={(user) => (
                            <p>
                              ↳ Owned by <strong>{user.name}</strong> (
                              <code>@{user.username}</code>)
                            </p>
                          )}
                        />
                      )}
                    </HookBuilder>
                  </div>
                </>
              )}
            />
          )}
        </HookBuilder>
      </Section>

      {/* ─────────────────────────────────────────────────────────────────── */}
      <Section
        title="3. Multiple independent datasources — each section's re-renders stay scoped"
        lede={
          <>
            Three sibling fetches running in parallel. When any one resolves, only{" "}
            <em>its</em> children render-prop runs — the App render counter at the top
            doesn&apos;t move. The traditional approach (three <code>useQuery</code> calls
            at the top of the page) re-renders the whole page tree on every status change.
          </>
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {[1, 2, 3].map((id) => (
            <HookBuilder key={id} hook={useTodoQuery} args={[id]}>
              {(query) => (
                <SectionCard label={`Todo #${id}`}>
                  <QueryView
                    query={query}
                    render={(todo) => (
                      <small>
                        {todo.completed ? "✅" : "◻️"} {todo.title}
                      </small>
                    )}
                  />
                </SectionCard>
              )}
            </HookBuilder>
          ))}
        </div>
      </Section>

      {/* ─────────────────────────────────────────────────────────────────── */}
      <Section
        title="4. Per-item hooks in a list — without per-item child components"
        lede={
          <>
            The rules of hooks forbid calling a hook inside a loop, so the traditional
            approach is to author a dedicated <code>{"<TodoListItem />"}</code> component
            and call <code>useTodoQuery</code> there. With <code>HookBuilder</code>, each
            list item gets its own hook invocation inline — no extra component file
            required.
          </>
        }
      >
        <ul style={{ paddingLeft: 20 }}>
          {[10, 20, 30].map((id) => (
            <li key={id}>
              <HookBuilder hook={useTodoQuery} args={[id]}>
                {(query) => (
                  <QueryView
                    query={query}
                    render={(todo) => (
                      <span>
                        #{todo.id}: {todo.title}
                      </span>
                    )}
                  />
                )}
              </HookBuilder>
            </li>
          ))}
        </ul>
      </Section>

      {/* ─────────────────────────────────────────────────────────────────── */}
      <Section
        title="5. Reactive args — change the input, the hook re-fires; siblings don't"
        lede={
          <>
            Bumping the todo id below changes <code>args</code>, which causes the wrapped{" "}
            <code>useTodoQuery</code> to refetch. Crucially, none of the sections above
            re-render — only the small block beneath this paragraph does.
          </>
        }
      >
        <button onClick={() => setTodoId((n) => (n % 5) + 1)}>
          Cycle todo id (currently {todoId})
        </button>
        <div style={{ marginTop: 12 }}>
          <HookBuilder hook={useTodoQuery} args={[todoId]}>
            {(query) => (
              <QueryView
                query={query}
                render={(todo) => (
                  <p>
                    📋 #{todo.id}: <strong>{todo.title}</strong>
                  </p>
                )}
              />
            )}
          </HookBuilder>
        </div>
      </Section>
    </main>
  );
}

function SectionCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      style={{
        padding: 10,
        background: "#f5f5f5",
        borderRadius: 4,
        minHeight: 60,
      }}
    >
      <div style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>{label}</div>
      {children}
    </div>
  );
}
