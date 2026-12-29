export const DEFAULT_TIME_LIMIT_MS = 3000;
export const DEFAULT_ORDER_ITEMS = ['snow globe', 'canvas tote', 'dino plush'];

export function createShop(orderItems = DEFAULT_ORDER_ITEMS) {
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    throw new Error('orderItems must be a non-empty array');
  }

  return {
    orders: orderItems.map((item) => ({ item, status: 'pending' })),
    activeParcel: null,
    completedOrders: [],
    spills: 0,
    jarTotal: 0,
    jarEntries: [],
    time: 0
  };
}

export function spawnNextParcel(state) {
  if (state.activeParcel) return null;

  const order = state.orders.find((order) => order.status === 'pending');
  if (!order) return null;

  order.status = 'active';
  state.activeParcel = {
    item: order.item,
    elapsed: 0,
    timeLimit: DEFAULT_TIME_LIMIT_MS,
    wobble: 0
  };

  return state.activeParcel;
}

export function getParcelWobble(state) {
  return state.activeParcel ? state.activeParcel.wobble : 0;
}

function applySpill(state, reason) {
  const parcel = state.activeParcel;
  if (!parcel) return null;

  const order = state.orders.find((order) => order.status === 'active');
  if (order) order.status = 'spilled';

  state.activeParcel = null;
  state.spills += 1;
  state.jarTotal += 1;
  state.jarEntries.push({
    item: parcel.item,
    reason,
    index: state.jarEntries.length + 1
  });

  return { item: parcel.item, reason };
}

export function updateParcel(state, deltaMs) {
  if (!state.activeParcel) return null;

  const parcel = state.activeParcel;
  parcel.elapsed += deltaMs;
  parcel.wobble = Math.min(1, parcel.elapsed / parcel.timeLimit);
  state.time += deltaMs;

  if (parcel.elapsed >= parcel.timeLimit) {
    return applySpill(state, 'wobble-timer-expired');
  }

  return null;
}

export function catchParcel(state) {
  if (!state.activeParcel) return { outcome: 'none' };

  const parcel = state.activeParcel;
  const order = state.orders.find((order) => order.status === 'active');

  if (parcel.elapsed < parcel.timeLimit) {
    if (order) order.status = 'completed';
    state.completedOrders.push(parcel.item);
    state.activeParcel = null;
    return { outcome: 'caught', item: parcel.item };
  }

  return { outcome: 'spilled', ...applySpill(state, 'catch-miss') };
}

export function getNextPendingOrder(state) {
  return state.orders.find((order) => order.status === 'pending') || null;
}

export function isDayComplete(state) {
  return state.orders.every((order) => order.status === 'completed' || order.status === 'spilled');
}

export function getOrderSummary(state) {
  return {
    total: state.orders.length,
    completed: state.completedOrders.length,
    spilled: state.spills,
    jarTotal: state.jarTotal,
    jarEntries: state.jarEntries.slice()
  };
}
