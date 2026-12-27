import { authClient } from "../api";


export type CurrentUser = { id: string; email: string };

// Who is signed in. loading is true while it's still finding out
export function useCurrentUser() {
  const { data, isPending, refetch } = authClient.useSession();

  let user: CurrentUser | null = null;
  if (data) {
    user = {
      id: data.user.id,
      email: data.user.email,
    };
  }

  return {
    user,
    loading: isPending,
    refetch,
  };
}