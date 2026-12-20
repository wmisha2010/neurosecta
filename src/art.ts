import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const lime = 0xc0ff18,
  cyan = 0x44edff,
  ink = 0x191736,
  pink = 0xff327e;
export function kit() {
  const mats = new Map<any, T.Material>(),
    geos = new Map<string, T.BufferGeometry>();
  function mat(c: any) {
    if (c.isMaterial) return c;
    if (!mats.has(c))
      mats.set(
        c,
        typeof c === "number" &&
          [lime, cyan, pink, 0xffffff, 0xffca19].includes(c)
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.6 }),
      );
    return mats.get(c)!;
  }
  function put<P extends T.Object3D>(p: T.Object3D, m: P, x = 0, y = 0, z = 0) {
    p.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const group = (p: T.Object3D, x = 0, y = 0, z = 0) =>
    put(p, new T.Group(), x, y, z);
  function mesh(
    p: T.Object3D,
    g: T.BufferGeometry,
    c: any,
    x: number,
    y: number,
    z: number,
  ) {
    return put(p, new T.Mesh(g, mat(c)), x, y, z);
  }
  function box(
    p: T.Object3D,
    c: any,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    let key = r ? [w, h, d, r].join() : "unit";
    if (!geos.has(key))
      geos.set(
        key,
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(),
      );
    const m = mesh(p, geos.get(key)!, c, x, y, z);
    if (!r) m.scale.set(w, h, d);
    return m;
  }
  const ballGeo = new T.SphereGeometry(1, 16, 12);
  function ball(
    p: T.Object3D,
    c: any,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const m = mesh(p, ballGeo, c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function ring(
    p: T.Object3D,
    c: any,
    x: number,
    y: number,
    z: number,
    r: number,
    s = 0.05,
  ) {
    return mesh(p, new T.TorusGeometry(r, s, 8, 48), c, x, y, z);
  }
  function label(
    p: T.Object3D,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    color = "#beff24",
  ) {
    const a = document.createElement("canvas");
    a.width = 768;
    a.height = 144;
    const g = a.getContext("2d")!;
    g.fillStyle = "#14112f";
    g.fillRect(0, 0, 768, 144);
    g.strokeStyle = g.fillStyle = g.shadowColor = color;
    g.shadowBlur = 13;
    g.lineWidth = 6;
    g.strokeRect(6, 6, 756, 132);
    g.font = "italic 900 85px sans-serif";
    g.textAlign = "center";
    g.fillText(text, 384, 102, 720);
    const map = new T.CanvasTexture(a);
    map.colorSpace = T.SRGBColorSpace;
    const m = mesh(
      p,
      new T.PlaneGeometry(w, (w * 144) / 768),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide, transparent: true }),
      x,
      y,
      z,
    );
    m.userData.label = true;
    return m;
  }
  function hero(p: T.Object3D, suit: string) {
    const root = group(p),
      torso = group(root, 0, 0.76),
      head = group(torso, 0, 1),
      legs: T.Group[] = [],
      arms: T.Group[] = [];
    const hair = 0x261249,
      skin = 0xffab7a;
    ball(torso, suit, 0, 0.36, 0, 0.44, 0.51, 0.35);
    ball(torso, suit, 0, 0.68, 0.11, 0.51, 0.23, 0.43);
    box(torso, ink, 0, 0.4, 0.39, 0.6, 0.69, 0.26, 0.1);
    box(torso, suit, 0, 0.4, 0.535, 0.49, 0.54, 0.06, 0.04);
    for (const i of [-1, 1]) {
      const leg = group(root, i * 0.215, 0.78);
      legs.push(leg);
      box(leg, ink, 0, -0.31, 0, 0.34, 0.67, 0.36, 0.13);
      box(leg, suit, 0, -0.6, -0.065, 0.39, 0.29, 0.61, 0.1);
      box(leg, 0xffffff, 0, -0.717, -0.065, 0.4, 0.105, 0.63, 0.04);
      box(leg, lime, 0, -0.59, 0.25, 0.23, 0.055, 0.02);
      const arm = group(torso, 0.44 * i, 0.59);
      arms.push(arm);
      arm.rotation.z = i * 0.25;
      ball(arm, suit, 0, -0.24, 0, 0.2, 0.38, 0.21);
      box(arm, ink, 0, -0.58, 0, 0.29, 0.32, 0.31, 0.1);
      box(arm, cyan, 0, -0.46, 0, 0.3, 0.06, 0.32, 0.03);
      box(torso, ink, 0.366 * i, 0.36, 0.34, 0.16, 0.58, 0.28, 0.07);
      box(torso, cyan, 0.366 * i, 0.18, 0.34, 0.17, 0.07, 0.29);
      box(torso, lime, 0.14 * i, 0.44, -0.345, 0.035, 0.3, 0.035);
      for (let j = 0; j < 3; j++)
        ring(
          torso,
          lime,
          i * (j === 1 ? 0.127 : 0.085),
          0.52 - j * 0.104,
          0.575,
          0.069,
          0.019,
        );
      ball(head, skin, i * 0.483, 0, 0, 0.12, 0.145, 0.1);
      box(head, ink, i * 0.517, 0.05, 0, 0.12, 0.32, 0.29, 0.05);
      box(head, lime, i * 0.576, 0.05, 0, 0.02, 0.155, 0.12);
    }
    ball(head, skin, 0, 0, 0, 0.53, 0.51, 0.48);
    ball(head, hair, 0, 0.21, 0.105, 0.596, 0.54, 0.54);
    box(head, ink, 0, 0.04, -0.372, 1.05, 0.36, 0.3, 0.135);
    box(head, 0x492562, 0, -0.21, -0.437, 0.149, 0.028, 0.026).rotation.z =
      0.18;
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        box(
          head,
          lime,
          i * 0.242 + j * 0.057,
          0.04,
          -0.53,
          0.15,
          0.046,
          0.02,
        ).rotation.z = -j * 0.77;
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const m = mesh(
        head,
        new T.ConeGeometry(0.247, 0.69, 8),
        i % 4 ? hair : 0x502087,
        Math.sin(a) * 0.43,
        0.51 + (i % 3) * 0.09,
        Math.cos(a) * 0.4,
      );
      m.rotation.z = -0.47 - Math.sin(a) * 0.5;
      m.rotation.x = Math.cos(a) * 0.77;
    }
    return {
      root,
      animate(
        t: number,
        v: number,
        jump: boolean,
        attack: number,
        dash: boolean,
      ) {
        const run = Math.min(1, v / 6);
        legs.forEach((l, i) => {
          l.rotation.x = jump
            ? i
              ? 0.58
              : -0.85
            : Math.sin(t * 13 + i * Math.PI) * run;
          arms[i].rotation.x = attack > 0 ? 2.1 : -l.rotation.x * 0.9;
          arms[i].rotation.z = (i ? 1 : -1) * (jump ? 1.25 : 0.22);
        });
        torso.position.y =
          0.76 +
          Math.sin(t * 4) * 0.023 +
          Math.abs(Math.sin(t * 13)) * run * 0.077;
        torso.rotation.x = dash ? -0.85 : -0.16 * run;
        head.rotation.y = Math.sin(t * 2) * 0.11;
      },
    };
  }
  function bot(p: T.Object3D, type: number) {
    const b = group(p),
      boss = type === 7;
    box(
      b,
      boss ? 0x5038a5 : type === 1 ? 0xff6943 : 0xc9deff,
      0,
      0,
      0,
      1.45,
      boss ? 2.3 : 1,
      1,
      0.21,
    );
    box(b, ink, 0, boss ? 0.54 : 0.04, 0.48, 1.29, 0.57, 0.24, 0.11);
    for (const i of [-1, 1]) {
      box(
        b,
        pink,
        i * 0.29,
        boss ? 0.54 : 0.04,
        0.615,
        0.33,
        0.085,
        0.04,
      ).rotation.z = i * 0.37;
      ball(b, ink, i * 0.75, 0, 0, 0.22, 0.32, 0.33);
      if (type === 3) ball(b, cyan, i * 0.8, 0.39, 0, 0.55, 0.05, 0.55);
      if (type === 2) ball(b, ink, i * 0.48, -0.38, 0, 0.25);
    }
    if (boss) {
      for (let i = 0; i < 9; i++)
        box(
          b,
          i === 4 ? lime : ink,
          ((i % 3) - 1) * 0.26,
          -0.24 - Math.floor(i / 3) * 0.26,
          0.52,
          0.2,
          0.2,
          0.08,
          0.03,
        );
      b.scale.setScalar(2.4);
    } else if (type === 1) label(b, "ПЕРВЫЙ!", 0, 0.88, 0, 2, "#ff4794");
    return b;
  }
  function city(p: T.Scene, sign: string) {
    p.background = new T.Color(0x8a6fea);
    p.fog = new T.FogExp2(0x826add, 0.021);
    p.add(new T.HemisphereLight(0xffeeff, 0x9b85ff, 1.9));
    put(p, new T.DirectionalLight(0xffefe2, 2.15), 6, 12, 4);
    put(p, new T.DirectionalLight(0x39baff, 2), -6, 2, -6);
    const a = document.createElement("canvas");
    a.width = 512;
    a.height = 1024;
    const ctx = a.getContext("2d")!;
    ctx.fillStyle = "#20214c";
    ctx.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 128; i++) {
      const x = (i % 8) * 64,
        y = Math.floor(i / 8) * 64;
      ctx.fillStyle = "#383369";
      ctx.fillRect(x, y, 62, 62);
      ctx.fillStyle = ["#222040", "#2a235a", "#5bcfff", "#ffb589", "#9270ef"][
        Math.floor(Math.random() * 5)
      ]!;
      ctx.fillRect(x + 10, y + 10, 37, 31);
      ctx.fillStyle = "#251e4b";
      ctx.fillRect(x + 26, y + 10, 3, 31);
      if (i % 3 === 0) ctx.fillRect(x + 5, y + 34, 46, 20);
    }
    const map = new T.CanvasTexture(a);
    map.colorSpace = T.SRGBColorSpace;
    const wall = new T.MeshBasicMaterial({ map });
    const cars: T.Group[] = [],
      solids: {
        x: number;
        y: number;
        z: number;
        hx: number;
        hy: number;
        hz: number;
      }[] = [],
      blocks = group(p);
    for (let i = 0; i < 76; i++) {
      const side = i % 2 ? 1 : -1,
        x = side * (23 + Math.floor(i / 20) * 16),
        z = 26 - (Math.floor(i / 2) % 10) * 15;
      let y = -13 + Math.random() * 18;
      solids.push({ x, y, z, hx: 7.25, hy: 19.5, hz: 7.25 });
      box(blocks, wall, x, y, z, 14, 38, 14);
      box(blocks, ink, x, y + 19, z, 14.5, 1, 14.5);
      box(blocks, i % 3 ? cyan : pink, x, y + 18, z, 14.2, 0.19, 14.2);
      box(blocks, ink, x, y + 21, z, 0.12, 5, 0.12);
      ball(p, pink, x, y + 23.6, z, 0.18);
      if (i < 20 && i % 3 === 0)
        label(
          p,
          i % 2 ? sign : "ПЕЛЬМЕННАЯ",
          x - side * 7.1,
          5,
          z,
          12,
          i % 2 ? "#ff67dd" : "#48ffed",
        ).rotation.y = -side * 1.18;
    }
    const batches = new Map<T.Material, T.Mesh[]>();
    for (const child of blocks.children) {
      const m = child as T.Mesh,
        k = m.material as T.Material;
      if (!batches.has(k)) batches.set(k, []);
      batches.get(k)!.push(m);
    }
    for (const [k, items] of batches) {
      const batch = new T.InstancedMesh(items[0].geometry, k, items.length);
      items.forEach((m, i) => {
        m.updateMatrix();
        batch.setMatrixAt(i, m.matrix);
      });
      p.add(batch);
    }
    p.remove(blocks);
    box(p, ink, 0, -10, -40, 220, 1, 220);
    for (let i = 0; i < 15; i++) {
      const c = group(p, 0, -6 + Math.random() * 22, -i * 9);
      cars.push(c);
      box(c, i % 2 ? 0xff6080 : ink, 0, 0, 0, 3, 0.6, 1.45, 0.23);
      box(c, 0x3e4a87, 0, 0.42, 0, 1.6, 0.48, 1.25, 0.16);
      box(c, cyan, -1.7, 0, 0, 1, 0.12, 1.22);
    }
    return {
      solids,
      tick: (t: number) =>
        cars.forEach((c, i) => {
          c.position.x = ((t * 8 + i * 17) % 68) - 34;
          if (
            Math.abs(c.position.x) < 15 &&
            c.position.y > -4 &&
            c.position.y < 13
          )
            c.position.y = -6;
        }),
    };
  }
  return { box, ball, ring, group, label, hero, bot, city, mesh };
}
