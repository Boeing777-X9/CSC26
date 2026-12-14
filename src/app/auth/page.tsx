import { redirect } from "next/navigation";

interface AuthRedirectPageProps
{
  searchParams:
  {
    next?: string;
    error?: string;
  };
}

export default function AuthRedirectPage({ searchParams }: AuthRedirectPageProps)
{
  const params = new URLSearchParams();

  if (searchParams?.next)
  {
    params.set("next", searchParams.next);
  }
  if (searchParams?.error)
  {
    params.set("error", searchParams.error);
  }

  const query = params.toString();
  redirect(query ? `/login?${query}` : "/login");
}
