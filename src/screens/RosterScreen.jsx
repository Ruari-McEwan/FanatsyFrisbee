import { divisionColor } from "../lib/constants.js";
import { formatCategoryValue, playerName } from "../lib/format.js";
import { CATEGORIES, lineForIds, lineFromStat } from "../lib/scoring.js";
import { TeamSwitcher } from "../components/TeamSwitcher.jsx";

export function RosterScreen({
  teams,
  managedTeam,
  onManageTeam,
  playersById,
  teamById,
  stats,
  starterCount,
  benchCount,
  onOpenPlayer,
  onBrowse,
}) {
  const line = lineForIds(managedTeam.starterIds, stats);

  return (
    <div>
      <TeamSwitcher
        teams={teams}
        value={managedTeam.id}
        onChange={onManageTeam}
        label="Roster"
      />
      <p className="hint roster-note">
        Starters score. The bench is a holding spot until you move someone into the line.
      </p>
      <dl className="totals">
        {CATEGORIES.map((category) => (
          <div key={category.id}>
            <dt>{category.short}</dt>
            <dd>{formatCategoryValue(category.id, line)}</dd>
          </div>
        ))}
      </dl>
      <SlotList
        title="Starters"
        note={`${managedTeam.starterIds.length}/${starterCount}`}
        ids={managedTeam.starterIds}
        count={starterCount}
        playersById={playersById}
        teamById={teamById}
        stats={stats}
        onOpenPlayer={onOpenPlayer}
        onBrowse={onBrowse}
      />
      <SlotList
        title="Bench"
        note={`${managedTeam.benchIds.length}/${benchCount}`}
        ids={managedTeam.benchIds}
        count={benchCount}
        playersById={playersById}
        teamById={teamById}
        stats={stats}
        onOpenPlayer={onOpenPlayer}
        onBrowse={onBrowse}
      />
    </div>
  );
}

function SlotList({
  title,
  note,
  ids,
  count,
  playersById,
  teamById,
  stats,
  onOpenPlayer,
  onBrowse,
}) {
  const slots = Array.from({ length: count }, (_, index) => ids[index] || null);
  return (
    <section>
      <header className="section-head">
        <h2>{title}</h2>
        <p>{note}</p>
      </header>
      <ul className="slots">
        {slots.map((playerId, index) => {
          if (!playerId) {
            return (
              <li key={`${title}-empty-${index}`}>
                <button type="button" className="player-row is-empty" onClick={onBrowse}>
                  <span className="jersey">{index + 1}</span>
                  <span className="player-copy">
                    <strong>Open slot</strong>
                    <small>Find a player</small>
                  </span>
                </button>
              </li>
            );
          }
          const player = playersById[playerId];
          const ufaTeam = player ? teamById[player.teamID] : null;
          const statLine = lineFromStat(stats[playerId]);
          return (
            <li key={playerId}>
              <button type="button" className="player-row" onClick={() => onOpenPlayer(playerId)}>
                <span
                  className="stripe"
                  style={{ background: divisionColor(ufaTeam?.division?.divisionID) }}
                />
                <span className="jersey">{player?.jerseyNumber ? `#${player.jerseyNumber}` : index + 1}</span>
                <span className="player-copy">
                  <strong>{playerName(player)}</strong>
                  <small>
                    {ufaTeam?.abbrev || "UFA"} · G {statLine.goals} · A {statLine.assists} · BLK{" "}
                    {statLine.blocks} · TO {statLine.turnovers}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
