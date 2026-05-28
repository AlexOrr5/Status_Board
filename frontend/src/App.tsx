import { useEffect, useState } from 'react';
import './App.css';

const SEVERITIES = ['low', 'medium', 'high', 'warning', 'critical', 'info'] as const;
type Severity = (typeof SEVERITIES)[number];

interface Status {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  createdAt: string;
}

const emptyForm = { title: '', message: '', severity: 'info' as Severity };

function App() {
  const [form, setForm] = useState(emptyForm);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [loading, setLoading] = useState(true);    // loading the initial feed
  const [submitting, setSubmitting] = useState(false); // posting a new status
  const [error, setError] = useState<string | null>(null);

  // Load the existing feed once, when the component first mounts.
  useEffect(() => {
    async function loadStatuses() {
      try {
        const res = await fetch('/api/statuses');
        if (!res.ok) throw new Error('Failed to load statuses.');
        setStatuses(await res.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    }
    loadStatuses();
  }, []);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/statuses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? 'Failed to post status.');
      }

      const created: Status = await res.json();
      setStatuses((prev) => [created, ...prev]); // prepend → newest first
      setForm(emptyForm);                          // clear form on success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  // Disable submit when required fields are empty (UX, not validation).
  const canSubmit = form.title.trim() !== '' && form.message.trim() !== '';

  return (
    <div className="page">
      <h1>Status Board</h1>

      <section className="form">
        <input
          type="text"
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <textarea
          placeholder="Message"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
        <select
          value={form.severity}
          onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}
        >
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button onClick={handleSubmit} disabled={submitting || !canSubmit}>
          {submitting ? 'Posting…' : 'Post status'}
        </button>

        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="feed">
        {loading ? (
          <p>Loading…</p>
        ) : statuses.length === 0 ? (
          <p>No statuses yet.</p>
        ) : (
          statuses.map((status) => (
            <article key={status.id} className={`status status--${status.severity}`}>
              <header>
                <span className="severity">{status.severity}</span>
                <h2>{status.title}</h2>
              </header>
              <p>{status.message}</p>
              <time>{new Date(status.createdAt).toLocaleString()}</time>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default App;