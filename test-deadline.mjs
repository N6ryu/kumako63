const deadline = Date.parse('2026-12-10T18:00:00+09:00');

export function watchTestDeadline(onClose) {
  function check() {
    const remaining = deadline - Date.now();
    if (remaining <= 0) onClose();
    else setTimeout(check, Math.min(remaining, 2147483647));
  }
  check();
}
