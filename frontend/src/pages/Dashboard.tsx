import React from 'react';
import { getSummary } from '../api';
import { StatCard } from '../components/StatCard';

type DashboardSummary = Awaited<ReturnType<typeof getSummary>>;

export default function DashboardPage() {
  const [summary, setSummary] = React.useState<DashboardSummary>({ screenings: 0, enrolments: 0, deliveries: 0, closeouts: 0, byFacility: [] });

  React.useEffect(() => {
    void getSummary().then(setSummary);
  }, []);

  const totalSites = summary.byFacility.length;
  const progression = summary.screenings > 0 ? Math.round((summary.closeouts / summary.screenings) * 100) : 0;
  const dateLabel = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <section className="dashboard-shell">
      <div className="card dashboard-hero">
        <div>
          <p className="eyebrow">Operational dashboard</p>
          <h3>Influenza Program Performance Overview</h3>
          <p className="dashboard-lead">
            Official monitoring view for screening, enrolment, delivery, and closeout progress across participating facilities.
          </p>
        </div>
        <div className="hero-meta">
          <span>Reporting date</span>
          <strong>{dateLabel}</strong>
        </div>
      </div>

      <div className="dashboard-grid">
        <StatCard label="Screenings" value={summary.screenings} note="Initial assessments" />
        <StatCard label="Enrolments" value={summary.enrolments} note="Eligible and consented" />
        <StatCard label="Deliveries" value={summary.deliveries} note="Post-enrolment events" />
        <StatCard label="Closeouts" value={summary.closeouts} note="Completed/terminated" />
      </div>

      <div className="dashboard-two-col">
        <div className="card">
          <p className="eyebrow">Site summary</p>
          <h3>Performance by facility</h3>
          <div className="table-wrap">
            <div className="table-head">
              <span>Facility</span>
              <span>Screenings</span>
              <span>Enrolments</span>
              <span>Deliveries</span>
              <span>Closeouts</span>
            </div>
            {summary.byFacility.length === 0 && <p className="empty-row">No records yet.</p>}
            {summary.byFacility.map((item) => (
              <div className="table-row" key={item.facility}>
                <strong>{item.facility}</strong>
                <span>{item.screenings}</span>
                <span>{item.enrolments}</span>
                <span>{item.deliveries}</span>
                <span>{item.closeouts}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card workflow-card">
          <p className="eyebrow">Workflow status</p>
          <h3>Program progression</h3>
          <div className="workflow-item">
            <span>Active sites</span>
            <strong>{totalSites}</strong>
          </div>
          <div className="workflow-item">
            <span>Closeout completion</span>
            <strong>{progression}%</strong>
          </div>
          <div className="workflow-item">
            <span>Open participant flows</span>
            <strong>{Math.max(summary.screenings - summary.closeouts, 0)}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}