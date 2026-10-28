type AdminRoleResult = {
  data: { role: string } | null;
  error: unknown;
};

// A failed access check is not evidence that the user lacks the role.
export function readAdminRoleResult({ data, error }: AdminRoleResult): boolean {
  if (error) throw error;
  return data?.role === 'admin';
}

export function getAdminLoginError(error: unknown): Error {
  const message = error instanceof Error
    ? error.message
    : typeof error === 'object' && error !== null && 'message' in error
      ? String(error.message)
      : 'Unable to sign in. Please try again.';

  if (/networkerror|network error|failed to fetch|fetch failed|load failed|network request failed|abort|timeout/i.test(message)) {
    return new Error('Unable to reach the sign-in service. Check your connection and try signing in again.');
  }
  return new Error(message);
}