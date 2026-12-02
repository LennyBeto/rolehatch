const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function apiUrl(path: string): string {
  if (process.env.NODE_ENV === "development") return path;
  if (!API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set — configure it for production API requests"
    );
  }
  return `${API_URL}${path}`;
}
