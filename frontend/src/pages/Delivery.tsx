import React from 'react';
import { createDelivery, getEnrolledScreenings } from '../api';

export default function DeliveryPage() {
  const [screeningIds, setScreeningIds] = React.useState<string[]>([]);
  const [screeningId, setScreeningId] = React.useState('');
  const [message, setMessage] = React.useState('');

  React.useEffect(() => {
    void (async () => {
      const items = await getEnrolledScreenings();
      setScreeningIds(items);
      setScreeningId(items[0] || '');
    })();
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await createDelivery({ screeningId, deliveryData: { deliveredAt: new Date().toISOString() } });
      setMessage('Delivery saved successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save delivery.');
    }
  }

  return (
    <section className="card">
      <p className="eyebrow">Form 3</p>
      <h3>Delivery</h3>
      <form className="form-grid" onSubmit={submit}>
        <label>Enrolled Screening ID<select value={screeningId} onChange={(event) => setScreeningId(event.target.value)}>{screeningIds.map((item) => <option key={item}>{item}</option>)}</select></label>
        <button type="submit" disabled={!screeningId}>Save Delivery</button>
      </form>
      {message && <p className="message">{message}</p>}
    </section>
  );
}
