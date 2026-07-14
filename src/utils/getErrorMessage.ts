import { isAxiosError } from 'axios';

export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (isAxiosError(err) && err.response?.data) {
    const data = err.response.data as any;
    if (typeof data === 'string') return data;
    if (data.error) return data.error;
    if (data.message) return data.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
