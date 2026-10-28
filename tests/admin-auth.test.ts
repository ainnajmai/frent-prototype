import { describe, expect, it } from 'bun:test';
import { getAdminLoginError, readAdminRoleResult } from '../src/lib/admin-auth';

describe('admin access checks', () => {
  it('recognizes the existing admin role', () => {
    expect(readAdminRoleResult({ data: { role: 'admin' }, error: null })).toBe(true);
    expect(readAdminRoleResult({ data: { role: 'buddy' }, error: null })).toBe(false);
    expect(readAdminRoleResult({ data: null, error: null })).toBe(false);
  });

  it('does not interpret a failed request as a missing admin role', () => {
    const error = new Error('NetworkError when attempting to fetch resource.');
    expect(() => readAdminRoleResult({ data: null, error })).toThrow(error);
  });
});

describe('admin login recovery', () => {
  it('classifies Firefox and Chromium network failures as retryable connection errors', () => {
    const firefox = getAdminLoginError(new Error('NetworkError when attempting to fetch resource.'));
    const chromium = getAdminLoginError(new TypeError('Failed to fetch'));
    expect(firefox.message).toBe(chromium.message);
    expect(firefox.message).not.toBe('Access denied. Admin privileges required.');
  });

  it('preserves actual credential errors', () => {
    expect(getAdminLoginError(new Error('Invalid login credentials')).message).toBe('Invalid login credentials');
  });
});