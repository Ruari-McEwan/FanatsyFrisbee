import { draftScore, lineFromStat } from "./scoring.js";

const STORAGE_KEY = "fantasy-disc-league";

export const STARTER_COUNT = 7;
export const BENCH_COUNT = 3;

function uid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return Math.random().toString(36).slice(2, 10);
}

function uniqueName(name, seen) {
  const base = name.trim();
  if (!base) return "";
  let next = base;
  let suffix = 2;
  while (seen.has(next.toLowerCase())) {
    next = `${base} ${suffix}`;
    suffix += 1;
  }
  seen.add(next.toLowerCase());
  return next;
}

export function createLeague({ name, year, userTeamName, opponentNames, sampleDraft }) {
  const seen = new Set();
  const names = [userTeamName, ...opponentNames]
    .map((teamName) => uniqueName(teamName || "", seen))
    .filter(Boolean);

  return {
    version: 1,
    name: (name || "").trim() || "Fantasy Disc",
    year: Number(year) || 2026,
    starterCount: STARTER_COUNT,
    benchCount: BENCH_COUNT,
    pendingDraft: Boolean(sampleDraft),
    teams: names.map((teamName, index) => ({
      id: uid(),
      name: teamName,
      isUser: index === 0,
      starterIds: [],
      benchIds: [],
    })),
  };
}

export function normalizeLeague(league) {
  if (!league || !Array.isArray(league.teams) || league.teams.length < 1) return null;
  const teams = league.teams.map((team, index) => ({
    id: team.id || uid(),
    name: team.name || `Team ${index + 1}`,
    isUser: Boolean(team.isUser),
    starterIds: Array.isArray(team.starterIds) ? team.starterIds : [],
    benchIds: Array.isArray(team.benchIds) ? team.benchIds : [],
  }));
  if (!teams.some((team) => team.isUser)) teams[0].isUser = true;
  return {
    version: 1,
    name: league.name || "Fantasy Disc",
    year: Number(league.year) || 2026,
    starterCount: league.starterCount || STARTER_COUNT,
    benchCount: league.benchCount || BENCH_COUNT,
    pendingDraft: Boolean(league.pendingDraft),
    teams,
  };
}

export function loadLeague() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeLeague(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLeague(league) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(league));
}

export function clearLeague() {
  localStorage.removeItem(STORAGE_KEY);
}

export function findOwner(league, playerId) {
  return (
    league.teams.find(
      (team) => team.starterIds.includes(playerId) || team.benchIds.includes(playerId),
    ) || null
  );
}

export function rostersHavePlayers(league) {
  return league.teams.some((team) => team.starterIds.length > 0 || team.benchIds.length > 0);
}

export function renameLeague(league, name) {
  const trimmed = name.trim();
  if (!trimmed) return league;
  return { ...league, name: trimmed };
}

export function renameTeam(league, teamId, name) {
  const trimmed = name.trim();
  if (!trimmed) return league;
  return {
    ...league,
    teams: league.teams.map((team) => (team.id === teamId ? { ...team, name: trimmed } : team)),
  };
}

export function addPlayer(league, teamId, playerId) {
  if (findOwner(league, playerId)) return { league, status: "owned" };
  let status = "full";
  const teams = league.teams.map((team) => {
    if (team.id !== teamId) return team;
    if (team.starterIds.length < league.starterCount) {
      status = "starter";
      return { ...team, starterIds: [...team.starterIds, playerId] };
    }
    if (team.benchIds.length < league.benchCount) {
      status = "bench";
      return { ...team, benchIds: [...team.benchIds, playerId] };
    }
    return team;
  });
  if (status !== "starter" && status !== "bench") return { league, status };
  return { league: { ...league, teams }, status };
}

export function dropPlayer(league, teamId, playerId) {
  return {
    ...league,
    teams: league.teams.map((team) => {
      if (team.id !== teamId) return team;
      return {
        ...team,
        starterIds: team.starterIds.filter((id) => id !== playerId),
        benchIds: team.benchIds.filter((id) => id !== playerId),
      };
    }),
  };
}

export function setPlayerRole(league, teamId, playerId, role) {
  return {
    ...league,
    teams: league.teams.map((team) => {
      if (team.id !== teamId) return team;
      const onStarter = team.starterIds.includes(playerId);
      const onBench = team.benchIds.includes(playerId);
      if (!onStarter && !onBench) return team;
      if (role === "starter" && onStarter) return team;
      if (role === "bench" && onBench) return team;
      if (role === "starter" && team.starterIds.length >= league.starterCount) return team;
      if (role === "bench" && team.benchIds.length >= league.benchCount) return team;
      const starterIds = team.starterIds.filter((id) => id !== playerId);
      const benchIds = team.benchIds.filter((id) => id !== playerId);
      if (role === "starter") starterIds.push(playerId);
      else benchIds.push(playerId);
      return { ...team, starterIds, benchIds };
    }),
  };
}

export function rankPlayerIds(players, stats) {
  return [...players]
    .sort((left, right) => {
      const diff =
        draftScore(lineFromStat(stats[right.playerID])) -
        draftScore(lineFromStat(stats[left.playerID]));
      if (Math.abs(diff) > 0.001) return diff;
      return `${left.lastName} ${left.firstName}`.localeCompare(
        `${right.lastName} ${right.firstName}`,
      );
    })
    .map((player) => player.playerID);
}

export function snakeDraft(league, rankedPlayerIds) {
  const teams = league.teams.map((team) => ({
    ...team,
    starterIds: [],
    benchIds: [],
  }));
  const slots = league.starterCount + league.benchCount;
  let pick = 0;

  for (let round = 0; round < slots; round += 1) {
    const order =
      round % 2 === 0
        ? teams.map((_, index) => index)
        : teams.map((_, index) => teams.length - 1 - index);
    for (const index of order) {
      const playerId = rankedPlayerIds[pick];
      pick += 1;
      if (!playerId) break;
      const team = teams[index];
      if (team.starterIds.length < league.starterCount) team.starterIds.push(playerId);
      else team.benchIds.push(playerId);
    }
  }

  return { ...league, teams };
}
