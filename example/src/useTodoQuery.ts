import { useQuery } from "@tanstack/react-query";

export type Todo = {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
};

const fetchTodo = async (id: number): Promise<Todo> => {
  const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // Trust the public placeholder API shape — production code should
  // validate the response (zod / valibot) before casting.
  return response.json() as Promise<Todo>;
};

// Wrapper hook — pins TData=Todo so HookBuilder's children prop receives
// the fully-typed UseQueryResult<Todo, Error>. This is the workaround
// documented in README's "Type-system caveats" section.
export const useTodoQuery = (id: number) =>
  useQuery<Todo, Error>({
    queryKey: ["todo", id],
    queryFn: () => fetchTodo(id),
  });
