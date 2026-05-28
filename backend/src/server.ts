import express, { Request, Response } from 'express';
import cors from 'cors';
import { randomUUID } from 'crypto';

const app = express();
const PORT = 4000;

// Allow the Vite frontend to call this API, and parse JSON request bodies.
app.use(cors());
app.use(express.json());

// The fixed set of severities the form is allowed to send.
const SEVERITIES = ['low', 'medium', 'high', 'warning', 'critical', 'info'] as const;
type Severity = (typeof SEVERITIES)[number];

interface Status {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  createdAt: string; // ISO timestamp, used for sorting newest-first
}

// In-memory store. Resets when the server restarts — fine for this assessment.
const statuses: Status[] = [];

// Health check: lets you confirm the server is up independent of any data.
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Return all statuses, newest first.
app.get('/api/statuses', (_req: Request, res: Response) => {
  const sorted = [...statuses].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json(sorted);
});

// Create a new status after validating the input.
app.post('/api/statuses', (req: Request, res: Response) => {
  const { title, message, severity } = req.body ?? {};

  // Validate: title and message must be non-empty strings,
  // severity must be one of the allowed values.
  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required.' });
  }
  if (typeof message !== 'string' || message.trim() === '') {
    return res.status(400).json({ error: 'Message is required.' });
  }
  if (!SEVERITIES.includes(severity)) {
    return res.status(400).json({ error: 'Invalid severity.' });
  }

  const status: Status = {
    id: randomUUID(),
    title: title.trim(),
    message: message.trim(),
    severity,
    createdAt: new Date().toISOString(),
  };

  statuses.push(status);
  res.status(201).json(status); // 201 Created, return the new resource
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});