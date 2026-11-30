import { actions } from "astro:actions";
import {
  clearLegacyFavorites,
  MAX_FAVORITES,
  readFavorites,
  readLegacyFavorites,
  writeFavorites,
} from "./favorites";

/**
 * Rechnet Favoriten von früher (Gericht-IDs unter `speisly-favorites`) einmalig
 * in Gerichtsschlüssel um (Action favorites.migrate, Schlüssel der neuesten
 * Ausgabe wie auf der Detailseite). Gericht-IDs, die der Server nicht kennt,
 * fallen weg. Scheitert der Aufruf (offline), bleibt alles, wie es ist, und
 * der nächste Aufruf versucht es erneut.
 *
 * Wer Favoriten liest, um sie anzuzeigen oder zu senden, wartet vorher
 * hierauf (/favoriten, Detailseite, Meine Daten, Push-Abo).
 */
let running: Promise<void> | undefined;

export function migrateFavorites(): Promise<void> {
  running ??= run().finally(() => {
    running = undefined;
  });
  return running;
}

async function run(): Promise<void> {
  const legacy = readLegacyFavorites();
  if (legacy.length === 0) {
    return;
  }
  const { data, error } = await actions.favorites
    .migrate({ ids: legacy.slice(0, MAX_FAVORITES) })
    .catch(() => ({ data: undefined, error: true }));
  if (error || !data) {
    return;
  }
  const migrated = legacy.flatMap((id) => (data[id] ? [data[id]] : []));
  // schon als Schlüssel gemerkte zuerst (neuer), dann die umgerechneten
  writeFavorites([...readFavorites(), ...migrated]);
  clearLegacyFavorites();
}
