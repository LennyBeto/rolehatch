import "server-only";

const API_BASE_URL = (
  process.env.API_BASE_URL
  ?? process.env.NEXT_PUBLIC_API_URL
  ?? "https://api.perchrole.com"
).replace(/\/$/, "");

export async function serverApi<T>(
  path: string,
  options: { revalidate: number; tags: string[] },
): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      signal: AbortSignal.timeout(4000),
      next: {
        revalidate: options.revalidate,
        tags: options.tags,
      },
    });

    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}
