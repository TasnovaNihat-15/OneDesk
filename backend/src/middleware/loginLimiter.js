// 5 failed attempts within 15 minutes lock that login for 15 minutes.
// In memory: it resets when the server restarts, which is fine for one backend instance.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_TRACKED = 10000;

const attempts = new Map(); // key -> { count, windowStart, lockedUntil }

const keyOf = (id) => String(id).trim().toLowerCase().slice(0, 64);

function prune(now) {
    for (const [key, a] of attempts) {
        if (a.lockedUntil <= now && now - a.windowStart > WINDOW_MS) attempts.delete(key);
    }
}

export function lockRemainingMs(id, now = Date.now()) {
    const a = attempts.get(keyOf(id));
    return a && a.lockedUntil > now ? a.lockedUntil - now : 0;
}

export function recordFailure(id, now = Date.now()) {
    if (attempts.size >= MAX_TRACKED) {
        prune(now);
        if (attempts.size >= MAX_TRACKED) return;
    }

    const key = keyOf(id);
    let a = attempts.get(key);

    if (!a || (a.lockedUntil <= now && now - a.windowStart > WINDOW_MS)) {
        a = { count: 0, windowStart: now, lockedUntil: 0 };
        attempts.set(key, a);
    }

    a.count += 1;

    if (a.count >= MAX_FAILURES) {
        a.lockedUntil = now + LOCK_MS;
        a.count = 0;
        a.windowStart = now;
    }
}

export function clearFailures(id) {
    attempts.delete(keyOf(id));
}