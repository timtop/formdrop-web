import Link from 'next/link';

export function Logo() {
  return (
    <Link href="/" className="logo">
      <span className="logo-mark" aria-hidden>
        ↓
      </span>
      Formdrop
    </Link>
  );
}
