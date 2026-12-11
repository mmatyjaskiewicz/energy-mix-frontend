import { HttpErrorResponse } from '@angular/common/http';

export function rateLimitMessage(error: HttpErrorResponse): string | undefined {
  if (error.status !== 429) return undefined;

  const retryAfter = error.headers.get('Retry-After')?.trim() ?? '';
  const seconds = /^\d+$/.test(retryAfter)
    ? Number(retryAfter)
    : Math.ceil((Date.parse(retryAfter) - Date.now()) / 1000);

  if (!Number.isSafeInteger(seconds) || seconds <= 0) return 'Too many requests. Please try again later.';
  return `Too many requests. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
}
