import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ALERT_CODES, EVENTS, ROLES } from '@shared/events.js';
import { playAlert, preloadAlerts, setAlertProduct } from '../../../utils/alertManager.js';

const ALERT_LIMIT = 5;
const FLAGGED_LIMIT = 20;

/**
 * Sambungan socket panel kontrol. `state` selalu snapshot terbaru dari server,
 * jadi refresh halaman langsung memulihkan tampilan.
 */
export function useControlSocket() {
  const socketRef = useRef(null);
  const [state, setState] = useState(null);
  const [linked, setLinked] = useState(false);
  // Alert terbaru di atas. Suaranya lewat alertManager.
  const [alerts, setAlerts] = useState([]);
  // Komentar mencurigakan punya daftar sendiri (dengan tombol Block), supaya tidak menggeser alert lain.
  const [flagged, setFlagged] = useState([]);

  useEffect(() => {
    preloadAlerts();
    const socket = io({ auth: { role: ROLES.CONTROL } });
    socketRef.current = socket;
    socket.on('connect', () => setLinked(true));
    socket.on('disconnect', () => setLinked(false));
    socket.on(EVENTS.STATE_UPDATE, (next) => {
      setAlertProduct(next.setup.product);
      setState(next);
    });
    socket.on(EVENTS.ALERT_OPERATOR, (alert) => {
      playAlert(alert.code);
      if (alert.code === ALERT_CODES.SUSPICIOUS_CHAT) {
        setFlagged((current) => [{ ...alert, id: Date.now() + Math.random(), at: new Date() }, ...current].slice(0, FLAGGED_LIMIT));
        return;
      }
      setAlerts((current) => [{ ...alert, id: Date.now() + Math.random(), at: new Date() }, ...current].slice(0, ALERT_LIMIT));
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const send = useCallback((event, payload) => socketRef.current?.emit(event, payload), []);

  const dismissAlert = useCallback((id) => setAlerts((current) => current.filter((alert) => alert.id !== id)), []);

  const dismissFlagged = useCallback((id) => setFlagged((current) => current.filter((item) => item.id !== id)), []);

  return { state, linked, alerts, dismissAlert, flagged, dismissFlagged, send };
}
