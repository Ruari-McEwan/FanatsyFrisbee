import { useEffect, useRef } from "react";
import { formatCount, formatPercent, playerName, teamRecord } from "../lib/format.js";
import { lineFromStat } from "../lib/scoring.js";

export function PlayerSheet({
  player,
  box,
  ufaTeam,
  owner,
  managedTeam,
  starterCount,
  benchCount,
  onClose,
  onAdd,
  onDrop,
  onMove,
}) {
  const closeRef = useRef(null);
  const line = lineFromStat(box);
  const onLine = owner?.starterIds.includes(player.playerID);
  const onBench = owner?.benchIds.includes(player.playerID);
  const rosterOpen =
    managedTeam.starterIds.length < starterCount || managedTeam.benchIds.length < benchCount;
  const startersFull = owner ? owner.starterIds.length >= starterCount : false;
  const benchFull = owner ? owner.benchIds.length >= benchCount : false;

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const tiles = [
    { label: "Goals", value: formatCount(line.goals) },
    { label: "Assists", value: formatCount(line.assists) },
    { label: "Blocks", value: formatCount(line.blocks) },
    {
      label: "Completion",
      value: formatPercent(line.completion),
      hint: line.throwAttempts ? `${formatCount(line.completions)}/${formatCount(line.throwAttempts)}` : "No throws",
    },
    { label: "Throwing yards", value: formatCount(line.throwingYards) },
    { label: "Receiving yards", value: formatCount(line.receivingYards) },
    { label: "Turnovers", value: formatCount(line.turnovers), hint: "Throwaways + stalls", low: true },
  ];

  const teamLabel = ufaTeam ? `${ufaTeam.fullName} · ${teamRecord(ufaTeam)}` : "UFA";
  const roleLabel = owner
    ? `${onLine ? "Starter" : "Bench"} on ${owner.name}`
    : "Free agent";

  return (
    <div className="sheet-layer">
      <button className="sheet-backdrop" type="button" aria-label="Close player" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="player-sheet-title">
        <div className="grabber" />
        <div className="sheet-top">
          <h2 id="player-sheet-title">{playerName(player)}</h2>
          <button ref={closeRef} type="button" className="linkish" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="meta">
          {teamLabel}
          {player.jerseyNumber ? ` · #${player.jerseyNumber}` : ""}
          {" · "}
          {roleLabel}
        </p>
        <div className="tiles">
          {tiles.map((tile) => (
            <article key={tile.label} className={tile.low ? "is-low" : ""}>
              <h3>{tile.label}</h3>
              <strong>{tile.value}</strong>
              {tile.hint ? <small>{tile.hint}</small> : null}
            </article>
          ))}
        </div>
        <div className="sheet-actions">
          {!owner && (
            <button type="button" className="btn-primary" disabled={!rosterOpen} onClick={onAdd}>
              {rosterOpen ? `Add to ${managedTeam.name}` : `${managedTeam.name} is full`}
            </button>
          )}
          {owner && onBench ? (
            <button
              type="button"
              className="btn-primary"
              disabled={startersFull}
              onClick={() => onMove("starter")}
            >
              {startersFull ? "Starting line is full" : "Move to starters"}
            </button>
          ) : null}
          {owner && onLine ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={benchFull}
              onClick={() => onMove("bench")}
            >
              {benchFull ? "Bench is full" : "Move to bench"}
            </button>
          ) : null}
          {owner ? (
            <button type="button" className="btn-danger" onClick={onDrop}>
              Drop from {owner.name}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
