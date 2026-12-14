import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { EVENTS, ROLES } from '@shared/events.js';

/**
 * Sambungan socket panel kontrol. `state` selalu snapshot terbaru dari server,
 * jadi refresh halaman langsung memulihkan tampilan.
 */
export function useControlSocket() {
  const socketRef = useRef(null);
  const [state, setState] = useState(null);
  const [linked, setLinked] = useState(false);

  useEffect(() => {
    const socket = io({ auth: { role: ROLES.CONTROL } });
    socketRef.current = socket;
    socket.on('connect', () => setLinked(true));
    socket.on('disconnect', () => setLinked(false));
    socket.on(EVENTS.STATE_UPDATE, setState);
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const send = useCallback((event, payload) => socketRef.current?.emit(event, payload), []);

  return { state, linked, send };
}
