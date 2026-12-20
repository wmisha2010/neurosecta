export const stages = [
  {
    name: "Двор без подписки",
    sign: "ШАУРМА 2.0",
    hue: 0x58eaff,
    path: [
      [0, 0, 0, 10, 12],
      [0, 0, 11],
      [2, 0.5, 20, 8, 8, 1],
      [7, 1, 28],
      [6, 1, 37, 9, 8, 4],
      [0, 1, 44],
      [-3, 1.5, 53, 9, 9, 2],
      [-1, 2, 63],
      [0, 2, 73, 10, 10, 9],
      [-6, 1, 21, 5, 5, 8],
    ],
  },
  {
    name: "Гаражи в облаках",
    sign: "КИБЕР ЖКХ",
    hue: 0xff68cd,
    path: [
      [0, 0, 0, 9, 10],
      [4, 1, 9, 5, 5, 5],
      [-2, 2, 16, 7, 6, 3],
      [-9, 3, 21, 5, 6],
      [-10, 4, 30, 7, 7, 4],
      [-3, 5, 36, 6, 6, 5],
      [4, 5, 41, 7, 7, 1],
      [5, 6, 50, 6, 6, 5],
      [0, 7, 58, 7, 7, 2],
      [-5, 8, 67, 9, 9, 9],
      [12, 6, 41, 5, 5, 8],
    ],
  },
  {
    name: "Последний подъезд",
    sign: "ООО И ТАК СОЙДЁТ",
    hue: 0xbaff22,
    path: [
      [0, 0, 0, 10, 10],
      [-4, 0, 10, 6, 6, 2],
      [3, 0, 16, 6, 6, 5],
      [8, 1, 24, 8, 8, 3],
      [1, 2, 31, 7, 7, 4],
      [-6, 2, 38, 7, 7, 6],
      [-4, 3, 48, 7, 7, 1],
      [3, 3, 55, 7, 7, 6],
      [3, 4, 65, 7, 7, 3],
      [0, 5, 75, 10, 9, 9],
      [-12, 3, 48, 5, 5, 8],
    ],
  },
  {
    name: "Крыша с антеннами",
    sign: "ИНТЕРНЕТ 100 МБИТ",
    hue: 0xffb020,
    path: [
      [0, 0, 0, 10, 12],
      [3, 1, 12, 6, 6, 5],
      [-3, 2, 20, 8, 8, 3],
      [-3, 2, 29, 7, 6, 6],
      [1, 3, 37, 7, 7, 1],
      [5, 3.5, 45, 9, 8, 4],
      [2, 4.5, 54, 7, 6, 5],
      [8, 5.5, 62, 8, 8, 3],
      [2, 6, 71, 8, 8, 2],
      [2, 7, 80, 7, 7, 1],
      [0, 7, 91, 11, 10, 9],
      [15.5, 6, 62, 5, 5, 8],
    ],
  },
  {
    name: "Подземный паркинг",
    sign: "ШЛАГБАУМ 3000",
    hue: 0x8a7bff,
    path: [
      [0, 0, 0, 11, 12],
      [0, 0, 9.5, 8, 7, 6],
      [-4, 1, 16, 7, 6, 2],
      [2, 1, 24, 8, 6, 6],
      [2, 2, 32, 8, 8, 1],
      [-3, 2, 40, 7, 6, 5],
      [3, 3, 47, 9, 8, 4],
      [3, 3, 57, 7, 6, 6],
      [-2, 4, 64, 7, 6, 3],
      [-2, 4, 72, 8, 6, 2],
      [4, 5, 80, 7, 6, 5],
      [4, 5, 88, 8, 7, 1],
      [0, 6, 99, 11, 10, 9],
      [11, 3.5, 48, 5, 5, 8],
    ],
  },
  {
    name: "Серверная ОРАКУЛА",
    sign: "ОРАКУЛ-9000",
    hue: 0x2df5b0,
    path: [
      [0, 0, 0, 10, 12],
      [-3, 1, 11, 6, 6, 5],
      [3, 2, 18, 7, 7, 1],
      [3, 2, 27, 7, 7, 6],
      [-2, 3, 35, 8, 8, 3],
      [-2, 3, 44, 9, 8, 4],
      [3, 4, 53, 8, 6, 5],
      [3, 4, 61, 7, 7, 2],
      [-3, 5, 69, 8, 7, 3],
      [-3, 5, 78, 8, 6, 6],
      [2, 6, 86, 9, 8, 4],
      [-2, 6.5, 95, 6, 6, 5],
      [3, 7, 102, 7, 6, 1],
      [2, 7.5, 111, 7, 6, 3],
      [0, 8, 121, 12, 10, 9],
      [-10, 3.5, 44, 5, 5, 8],
    ],
  },
  {
    name: "Умный домофон",
    sign: "КЛЮЧ ПРИЛОЖИТЕ",
    hue: 0xff4287,
    path: [[0, 0, 6, 21, 24, 7]],
  },
];
export const skins = [
  "Классический Нейрон",
  "Космический курьер",
  "Кибергопник",
  "Золотой нейрон",
];
export const colors = ["#8535ff", "#00cfff", "#ff2369", "#ffb900"];
export const LAST = stages.length - 1;
const foundBoss = stages.findIndex((s) => s.path.some((p) => (p[5] ?? 0) === 7));
export const bossIndex = foundBoss < 0 ? LAST : foundBoss;
export type StarInput = { left: number; hp: number; secret: boolean };
export function starsFor(level: number, h: StarInput) {
  let n = 1;
  if (level === bossIndex) {
    if (h.hp >= 5) n++;
    if (h.hp >= 3) n++;
  } else {
    if (h.left === 0) n++;
    if (h.secret) n++;
  }
  return n;
}
export const SAVE_VERSION = 3;
// В версиях 1–2 было три обычных этапа и босс на индексе 3.
// В v3 новые этапы вставлены перед боссом, поэтому его звёзды и рекорды переезжают.
const LEGACY_BOSS = 3;
export const fresh = () => ({
  v: SAVE_VERSION,
  started: false,
  level: 0,
  max: 0,
  done: false,
  cp: 0,
  coins: 0,
  items: [] as string[],
  stars: stages.map(() => 0),
  times: stages.map(() => 0),
  skin: 0,
  owned: [0],
  kills: 0,
});
export type Save = ReturnType<typeof fresh>;
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const clampInt = (v: unknown, lo: number, hi: number, def: number) => {
  const n = num(v);
  return n === null ? def : Math.min(hi, Math.max(lo, Math.round(n)));
};
export function normalizeSave(raw: unknown): Save {
  const base = fresh();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const r = raw as Record<string, unknown>;
  const legacy =
    (num(r.v) ?? 1) < SAVE_VERSION && stages.length > LEGACY_BOSS + 1;
  const source = (i: number) =>
    legacy
      ? i < LEGACY_BOSS
        ? i
        : i === bossIndex
          ? LEGACY_BOSS
          : -1
      : i;
  const rawStars = Array.isArray(r.stars) ? r.stars : [];
  const stars = base.stars.map((_, i) => {
    const src = source(i);
    return src < 0 ? 0 : clampInt(rawStars[src], 0, 3, 0);
  });
  const rawTimes = Array.isArray(r.times) ? r.times : [];
  const times = base.times.map((_, i) => {
    const src = source(i);
    const t = src < 0 ? null : num(rawTimes[src]);
    return t !== null && t > 0 ? Math.min(t, 99999) : 0;
  });
  const done =
    typeof r.done === "boolean"
      ? r.done
      : legacy
        ? clampInt(rawStars[LEGACY_BOSS], 0, 3, 0) > 0
        : stars[bossIndex] > 0;
  const rawLevel = clampInt(
    r.level,
    0,
    legacy ? LEGACY_BOSS : LAST,
    0,
  );
  let max = legacy
    ? clampInt(r.max, 0, LEGACY_BOSS, -1)
    : clampInt(r.max, 0, LAST, -1);
  if (max < 0) {
    max = 0;
    const upto = legacy ? LEGACY_BOSS : LAST;
    for (let i = 1; i <= upto; i++) if (stars[i - 1] > 0) max = i;
    if (!legacy) max = Math.max(max, rawLevel);
  }
  if (done) max = LAST;
  const level = Math.min(rawLevel, max);
  const cp = Math.min(
    legacy && rawLevel === LEGACY_BOSS ? 0 : clampInt(r.cp, 0, 999, 0),
    Math.max(0, stages[level].path.length - 1),
  );
  const coins = clampInt(r.coins, 0, 9_999_999, 0);
  const items = Array.isArray(r.items)
    ? Array.from(
        new Set(r.items.filter((v): v is string => typeof v === "string")),
      ).slice(0, 5000)
    : [];
  const owned = Array.from(
    new Set(
      (Array.isArray(r.owned) ? r.owned : [0])
        .map((v) => {
          const n = num(v);
          return n !== null && Number.isInteger(n) && n >= 0 && n < colors.length
            ? n
            : -1;
        })
        .filter((v) => v >= 0),
    ),
  );
  if (!owned.includes(0)) owned.push(0);
  let skin = clampInt(r.skin, 0, colors.length - 1, 0);
  if (!owned.includes(skin)) skin = owned[0];
  const kills = clampInt(r.kills, 0, 9_999_999, 0);
  const started =
    typeof r.started === "boolean"
      ? r.started
      : level > 0 || stars.some(Boolean);
  return {
    ...base,
    started,
    level,
    max,
    done,
    cp,
    coins,
    items,
    stars,
    times,
    skin,
    owned,
    kills,
  };
}
export const save = (s: Save) => {
  try {
    localStorage.setItem("neuro1", JSON.stringify(s));
  } catch {
    /* хранилище недоступно или переполнено */
  }
};
// Разбор файла сохранения для переноса прогресса между адресами сайта.
export function parseSave(text: string): Save | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!("v" in r) && !("stars" in r) && !("level" in r)) return null;
  const out = normalizeSave(r);
  out.started =
    out.started || out.max > 0 || out.level > 0 || out.stars.some(Boolean);
  return out;
}
export const load = (): Save => {
  let text: string | null = null;
  try {
    text = localStorage.getItem("neuro1");
  } catch {
    return fresh();
  }
  if (!text) return fresh();
  try {
    const raw: unknown = JSON.parse(text);
    const out = normalizeSave(raw);
    if (!raw || (raw as { v?: unknown }).v !== SAVE_VERSION) save(out);
    return out;
  } catch {
    try {
      localStorage.setItem("neuro1:bak", text);
    } catch {
      /* резервную копию сохранить некуда */
    }
    const out = fresh();
    save(out);
    return out;
  }
};
export type Settings = {
  music: number;
  fx: number;
  sens: number;
  quality: number;
  size: number;
  opacity: number;
  vibrate: boolean;
};
const defaults: Settings = {
  music: 35,
  fx: 60,
  sens: 50,
  quality: 0,
  size: 100,
  opacity: 80,
  vibrate: true,
};
function normalizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaults;
  const r = raw as Record<string, unknown>;
  return {
    music: clampInt(r.music, 0, 100, defaults.music),
    fx: clampInt(r.fx, 0, 100, defaults.fx),
    sens: clampInt(r.sens, 10, 100, defaults.sens),
    quality: clampInt(r.quality, 0, 4, defaults.quality),
    size: clampInt(r.size, 70, 125, defaults.size),
    opacity: clampInt(r.opacity, 20, 100, defaults.opacity),
    vibrate:
      typeof r.vibrate === "boolean" ? r.vibrate : defaults.vibrate,
  };
}
export const settings: Settings = (() => {
  try {
    return normalizeSettings(
      JSON.parse(localStorage.getItem("neuroCfg") || "null"),
    );
  } catch {
    return defaults;
  }
})();
export const saveSettings = () => {
  try {
    localStorage.setItem("neuroCfg", JSON.stringify(settings));
  } catch {
    /* настройки останутся только в памяти */
  }
};
let ac: AudioContext,
  beat = 0;
let silent = false;
try {
  silent = localStorage.getItem("silent") === "1";
} catch {
  silent = false;
}
export let muted = silent;
export function mute() {
  muted = !muted;
  try {
    localStorage.setItem("silent", muted ? "1" : "0");
  } catch {
    /* звук останется выключенным только в памяти */
  }
}
export function tone(
  hz = 620,
  d = 0.12,
  end = hz * 1.4,
  type: OscillatorType = "sine",
  music = false,
) {
  if (!ac || muted) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  o.type = type;
  o.connect(g);
  g.connect(ac.destination);
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.value = music ? settings.music * 0.0009 : settings.fx * 0.0015;
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.start();
  o.stop(t + d);
}
let boss = false;
export function theme(b: boolean) {
  boss = b;
}
export function audio() {
  if (ac) {
    if (ac.state === "suspended") ac.resume();
    return;
  }
  ac = new AudioContext();
  setInterval(() => {
    if (document.hidden) return;
    let n = beat++ % 64,
      f = [110, 82.41, 130.81, 98][n >> 4];
    if (n % 4 === 0 || (boss && n % 2 === 0)) {
      tone(f, 0.44, f, "triangle", true);
      tone(150, 0.2, 36, "sine", true);
    }
    if (n % 2 || boss) {
      let a = f * [2, 3, 4, 6, 4, 3, 5, 3][(n >> 1) % 8];
      tone(a, 0.36, a, "sine", true);
    }
  }, 145);
}
