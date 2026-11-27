function StrokeIcon({ children }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

export function IconBoard() {
  return (
    <StrokeIcon>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 16v-4" />
      <path d="M12 16V7" />
      <path d="M16 16v-6" />
    </StrokeIcon>
  );
}

export function IconLine() {
  return (
    <StrokeIcon>
      <circle cx="12" cy="8" r="2.2" />
      <path d="M7 18.5c.6-2.6 2.5-4 5-4s4.4 1.4 5 4" />
      <path d="M4.5 14.5c.4-1.6 1.5-2.5 3-2.5" />
      <path d="M19.5 14.5c-.4-1.6-1.5-2.5-3-2.5" />
    </StrokeIcon>
  );
}

export function IconPlayers() {
  return (
    <StrokeIcon>
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16.5 20 20.5" />
    </StrokeIcon>
  );
}

export function IconLeague() {
  return (
    <StrokeIcon>
      <circle cx="12" cy="12" r="8" />
      <path d="M4.5 12h15" />
      <path d="M12 4.5c2.2 2.1 2.2 12.9 0 15" />
      <path d="M12 4.5c-2.2 2.1-2.2 12.9 0 15" />
    </StrokeIcon>
  );
}

export function DiscMark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#f0c14b" />
      <path
        d="M6 16h20M16 6c3.5 3.2 3.5 16.8 0 20M16 6c-3.5 3.2-3.5 16.8 0 20"
        fill="none"
        stroke="#241c08"
        strokeWidth="1.4"
      />
    </svg>
  );
}
