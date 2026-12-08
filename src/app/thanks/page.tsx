import Link from 'next/link';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ back?: string; error?: string }>;
}) {
  const { back, error } = await searchParams;
  const safeBack = back && /^https?:\/\//.test(back) ? back : null;

  return (
    <main className="center">
      <div className="card narrow text-center">
        <h1>{error ? 'Submission failed' : 'Thanks!'}</h1>
        <p className="muted">{error ?? 'Your submission was received.'}</p>
        {safeBack ? (
          <a href={safeBack} className="btn btn-primary">
            ← Go back
          </a>
        ) : (
          <Link href="/" className="btn btn-ghost">
            Home
          </Link>
        )}
      </div>
    </main>
  );
}
