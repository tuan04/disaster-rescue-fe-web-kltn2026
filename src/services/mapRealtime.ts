import type { TeamLocation } from '@/types/teamLocation';

export interface TeamLocationEvent {
  teamId: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  speed?: number | null;
  heading?: number | null;
}

export type LiveTeamLocations = Record<string, TeamLocationEvent>;

export function parseTeamLocation(body: string): TeamLocationEvent | null {
  const value = JSON.parse(body);
  if (!value || typeof value.teamId !== 'string' || !value.teamId ||
    typeof value.latitude !== 'number' || !Number.isFinite(value.latitude) ||
    Math.abs(value.latitude) > 90 ||
    typeof value.longitude !== 'number' || !Number.isFinite(value.longitude) ||
    Math.abs(value.longitude) > 180 ||
    typeof value.recordedAt !== 'string' || !Number.isFinite(Date.parse(value.recordedAt)) ||
    (value.speed != null && !Number.isFinite(value.speed)) ||
    (value.heading != null && !Number.isFinite(value.heading))) return null;
  return value;
}

export function mergeTeamLocations(teams: TeamLocation[], live: LiveTeamLocations): TeamLocation[] {
  // Membership/metadata comes from REST; socket updates cannot resurrect removed teams.
  return teams.map(team => {
    const update = live[team.teamId];
    if (!update || Date.parse(team.recordedAt) >= Date.parse(update.recordedAt)) return team;
    return { ...team, ...update };
  });
}

export function getSocketUrl(): string {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const url = new URL(import.meta.env.VITE_BACKEND_URL || '/', window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws';
  url.search = '';
  url.hash = '';
  return url.toString();
}
