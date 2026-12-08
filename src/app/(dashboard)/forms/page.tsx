'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCreateForm, useForms } from '@/hooks/useForms';
import { timeAgo } from '@/lib/endpoint';

export default function FormsPage() {
  const forms = useForms();
  const createForm = useCreateForm();
  const router = useRouter();
  const [name, setName] = useState('');

  return (
    <div className="stack-lg">
      <div className="page-head">
        <h1>Forms</h1>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            createForm.mutate(
              { name },
              { onSuccess: ({ form }) => router.push(`/forms/${form.hashid}?tab=integration`) },
            );
          }}
        >
          <input placeholder="New form name, e.g. Contact" value={name} onChange={(e) => setName(e.target.value)} required />
          <button className="btn btn-primary" disabled={createForm.isPending}>
            + New form
          </button>
        </form>
      </div>
      {createForm.error && <p className="error">{createForm.error.message}</p>}

      {forms.isPending ? (
        <p className="muted">Loading forms…</p>
      ) : forms.error ? (
        <p className="error">{forms.error.message}</p>
      ) : forms.data.length === 0 ? (
        <div className="card text-center muted">No forms yet. Create one above to get an endpoint.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Endpoint ID</th>
                <th className="num">Submissions</th>
                <th>Last submission</th>
              </tr>
            </thead>
            <tbody>
              {forms.data.map((f) => (
                <tr key={f.hashid} className="clickable" onClick={() => router.push(`/forms/${f.hashid}`)}>
                  <td>
                    <Link href={`/forms/${f.hashid}`}>{f.name}</Link>
                    {f.disabled && <span className="badge">disabled</span>}
                  </td>
                  <td>
                    <code>{f.hashid}</code>
                  </td>
                  <td className="num">{f.submissionCount}</td>
                  <td className="muted">{timeAgo(f.lastSubmissionAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
