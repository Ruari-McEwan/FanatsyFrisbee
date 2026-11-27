import { useEffect, useState } from "react";
import { UFA_YEARS } from "../lib/constants.js";
import { rostersHavePlayers } from "../lib/league.js";
import { CATEGORIES, MIN_COMPLETION_ATTEMPTS } from "../lib/scoring.js";

const CATEGORY_COPY = {
  goals: "Goals caught. A Callahan the player catches is already included.",
  assists: "Throws that lead directly to a goal.",
  blocks: "Blocks. A Callahan the player catches is already included.",
  completion: `Completions divided by throw attempts, pooled across the starters. Lines under ${MIN_COMPLETION_ATTEMPTS} attempts rank last.`,
  throwingYards: "Vertical yards on throws, which is how the UFA records them.",
  receivingYards: "Vertical receiving yards, which is how the UFA records them.",
  turnovers:
    "Throwaways plus stalls. A Callahan thrown is already inside throwaways. Drops are not added, because that pass was completed.",
};

function NameField({ label, value, onCommit }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={text}
        maxLength={40}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          const trimmed = text.trim();
          if (!trimmed) {
            setText(value);
            return;
          }
          onCommit(trimmed);
        }}
      />
    </label>
  );
}

export function LeagueScreen({
  league,
  playerCount,
  onRenameLeague,
  onRenameTeam,
  onSampleDraft,
  onApplyYear,
  onRefresh,
  onReset,
}) {
  const [year, setYear] = useState(league.year);
  const [confirmYear, setConfirmYear] = useState(false);
  const [confirmDraft, setConfirmDraft] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const filled = rostersHavePlayers(league);
  const yearDirty = Number(year) !== Number(league.year);

  return (
    <div className="stack">
      <NameField label="League name" value={league.name} onCommit={onRenameLeague} />
      {league.teams.map((team) => (
        <NameField
          key={team.id}
          label={team.isUser ? "Your team" : "Rival"}
          value={team.name}
          onCommit={(name) => onRenameTeam(team.id, name)}
        />
      ))}

      <label className="field">
        <span>Season</span>
        <select
          value={year}
          onChange={(event) => {
            setYear(Number(event.target.value));
            setConfirmYear(false);
          }}
        >
          {UFA_YEARS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      {yearDirty ? (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            if (filled && !confirmYear) {
              setConfirmYear(true);
              return;
            }
            onApplyYear(Number(year));
          }}
        >
          {filled && confirmYear ? `Clear rosters and load ${year}` : `Load the ${year} season`}
        </button>
      ) : null}

      <p className="hint">
        {playerCount} active players loaded from the {league.year} UFA season. A starting line is{" "}
        {league.starterCount}, with {league.benchCount} on the bench.
      </p>
      <button type="button" className="btn-ghost" onClick={onRefresh}>
        Refresh stats from UFA
      </button>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => {
          if (filled && !confirmDraft) {
            setConfirmDraft(true);
            return;
          }
          setConfirmDraft(false);
          onSampleDraft();
        }}
      >
        {filled && confirmDraft ? "Replace every roster" : "Run a sample snake draft"}
      </button>
      <p className="hint">
        The sample draft snakes through every team so the board is full. Your team picks first.
        Swap anyone afterward.
      </p>

      <section className="rules" aria-label="Scoring">
        <h2>How categories work</h2>
        <p className="hint">
          Each category is ranked on its own. In this {league.teams.length}-team league the best
          line earns {league.teams.length} points and the last line earns 1. Ties split the points
          for the places they share. Only starters count.
        </p>
        {CATEGORIES.map((category) => (
          <article key={category.id}>
            <h3>{category.label}</h3>
            <p>
              {category.higherIsBetter ? "Higher finishes first. " : "Lower finishes first. "}
              {CATEGORY_COPY[category.id]}
            </p>
          </article>
        ))}
      </section>

      <p className="hint">
        Live data comes from the UFA Stats API. This frame scores the full season. The same seven
        categories can later be pointed at one week by summing player game stats for that week’s
        games.
      </p>

      <button
        type="button"
        className="btn-danger"
        onClick={() => {
          if (!confirmReset) {
            setConfirmReset(true);
            return;
          }
          onReset();
        }}
      >
        {confirmReset ? "Erase this league" : "Reset league"}
      </button>
    </div>
  );
}
