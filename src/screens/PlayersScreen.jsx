import { useMemo, useState } from "react";
import { DIVISIONS, divisionColor } from "../lib/constants.js";
import { formatCategoryValue, playerName } from "../lib/format.js";
import { CATEGORIES, MIN_COMPLETION_ATTEMPTS, hasProduction, lineFromStat } from "../lib/scoring.js";
import { TeamSwitcher } from "../components/TeamSwitcher.jsx";

function sortValue(category, line) {
  if (category.id === "completion" && line.throwAttempts < MIN_COMPLETION_ATTEMPTS) return null;
  return line[category.id];
}

export function PlayersScreen({
  players,
  stats,
  teams,
  teamById,
  ownerByPlayer,
  fantasyTeams,
  managedTeam,
  onManageTeam,
  onOpenPlayer,
  onAdd,
}) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("all");
  const [teamId, setTeamId] = useState("all");
  const [sort, setSort] = useState("goals");

  const category = CATEGORIES.find((item) => item.id === sort) || CATEGORIES[0];

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = players;
    if (division !== "all") {
      list = list.filter((player) => teamById[player.teamID]?.division?.divisionID === division);
    }
    if (teamId !== "all") list = list.filter((player) => player.teamID === teamId);
    if (needle) {
      list = list.filter((player) => {
        const team = teamById[player.teamID];
        const haystack = `${player.firstName} ${player.lastName} ${team?.fullName || ""} ${team?.name || ""} ${team?.abbrev || ""}`.toLowerCase();
        return haystack.includes(needle);
      });
    }
    return [...list].sort((left, right) => {
      const leftLine = lineFromStat(stats[left.playerID]);
      const rightLine = lineFromStat(stats[right.playerID]);
      const leftPlayed = hasProduction(leftLine) ? 1 : 0;
      const rightPlayed = hasProduction(rightLine) ? 1 : 0;
      if (leftPlayed !== rightPlayed) return rightPlayed - leftPlayed;
      const leftValue = sortValue(category, leftLine);
      const rightValue = sortValue(category, rightLine);
      const leftMissing = leftValue == null;
      const rightMissing = rightValue == null;
      if (leftMissing !== rightMissing) return leftMissing ? 1 : -1;
      if (!leftMissing && leftValue !== rightValue) {
        return category.higherIsBetter ? rightValue - leftValue : leftValue - rightValue;
      }
      return left.lastName.localeCompare(right.lastName) || left.firstName.localeCompare(right.firstName);
    });
  }, [players, stats, teamById, query, division, teamId, category]);

  const limit = query.trim() ? 80 : 40;
  const visible = results.slice(0, limit);
  const visibleDivisions = DIVISIONS.filter(
    (item) => division === "all" || item.id === division,
  );

  function chooseDivision(next) {
    setDivision(next);
    if (next !== "all" && teamId !== "all" && teamById[teamId]?.division?.divisionID !== next) {
      setTeamId("all");
    }
  }

  return (
    <div>
      <TeamSwitcher
        teams={fantasyTeams}
        value={managedTeam.id}
        onChange={onManageTeam}
        label="Adding to"
      />
      <div className="filters">
        <label className="field">
          <span>Search</span>
          <input
            type="search"
            value={query}
            placeholder="Player or team"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="chips" role="group" aria-label="Division">
          <button
            type="button"
            className={division === "all" ? "is-on" : ""}
            onClick={() => chooseDivision("all")}
          >
            All
          </button>
          {DIVISIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={division === item.id ? "is-on" : ""}
              onClick={() => chooseDivision(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="split">
          <label className="field">
            <span>Team</span>
            <select value={teamId} onChange={(event) => setTeamId(event.target.value)}>
              <option value="all">All teams</option>
              {visibleDivisions.map((item) => (
                <optgroup key={item.id} label={item.name}>
                  {teams
                    .filter((team) => team.division.divisionID === item.id)
                    .map((team) => (
                      <option key={team.teamID} value={team.teamID}>
                        {team.city} {team.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="count-line">
        Showing {visible.length} of {results.length}. Starters fill before the bench.
      </p>
      {visible.length === 0 ? <p className="hint empty-copy">No players match that search.</p> : null}
      <ul className="results">
        {visible.map((player) => {
          const team = teamById[player.teamID];
          const owner = ownerByPlayer[player.playerID];
          const statLine = lineFromStat(stats[player.playerID]);
          return (
            <li key={player.playerID} className="result">
              <button type="button" className="player-row" onClick={() => onOpenPlayer(player.playerID)}>
                <span
                  className="stripe"
                  style={{ background: divisionColor(team?.division?.divisionID) }}
                />
                <span className="jersey">{player.jerseyNumber ? `#${player.jerseyNumber}` : "—"}</span>
                <span className="player-copy">
                  <strong>{playerName(player)}</strong>
                  <small>
                    {team?.abbrev || "UFA"} · {formatCategoryValue(category.id, statLine)} {category.short}
                    {owner ? ` · ${owner.isUser ? "Your line" : owner.name}` : ""}
                  </small>
                </span>
              </button>
              <button
                type="button"
                className="add-btn"
                disabled={Boolean(owner)}
                onClick={() => onAdd(player.playerID)}
              >
                {owner ? "On" : "Add"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
