//court details from OpenStreetMap, plus link to website if available
export default function CourtInfo({ court }) {
  const lights = court.lit === 'yes' ? 'Yes' : court.lit === 'no' ? 'No' : null

  const rows = [
    ['Hours', court.hours],
    ['Surface', court.surface],
    ['Lights', lights],
    ['Hoops', court.hoops],
    ['Address', court.address],
    ['Phone', court.phone],
  ].filter(([, value]) => value) // drop anything OpenStreetMap doesn't have

  return (
    <section className="modal-section">
      <h3>Court info</h3>
      {rows.length === 0 && !court.website ? (
        <p className="status">OpenStreetMap doesn't list details for this court yet.</p>
      ) : (
        <dl className="info-list">
          {rows.map(([label, value]) => (
            <div key={label} className="info-row">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {court.website && (
            <div className="info-row">
              <dt>Website</dt>
              <dd>
                <a href={court.website} target="_blank" rel="noreferrer">
                  Visit site
                </a>
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  )
}