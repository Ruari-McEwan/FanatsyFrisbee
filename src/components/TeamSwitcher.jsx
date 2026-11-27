export function TeamSwitcher({ teams, value, onChange, label }) {
  return (
    <div className="switcher-wrap">
      <p className="switcher-label">{label}</p>
      <div className="switcher" role="tablist" aria-label={label}>
        {teams.map((team) => (
          <button
            key={team.id}
            type="button"
            role="tab"
            aria-selected={team.id === value}
            className={team.id === value ? "is-on" : ""}
            onClick={() => onChange(team.id)}
          >
            {team.name}
          </button>
        ))}
      </div>
    </div>
  );
}
