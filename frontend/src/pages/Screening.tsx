import React from 'react';
import { createScreening } from '../api';

const facilities = ['Bondo', 'Siaya', 'Kuoyo', 'Lumumba'];
const minDob = '1972-01-01';
const maxDob = '2006-01-01';

function calculateAgeParts(dob: string, atDate: string) {
  if (!dob || !atDate) return { years: '', months: '' };
  const birth = new Date(`${dob}T00:00:00`);
  const at = new Date(`${atDate}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(at.getTime()) || birth > at) {
    return { years: '', months: '' };
  }

  let years = at.getFullYear() - birth.getFullYear();
  let months = at.getMonth() - birth.getMonth();
  if (at.getDate() < birth.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return { years: '', months: '' };
  return { years: String(years), months: String(months) };
}

export default function ScreeningPage() {
  const [form, setForm] = React.useState({
    screeningId: '',
    dateInterview: new Date().toISOString().slice(0, 10),
    healthFacility: facilities[0],
    dob: '',
    ageYears: '',
    ageMonths: '',
  });
  const [message, setMessage] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const age = calculateAgeParts(form.dob, form.dateInterview);
    setForm((current) => ({ ...current, ageYears: age.years, ageMonths: age.months }));
  }, [form.dob, form.dateInterview]);

  const updateForm = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await createScreening({
        screeningId: form.screeningId,
        dateInterview: new Date(form.dateInterview).toISOString(),
        healthFacility: form.healthFacility,
        dob: form.dob ? new Date(form.dob).toISOString() : null,
        ageYears: form.ageYears ? Number(form.ageYears) : null,
        ageMonths: form.ageMonths ? Number(form.ageMonths) : null,
        studyEligibility: true,
        consented: true,
      });
      setMessage('Screening saved successfully.');
      setForm((current) => ({ ...current, screeningId: '' }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save screening.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <p className="eyebrow">Form 1</p>
          <h3>Screening</h3>
        </div>
      </div>
      <form className="form-grid" onSubmit={submit}>
        <label>Screening ID<input value={form.screeningId} onChange={(event) => updateForm({ screeningId: event.target.value })} required /></label>
        <label>
          Date of interview
          <input type="date" value={form.dateInterview} onChange={(event) => updateForm({ dateInterview: event.target.value })} required />
          <small>Auto-filled to today; editable.</small>
        </label>

        <div>
          <span>Health facility</span>
          <div style={{ display: 'flex', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
            {facilities.map((facility) => (
              <label key={facility} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'inherit' }}>
                <input
                  type="checkbox"
                  checked={form.healthFacility === facility}
                  onChange={() => updateForm({ healthFacility: facility })}
                />
                {facility}
              </label>
            ))}
          </div>
        </div>

        <label>
          Date of birth
          <input type="date" min={minDob} max={maxDob} value={form.dob} onChange={(event) => updateForm({ dob: event.target.value })} />
          <small>Allowed range: 1972-01-01 to 2006-01-01.</small>
        </label>

        <label>Age years<input type="number" min="0" value={form.ageYears} readOnly /></label>
        <label>Age months<input type="number" min="0" max="11" value={form.ageMonths} readOnly /></label>
        <button disabled={saving} type="submit">{saving ? 'Saving...' : 'Save Screening'}</button>
      </form>
      {message && <p className="message">{message}</p>}
    </section>
  );
}
