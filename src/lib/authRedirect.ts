export const POST_LOGIN_REDIRECT_KEY = 'fprep_post_login_redirect';

/**
 * Validate that a redirect target is a safe internal dashboard path.
 * Prevents open-redirect attacks (protocol-relative URLs, external origins, backslashes).
 */
export function sanitizeNextPath(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/dashboard/')) return null;
  if (trimmed.startsWith('//')) return null;
  if (trimmed.includes('\\') || trimmed.includes('\r') || trimmed.includes('\n')) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Build the direct shareable URL for a student to open and solve an exam.
 */
export function buildExamShareUrl(examId: string, origin?: string): string {
  const path = `/dashboard/student/exams/${encodeURIComponent(examId)}`;
  if (origin) return `${origin.replace(/\/$/, '')}${path}`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}
