import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import toast from 'react-hot-toast';
import type { RootState } from '@/store/store';
import type { TeamLocation } from '@/types/teamLocation';
import { getSocketUrl, parseTeamLocation, type LiveTeamLocations } from '@/services/mapRealtime';

/** Mount once in App. REST remains the source of truth after reconnects. */
export function useNotificationSocket() {
  const queryClient = useQueryClient();
  const userId = useSelector((state: RootState) =>
    state.auth.isAuthenticated ? state.auth.user?.id : undefined);
  const seenSos = useRef(new Set<string>());
  const role = useSelector((state: RootState) => state.auth.user?.role);

  useEffect(() => {
    let disposed = false;
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const liveKey = ['liveTeamLocations', userId ?? 'anonymous'];
    const refresh = (key: string) => {
      if (timers.has(key)) return;
      timers.set(key, setTimeout(() => {
        timers.delete(key);
        if (!disposed) void queryClient.invalidateQueries({ queryKey: [key] });
      }, 250));
    };

    const client = new Client({
      brokerURL: getSocketUrl(),
      reconnectDelay: 5000,
      connectionTimeout: 10000,
      onConnect: () => {
        if (disposed) return;
        if (userId) {
          if (role === 'ADMIN' || role === 'COORDINATOR') {
            client.subscribe('/topic/operations/rescue-notifications', frame => {
              if (disposed) return;
              try {
                const event = JSON.parse(frame.body);
                if (!event || !['RESCUE_ACCEPTED', 'RESCUE_REJECTED'].includes(event.type) || typeof event.id !== 'string') return;
                toast(typeof event.content === 'string' ? event.content : 'Nhiệm vụ cứu hộ đã cập nhật', {
                  id: `${event.type}-${event.id}`, duration: 6000,
                });
                refresh('dashboard');
                refresh('rescue-assignments');
                refresh('mapPoints');
                refresh('mapPointDetail');
                refresh('notifications');
              } catch (error) {
                console.error('[Socket] Invalid rescue notification', error);
              }
            });
          }
          client.subscribe('/topic/map/sos', frame => {
            if (disposed) return;
            try {
              const event = JSON.parse(frame.body);
              if (!event || typeof event.id !== 'string' ||
                !['SOS_ALERT', 'SOS_UPDATED'].includes(event.type)) return;
              refresh('mapPoints');
              refresh('mapPointDetail');
              refresh('notifications');
              if (event.type !== 'SOS_ALERT' || seenSos.current.has(event.id)) return;
              seenSos.current.add(event.id);
              if (seenSos.current.size > 1000) {
                const oldest = seenSos.current.values().next().value;
                if (oldest) seenSos.current.delete(oldest);
              }
              toast(typeof event.title === 'string' ? event.title : 'Có yêu cầu SOS mới', {
                id: `sos-${event.id}`, icon: '🆘', duration: 6000,
              });
            } catch (error) {
              console.error('[Socket] Invalid SOS event', error);
            }
          });


          client.subscribe('/topic/teams/locations', frame => {
            if (disposed) return;
            try {
              const event = parseTeamLocation(frame.body);
              if (!event) return;
              queryClient.setQueryData<LiveTeamLocations>(liveKey, current => {
                const previous = current?.[event.teamId];
                if (previous && Date.parse(previous.recordedAt) >= Date.parse(event.recordedAt)) return current;
                // Retain only recent samples, bounding memory on long-running maps.
                const cutoff = Date.now() - 60 * 60 * 1000;
                const recent = Object.fromEntries(Object.entries(current ?? {})
                  .filter(([, value]) => Date.parse(value.recordedAt) >= cutoff));
                return { ...recent, [event.teamId]: event };
              });
              const teams = queryClient.getQueryData<TeamLocation[]>(['activeTeamLocations']);
              if (!teams?.some(team => team.teamId === event.teamId)) refresh('activeTeamLocations');
            } catch (error) {
              console.error('[Socket] Invalid team location', error);
            }
          });
          refresh('activeTeamLocations');
        }
        refresh('mapPoints');
      },
      onStompError: frame => console.error('[Socket]', frame.headers.message),
      onWebSocketError: () => console.error('[Socket] Connection failed; retrying'),
    });

    client.activate();
    return () => {
      disposed = true;
      timers.forEach(clearTimeout);
      void client.deactivate();
      queryClient.removeQueries({ queryKey: liveKey, exact: true });
    };
  }, [queryClient, userId, role]);
}
