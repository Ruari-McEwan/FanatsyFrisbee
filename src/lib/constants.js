export const UFA_YEARS = [2026, 2025, 2024, 2023];

export const DIVISIONS = [
  { id: "east", name: "East", color: "#8ebfff" },
  { id: "central", name: "Central", color: "#f0c14b" },
  { id: "south", name: "South", color: "#ff9b8a" },
  { id: "west", name: "West", color: "#86f0b0" },
];

export const DIVISION_ORDER = DIVISIONS.map((division) => division.id);

export function divisionColor(divisionId) {
  return DIVISIONS.find((division) => division.id === divisionId)?.color || "#9bb0a6";
}
