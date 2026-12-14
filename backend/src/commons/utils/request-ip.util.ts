import type { Request } from 'express';

/**
 * Extracts the client IP address from an Express request, preferring proxy headers.
 */
export function extractClientIp(request?: Partial<Request>): string | undefined {
  if (!request) return undefined;

  const forwarded = request.headers?.['x-forwarded-for'];
  let rawIp: string | undefined;

  if (typeof forwarded === 'string' && forwarded.trim()) {
    rawIp = forwarded.split(',')[0]?.trim();
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    rawIp = forwarded[0]?.split(',')[0]?.trim();
  } else {
    rawIp = request.ip ?? request.socket?.remoteAddress;
  }

  if (!rawIp) return undefined;

  const normalized = rawIp.replace(/^::ffff:/, '').trim();
  if (normalized === '::1') return '127.0.0.1';
  return normalized || undefined;
}
