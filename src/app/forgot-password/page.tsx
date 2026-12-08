'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/hooks/useAuth';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');

  return (
    <main className="center">
      <form
        className="card narrow stack"
        onSubmit={(e) => {
          e.preventDefault();
          requestPasswordReset.mutate({ email });
        }}
      >
        <Logo />
        <h1>Reset your password</h1>
        {requestPasswordReset.isSuccess ? (
          <p className="muted">
            If an account exists for <strong>{email}</strong>, we sent it a link to choose a new password. The link
            works for one hour.
          </p>
        ) : (
          <>
            <p className="muted small">Enter your account email and we&apos;ll send you a reset link.</p>
            <label>
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            {requestPasswordReset.error && <p className="error">{requestPasswordReset.error.message}</p>}
            <button className="btn btn-primary" disabled={requestPasswordReset.isPending}>
              {requestPasswordReset.isPending ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        )}
        <p className="muted small">
          <Link href="/login">Back to log in</Link>
        </p>
      </form>
    </main>
  );
}
