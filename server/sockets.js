// Menghubungkan event socket ke Engine.

import { EVENTS, ROLES } from '../shared/events.js';

const VIEWERS = [ROLES.STAGE, ROLES.CONTROL];

/** Engine yang memancarkan state ke semua stage/control dan effect ke stage saja. */
export function createBroadcaster(io) {
  return {
    emitState: (state) => io.to(VIEWERS).emit(EVENTS.STATE_UPDATE, state),
    emitEffect: (effect) => io.to(ROLES.STAGE).emit(EVENTS.STAGE_EFFECT, effect),
    // Alert hanya untuk panel kontrol, tidak pernah ke stage (audio siaran).
    emitAlert: (alert) => io.to(ROLES.CONTROL).emit(EVENTS.ALERT_OPERATOR, alert),
  };
}

export function registerSockets(io, engine) {
  io.on('connection', (socket) => {
    const role = socket.handshake.auth?.role;
    if (!VIEWERS.includes(role)) return;

    socket.join(role);
    // Refresh halaman: state langsung pulih dari server.
    socket.emit(EVENTS.STATE_UPDATE, engine.getState());

    if (role !== ROLES.CONTROL) return;

    // Handler dibungkus supaya payload rusak dari panel tidak menjatuhkan server.
    const on = (event, handler) =>
      socket.on(event, (payload) => {
        try {
          handler(payload);
        } catch (error) {
          console.error(`Gagal memproses ${event}: ${error.message}`);
        }
      });

    on(EVENTS.CONTROL_SETUP, (payload) => engine.applySetup(payload));
    on(EVENTS.CONTROL_SIMULATE, (payload) => engine.simulate(payload));
    on(EVENTS.CONTROL_OVERRIDE, (payload) => engine.override(payload));
    on(EVENTS.CONTROL_CONNECT, () => engine.connectTikTok());
    on(EVENTS.CONTROL_DISCONNECT, () => engine.disconnectTikTok());
  });
}
