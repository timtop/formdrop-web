import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { CodeBlock } from '@/components/CodeBlock';

const snippet = `<form action="https://your-api/f/abc123" method="POST">
  <input type="email" name="email" required>
  <textarea name="message"></textarea>
  <input type="text" name="_gotcha" style="display:none">
  <button type="submit">Send</button>
</form>`;

export default function Home() {
  return (
    <>
      <header className="topbar">
        <Logo />
        <nav className="row">
          <Link href="/login" className="btn btn-ghost">
            Log in
          </Link>
          <Link href="/register" className="btn btn-primary">
            Get started
          </Link>
        </nav>
      </header>

      <main className="hero">
        <div>
          <h1>Your HTML form, with a backend attached.</h1>
          <p className="lead">
            Create a form, copy its endpoint into the <code>action</code> attribute, and submissions arrive in your
            inbox and dashboard. Works from any static site, with no server code to write.
          </p>
          <div className="row">
            <Link href="/register" className="btn btn-primary btn-lg">
              Create a free form
            </Link>
            <Link href="/login" className="btn btn-ghost btn-lg">
              I have an account
            </Link>
          </div>
        </div>
        <CodeBlock code={snippet} label="contact.html" />
      </main>

      <section className="features">
        <div className="card">
          <h3>Email notifications</h3>
          <p>Every submission is sent to the address you choose. Set <code>_replyto</code> and replies go to the sender.</p>
        </div>
        <div className="card">
          <h3>Spam filtering</h3>
          <p>A hidden <code>_gotcha</code> field catches bots, and per-IP rate limits stop floods.</p>
        </div>
        <div className="card">
          <h3>AJAX or redirect</h3>
          <p>Post with <code>Accept: application/json</code> for a JSON reply, or let the browser redirect to <code>_next</code>.</p>
        </div>
        <div className="card">
          <h3>Export</h3>
          <p>Browse submissions in the dashboard, mark spam, and download everything as CSV.</p>
        </div>
      </section>
    </>
  );
}
