export const MIN_COMPLETION_ATTEMPTS = 20;

export const CATEGORIES = [
  { id: "goals", label: "Goals", short: "G", higherIsBetter: true },
  { id: "assists", label: "Assists", short: "A", higherIsBetter: true },
  { id: "blocks", label: "Blocks", short: "BLK", higherIsBetter: true },
  { id: "completion", label: "Completion %", short: "CMP", higherIsBetter: true },
  { id: "throwingYards", label: "Throwing yards", short: "TY", higherIsBetter: true },
  { id: "receivingYards", label: "Receiving yards", short: "RY", higherIsBetter: true },
  { id: "turnovers", label: "Turnovers", short: "TO", higherIsBetter: false },
];

export function emptyLine() {
  return {
    goals: 0,
    assists: 0,
    blocks: 0,
    completions: 0,
    throwAttempts: 0,
    completion: null,
    throwingYards: 0,
    receivingYards: 0,
    turnovers: 0,
  };
}

function num(value) {
  return typeof value === "number" ? value : 0;
}

export function lineFromStat(stat) {
  if (!stat) return emptyLine();
  const completions = num(stat.completions);
  const throwAttempts = num(stat.throwAttempts);
  return {
    goals: num(stat.goals),
    assists: num(stat.assists),
    blocks: num(stat.blocks),
    completions,
    throwAttempts,
    completion: throwAttempts > 0 ? completions / throwAttempts : null,
    throwingYards: num(stat.yardsThrown),
    receivingYards: num(stat.yardsReceived),
    turnovers: num(stat.throwaways) + num(stat.stalls),
  };
}

export function addLines(lines) {
  const total = emptyLine();
  for (const line of lines) {
    total.goals += line.goals;
    total.assists += line.assists;
    total.blocks += line.blocks;
    total.completions += line.completions;
    total.throwAttempts += line.throwAttempts;
    total.throwingYards += line.throwingYards;
    total.receivingYards += line.receivingYards;
    total.turnovers += line.turnovers;
  }
  total.completion = total.throwAttempts > 0 ? total.completions / total.throwAttempts : null;
  return total;
}

export function lineForIds(ids, stats) {
  return addLines((ids || []).map((id) => lineFromStat(stats?.[id])));
}

export function hasProduction(line) {
  return (
    line.goals +
      line.assists +
      line.blocks +
      line.throwAttempts +
      line.receivingYards +
      Math.abs(line.throwingYards) +
      line.turnovers >
    0
  );
}

export function draftScore(line) {
  const completionBonus =
    line.throwAttempts >= MIN_COMPLETION_ATTEMPTS && line.completion != null
      ? (line.completion - 0.9) * 30
      : 0;
  return (
    line.goals * 4 +
    line.assists * 4 +
    line.blocks * 5 +
    line.throwingYards / 50 +
    line.receivingYards / 50 +
    completionBonus -
    line.turnovers * 2
  );
}

function rankedValue(category, line) {
  if (category.id === "completion") {
    if (line.throwAttempts < MIN_COMPLETION_ATTEMPTS) return null;
    if (line.completion == null) return null;
    return Math.round(line.completion * 1000) / 1000;
  }
  const value = line[category.id];
  return value == null ? 0 : value;
}

function sameValue(left, right) {
  if (left == null && right == null) return true;
  if (left == null || right == null) return false;
  return Math.abs(left - right) < 1e-9;
}

function pointsFor(entries, higherIsBetter) {
  const sorted = [...entries].sort((left, right) => {
    if (left.value == null && right.value == null) return 0;
    if (left.value == null) return 1;
    if (right.value == null) return -1;
    return higherIsBetter ? right.value - left.value : left.value - right.value;
  });

  const count = sorted.length;
  const points = {};
  let index = 0;
  while (index < sorted.length) {
    let end = index + 1;
    while (end < sorted.length && sameValue(sorted[index].value, sorted[end].value)) end += 1;
    let sum = 0;
    for (let place = index; place < end; place += 1) sum += count - place;
    const split = sum / (end - index);
    for (let cursor = index; cursor < end; cursor += 1) points[sorted[cursor].id] = split;
    index = end;
  }
  return points;
}

export function buildStandings(teams, stats) {
  const rows = teams.map((team) => ({
    id: team.id,
    name: team.name,
    isUser: team.isUser,
    starterIds: team.starterIds,
    line: lineForIds(team.starterIds, stats),
    categoryPoints: {},
    total: 0,
    place: 1,
  }));

  for (const category of CATEGORIES) {
    const points = pointsFor(
      rows.map((row) => ({ id: row.id, value: rankedValue(category, row.line) })),
      category.higherIsBetter,
    );
    for (const row of rows) {
      row.categoryPoints[category.id] = points[row.id];
      row.total += points[row.id];
    }
  }

  rows.sort((left, right) => right.total - left.total || left.name.localeCompare(right.name));
  let place = 1;
  rows.forEach((row, index) => {
    if (index > 0 && Math.abs(row.total - rows[index - 1].total) > 0.001) place = index + 1;
    row.place = place;
  });
  return rows;
}
