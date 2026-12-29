// Scheduled task sketch: expire pending orders past TTL, return stock,
// notify buyers. Business records are never pruned by cleanup.
export default async function () {
  // Live: SELECT pending WHERE expires_at <= now; conditional UPDATE
  // status='expired' (only if still pending); restore stock; notify.
}
