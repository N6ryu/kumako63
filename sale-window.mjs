export const opensAt = Date.parse('2026-12-12T10:00:00+09:00');
export const closesAt = Date.parse('2026-12-12T18:00:00+09:00');
export const finalDeadline = closesAt + 120_000;

export function salePhase(now = Date.now()) {
  if (now < opensAt) return 'before';
  if (now < closesAt) return 'open';
  if (now < finalDeadline) return 'finishing';
  return 'closed';
}

export function remainingHoldMs(hold, now = Date.now()) {
  if (!hold) return 0;
  const serverNow = hold.serverNowMs + Math.max(0, now - hold.receivedAt);
  return Math.max(0, Math.min(hold.holdExpiresAtMs, finalDeadline) - serverNow);
}

export function watchSaleWindow(onChange) {
  let timer;
  function sync() {
    clearTimeout(timer);
    const now = Date.now();
    onChange(salePhase(now));
    const next = [opensAt, closesAt, finalDeadline].find(time => time > now);
    if (next) timer = setTimeout(sync, Math.min(next - now, 2147483647));
  }
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
