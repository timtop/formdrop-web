'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { useAuth } from '@/hooks/useAuth';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register, isAuthenticated } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const destination = next?.startsWith('/') && !next.startsWith('//') ? next : '/forms';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const mutation = mode === 'login' ? login : register;

  useEffect(() => {
    if (isAuthenticated) router.replace(destination);
  }, [isAuthenticated, destination, router]);

  return (
    <main className="center">
      <form
        className="card narrow stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (mode === 'login') login.mutate({ email, password });
          else register.mutate({ email, password, name });
        }}
      >
        <Logo />
        <h1>{mode === 'login' ? 'Log in' : 'Create your account'}</h1>

        {mode === 'register' && (
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          <span className="row between">
            Password
            {mode === 'login' && (
              <Link href="/forgot-password" className="small">
                Forgot password?
              </Link>
            )}
          </span>
          <input
            type="password"
            required
            minLength={mode === 'register' ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>

        {mutation.error && <p className="error">{mutation.error.message}</p>}

        <button className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        <p className="muted small">
          {mode === 'login' ? (
            <>
              No account? <Link href="/register">Sign up</Link>
            </>
          ) : (
            <>
              Already registered? <Link href="/login">Log in</Link>
            </>
          )}
        </p>
      </form>
    </main>
  );
}
