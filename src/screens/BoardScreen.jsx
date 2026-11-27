import { useMemo, useState } from "react";
import { formatCategoryValue, formatPoints, ordinal } from "../lib/format.js";
import { CATEGORIES, MIN_COMPLETION_ATTEMPTS } from "../lib/scoring.js";

export function BoardScreen({ standings, starterCount, anyRostered, onSampleDraft }) {
  const [categoryId, setCategoryId] = useState("goals");
  const category = CATEGORIES.find((item) => item.id === categoryId) || CATEGORIES[0];
  const user = standings.find((row) => row.isUser) || standings[0];
  const shortLine = (user?.starterIds.length || 0) < starterCount;

  const ranked = useMemo(() => {
    const rows = [...standings].sort(
      (left, right) =>
        right.categoryPoints[category.id] - left.categoryPoints[category.id] ||
        left.name.localeCompare(right.name),
    );
    let place = 1;
    return rows.map((row, index) => {
      if (
        index > 0 &&
        Math.abs(row.categoryPoints[category.id] - rows[index - 1].categoryPoints[category.id]) >
          0.001
      ) {
        place = index + 1;
      }
      return { ...row, categoryPlace: place };
    });
  }, [standings, category.id]);

  if (!user) return null;

  return (
    <div className="board">
      <section className="hero">
        <p className="eyebrow">{ordinal(user.place)} of {standings.length}</p>
        <h2>{formatPoints(user.total)}</h2>
        <p>Category points. Best in a category earns {standings.length}.</p>
      </section>

      {shortLine ? (
        <div className="callout">
          <p>
            Your starting line has {user.starterIds.length} of {starterCount}. Empty slots add
            nothing, and bench players do not count.
          </p>
          {!anyRostered ? (
            <button type="button" className="btn-primary btn-inline" onClick={onSampleDraft}>
              Run a sample draft
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="matrix-wrap">
        <table className="matrix" aria-label="Category standings">
          <thead>
            <tr>
              <th className="team" scope="col">
                Team
              </th>
              {CATEGORIES.map((item) => (
                <th
                  key={item.id}
                  scope="col"
                  className={`num${item.id === categoryId ? " is-on" : ""}${item.higherIsBetter ? "" : " is-low"}`}
                >
                  <button
                    type="button"
                    aria-pressed={item.id === categoryId}
                    onClick={() => setCategoryId(item.id)}
                  >
                    {item.short}
                  </button>
                </th>
              ))}
              <th className="num" scope="col">
                Tot
              </th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => (
              <tr key={row.id} className={row.isUser ? "is-user" : ""}>
                <th className="team" scope="row">
                  <span className="team-block">
                    <span className="place">{row.place}</span>
                    <span className="team-name">
                      {row.name}
                      {row.isUser ? <em className="you-tag">You</em> : null}
                    </span>
                  </span>
                </th>
                {CATEGORIES.map((item) => (
                  <td key={item.id} className="num">
                    <span className="cell">
                      <span className="cell-stat">{formatCategoryValue(item.id, row.line)}</span>
                      <span className="cell-pts">{formatPoints(row.categoryPoints[item.id])}</span>
                    </span>
                  </td>
                ))}
                <td className="num">
                  <span className="cell">
                    <span className="cell-stat">{formatPoints(row.total)}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint table-note">
        White numbers are season totals for the starters. Gold numbers are the points earned in
        that category. Swipe the board sideways, then tap a column.
      </p>

      <section className="detail" aria-label={category.label}>
        <div className="detail-head">
          <h2>{category.label}</h2>
          <p>{category.higherIsBetter ? "More is better" : "Fewer is better"}</p>
        </div>
        {category.id === "completion" ? (
          <p className="hint">
            Lines need {MIN_COMPLETION_ATTEMPTS} combined throw attempts. Under that, they rank
            last so a tiny sample cannot win the category.
          </p>
        ) : null}
        <ol>
          {ranked.map((row) => (
            <li key={row.id} className={row.isUser ? "is-user" : ""}>
              <span className="place">{row.categoryPlace}</span>
              <span className="team-name">{row.name}</span>
              <span className="stat">
                <strong>{formatCategoryValue(category.id, row.line)}</strong>
                <span>{formatPoints(row.categoryPoints[category.id])} pts</span>
                {category.id === "completion" ? (
                  <small>
                    {row.line.throwAttempts < MIN_COMPLETION_ATTEMPTS
                      ? `${row.line.completions}/${row.line.throwAttempts} · needs ${MIN_COMPLETION_ATTEMPTS}`
                      : `${row.line.completions}/${row.line.throwAttempts}`}
                  </small>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
