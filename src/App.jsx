import { useEffect, useMemo, useState } from "react";
import { useLeague } from "./hooks/useLeague.js";
import { useUfaData } from "./hooks/useUfaData.js";
import { DiscMark, IconBoard, IconLeague, IconLine, IconPlayers } from "./components/Icons.jsx";
import { PlayerSheet } from "./components/PlayerSheet.jsx";
import { playerName } from "./lib/format.js";
import {
  addPlayer,
  dropPlayer,
  findOwner,
  rankPlayerIds,
  renameLeague,
  renameTeam,
  rostersHavePlayers,
  setPlayerRole,
  snakeDraft,
} from "./lib/league.js";
import { buildStandings } from "./lib/scoring.js";
import { BoardScreen } from "./screens/BoardScreen.jsx";
import { LeagueScreen } from "./screens/LeagueScreen.jsx";
import { PlayersScreen } from "./screens/PlayersScreen.jsx";
import { RosterScreen } from "./screens/RosterScreen.jsx";
import { SetupScreen } from "./screens/SetupScreen.jsx";

const TABS = [
  { id: "board", label: "Board", icon: IconBoard },
  { id: "line", label: "Line", icon: IconLine },
  { id: "players", label: "Players", icon: IconPlayers },
  { id: "league", label: "League", icon: IconLeague },
];

export default function App() {
  const [league, setLeague] = useLeague();
  const data = useUfaData(league?.year);
  const [tab, setTab] = useState("board");
  const [notice, setNotice] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [managedTeamId, setManagedTeamId] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 3400);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!league) return;
    setManagedTeamId((current) => {
      if (current && league.teams.some((team) => team.id === current)) return current;
      return league.teams.find((team) => team.isUser)?.id || league.teams[0].id;
    });
  }, [league]);

  useEffect(() => {
    if (!league?.pendingDraft || data.status !== "ready") return;
    if (data.players.length === 0) {
      setLeague((current) => (current?.pendingDraft ? { ...current, pendingDraft: false } : current));
      setNotice("No players came back for this season.");
      return;
    }
    const ranked = rankPlayerIds(data.players, data.stats);
    setLeague((current) => {
      if (!current?.pendingDraft) return current;
      return { ...snakeDraft(current, ranked), pendingDraft: false };
    });
    setNotice("Sample draft is in. Only the seven starters count.");
  }, [league?.pendingDraft, data.status, data.players, data.stats, setLeague]);

  const teamById = useMemo(() => {
    const map = {};
    for (const team of data.teams) map[team.teamID] = team;
    return map;
  }, [data.teams]);

  const playersById = useMemo(() => {
    const map = {};
    for (const player of data.players) map[player.playerID] = player;
    return map;
  }, [data.players]);

  const ownerByPlayer = useMemo(() => {
    const map = {};
    if (!league) return map;
    for (const team of league.teams) {
      for (const playerId of [...team.starterIds, ...team.benchIds]) map[playerId] = team;
    }
    return map;
  }, [league]);

  const standings = useMemo(() => {
    if (!league || data.status !== "ready") return [];
    return buildStandings(league.teams, data.stats);
  }, [league, data.status, data.stats]);

  if (!league) {
    return (
      <div className="phone">
        <main className="screen">
          <SetupScreen onCreate={setLeague} />
        </main>
      </div>
    );
  }

  const managedTeam = league.teams.find((team) => team.id === managedTeamId) || league.teams[0];
  const selectedPlayer = playersById[selectedPlayerId] || null;
  const selectedOwner = selectedPlayer ? findOwner(league, selectedPlayer.playerID) : null;

  function handleAdd(playerId) {
    const owner = findOwner(league, playerId);
    const name = playerName(playersById[playerId]);
    if (owner) {
      setNotice(`${name} is already on ${owner.name}.`);
      return;
    }
    const result = addPlayer(league, managedTeam.id, playerId);
    if (result.status === "full") {
      setNotice(`${managedTeam.name} has no open slots.`);
      return;
    }
    setLeague(result.league);
    setNotice(
      result.status === "starter"
        ? `${name} added to ${managedTeam.name} starters.`
        : `${name} added to the ${managedTeam.name} bench.`,
    );
  }

  function handleDrop(playerId) {
    const owner = findOwner(league, playerId);
    if (!owner) return;
    setLeague(dropPlayer(league, owner.id, playerId));
    setNotice(`${playerName(playersById[playerId])} dropped from ${owner.name}.`);
  }

  function handleMove(playerId, role) {
    const owner = findOwner(league, playerId);
    if (!owner) return;
    const already =
      role === "starter" ? owner.starterIds.includes(playerId) : owner.benchIds.includes(playerId);
    if (already) return;
    const count = role === "starter" ? owner.starterIds.length : owner.benchIds.length;
    const cap = role === "starter" ? league.starterCount : league.benchCount;
    if (count >= cap) {
      setNotice(role === "starter" ? "No open starter slot on that team." : "No open bench slot on that team.");
      return;
    }
    setLeague(setPlayerRole(league, owner.id, playerId, role));
    setNotice(role === "starter" ? "Moved into the starting line." : "Moved to the bench. Bench stats do not count.");
  }

  function runSampleDraft() {
    if (data.status !== "ready" || data.players.length === 0) return;
    const ranked = rankPlayerIds(data.players, data.stats);
    setLeague((current) => ({ ...snakeDraft(current, ranked), pendingDraft: false }));
    setNotice("Sample draft replaced every roster.");
    setTab("board");
  }

  function applyYear(year) {
    setLeague((current) => ({
      ...current,
      year,
      pendingDraft: false,
      teams: current.teams.map((team) => ({ ...team, starterIds: [], benchIds: [] })),
    }));
    setSelectedPlayerId(null);
    setNotice(`Loaded the ${year} season. Rosters are clear.`);
    setTab("players");
  }

  let screen = null;
  if (data.status !== "ready") {
    screen = (
      <Status
        year={league.year}
        status={data.status}
        progress={data.progress}
        error={data.error}
        onRetry={data.refresh}
        onReset={() => setLeague(null)}
      />
    );
  } else if (tab === "board") {
    screen = (
      <BoardScreen
        standings={standings}
        starterCount={league.starterCount}
        anyRostered={rostersHavePlayers(league)}
        onSampleDraft={runSampleDraft}
      />
    );
  } else if (tab === "line") {
    screen = (
      <RosterScreen
        teams={league.teams}
        managedTeam={managedTeam}
        onManageTeam={setManagedTeamId}
        playersById={playersById}
        teamById={teamById}
        stats={data.stats}
        starterCount={league.starterCount}
        benchCount={league.benchCount}
        onOpenPlayer={setSelectedPlayerId}
        onBrowse={() => setTab("players")}
      />
    );
  } else if (tab === "players") {
    screen = (
      <PlayersScreen
        players={data.players}
        stats={data.stats}
        teams={data.teams}
        teamById={teamById}
        ownerByPlayer={ownerByPlayer}
        fantasyTeams={league.teams}
        managedTeam={managedTeam}
        onManageTeam={setManagedTeamId}
        onOpenPlayer={setSelectedPlayerId}
        onAdd={handleAdd}
      />
    );
  } else {
    screen = (
      <LeagueScreen
        league={league}
        playerCount={data.players.length}
        onRenameLeague={(name) => setLeague((current) => renameLeague(current, name))}
        onRenameTeam={(teamId, name) => setLeague((current) => renameTeam(current, teamId, name))}
        onSampleDraft={runSampleDraft}
        onApplyYear={applyYear}
        onRefresh={data.refresh}
        onReset={() => setLeague(null)}
      />
    );
  }

  return (
    <div className="phone">
      <header className="topbar">
        <div className="brand">
          <DiscMark />
          <div className="brand-copy">
            <h1>Fantasy Disc</h1>
            <p>{league.name}</p>
          </div>
        </div>
        <span className="season-pill">{league.year}</span>
      </header>
      <main className="screen">{screen}</main>
      <nav className="tabbar" aria-label="Primary">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
            >
              <Icon />
              {item.label}
            </button>
          );
        })}
      </nav>
      {notice ? (
        <div className="toast" role="status">
          {notice}
        </div>
      ) : null}
      {selectedPlayer ? (
        <PlayerSheet
          player={selectedPlayer}
          box={data.stats[selectedPlayer.playerID]}
          ufaTeam={teamById[selectedPlayer.teamID]}
          owner={selectedOwner}
          managedTeam={managedTeam}
          starterCount={league.starterCount}
          benchCount={league.benchCount}
          onClose={() => setSelectedPlayerId(null)}
          onAdd={() => handleAdd(selectedPlayer.playerID)}
          onDrop={() => handleDrop(selectedPlayer.playerID)}
          onMove={(role) => handleMove(selectedPlayer.playerID, role)}
        />
      ) : null}
    </div>
  );
}

function Status({ year, status, progress, error, onRetry, onReset }) {
  if (status === "error") {
    return (
      <div className="status">
        <h2>Stats did not load</h2>
        <p>{error}</p>
        <button type="button" className="btn-primary" onClick={onRetry}>
          Try again
        </button>
        <button type="button" className="btn-ghost" onClick={onReset}>
          Back to setup
        </button>
      </div>
    );
  }

  return (
    <div className="status">
      <div className="disc" />
      <p role="status">{progress || `Loading the ${year} season`}</p>
    </div>
  );
}
