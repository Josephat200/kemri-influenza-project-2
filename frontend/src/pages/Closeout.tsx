import React from 'react';
import { createCloseout, getScreenings } from '../api';

const reasons = [
  'Completed study visits',
  'Participation terminated prior to completion of study visits',
  'Screen failure before enrolment',
  'Lost to follow-up',
];

export default function CloseoutPage() {
  const [screenings, setScreenings] = React.useState<string[]>([]);
  const [screeningId, setScreeningId] = React.useState('');
  const [status, setStatus] = React.useState(reasons[0]);
  const [message, setMessage] = React.useState('');

  React.useEffect(() => {
    void (async () => {
      const items = await getScreenings();
      const ids = items.map((item) => item.screeningId);
      setScreenings(ids);
      setScreeningId(ids[0] || '');
    })();
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await createCloseout({ screeningId, status, closeoutData: { closedAt: new Date().toISOString() } });
      setMessage('Closeout saved successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save closeout.');
    }
  }

  return (
    <section className="card">
      <p className="eyebrow">Form 4</p>
      <h3>Closeout</h3>
      <form className="form-grid" onSubmit={submit}>
        <label>Screening ID<select value={screeningId} onChange={(event) => setScreeningId(event.target.value)}>{screenings.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Reason<select value={status} onChange={(event) => setStatus(event.target.value)}>{reasons.map((reason) => <option key={reason}>{reason}</option>)}</select></label>
        <button type="submit" disabled={!screeningId}>Save Closeout</button>
      </form>
      {message && <p className="message">{message}</p>}
    </section>
  );
}
