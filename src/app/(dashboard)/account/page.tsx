'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';

export default function AccountPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  return (
    <div className="stack-lg">
      <h1>Account</h1>

      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile.mutate({ name });
        }}
      >
        <h3>Profile</h3>
        <label>
          Email
          <input value={user?.email ?? ''} disabled />
        </label>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        {updateProfile.error && <p className="error">{updateProfile.error.message}</p>}
        <div className="row">
          <button className="btn btn-primary" disabled={updateProfile.isPending}>
            Save profile
          </button>
          {updateProfile.isSuccess && <span className="small muted">Saved</span>}
        </div>
      </form>

      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          changePassword.mutate(
            { currentPassword, newPassword },
            {
              onSuccess: () => {
                setCurrentPassword('');
                setNewPassword('');
              },
            },
          );
        }}
      >
        <h3>Change password</h3>
        <label>
          Current password
          <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
        </label>
        <label>
          New password
          <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
          <span className="hint">Changing your password signs out your other devices.</span>
        </label>
        {changePassword.error && <p className="error">{changePassword.error.message}</p>}
        <div className="row">
          <button className="btn btn-primary" disabled={changePassword.isPending}>
            Change password
          </button>
          {changePassword.isSuccess && <span className="small muted">Password changed</span>}
        </div>
      </form>
    </div>
  );
}
