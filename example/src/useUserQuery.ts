import { useQuery } from "@tanstack/react-query";

export type User = {
  id: number;
  name: string;
  username: string;
  email: string;
};

const fetchUser = async (id: number): Promise<User> => {
  const response = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // Public placeholder API — production code should validate (zod / valibot).
  return response.json() as Promise<User>;
};

export const useUserQuery = (id: number) =>
  useQuery<User, Error>({
    queryKey: ["user", id],
    queryFn: () => fetchUser(id),
  });
