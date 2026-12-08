'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/hooks/useAuth';

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}

function ResetPassword() {
  const token = useSearchParams().get('token') ?? '';
  const { resetPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const mismatch = confirm.length > 0 && password !== confirm;

  return (
    <main className="center">
      <form
        className="card narrow stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!mismatch) resetPassword.mutate({ token, password });
        }}
      >
        <Logo />
        <h1>Choose a new password</h1>
        {!token ? (
          <p className="error">This link is missing its reset token. Request a new link.</p>
        ) : resetPassword.isSuccess ? (
          <>
            <p className="muted">Your password was changed and all other sessions were signed out.</p>
            <Link href="/login" className="btn btn-primary">
              Log in
            </Link>
          </>
        ) : (
          <>
            <label>
              New password
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </label>
            <label>
              Confirm password
              <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </label>
            {mismatch && <p className="error">Passwords don&apos;t match</p>}
            {resetPassword.error && <p className="error">{resetPassword.error.message}</p>}
            <button className="btn btn-primary" disabled={resetPassword.isPending || mismatch}>
              {resetPassword.isPending ? 'Saving…' : 'Set password'}
            </button>
          </>
        )}
        {!resetPassword.isSuccess && (
          <p className="muted small">
            <Link href="/forgot-password">Request a new link</Link>
          </p>
        )}
      </form>
    </main>
  );
}
