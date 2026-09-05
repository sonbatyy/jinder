import type { Tone } from "@/components/marketing";

export type MetroLine = {
  label: string;
  tone: Tone;
  stations: { title: string; body: string }[];
};

/**
 * Two lines on a transit map: the candidate's and the company's, running in
 * parallel and converging on a shared interchange, which is the match.
 *
 * It replaces the tabbed switch because the whole point of the product is
 * that both journeys are happening at once and meet in the middle. A switch
 * hid one of them; the map shows the pair and where they join.
 *
 * Each line's rail fills downward when it scrolls into view, and the stations
 * arrive in sequence behind it.
 */
export function MetroMap({
  lines,
  interchange,
}: {
  lines: [MetroLine, MetroLine];
  interchange: { title: string; body: string };
}) {
  return (
    <div className="metro">
      <div className="metro-lines">
        {lines.map((line) => (
          <div
            key={line.label}
            className="metro-line"
            style={{ ["--hue" as string]: `var(--tone-${line.tone})` }}
          >
            <p className="metro-line-label">
              <span className="metro-line-chip" aria-hidden />
              {line.label}
            </p>

            <div className="metro-track">
              <span className="metro-rail" aria-hidden data-reveal>
                <span className="metro-rail-fill" />
              </span>

              <ol className="metro-stations" data-reveal-stagger data-reveal-step="90">
                {line.stations.map((station) => (
                  <li key={station.title} className="metro-station">
                    <span className="metro-marker" aria-hidden />
                    <div className="metro-station-body">
                      <h4 className="text-sm font-semibold">{station.title}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{station.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ))}
      </div>

      {/* the two rails curving into one another, then a shared stem down into
          the interchange, so the heart is a stop on the line rather than a
          badge floating under it */}
      <div className="metro-junction" aria-hidden data-reveal>
        <span
          className="metro-elbow metro-elbow--start"
          style={{ ["--hue" as string]: `var(--tone-${lines[0].tone})` }}
        />
        <span
          className="metro-elbow metro-elbow--end"
          style={{ ["--hue" as string]: `var(--tone-${lines[1].tone})` }}
        />
        <span className="metro-stem" />
      </div>

      {/* the interchange */}
      <div className="metro-interchange" data-reveal>
        <span className="metro-seal">
          <span className="metro-ping" aria-hidden />
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 21S3.5 15.6 3.5 9.8C3.5 6.6 6 4 9.1 4c1.6 0 3.1.7 4.1 1.9A5.4 5.4 0 0 1 17.3 4c3.1 0 5.6 2.6 5.6 5.8C22.9 15.6 12 21 12 21Z" />
          </svg>
        </span>
        <div>
          <h4 className="font-semibold">{interchange.title}</h4>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">{interchange.body}</p>
        </div>
      </div>
    </div>
  );
}
