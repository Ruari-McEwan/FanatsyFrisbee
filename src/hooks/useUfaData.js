import { useCallback, useEffect, useRef, useState } from "react";
import { loadSeason } from "../api/ufa.js";

function cacheKey(year) {
  return `fantasy-disc-ufa-v1-${year}`;
}

function readCache(year) {
  try {
    const raw = sessionStorage.getItem(cacheKey(year));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.teams?.length || !parsed?.players?.length || !parsed?.stats) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(year, payload) {
  try {
    sessionStorage.setItem(cacheKey(year), JSON.stringify(payload));
  } catch {
    // The season still works if the browser refuses the cache.
  }
}

export function useUfaData(year) {
  const [nonce, setNonce] = useState(0);
  const bypassCache = useRef(false);
  const [state, setState] = useState({
    status: "idle",
    teams: [],
    players: [],
    stats: {},
    error: null,
    progress: "",
  });

  const refresh = useCallback(() => {
    bypassCache.current = true;
    setNonce((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!year) return undefined;
    let cancel = false;
    const skipCache = bypassCache.current;
    bypassCache.current = false;

    if (!skipCache) {
      const cached = readCache(year);
      if (cached) {
        setState({
          status: "ready",
          teams: cached.teams,
          players: cached.players,
          stats: cached.stats,
          error: null,
          progress: "",
        });
        return undefined;
      }
    }

    setState((current) => ({
      ...current,
      status: "loading",
      error: null,
      progress: "Loading teams",
    }));

    loadSeason(year, (progress) => {
      if (!cancel) {
        setState((current) => ({ ...current, status: "loading", progress }));
      }
    })
      .then((payload) => {
        if (cancel) return;
        writeCache(year, payload);
        setState({
          status: "ready",
          teams: payload.teams,
          players: payload.players,
          stats: payload.stats,
          error: null,
          progress: "",
        });
      })
      .catch((error) => {
        if (cancel) return;
        setState((current) => ({
          ...current,
          status: "error",
          error: error.message || "The UFA stats did not load.",
          progress: "",
        }));
      });

    return () => {
      cancel = true;
    };
  }, [year, nonce]);

  return { ...state, refresh };
}
