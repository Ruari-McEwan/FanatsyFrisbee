import { DIVISION_ORDER } from "../lib/constants.js";

export const UFA_API_BASE = "https://www.backend.ufastats.com/api/v1";

const STAT_CHUNK = 80;
const STAT_CONCURRENCY = 4;

async function getData(path) {
  let response;
  try {
    response = await fetch(`${UFA_API_BASE}${path}`);
  } catch {
    throw new Error("Could not reach the UFA API. Check your connection and try again.");
  }
  if (!response.ok) {
    throw new Error(`The UFA API returned ${response.status}. Try again in a moment.`);
  }
  const body = await response.json();
  if (!body || !("data" in body)) {
    throw new Error("The UFA API returned an unexpected response.");
  }
  return body.data;
}

function num(value) {
  return typeof value === "number" ? value : 0;
}

function compactStat(row) {
  return {
    goals: num(row.goals),
    assists: num(row.assists),
    blocks: num(row.blocks),
    completions: num(row.completions),
    throwAttempts: num(row.throwAttempts),
    yardsThrown: num(row.yardsThrown),
    yardsReceived: num(row.yardsReceived),
    throwaways: num(row.throwaways),
    stalls: num(row.stalls),
  };
}

function normalizePlayer(player, year, teamIDs) {
  const memberships = (player.teams || []).filter(
    (team) => team.year === year && teamIDs.has(team.teamID),
  );
  const membership = memberships.find((team) => team.active);
  if (!membership) return null;
  return {
    playerID: player.playerID,
    firstName: player.firstName,
    lastName: player.lastName,
    teamID: membership.teamID,
    jerseyNumber: membership.jerseyNumber == null ? "" : String(membership.jerseyNumber),
  };
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  const runners = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: runners }, () => run()));
  return results;
}

async function fetchStats(year, playerIDs, onProgress) {
  const chunks = [];
  for (let index = 0; index < playerIDs.length; index += STAT_CHUNK) {
    chunks.push(playerIDs.slice(index, index + STAT_CHUNK));
  }
  const stats = {};
  let completed = 0;
  await mapPool(chunks, STAT_CONCURRENCY, async (chunk) => {
    const rows = await getData(
      `/playerStats?years=${year}&playerIDs=${chunk.join(",")}`,
    );
    for (const row of rows) stats[row.player.playerID] = compactStat(row);
    completed += chunk.length;
    onProgress?.(Math.min(completed, playerIDs.length), playerIDs.length);
  });
  return stats;
}

export async function loadSeason(year, onProgress) {
  onProgress?.("Loading teams");
  const allTeams = await getData(`/teams?years=${year}`);
  const teams = allTeams
    .filter((team) => team.division?.divisionID && team.division.divisionID !== "allstars")
    .sort((left, right) => {
      const division =
        DIVISION_ORDER.indexOf(left.division.divisionID) -
        DIVISION_ORDER.indexOf(right.division.divisionID);
      if (division !== 0) return division;
      return (left.standing || 0) - (right.standing || 0);
    });

  const teamIDs = new Set(teams.map((team) => team.teamID));
  onProgress?.("Loading rosters");
  const rawPlayers = await getData(`/players?years=${year}&teamIDs=${[...teamIDs].join(",")}`);
  const seen = new Set();
  const players = [];
  for (const player of rawPlayers) {
    const normalized = normalizePlayer(player, year, teamIDs);
    if (!normalized || seen.has(normalized.playerID)) continue;
    seen.add(normalized.playerID);
    players.push(normalized);
  }
  players.sort(
    (left, right) =>
      left.lastName.localeCompare(right.lastName) ||
      left.firstName.localeCompare(right.firstName),
  );

  const stats = await fetchStats(year, players.map((player) => player.playerID), (done, total) => {
    onProgress?.(`Player stats ${done} of ${total}`);
  });

  return { teams, players, stats };
}
