import { useCallback, useState } from "react";
import { clearLeague, loadLeague, saveLeague } from "../lib/league.js";

export function useLeague() {
  const [league, setLeagueState] = useState(() => loadLeague());

  const setLeague = useCallback((next) => {
    setLeagueState((current) => {
      const value = typeof next === "function" ? next(current) : next;
      if (value) saveLeague(value);
      else clearLeague();
      return value;
    });
  }, []);

  return [league, setLeague];
}
