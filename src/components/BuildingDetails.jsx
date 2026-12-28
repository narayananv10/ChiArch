import { useEffect, useState } from 'react';
import { getLandmarkDetails } from '../lib/buildings.js';
import { summarize } from '../lib/summary.js';

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : null;

const ExternalLink = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** Expanded content of a building card. Landmarks load their official description on open. */
export default function BuildingDetails({ building: b }) {
  const [details, setDetails] = useState(null);

  useEffect(() => {
    if (!b.landmarkId) return;
    let current = true;
    getLandmarkDetails(b.landmarkId)
      .then((d) => current && setDetails(d))
      .catch(() => {}); // the summary from City records still shows
    return () => {
      current = false;
    };
  }, [b.landmarkId]);

  // Survey style first; otherwise the style the City's landmark page links to
  const styles = b.styles.length ? b.styles : details?.styles ?? [];
  const summary = summarize(b, styles);
  const year = details?.yearBuilt || b.yearBuilt;

  const facts = [
    ['Address', b.address],
    ['Built', year || 'Not recorded'],
    ['Architect', b.architect || 'Not recorded'],
    ['Style', styles.map((s) => s.name).join(', ') || 'Not recorded'],
    ['Type', b.type],
    ['Chicago Landmark', b.landmarkDate && `Since ${formatDate(b.landmarkDate)}`],
    ['National', b.nationalRegister],
    ['Survey rating', b.chrsMeaning],
  ].filter(([, v]) => v);

  return (
    <div className="details">
      {details?.photo && (
        <figure className="details-photo">
          <img src={details.photo} alt={details.photoAlt || b.name || 'Building photo'} loading="lazy" />
          <figcaption>Photo: Commission on Chicago Landmarks</figcaption>
        </figure>
      )}

      {b.historicName && b.historicName !== b.name && <p className="details-historic">Historically: {b.historicName}</p>}

      <section>
        {details?.description ? (
          <>
            <p className="details-text">{details.description}</p>
            <p className="details-source">
              Official description, Commission on Chicago Landmarks ·{' '}
              <ExternalLink href={details.url}>View on the City&apos;s site →</ExternalLink>
            </p>
            {details.moreLinks?.length > 0 && (
              <p className="details-source">
                More: {details.moreLinks.map((l, i) => (
                  <span key={l.url}>
                    {i > 0 && ' · '}
                    <ExternalLink href={l.url}>{l.label}</ExternalLink>
                  </span>
                ))}
              </p>
            )}
          </>
        ) : summary ? (
          <>
            <p className="details-text">{summary}</p>
            <p className="details-source">Summary of City of Chicago records</p>
          </>
        ) : null}
      </section>

      <dl className="facts">
        {facts.map(([k, v]) => (
          <div key={k} className={`fact${String(v).length > 34 ? ' fact-wide' : ''}`}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {styles
        .filter((s) => s.guide)
        .map((s) => (
          <details className="style-guide" key={s.name}>
            <summary>About the {s.name} style</summary>
            {s.guide.summary && <p>{s.guide.summary}</p>}
            {s.guide.characteristics?.length > 0 && (
              <>
                <p className="style-guide-label">Look for:</p>
                <ul>
                  {s.guide.characteristics.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="details-source">
              From the City&apos;s <ExternalLink href={s.guide.url}>Architectural Style Guide</ExternalLink>
            </p>
          </details>
        ))}

      <div className="details-actions">
        <a
          className="btn btn-ghost btn-small"
          href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}&travelmode=walking`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Walking directions
        </a>
      </div>
    </div>
  );
}
