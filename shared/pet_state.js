(function (root) {
    'use strict';

    const PET_ID = 'may-paco';
    const STORAGE_KEY = 'may-paco-state-v1';
    const MUTE_KEY = 'may-paco-muted';
    const XP_PER_LEVEL = 25;
    const FEED_COST = 5;
    const CHECKIN_COINS = 15;
    const SLEEP_AFTER_MS = 48 * 60 * 60 * 1000;
    const SUPABASE_URL = 'https://bcvtxmlzdqqmwmxntqoi.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_QuPDnIuCaC9-dGv6TrT_qA_yV_HjfGS';
    const DEFAULT_ITEMS = ['barcelona_hat'];

    function nowIso(now) {
        return new Date(now == null ? Date.now() : now).toISOString();
    }

    function localDateKey(date) {
        const d = date instanceof Date ? date : new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function clampInt(value, min, max, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(min, Math.min(max, Math.round(n)));
    }

    function levelFromXp(xp) {
        const safe = Math.max(0, Math.floor(Number(xp) || 0));
        return 1 + Math.floor(safe / XP_PER_LEVEL);
    }

    function xpIntoLevel(xp) {
        return Math.max(0, Math.floor(Number(xp) || 0)) % XP_PER_LEVEL;
    }

    function xpProgress(xp) {
        return xpIntoLevel(xp) / XP_PER_LEVEL;
    }

    function defaultState(now) {
        const stamp = nowIso(now);
        return {
            pet_id: PET_ID,
            pet_name: 'Paco',
            coins: 20,
            intimacy_xp: 0,
            intimacy_level: 1,
            happiness: 80,
            wearing_hat: false,
            items: DEFAULT_ITEMS.slice(),
            last_checkin_date: null,
            last_interaction_at: stamp,
            updated_at: stamp
        };
    }

    function parseItems(value) {
        if (Array.isArray(value)) return value.map(String);
        if (typeof value === 'string') {
            try {
                const parsed = JSON.parse(value);
                return Array.isArray(parsed) ? parsed.map(String) : DEFAULT_ITEMS.slice();
            } catch (_) {
                return DEFAULT_ITEMS.slice();
            }
        }
        return DEFAULT_ITEMS.slice();
    }

    function normalizeState(raw, now) {
        const base = defaultState(now);
        if (!raw || typeof raw !== 'object') return base;
        const xp = clampInt(raw.intimacy_xp, 0, 1000000, 0);
        const name = String(raw.pet_name || 'Paco').trim().slice(0, 18) || 'Paco';
        return {
            pet_id: PET_ID,
            pet_name: name,
            coins: clampInt(raw.coins, 0, 1000000, 20),
            intimacy_xp: xp,
            intimacy_level: levelFromXp(xp),
            happiness: clampInt(raw.happiness, 0, 100, 80),
            wearing_hat: Boolean(raw.wearing_hat),
            items: parseItems(raw.items),
            last_checkin_date: raw.last_checkin_date ? String(raw.last_checkin_date).slice(0, 10) : null,
            last_interaction_at: raw.last_interaction_at || base.last_interaction_at,
            updated_at: raw.updated_at || base.updated_at
        };
    }

    function laterStamp(a, b) {
        const ta = Date.parse(a);
        const tb = Date.parse(b);
        if (!Number.isFinite(ta)) return b || a || null;
        if (!Number.isFinite(tb)) return a;
        return tb > ta ? b : a;
    }

    function laterDate(a, b) {
        if (!a) return b || null;
        if (!b) return a;
        return String(b) > String(a) ? b : a;
    }

    function mergeStates(localRaw, remoteRaw, now) {
        if (!remoteRaw && !localRaw) return defaultState(now);
        if (!remoteRaw) return normalizeState(localRaw, now);
        if (!localRaw) return normalizeState(remoteRaw, now);

        const local = normalizeState(localRaw, now);
        const remote = normalizeState(remoteRaw, now);
        const localTime = Date.parse(local.updated_at) || 0;
        const remoteTime = Date.parse(remote.updated_at) || 0;
        const newer = remoteTime > localTime ? remote : local;
        const xp = Math.max(local.intimacy_xp, remote.intimacy_xp);

        return normalizeState({
            pet_id: PET_ID,
            pet_name: newer.pet_name,
            coins: Math.max(local.coins, remote.coins),
            intimacy_xp: xp,
            intimacy_level: levelFromXp(xp),
            happiness: Math.max(local.happiness, remote.happiness),
            wearing_hat: newer.wearing_hat,
            items: newer.items && newer.items.length ? newer.items : DEFAULT_ITEMS.slice(),
            last_checkin_date: laterDate(local.last_checkin_date, remote.last_checkin_date),
            last_interaction_at: laterStamp(local.last_interaction_at, remote.last_interaction_at),
            updated_at: laterStamp(local.updated_at, remote.updated_at)
        }, now);
    }

    function isSleepy(state, now) {
        const stamp = Date.parse(state && state.last_interaction_at);
        if (!Number.isFinite(stamp)) return false;
        return (now == null ? Date.now() : now) - stamp > SLEEP_AFTER_MS;
    }

    function canCheckIn(state, date) {
        return !state || state.last_checkin_date !== localDateKey(date);
    }

    function backupPayload(state, now) {
        const clean = normalizeState(state, now);
        return {
            schema: 'may-paco-backup-v1',
            exported_at: nowIso(now),
            pet: clean
        };
    }

    function validateBackup(data, now) {
        if (!data || typeof data !== 'object') {
            return { ok: false, error: 'This file is not a Paco backup.' };
        }
        const pet = data.pet && typeof data.pet === 'object' ? data.pet : data;
        if (data.schema && data.schema !== 'may-paco-backup-v1') {
            return { ok: false, error: 'This backup uses a different schema.' };
        }
        if (pet.pet_id && pet.pet_id !== PET_ID) {
            return { ok: false, error: 'This backup is not for Paco.' };
        }
        if (pet.coins != null && !Number.isFinite(Number(pet.coins))) {
            return { ok: false, error: 'Coins must be a number.' };
        }
        if (pet.intimacy_xp != null && !Number.isFinite(Number(pet.intimacy_xp))) {
            return { ok: false, error: 'Intimacy XP must be a number.' };
        }
        return { ok: true, state: normalizeState(pet, now) };
    }

    function memoryStorage() {
        const map = new Map();
        return {
            getItem(key) { return map.has(key) ? map.get(key) : null; },
            setItem(key, value) { map.set(key, String(value)); },
            removeItem(key) { map.delete(key); }
        };
    }

    function resolveStorage(storage) {
        if (storage) return storage;
        try {
            if (typeof localStorage !== 'undefined') return localStorage;
        } catch (_) { /* private mode */ }
        return memoryStorage();
    }

    function headers(extra) {
        return Object.assign({
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            Accept: 'application/json'
        }, extra || {});
    }

    function createPetStore(options) {
        const opts = options || {};
        const storage = resolveStorage(opts.storage);
        const fetchImpl = opts.fetch || (typeof fetch === 'function' ? fetch.bind(root) : null);
        let syncStatus = 'idle';
        let pushChain = Promise.resolve();
        const listeners = [];

        function emit() {
            const snapshot = load();
            listeners.forEach((fn) => {
                try { fn(snapshot, syncStatus); } catch (_) { /* ignore listener errors */ }
            });
        }

        function setStatus(next) {
            syncStatus = next;
            emit();
        }

        function load() {
            try {
                const raw = storage.getItem(STORAGE_KEY);
                if (!raw) return defaultState();
                return normalizeState(JSON.parse(raw));
            } catch (_) {
                return defaultState();
            }
        }

        function save(next, meta) {
            const state = normalizeState(next);
            state.updated_at = nowIso();
            if (!meta || meta.touch !== false) {
                state.last_interaction_at = state.updated_at;
            }
            storage.setItem(STORAGE_KEY, JSON.stringify(state));
            emit();
            return state;
        }

        function saveLocalOnly(next) {
            const state = normalizeState(next);
            storage.setItem(STORAGE_KEY, JSON.stringify(state));
            emit();
            return state;
        }

        function isMuted() {
            try { return storage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; }
        }

        function setMuted(muted) {
            try { storage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) { /* ignore */ }
            return Boolean(muted);
        }

        async function fetchRemote() {
            if (!fetchImpl) throw new Error('offline');
            const url = `${SUPABASE_URL}/rest/v1/may_pet_state?pet_id=eq.${PET_ID}&select=*`;
            const res = await fetchImpl(url, { headers: headers() });
            if (!res.ok) throw new Error(`state ${res.status}`);
            const rows = await res.json();
            return Array.isArray(rows) && rows[0] ? normalizeState(rows[0]) : null;
        }

        async function pushState(state) {
            if (!fetchImpl) throw new Error('offline');
            const body = normalizeState(state);
            const res = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_state?pet_id=eq.${PET_ID}`, {
                method: 'PATCH',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'return=representation'
                }),
                body: JSON.stringify({
                    pet_name: body.pet_name,
                    coins: body.coins,
                    intimacy_xp: body.intimacy_xp,
                    intimacy_level: body.intimacy_level,
                    happiness: body.happiness,
                    wearing_hat: body.wearing_hat,
                    items: body.items,
                    last_checkin_date: body.last_checkin_date,
                    last_interaction_at: body.last_interaction_at,
                    updated_at: body.updated_at
                })
            });
            if (!res.ok) throw new Error(`patch ${res.status}`);
            const rows = await res.json().catch(() => []);
            if (Array.isArray(rows) && rows.length) return normalizeState(rows[0]);

            const insert = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_state`, {
                method: 'POST',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'resolution=merge-duplicates,return=representation'
                }),
                body: JSON.stringify(body)
            });
            if (!insert.ok) throw new Error(`upsert ${insert.status}`);
            return body;
        }

        async function pushEvent(event) {
            if (!fetchImpl) throw new Error('offline');
            const payload = {
                pet_id: PET_ID,
                event_type: event.event_type || 'update',
                source: event.source || 'pet',
                coins_delta: Number(event.coins_delta) || 0,
                xp_delta: Number(event.xp_delta) || 0,
                meta: event.meta && typeof event.meta === 'object' ? event.meta : {}
            };
            const res = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_events`, {
                method: 'POST',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'return=minimal'
                }),
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`event ${res.status}`);
            return true;
        }

        function syncPush(state, event) {
            setStatus('syncing');
            const run = pushChain.then(async () => {
                await pushState(load());
                if (event) await pushEvent(event);
                setStatus('synced');
                return true;
            }).catch(() => {
                setStatus('offline');
                return false;
            });
            pushChain = run.then(() => undefined, () => undefined);
            return run;
        }

        async function syncFromCloud() {
            setStatus('syncing');
            try {
                const remote = await fetchRemote();
                const merged = mergeStates(load(), remote);
                saveLocalOnly(merged);
                const localTime = Date.parse(load().updated_at) || 0;
                const remoteTime = remote ? Date.parse(remote.updated_at) || 0 : 0;
                if (!remote || localTime >= remoteTime || merged.coins !== remote.coins || merged.intimacy_xp !== remote.intimacy_xp) {
                    await pushState(merged);
                }
                setStatus('synced');
                return merged;
            } catch (_) {
                setStatus('offline');
                return load();
            }
        }

        function onChange(fn) {
            if (typeof fn === 'function') listeners.push(fn);
            return () => {
                const i = listeners.indexOf(fn);
                if (i >= 0) listeners.splice(i, 1);
            };
        }

        return {
            load,
            save,
            saveLocalOnly,
            isMuted,
            setMuted,
            fetchRemote,
            pushState,
            pushEvent,
            syncPush,
            syncFromCloud,
            onChange,
            getStatus() { return syncStatus; }
        };
    }

    const api = {
        PET_ID,
        STORAGE_KEY,
        MUTE_KEY,
        XP_PER_LEVEL,
        FEED_COST,
        CHECKIN_COINS,
        SLEEP_AFTER_MS,
        SUPABASE_URL,
        SUPABASE_KEY,
        defaultState,
        normalizeState,
        mergeStates,
        levelFromXp,
        xpIntoLevel,
        xpProgress,
        isSleepy,
        canCheckIn,
        localDateKey,
        backupPayload,
        validateBackup,
        createPetStore,
        memoryStorage
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.PetState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
