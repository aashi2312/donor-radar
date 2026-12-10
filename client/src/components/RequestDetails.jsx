// Patient / address / contact block shown to signed-in donors (before and after accepting)
export default function RequestDetails({ details }) {
  if (!details || !(details.patientName || details.address || details.contactPhone)) return null;
  return (
    <dl className="detail-list">
      <div><dt>Patient</dt><dd>{details.patientName || '--'}</dd></div>
      <div><dt>Hospital address</dt><dd>{details.address || '--'}</dd></div>
      <div><dt>Contact number</dt><dd>{details.contactPhone ? <a href={`tel:${details.contactPhone}`}>{details.contactPhone}</a> : '--'}</dd></div>
    </dl>
  );
}
