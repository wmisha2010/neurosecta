import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { kit, lime, pink, cyan, ink } from "./art";
import {
  type Save,
  save,
  stages,
  colors,
  tone,
  settings,
  theme,
  starsFor,
  bossIndex,
  LAST,
} from "./data";
import { checkAchievements, type Achievement } from "./achievements";
import { hintJokes } from "./humor";
type Box = {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
};
let tMin = 0,
  tMax = 1;
function clipAxis(o: number, d: number, lo: number, hi: number) {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
  let t1 = (lo - o) / d,
    t2 = (hi - o) / d;
  if (t1 > t2) {
    const s = t1;
    t1 = t2;
    t2 = s;
  }
  if (t1 > tMin) tMin = t1;
  if (t2 < tMax) tMax = t2;
  return tMin <= tMax;
}
function segmentHitsBox(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  c: Box,
  pad = 0,
) {
  tMin = 0;
  tMax = 1;
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  return (
    clipAxis(ax, dx, c.x - c.hx - pad, c.x + c.hx + pad) &&
    clipAxis(ay, dy, c.y - c.hy - pad, c.y + c.hy + pad) &&
    clipAxis(az, dz, c.z - c.hz - pad, c.z + c.hz + pad)
  );
}
function rayBoxT(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  c: Box,
  pad = 0,
) {
  tMin = 0;
  tMax = Infinity;
  if (!clipAxis(ox, dx, c.x - c.hx - pad, c.x + c.hx + pad)) return Infinity;
  if (!clipAxis(oy, dy, c.y - c.hy - pad, c.y + c.hy + pad)) return Infinity;
  if (!clipAxis(oz, dz, c.z - c.hz - pad, c.z + c.hz + pad)) return Infinity;
  return tMin;
}
export type Hud = {
  hp: number;
  energy: number;
  boss: number;
  time: number;
  hint: string;
  coins: number;
  secret: boolean;
  left: number;
  goal: number;
};
export type Controller = {
  pause: (v: boolean) => void;
  dispose: () => void;
  key: (code: string, v: boolean) => void;
  stick: (x: number, y: number) => void;
};
let init: Promise<void>;
export async function run(
  canvas: HTMLCanvasElement,
  s: Save,
  update: (h: Hud) => void,
  end: (win: boolean, h: Hud) => void,
  pause: () => void,
  notify: (gained: Achievement[]) => void = () => {},
): Promise<Controller> {
  await (init ??= R.init());
  const level = s.level,
    stage = stages[level],
    boss = level === bossIndex;
  theme(boss);
  const render = new T.WebGLRenderer({
      canvas,
      antialias: settings.quality !== 1,
      powerPreference: "high-performance",
    }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.1, 175),
    world = new R.World({ x: 0, y: -25, z: 0 }),
    { city, group, box, mesh, ball, ring, hero, bot, label } = kit(),
    cityKit = city(scene, stage.sign),
    traffic = cityKit.tick,
    player = hero(scene, colors[s.skin]),
    V = T.Vector3;
  const coarse = matchMedia("(pointer: coarse)").matches,
    dpr = () => window.devicePixelRatio || 1,
    autoCap = () => Math.min(dpr(), innerWidth < 900 ? 1.25 : 1.5),
    autoStart = () => Math.min(dpr(), innerWidth < 900 ? 1 : 1.35);
  let autoScale = autoStart();
  const pixelRatio = () => {
    const q = settings.quality;
    if (q === 0) return autoScale;
    return Math.min(dpr(), [1, 0.75, 1, 1.5, 2][q] ?? 1);
  };
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    render.setPixelRatio(pixelRatio());
    render.setSize(innerWidth, innerHeight, false);
  };
  resize();
  window.addEventListener("resize", resize);
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
  );
  world.createCollider(R.ColliderDesc.capsule(0.52, 0.33).setFriction(0), body);
  const h: Hud = {
    hp: 5,
    energy: 100,
    time: 0,
    boss: boss ? 24 : 0,
    coins: s.coins,
    secret: s.items.includes(level + "S"),
    hint: "",
    left: 0,
    goal: 0,
  };
  const halo = document.createElement("canvas");
  halo.width = halo.height = 64;
  const ctx = halo.getContext("2d")!,
    rad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, "white");
  rad.addColorStop(0.48, "#ffffff40");
  rad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 64, 64);
  const glowMap = new T.CanvasTexture(halo);
  function glow(parent: T.Object3D, color: number, size: number, y = 0) {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color,
        transparent: true,
        opacity: 0.65,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    obj.scale.setScalar(size);
    obj.position.y = y;
    parent.add(obj);
  }
  const coins: { m: T.Group; id: string; base: number }[] = [],
    enemies: {
      m: T.Group;
      type: number;
      hp: number;
      cd: number;
      home: T.Vector3;
    }[] = [],
    shots: { m: T.Mesh; vel: T.Vector3; life: number; foe: boolean }[] = [],
    sparks: { m: T.Mesh; vel: T.Vector3; life: number }[] = [];
  let shield = 0,
    gate: T.Group,
    cp: T.Group,
    checkpoint = s.cp,
    won = false,
    paused = false,
    angle = 0,
    pitch = 0.51,
    sx = 0,
    sy = 0,
    vy = 0,
    ground = false,
    coyote = 0,
    jumps = 0,
    buffer = 0,
    dash = 0,
    hit = 0,
    immune = 0,
    vx = 0,
    vz = 0,
    notice = "",
    noticeTime = 0,
    fall = 0,
    lastPlatform = checkpoint;
  const CAM_MAX = 9,
    CAM_MIN = 2.2,
    camOrigin = new V(),
    camDir = new V(),
    labelPos = new V(),
    boxTmp: Box = { x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0 };
  let camDist = CAM_MAX;
  const hint = (str: string, d = 2) => {
    notice = str;
    noticeTime = d;
  };
  const prefix = level + ":";
  const p = player.root.position,
    forward = new V(0, 0, -1),
    follow = new V();
  function spawn() {
    const [x, y, d] = stage.path[checkpoint],
      z = boss ? 0 : d;
    body.setTranslation({ x, y: y + 0.88, z: -z }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    p.set(x, y, -z);
    follow.copy(p);
    angle = vx = vz = dash = buffer = 0;
    camDist = CAM_MAX;
    forward.set(0, 0, -1);
  }
  spawn();
  const danger = new T.MeshBasicMaterial({ color: pink }),
    safe = new T.MeshStandardMaterial({ color: 0x465783 });
  const platforms = stage.path.map(([x, y, d, w = 6, l = 6, type = 0], i) => {
    const z = -d,
      g = group(scene, x, y, z),
      coll = world.createCollider(
        R.ColliderDesc.cuboid(w / 2, 0.68, l / 2).setTranslation(
          x,
          y - 0.68,
          z,
        ),
      ),
      accent = type === 8 ? pink : type === 4 ? lime : stage.hue;
    box(g, ink, 0, -0.88, 0, w, 1.42, l, 0.34);
    box(g, accent, 0, -0.41, 0, w + 0.03, 0.16, l + 0.03, 0.07);
    box(g, type === 6 ? 0xff5151 : 0x565888, 0, -0.16, 0, w, 0.32, l, 0.14);
    for (const j of [-1, 1]) {
      box(g, accent, j * (w / 2 - 0.25), 0.012, 0, 0.065, 0.018, l - 0.6);
      box(g, accent, 0, 0.014, j * (l / 2 - 0.25), w - 0.55, 0.02, 0.062);
      for (let k = 1; k < l / 2; k++)
        box(
          g,
          ink,
          j * (w / 2 - 0.56),
          0.014,
          l / 2 - 2 * k,
          0.32,
          0.015,
          0.14,
        );
      for (let k = 0; k < 3; k++)
        box(
          g,
          0xffffff,
          j * 0.34,
          0.021,
          -l / 2 + 1 + k * 0.38,
          0.84,
          0.02,
          0.12,
        ).rotation.y = -j * 0.54;
    }
    for (let j = 0; j < 3; j++)
      for (const edge of [-1, 1])
        box(
          g,
          ink,
          edge * w * 0.35,
          0.014,
          -l * 0.32 + j * 0.21,
          0.68,
          0.018,
          0.092,
        ).rotation.y = -0.48;
    for (const edge of [-1, 1]) {
      box(g, 0x383964, edge * w * 0.295, 0.009, 0, 0.026, 0.014, l - 0.6);
      for (let k = -1; k <= 1; k++)
        box(g, 0x383964, 0, 0.009, k * l * 0.31, w - 0.6, 0.014, 0.026);
    }
    if (type === 4 || boss || i === 0) {
      for (const edge of [-1, 1]) {
        const post = group(g, edge * (w / 2 - 0.25), 0, -l / 2 + 0.4);
        box(post, ink, 0, 0.75, 0, 0.24, 1.5, 0.24, 0.07);
        box(post, accent, 0, 1.69, 0, 0.19, 0.77, 0.19, 0.07);
        box(post, ink, 0, 2.1, 0, 0.24, 0.12, 0.24);
      }
    }
    if (i === 0 && !boss) {
      label(g, "НЕЙРОДВОР", -3, 2, -4, 3.6);
      box(g, ink, -3, 1, -4, 0.09, 2, 0.09);
    }
    if (type === 4) {
      cp = group(g);
      ring(cp, lime, 0, 0.1, 0, 1.35, 0.09).rotation.x = Math.PI / 2;
      label(cp, "ЧЕКПОИНТ", 0, 2.95, 0, 3.4);
    }
    if (type === 9 || type === 7) {
      gate = group(g, 0, 0, boss ? -9 : 0);
      for (let j = 0; j < 3; j++)
        ring(gate, j === 1 ? lime : cyan, 0, 2, 0, 1.9 + j * 0.14, 0.07);
      glow(gate, cyan, 7, 2);
      label(gate, "ВЫХОД", 0, 4.8, 0, 3.3);
      gate.visible = !boss;
    }
    if ([1, 2, 3, 7].includes(type)) {
      const m = bot(scene, type),
        home = new V(
          x,
          y + (boss ? 3 : type === 3 ? 1.65 : 0.8),
          boss ? -12 : z,
        );
      m.position.copy(home);
      enemies.push({
        m,
        type,
        hp: boss ? 24 : type === 2 ? 1 : 2,
        // Босс не стреляет, пока висит вступительная подсказка (4 с).
        cd: boss ? 5 : 1.5,
        home,
      });
    }
    if (!boss && type !== 9) {
      for (let j = 0; j < (type === 8 ? 1 : 3); j++) {
        const id = type === 8 ? level + "S" : prefix + i + "-" + j;
        if (s.items.includes(id)) continue;
        const m = group(
          scene,
          x,
          y + 1,
          z + (i === 0 ? -1.55 - j : type === 8 ? 0 : 1 - j) * 1.38,
        );
        glow(m, type === 8 ? pink : 0xffaa00, 1.9);
        if (type === 8) {
          mesh(m, new T.OctahedronGeometry(0.75), pink, 0, 0, 0);
          ring(m, cyan, 0, 0, 0, 1);
        } else {
          ball(m, 0xff9500, 0, 0, 0, 0.36, 0.36, 0.1);
          ring(m, 0xffca19, 0, 0, 0, 0.31, 0.058);
          box(m, 0xffffff, 0, 0, 0.11, 0.085, 0.36, 0.04).rotation.z = -0.31;
        }
        coins.push({ m, id, base: y + 1 });
      }
    }
    return { x, y, z, w, l, type, g, coll };
  });
  const barrier = mesh(
    scene,
    new T.SphereGeometry(3.7, 16, 12),
    new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.36,
      wireframe: true,
    }),
    0,
    0,
    0,
  );
  barrier.visible = false;
  const shadow = mesh(
    scene,
    new T.CircleGeometry(0.51, 24),
    new T.MeshBasicMaterial({
      color: 0x100e2d,
      transparent: true,
      opacity: 0.62,
    }),
    0,
    0,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  const labels: T.Mesh[] = [];
  scene.traverse((o) => {
    if (o.userData.label && o instanceof T.Mesh) labels.push(o);
  });
  const fillBox = (a: (typeof platforms)[number]) => {
    boxTmp.x = a.g.position.x;
    boxTmp.y = a.y - 0.68;
    boxTmp.z = a.z;
    boxTmp.hx = a.w / 2;
    boxTmp.hy = 0.68;
    boxTmp.hz = a.l / 2;
  };
  const blocked = (from: T.Vector3, to: T.Vector3) => {
    for (const a of platforms) {
      fillBox(a);
      if (
        segmentHitsBox(
          from.x,
          from.y,
          from.z,
          to.x,
          to.y,
          to.z,
          boxTmp,
        )
      )
        return true;
    }
    return false;
  };
  const keys = new Set<string>();
  const state = (a: string) => keys.has(a);
  let attack = 0,
    drag = -1,
    px = 0,
    py = 0;
  function burst(pos: T.Vector3, c: number, n = 9) {
    for (let i = 0; i < n; i++) {
      const m = box(scene, c, pos.x, pos.y + 0.3, pos.z, 0.093, 0.093, 0.093);
      sparks.push({
        m,
        vel: new V(
          Math.random() - 0.5,
          Math.random(),
          Math.random() - 0.5,
        ).multiplyScalar(5),
        life: 0.4,
      });
    }
  }
  function sync() {
    const gained = checkAchievements(s);
    save(s);
    if (gained.length) notify(gained);
  }
  function damage() {
    if (immune > 0) return;
    immune = 1.35;
    h.hp--;
    tone(188, 0.35, 33, "sawtooth");
    if (settings.vibrate) navigator.vibrate?.(60);
    burst(p, pink);
    if (!h.hp) finish(false);
  }
  function finish(win: boolean) {
    if (won) return;
    won = true;
    if (win) {
      const n = starsFor(level, h);
      s.stars[level] = Math.max(s.stars[level], n);
      s.times[level] = Math.min(s.times[level] || Infinity, h.time);
      s.cp = 0;
      s.max = Math.max(s.max, Math.min(level + 1, LAST));
      if (boss) {
        s.done = true;
        s.level = bossIndex;
      } else {
        if (h.hp >= 5) s.clean = true;
        if (n === 1) s.oneStar = true;
        s.level = Math.min(level + 1, LAST);
      }
      tone(420, 0.75, 1350);
      burst(p, lime, 60);
    } else s.deaths++;
    sync();
    end(win, { ...h });
  }
  function hurt(e: (typeof enemies)[number], n: number) {
    if (!e.m.visible || shield > 0) return;
    const before = e.hp;
    e.hp = Math.max(0, e.hp - n);
    burst(e.m.position, cyan);
    tone(188, 0.15, 65, "square");
    if (boss) {
      h.boss = e.hp;
      if ((before > 16 && e.hp <= 16) || (before > 8 && e.hp <= 8)) {
        shield = 2.4;
        hint(
          e.hp > 8
            ? "Код неверный. Соседи уже вызвали ОРАКУЛА!"
            : "Вы разбудили весь подъезд! Он уже пишет в чат.",
          3.4,
        );
        // Пауза на передышку: щит держится 2,4 с и ещё 1 с после него.
        e.cd = 3.4;
      }
    }
    if (e.hp === 0) {
      e.m.visible = false;
      s.kills++;
      if (e.type === 1) s.comm++;
      else if (e.type === 2) s.vac++;
      sync();
      if (boss) {
        gate.visible = true;
        // Шары, выпущенные до победы, не должны портить финиш.
        for (const a of shots) a.life = 0;
        hint("Дверь открыта. Вы подозрительно умны!", 3.6);
      }
    }
  }
  function shoot(from: T.Vector3, dir: T.Vector3, foe: boolean) {
    const m = ball(
      scene,
      foe ? pink : cyan,
      from.x,
      from.y,
      from.z,
      foe ? 0.32 : 0.21,
    );
    shots.push({
      m,
      vel: dir.normalize().multiplyScalar(foe ? (boss ? 4.5 : 6) : 23),
      life: boss && foe ? 3.7 : 3,
      foe,
    });
    tone(foe ? 185 : 740, 0.17, 95, "triangle");
  }
  function key(code: string, v: boolean) {
    if (!v) {
      keys.delete(code);
      return;
    }
    if (paused || won || state(code)) return;
    keys.add(code);
    if (code === "Escape" || code === "Tab") pause();
    if (code === "Space") buffer = 0.16;
    if (code === "KeyQ" && h.energy >= 30) {
      dash = 0.16;
      h.energy -= 30;
      tone(200, 0.2, 830, "triangle");
    }
    if (code === "KeyE") {
      if (cp && cp.getWorldPosition(new V()).distanceTo(p) < 3) {
        h.hp = 5;
        hint("Полис ОМС подтверждён");
      } else hint("Подойди к чекпоинту");
    }
    if (code === "Mouse0" || code === "Mouse2")
      attack = code === "Mouse0" ? 1 : 2;
  }
  const down = (e: KeyboardEvent) => {
      if (
        e.code === "Tab" ||
        e.code === "Space" ||
        e.code.startsWith("Arrow")
      )
        e.preventDefault();
      key(e.code, true);
    },
    up = (e: KeyboardEvent) => key(e.code, false);
  const start = (e: PointerEvent) => {
      if (e.pointerType === "mouse") key("Mouse" + e.button, true);
      drag = e.pointerId;
      px = e.clientX;
      py = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    },
    stop = (e: PointerEvent) => {
      if (e.pointerId === drag) drag = -1;
      key("Mouse" + e.button, false);
    },
    move = (e: PointerEvent) => {
      if (e.pointerId !== drag || paused) return;
      angle -= (e.clientX - px) * settings.sens * 0.000105;
      pitch = T.MathUtils.clamp(pitch + (e.clientY - py) * 0.005, 0.12, 1.18);
      px = e.clientX;
      py = e.clientY;
    };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  canvas.onpointerdown = start;
  canvas.onpointerup = canvas.onpointercancel = stop;
  canvas.onpointermove = move;
  canvas.oncontextmenu = (e) => e.preventDefault();
  const intros: Record<number, string> = {
    6: "Поезд следует без машиниста. Как и расписание.",
    7: "Скидки до конца света. Свет уже заканчивается.",
    8: "Ваши файлы загружены в облако. Навсегда.",
  };
  if (intros[level]) hint(intros[level], 6);
  if (boss) hint("Ключ приложите. Нет, другой стороной.", 4);
  function step(dt: number) {
    h.time += dt;
    shield -= dt;
    const t = h.time;
    noticeTime -= dt;
    immune -= dt;
    hit -= dt;
    dash -= dt;
    buffer -= dt;
    coyote -= dt;
    h.energy = Math.min(100, h.energy + dt * 16);
    const turn = 1.2 + settings.sens * 0.014;
    if (state("KeyZ")) angle += dt * turn;
    if (state("KeyC")) angle -= dt * turn;
    if (state("KeyR"))
      pitch = T.MathUtils.clamp(pitch + dt * 1.1, 0.12, 1.18);
    if (state("KeyV"))
      pitch = T.MathUtils.clamp(pitch - dt * 1.1, 0.12, 1.18);
    const dx =
        +state("KeyD") -
        +state("KeyA") +
        +state("ArrowRight") -
        +state("ArrowLeft") +
        sx,
      dz =
        +state("KeyS") -
        +state("KeyW") +
        +state("ArrowDown") -
        +state("ArrowUp") +
        sy;
    const input = new V(dx, 0, dz)
      .applyAxisAngle(new V(0, 1, 0), angle)
      .clampLength(0, 1);
    if (input.length() > 0.15) forward.copy(input).normalize();
    const speed = state("ShiftLeft") || state("ShiftRight") ? 10 : 7.6;
    vx = T.MathUtils.damp(vx, input.x * speed, ground ? 20 : 10, dt);
    vz = T.MathUtils.damp(vz, input.z * speed, ground ? 20 : 10, dt);
    vy = body.linvel().y;
    if (buffer > 0 && (coyote > 0 || jumps < 2)) {
      jumps = coyote > 0 ? 1 : 2;
      vy = 11.2;
      buffer = coyote = 0;
      ground = false;
      tone(jumps === 1 ? 320 : 510, 0.2, 910);
      burst(p, cyan);
    }
    if (vy > 4 && !state("Space")) vy -= dt * 19;
    if (dash > 0) {
      vy = 0;
      burst(p, lime, 1);
    }
    platforms.forEach((a) => {
      if (a.type === 5) {
        const x = a.g.position.x;
        a.g.position.x = a.x + Math.sin(t * 1.5) * 1.45;
        for (const c of coins)
          if (Math.abs(c.m.position.z - a.z) < 2)
            c.m.position.x = a.g.position.x;
        a.coll.setTranslation({ x: a.g.position.x, y: a.y - 0.68, z: a.z });
        if (ground && Math.abs(p.z - a.z) < a.l / 2 + 0.1)
          vx += (a.g.position.x - x) / dt;
      }
    });
    body.setLinvel(
      {
        x: dash > 0 ? forward.x * 25 : vx,
        y: vy,
        z: dash > 0 ? forward.z * 25 : vz,
      },
      true,
    );
    world.step();
    const pos = body.translation();
    p.set(pos.x, pos.y - 0.85, pos.z);
    const was = ground;
    ground = false;
    shadow.visible = false;
    platforms.forEach((a, i) => {
      if (
        Math.abs(p.x - a.g.position.x) < a.w / 2 + 0.15 &&
        Math.abs(p.z - a.z) < a.l / 2 + 0.15 &&
        p.y > a.y - 0.15
      ) {
        shadow.visible = true;
        shadow.position.set(p.x, a.y + 0.04, p.z);
        if (p.y < a.y + 0.067 && vy <= 0.05) {
          lastPlatform = i;
          ground = true;
          jumps = 0;
          coyote = 0.12;
          if (!was && vy < -4) {
            burst(p, cyan, 4);
            tone(100, 0.08, 55);
          }
          if (a.type === 6 && Math.sin(t * 2) > 0) damage();
          if (a.type === 4 && checkpoint !== i) {
            checkpoint = s.cp = i;
            save(s);
            hint("Чекпоинт сохранён. ОРАКУЛ уже в курсе.", 3.2);
            tone(600, 0.4, 1240);
          }
        }
      }
      if (a.type === 6)
        (a.g.children[2] as T.Mesh).material =
          Math.sin(t * 2) > 0 ? danger : safe;
    });
    if (p.y < -6) {
      immune = 0;
      damage();
      spawn();
      hint(
        [
          "Ну почти.",
          "Это был тактический спуск.",
          "Всё по плану. План плохой.",
          "ОРАКУЛ называет это «вертикальным манёвром».",
          "Гравитация работает без подписки. Увы.",
        ][fall++ % 5],
        3,
      );
    }
    for (const c of coins) {
      if (!c.m.visible) continue;
      c.m.rotation.y = t * 2.6;
      c.m.position.y = c.base + Math.sin(t * 4) * 0.13;
      if (c.m.position.distanceTo(p.clone().add(new V(0, 1, 0))) < 1.32) {
        c.m.visible = false;
        burst(c.m.position, lime);
        s.items.push(c.id);
        if (c.id.endsWith("S")) {
          h.secret = true;
          hint("Секрет найден! +5 нейронов");
          s.coins += 5;
        } else s.coins++;
        h.coins = s.coins;
        sync();
        tone(900, 0.18, 1700);
      }
    }
    const alive = enemies
      .filter((e) => e.m.visible)
      .sort((a, b) => a.m.position.distanceTo(p) - b.m.position.distanceTo(p));
    h.left = alive.length;
    if (
      hit <= 0 &&
      (attack ||
        state("Mouse0") ||
        state("Mouse2") ||
        state("KeyF") ||
        state("KeyG"))
    ) {
      const melee = attack
        ? attack === 1
        : state("Mouse0") || state("KeyG");
      hit = melee ? 0.33 : 0.32;
      attack = 0;
      const from = p.clone().add(new V(0, 1.1, 0));
      if (melee) {
        tone(300, 0.13, 60);
        burst(from.clone().add(forward), lime);
        for (const e of alive)
          if (e.m.position.distanceTo(from) < (boss ? 4.8 : 3.2)) hurt(e, 2);
      } else if (h.energy >= 6) {
        h.energy -= 6;
        const target = alive.find((e) => !blocked(from, e.m.position));
        shoot(
          from,
          target ? target.m.position.clone().sub(from) : forward.clone(),
          false,
        );
      }
    }
    for (const e of alive) {
      const q = e.m.position,
        dist = q.distanceTo(p);
      e.cd -= dt;
      const phase = e.hp > 16 ? 0 : e.hp > 8 ? 1 : 2;
      q.y = e.home.y + Math.sin(t * 3) * 0.15;
      q.x = boss
        ? Math.sin(t * (0.6 + phase * 0.2)) * 5
        : e.home.x + Math.sin(t * 1.7) * 1.7;
      e.m.lookAt(p.x, q.y, p.z);
      if (e.type === 2) {
        q.x = T.MathUtils.clamp(p.x, e.home.x - 2, e.home.x + 2);
        q.z = T.MathUtils.damp(
          q.z,
          T.MathUtils.clamp(p.z, e.home.z - 2.5, e.home.z + 2.5),
          3,
          dt,
        );
      }
      e.m.scale.setScalar(
        (boss ? 2.4 : 1) * (e.cd < 0.32 && dist < 15 ? 1.1 : 1),
      );
      if (boss) {
        barrier.position.copy(q);
        barrier.visible = shield > 0;
      }
      if (dist < (boss ? 3.7 : 1.5)) damage();
      if (
        e.type !== 2 &&
        dist < 15 &&
        dist > 1 &&
        e.cd < 0 &&
        !(boss && shield > 0)
      ) {
        const aim = p.clone().add(new V(0, 1, 0));
        if (blocked(q, aim)) e.cd = 0.3;
        else {
          const dir = aim.clone().sub(q);
          // Босс стреляет веером: 1 / 3 / 3 шара с паузами 2 / 1,8 / 1,5 с.
          const half = boss ? (phase === 0 ? 0 : 1) : 0;
          const spread = boss ? 0.18 : 0.23;
          for (let j = -half; j <= half; j++)
            shoot(
              q,
              dir.clone().applyAxisAngle(new V(0, 1, 0), j * spread),
              true,
            );
          e.cd = boss
            ? [2, 1.8, 1.5][phase]
            : e.type === 1
              ? 2.8
              : 1.9;
        }
      }
    }
    for (const list of [shots, sparks])
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i],
          ox = a.m.position.x,
          oy = a.m.position.y,
          oz = a.m.position.z;
        a.m.position.addScaledVector(a.vel, dt);
        a.life -= dt;
        if ("foe" in a) {
          let wall = false;
          for (const pl of platforms) {
            fillBox(pl);
            if (
              segmentHitsBox(
                ox,
                oy,
                oz,
                a.m.position.x,
                a.m.position.y,
                a.m.position.z,
                boxTmp,
              )
            ) {
              wall = true;
              break;
            }
          }
          if (wall) {
            a.life = 0;
            burst(a.m.position, a.foe ? pink : cyan, 3);
          } else if (a.foe) {
            if (
              a.m.position.distanceTo(p.clone().add(new V(0, 1, 0))) <
              (boss ? 0.72 : 0.92)
            ) {
              damage();
              a.life = 0;
            }
          } else
            for (const e of alive)
              if (a.m.position.distanceTo(e.m.position) < (boss ? 2.1 : 1)) {
                hurt(e, 1);
                a.life = 0;
                break;
              }
        } else a.vel.y -= dt * 13;
        if (a.life <= 0) {
          scene.remove(a.m);
          list.splice(i, 1);
        }
      }
    player.root.visible = immune <= 0 || Math.floor(t * 10) % 2 === 0;
    player.root.rotation.y = Math.atan2(-forward.x, -forward.z);
    player.animate(t, Math.hypot(vx, vz), !ground, hit - 0.12, dash > 0);
    traffic(t);
    const close =
      gate.visible && gate.getWorldPosition(new V()).distanceTo(p) < 3.5;
    const heal = platforms[lastPlatform]?.type === 4 && h.hp < 5;
    const goal = heal
      ? "E  •  Восстановить здоровье"
      : level === 0
        ? [
            "Беги вперёд • Прыгай с края",
            "Двойной прыжок • Нажми в воздухе",
            "G — удар • F — выстрел • Слева секрет",
            "Рывок в воздухе • Q",
          ][lastPlatform] || "К зелёному порталу"
        : platforms.some((a) => a.type === 6)
          ? "Избегай активных световых плит"
          : "Доберись до портала";
    // Каждые 5 секунд техническая цель чередуется с шуткой из пула.
    const beat = Math.floor(t / 5);
    const joke =
      !heal && level > 0 && beat % 2 === 1
        ? hintJokes[Math.floor(beat / 2) % hintJokes.length]
        : "";
    h.hint = close
      ? "Впереди портал"
      : noticeTime > 0
        ? notice
        : boss
          ? h.boss
            ? "Уничтожь домофон • F или ПКМ — выстрел"
            : "Войди в портал"
          : joke || goal;
    if (coarse)
      h.hint = h.hint
        .replace("F или ПКМ", "◎")
        .replace("G — удар • F — выстрел", "Удар или выстрел")
        .replace(" • Q", "")
        .replace("E  •", "✋  •");
    const gatePos = gate.getWorldPosition(new V());
    h.goal = Math.round(gatePos.distanceTo(p));
    if (
      gate.visible &&
      !won &&
      Math.abs(p.y - gatePos.y) < 2 &&
      Math.hypot(p.x - gatePos.x, p.z - gatePos.z) < 2.2
    )
      finish(true);
    follow.lerp(p, 1 - Math.exp(-dt * 12));
    camOrigin.set(follow.x, follow.y + 1.35, follow.z);
    camDir.set(
      Math.sin(angle) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(angle) * Math.cos(pitch),
    );
    let allowed = CAM_MAX;
    for (const a of platforms) {
      if (a.y <= p.y + 0.2) continue;
      fillBox(a);
      const hit = rayBoxT(
        camOrigin.x,
        camOrigin.y,
        camOrigin.z,
        camDir.x,
        camDir.y,
        camDir.z,
        boxTmp,
        0.3,
      );
      if (hit < allowed) allowed = Math.max(CAM_MIN, hit - 0.35);
    }
    for (const c of cityKit.solids) {
      const hit = rayBoxT(
        camOrigin.x,
        camOrigin.y,
        camOrigin.z,
        camDir.x,
        camDir.y,
        camDir.z,
        c,
        0.3,
      );
      if (hit < allowed) allowed = Math.max(CAM_MIN, hit - 0.35);
    }
    camDist =
      allowed < camDist ? allowed : T.MathUtils.damp(camDist, allowed, 3.2, dt);
    camera.position.copy(camOrigin).addScaledVector(camDir, camDist);
    camera.lookAt(
      follow.x - Math.sin(angle) * 2.3,
      follow.y + 1,
      follow.z - Math.cos(angle) * 2.3,
    );
    for (const l of labels) {
      l.getWorldPosition(labelPos);
      const nearCam = T.MathUtils.clamp(
        (labelPos.distanceTo(camera.position) - 3.5) / 3.2,
        0,
        1,
      );
      const nearPlayer = T.MathUtils.clamp(
        (labelPos.distanceTo(p) - 3.1) / 2.6,
        0,
        1,
      );
      (l.material as T.MeshBasicMaterial).opacity = nearCam * nearPlayer;
    }
  }
  let id = 0,
    last = performance.now(),
    acc = 0,
    lastHud = 0,
    perfTime = 0,
    perfFrames = 0,
    upStable = 0;
  function frame(now: number) {
    const delta = (now - last) / 1000;
    if (!paused && !won) {
      acc += Math.min(0.1, delta);
      while (acc >= 1 / 60 && !won) {
        step(1 / 60);
        acc -= 1 / 60;
      }
      if (now - lastHud > 75) {
        update({ ...h });
        lastHud = now;
      }
      render.render(scene, camera);
      if (settings.quality === 0 && delta > 0 && delta < 0.25) {
        perfTime += delta;
        perfFrames++;
        if (perfTime >= 1.5) {
          const fps = perfFrames / perfTime;
          let next = autoScale;
          if (fps < 45) {
            next = Math.max(0.6, autoScale - 0.15);
            upStable = 0;
          } else if (fps > 58) {
            if (++upStable >= 3) {
              next = Math.min(autoCap(), autoScale + 0.05);
              upStable = 0;
            }
          } else upStable = 0;
          if (Math.abs(next - autoScale) >= 0.01) {
            autoScale = next;
            render.setPixelRatio(autoScale);
            render.setSize(innerWidth, innerHeight, false);
          }
          perfTime = perfFrames = 0;
        }
      }
    }
    last = now;
    id = requestAnimationFrame(frame);
  }
  id = requestAnimationFrame(frame);
  return {
    pause(v) {
      paused = v;
      keys.clear();
      sx = sy = 0;
      drag = -1;
      if (!v) resize();
    },
    key,
    stick(x, y) {
      sx = x;
      sy = y;
    },
    dispose() {
      theme(false);
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("resize", resize);
      danger.dispose();
      safe.dispose();
      world.free();
      scene.traverse((o) => {
        if (o instanceof T.Sprite) o.material.dispose();
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      glowMap.dispose();
      render.dispose();
    },
  };
}
