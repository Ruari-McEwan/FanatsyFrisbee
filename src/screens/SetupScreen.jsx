import { useState } from "react";
import { UFA_YEARS } from "../lib/constants.js";
import { createLeague } from "../lib/league.js";
import { DiscMark } from "../components/Icons.jsx";

export function SetupScreen({ onCreate }) {
  const [leagueName, setLeagueName] = useState("Thursday Roto");
  const [teamName, setTeamName] = useState("My Line");
  const [opponents, setOpponents] = useState(["Layout", "Huck Squad", "Break Mark"]);
  const [year, setYear] = useState(2026);
  const [sampleDraft, setSampleDraft] = useState(true);
  const [error, setError] = useState("");

  function updateOpponent(index, value) {
    setOpponents((current) => current.map((name, item) => (item === index ? value : name)));
  }

  function submit(event) {
    event.preventDefault();
    const rivals = opponents.map((name) => name.trim()).filter(Boolean);
    if (!leagueName.trim() || !teamName.trim()) {
      setError("Name the league and your team.");
      return;
    }
    if (rivals.length < 1) {
      setError("Add at least one rival so the categories have someone to rank.");
      return;
    }
    setError("");
    onCreate(
      createLeague({
        name: leagueName,
        year,
        userTeamName: teamName,
        opponentNames: rivals,
        sampleDraft,
      }),
    );
  }

  return (
    <form className="setup" onSubmit={submit}>
      <DiscMark />
      <p className="eyebrow">Category fantasy</p>
      <h1>Draft a line. Win the categories.</h1>
      <p className="lede">
        Seven starters, scored like rotisserie. Goals, assists, blocks, completion percentage,
        throwing yards, receiving yards, and turnovers each get their own ranking.
      </p>

      <label className="field">
        <span>League name</span>
        <input
          value={leagueName}
          maxLength={40}
          onChange={(event) => setLeagueName(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Your team</span>
        <input
          value={teamName}
          maxLength={32}
          onChange={(event) => setTeamName(event.target.value)}
        />
      </label>

      <div className="field">
        <span>Rivals</span>
        {opponents.map((name, index) => (
          <div className="opponent-row" key={index}>
            <input
              value={name}
              maxLength={32}
              aria-label={`Rival ${index + 1}`}
              onChange={(event) => updateOpponent(index, event.target.value)}
            />
            <button
              type="button"
              className="btn-ghost btn-small"
              disabled={opponents.length <= 1}
              onClick={() => setOpponents((current) => current.filter((_, item) => item !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn-ghost btn-small"
          disabled={opponents.length >= 7}
          onClick={() => setOpponents((current) => [...current, ""])}
        >
          Add a team
        </button>
      </div>

      <label className="field">
        <span>Season</span>
        <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
          {UFA_YEARS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={sampleDraft}
          onChange={(event) => setSampleDraft(event.target.checked)}
        />
        <span>
          Fill every roster with a sample snake draft so the board has real rankings. You can edit
          any team after. Your team picks first.
        </span>
      </label>

      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" className="btn-primary">
        Start league
      </button>
      <p className="hint setup-note">
        Stats come from the Ultimate Frisbee Association API for the season you pick. No account
        and no API key. A line is seven players. Three bench spots sit behind them and do not score.
      </p>
    </form>
  );
}
