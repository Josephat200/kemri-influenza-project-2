import React from 'react';
import { createEnrolment, getEligibleScreenings, type Screening } from '../api';

export default function EnrolmentPage() {
  const [eligible, setEligible] = React.useState<Screening[]>([]);
  const [screeningId, setScreeningId] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void (async () => {
      try {
        const items = await getEligibleScreenings();
        setEligible(items);
        setScreeningId(items[0]?.screeningId || '');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await createEnrolment({ screeningId, demographics: { enrolledAt: new Date().toISOString() } });
      setMessage('Enrolment saved successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save enrolment.');
    }
  }

  return (
    <section className="card">
      <p className="eyebrow">Form 2</p>
      <h3>Enrolment</h3>
      <form className="form-grid" onSubmit={submit}>
        <label>Eligible Screening ID<select value={screeningId} onChange={(event) => setScreeningId(event.target.value)} disabled={loading}>{eligible.map((item) => <option key={item.screeningId}>{item.screeningId}</option>)}</select></label>
        <button type="submit" disabled={loading || !screeningId}>Save Enrolment</button>
      </form>
      {message && <p className="message">{message}</p>}
    </section>
  );
}
