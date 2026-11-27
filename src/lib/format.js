const COUNT = new Intl.NumberFormat("en-US");

export function playerName(player) {
  if (!player) return "Unknown player";
  const name = `${player.firstName || ""} ${player.lastName || ""}`.trim();
  return name || player.playerID || "Unknown player";
}

export function teamRecord(team) {
  if (!team) return "";
  if (team.ties) return `${team.wins}-${team.losses}-${team.ties}`;
  return `${team.wins}-${team.losses}`;
}

export function formatCount(value) {
  return COUNT.format(Number(value) || 0);
}

export function formatPercent(value) {
  if (value == null || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(1)}%`;
}

export function formatPoints(value) {
  const rounded = Math.round(Number(value) * 10) / 10;
  if (Number.isNaN(rounded)) return "—";
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatCategoryValue(categoryId, line) {
  if (!line) return "—";
  if (categoryId === "completion") return formatPercent(line.completion);
  return formatCount(line[categoryId]);
}

export function ordinal(value) {
  const number = Math.abs(Number(value));
  const mod100 = number % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${value}th`;
  switch (number % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}
