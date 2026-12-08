'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CodeBlock } from '@/components/CodeBlock';
import { useApi } from '@/hooks/useApi';
import {
  useDeleteForm,
  useDeleteSubmission,
  useForm,
  useMarkSpam,
  useSubmissions,
  useUpdateForm,
  formKeys,
  type Form,
} from '@/hooks/useForms';
import { endpointFor, timeAgo } from '@/lib/endpoint';

const TABS = ['submissions', 'integration', 'settings'] as const;
type Tab = (typeof TABS)[number];

export default function FormDetailPage() {
  return (
    <Suspense>
      <FormDetail />
    </Suspense>
  );
}

function FormDetail() {
  const { hashid } = useParams<{ hashid: string }>();
  const initial = useSearchParams().get('tab') as Tab | null;
  const [tab, setTab] = useState<Tab>(initial && TABS.includes(initial) ? initial : 'submissions');
  const form = useForm(hashid);

  if (form.isPending) return <p className="muted">Loading…</p>;
  if (form.error) return <p className="error">{form.error.message}</p>;

  return (
    <div className="stack-lg">
      <div>
        <Link href="/forms" className="muted small">
          ← All forms
        </Link>
        <div className="page-head">
          <h1>
            {form.data.name} {form.data.disabled && <span className="badge">disabled</span>}
          </h1>
          <code className="endpoint">{endpointFor(hashid)}</code>
        </div>
      </div>

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
            {t === 'submissions' && <span className="count">{form.data.submissionCount}</span>}
          </button>
        ))}
      </nav>

      {tab === 'submissions' && <SubmissionsTab form={form.data} />}
      {tab === 'integration' && <IntegrationTab hashid={hashid} />}
      {tab === 'settings' && <SettingsTab form={form.data} />}
    </div>
  );
}

function SubmissionsTab({ form }: { form: Form }) {
  const api = useApi();
  const [page, setPage] = useState(1);
  const [spam, setSpam] = useState(false);
  const subs = useSubmissions(form.hashid, page, spam);
  const markSpam = useMarkSpam(form.hashid);
  const del = useDeleteSubmission(form.hashid);
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get<Response>(`/forms/${form.hashid}/export`, { raw: true });
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: `${form.hashid}-submissions.csv` });
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const pages = subs.data ? Math.max(1, Math.ceil(subs.data.total / subs.data.pageSize)) : 1;

  return (
    <div className="stack">
      <div className="row between">
        <div className="segmented">
          <button className={!spam ? 'active' : ''} onClick={() => (setSpam(false), setPage(1))}>
            Inbox ({form.submissionCount})
          </button>
          <button className={spam ? 'active' : ''} onClick={() => (setSpam(true), setPage(1))}>
            Spam ({form.spamCount})
          </button>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={exporting || !form.submissionCount}>
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {subs.isPending ? (
        <p className="muted">Loading submissions…</p>
      ) : subs.error ? (
        <p className="error">{subs.error.message}</p>
      ) : subs.data.items.length === 0 ? (
        <div className="card text-center muted">
          {spam ? 'No spam caught.' : 'No submissions yet. Check the Integration tab to send a test one.'}
        </div>
      ) : (
        <>
          {subs.data.items.map((s) => (
            <article key={s.id} className="card submission">
              <header className="row between">
                <div className="small muted">
                  {s.subject && <strong className="subject">{s.subject} · </strong>}
                  {timeAgo(s.createdAt)}
                  {s.referer && <> · from {s.referer}</>}
                </div>
                <div className="row">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => markSpam.mutate({ id: s.id, spam: !s.spam })}
                    disabled={markSpam.isPending}
                  >
                    {s.spam ? 'Not spam' : 'Mark spam'}
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => confirm('Delete this submission?') && del.mutate(s.id)}
                    disabled={del.isPending}
                  >
                    Delete
                  </button>
                </div>
              </header>
              <dl>
                {Object.entries(s.data).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
          {pages > 1 && (
            <div className="row center-x">
              <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                ← Prev
              </button>
              <span className="small muted">
                Page {page} of {pages}
              </span>
              <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function IntegrationTab({ hashid }: { hashid: string }) {
  const endpoint = endpointFor(hashid);
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<string | null>(null);

  const html = `<form action="${endpoint}" method="POST">
  <label>
    Your email
    <input type="email" name="email" required>
  </label>
  <label>
    Message
    <textarea name="message" required></textarea>
  </label>

  <!-- optional -->
  <input type="hidden" name="_subject" value="New contact message">
  <input type="hidden" name="_next" value="https://example.com/thanks">
  <input type="text" name="_gotcha" style="display:none">

  <button type="submit">Send</button>
</form>`;

  const js = `const res = await fetch("${endpoint}", {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  body: JSON.stringify({ email: "jane@example.com", message: "Hello" }),
});
const { ok, error } = await res.json();`;

  const sendTest = async () => {
    setStatus('Sending…');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', message: 'Test submission from the dashboard', _subject: 'Test' }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    // The endpoint is public and bypasses useApiMutation, so refresh counts by hand.
    if (body?.ok) await queryClient.invalidateQueries({ queryKey: formKeys.detail(hashid) });
    setStatus(body?.ok ? 'Test submission received. Check the Submissions tab.' : `Failed: ${body?.error ?? 'network error'}`);
  };

  return (
    <div className="stack">
      <p>
        Point any HTML form at the endpoint below. Field names become columns. Fields starting with <code>_</code> are
        settings and are not stored:
      </p>
      <ul className="small">
        <li>
          <code>_replyto</code> or <code>email</code>: sets Reply-To on the notification email
        </li>
        <li>
          <code>_subject</code>: subject line of the notification
        </li>
        <li>
          <code>_next</code>: URL to redirect to after a browser (non-AJAX) submission
        </li>
        <li>
          <code>_gotcha</code>: honeypot; if a bot fills it, the submission is filed as spam
        </li>
      </ul>
      <CodeBlock label="HTML" code={html} />
      <CodeBlock label="JavaScript (AJAX)" code={js} />
      <div className="row">
        <button className="btn btn-primary" onClick={sendTest}>
          Send test submission
        </button>
        {status && <span className="small muted">{status}</span>}
      </div>
    </div>
  );
}

function SettingsTab({ form }: { form: Form }) {
  const router = useRouter();
  const update = useUpdateForm(form.hashid);
  const del = useDeleteForm();
  const [draft, setDraft] = useState({
    name: form.name,
    notifyEmail: form.notifyEmail ?? '',
    redirectUrl: form.redirectUrl ?? '',
    allowedDomain: form.allowedDomain ?? '',
    honeypotEnabled: form.honeypotEnabled,
    disabled: form.disabled,
  });
  const set = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="stack-lg">
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          update.mutate(draft);
        }}
      >
        <label>
          Form name
          <input value={draft.name} onChange={(e) => set('name', e.target.value)} required />
        </label>
        <label>
          Send notifications to
          <input type="email" value={draft.notifyEmail} onChange={(e) => set('notifyEmail', e.target.value)} placeholder="Leave empty to turn off email" />
        </label>
        <label>
          Default redirect URL
          <input type="url" value={draft.redirectUrl} onChange={(e) => set('redirectUrl', e.target.value)} placeholder="https://example.com/thanks" />
          <span className="hint">Used when the form doesn't send <code>_next</code>.</span>
        </label>
        <label>
          Restrict to domain
          <input value={draft.allowedDomain} onChange={(e) => set('allowedDomain', e.target.value)} placeholder="example.com" />
          <span className="hint">Reject submissions whose Origin/Referer is not this domain or a subdomain.</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={draft.honeypotEnabled} onChange={(e) => set('honeypotEnabled', e.target.checked)} />
          File submissions with a filled <code>_gotcha</code> field as spam
        </label>
        <label className="check">
          <input type="checkbox" checked={draft.disabled} onChange={(e) => set('disabled', e.target.checked)} />
          Stop accepting submissions
        </label>

        {update.error && <p className="error">{update.error.message}</p>}
        <div className="row">
          <button className="btn btn-primary" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Save settings'}
          </button>
          {update.isSuccess && <span className="small muted">Saved</span>}
        </div>
      </form>

      <div className="card danger-zone row between">
        <div>
          <strong>Delete this form</strong>
          <p className="small muted">Deletes the endpoint and all {form.submissionCount + form.spamCount} submissions.</p>
        </div>
        <button
          className="btn btn-danger"
          disabled={del.isPending}
          onClick={() =>
            confirm(`Delete "${form.name}" and all its submissions?`) &&
            del.mutate(form.hashid, { onSuccess: () => router.replace('/forms') })
          }
        >
          Delete form
        </button>
      </div>
    </div>
  );
}
