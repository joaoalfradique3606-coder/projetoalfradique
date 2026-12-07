// O personagem começa no interior escuro do túnel, não sobre o arco externo.
export const CITY_TUNNEL_START = { x: 727, y: 82 } as const;
export const CITY_TUNNEL_EXIT = { x: 727, y: 126 } as const;
export const CITY_TUNNEL_EXIT_SECONDS = 2.4;

export function isTunnelHole(x: number, y: number): boolean {
  return x >= 700 && x <= 755 && y >= 22 && y < CITY_TUNNEL_EXIT.y;
}

export type CityArrivalPhase = 'exiting' | 'message1' | 'message2';

export const CITY_ARRIVAL_MESSAGES = {
  message1: 'Você precisa deter os gatos e salvar seus amigos.',
  message2: 'Explore a cidade e ache as fases.',
} as const;

const keyFor = (profileId: string) => `city-arrival-seen-v1:${profileId}`;

export function shouldShowCityArrival(profileId: string): boolean {
  try { return localStorage.getItem(keyFor(profileId)) !== '1'; } catch { return true; }
}

export function markCityArrivalSeen(profileId: string) {
  try { localStorage.setItem(keyFor(profileId), '1'); } catch { /* storage may be unavailable */ }
}

export function cityArrivalPosition(elapsedSeconds: number) {
  const t = Math.max(0, Math.min(1, elapsedSeconds / CITY_TUNNEL_EXIT_SECONDS));
  return {
    x: CITY_TUNNEL_START.x,
    y: CITY_TUNNEL_START.y + (CITY_TUNNEL_EXIT.y - CITY_TUNNEL_START.y) * t,
  };
}
