/** Jumlah antrean di semua blok: kedua jalur, ditambah area tunggu dan kursi (Dinapos dine-in). */
export function countCustomers({ lanes, dining }) {
  const inLanes = Object.values(lanes).reduce((total, lane) => total + lane.visible.length + lane.waiting, 0);
  if (!dining) return inLanes;
  const { waitingArea, seats } = dining;
  return inLanes + waitingArea.visible.length + waitingArea.waiting + seats.filter((seat) => seat.entry).length;
}
