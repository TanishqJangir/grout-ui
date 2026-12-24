// Physics lanyard badge (three + Rapier), shared by StretchableIdCard and
// ProcessLineAbout. Loaded only when the badge comes near the screen, so the
// page never pays for it up front.
import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Badge sizes in px: ring, strap, clasp, card and the slot punched in it.
export type Geo = {
  ring: number;
  strapW: number;
  strap: number;
  clip: number;
  cardW: number;
  cardH: number;
  radius: number;
  slotW: number;
  slotH: number;
  slotTop: number;
};

// Where the ring hangs, in px from the host's top left, with the line's angle
// there. pts is a stretch of line drawn through the ring (empty for none);
// sx, sy are the same point on the page, for the 2D fallback.
export type Anchor = {
  x: number;
  y: number;
  angle: number;
  pts: [number, number][];
  sx: number;
  sy: number;
};

export type LanyardOpts = {
  geo: Geo;
  anchor: Anchor;
  lineW: number;
  out: boolean;
  color: string;
  photo: string;
  mark: string;
  onReady: () => void;
  onFail: () => void;
  // Where a press can grab the card: only on targets inside this element, so
  // nothing laid over the page (a dialog, a navbar) is grabbed through.
  // Defaults to the host's parent.
  grabRoot?: HTMLElement;
  // false: no ring. The strap starts at the anchor itself, cut straight, as
  // if it carried on up out of view.
  ring?: boolean;
  // Gravity in CSS px/s². Defaults to GRAVITY_PX.
  gravity?: number;
};
export type Lanyard = {
  setOut(o: boolean): void;
  setActive(a: boolean): void;
  setColor(c: string): void;
  // Moves the ring to (x, y) in host px, carrying the whole badge with it.
  setAnchor(x: number, y: number): void;
  dispose(): void;
};

const VIEW_H = 26 * Math.tan((12.5 * Math.PI) / 180); // world height visible at z=0 (fov 25, camera z 13)
const STEP = 1 / 60;
// Gravity in CSS px/s², so the badge falls at the same speed on screen however
// tall its canvas is (world units per px change with the canvas height). Tuned
// to the original About section, whose 1131px canvas used 40 world units/s².
const GRAVITY_PX = 7850;
let rapier: Promise<void> | null = null;

// Rapier 0.19's own init() calls its wasm loader the old way, which logs a deprecation warning.
// shortcut: mutes only that message during init; drop this once Rapier ships a fixed release
// (0.21 fixes it but changes the joint solver, which made the badge strap stretch).
function initRapier() {
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("using deprecated parameters")) return;
    warn(...args);
  };
  return RAPIER.init().finally(() => {
    console.warn = warn;
  });
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
function canvasTex(c: HTMLCanvasElement, wrap = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

async function textures(g: Geo, photoSrc: string, markSrc: string) {
  const [photo, mark] = await Promise.all([loadImg(photoSrc), loadImg(markSrc)]);
  const H = Math.round((640 * g.cardH) / g.cardW),
    s = 640 / g.cardW;
  const card = (paint: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = 640;
    cv.height = H;
    const c = cv.getContext("2d")!;
    c.beginPath();
    c.roundRect(0, 0, 640, H, g.radius * s);
    c.clip();
    paint(c);
    c.globalCompositeOperation = "destination-out"; // punch the lanyard slot
    c.beginPath();
    c.roundRect(
      (640 - g.slotW * s) / 2,
      g.slotTop * s - (g.slotH * s) / 2,
      g.slotW * s,
      g.slotH * s,
      (g.slotH * s) / 2,
    );
    c.fill();
    return canvasTex(cv);
  };
  const front = card((c) => {
    const k = Math.max(640 / photo.width, H / photo.height);
    c.drawImage(
      photo,
      (640 - photo.width * k) / 2,
      (H - photo.height * k) / 2,
      photo.width * k,
      photo.height * k,
    );
  });
  const back = card((c) => {
    c.fillStyle = "#0a0a0b";
    c.fillRect(0, 0, 640, H);
    const mh = 268.8 * (mark.height / mark.width);
    c.drawImage(mark, 185.6, (H - mh) / 2, 268.8, mh);
  });
  const sc = document.createElement("canvas");
  sc.width = Math.round((128 * g.strap) / g.strapW);
  sc.height = 128;
  const st = sc.getContext("2d")!;
  st.fillStyle = "#0a0a0a";
  st.fillRect(0, 0, sc.width, 128);
  st.translate(sc.width / 2, 64);
  // The strap's texture runs from the card up to the top and is mirrored across
  // its width, so a quarter turn and a flip stand the logo upright on it.
  st.rotate(-Math.PI / 2);
  st.scale(-1, 1);
  st.drawImage(mark, -38, -38, 76, 76);
  const mc = document.createElement("canvas");
  mc.width = 128;
  mc.height = 8;
  const m = mc.getContext("2d")!;
  m.fillStyle = "rgba(240,240,240,.75)";
  for (let x = 4; x < 124; x += 12) m.fillRect(x, 2, 7, 4);
  return { front, back, strap: canvasTex(sc, true), seam: canvasTex(mc) };
}

/** Flat ribbon along pts (in the XY plane), width in world units; u runs along the length. */
function setRibbon(geom: THREE.BufferGeometry, pts: THREE.Vector3[], width: number, uScale = 1) {
  const n = pts.length,
    pos = new Float32Array(n * 6),
    uv = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)];
    let nx = -(b.y - a.y),
      ny = b.x - a.x;
    const l = Math.hypot(nx, ny) || 1;
    nx = (nx / l) * (width / 2);
    ny = (ny / l) * (width / 2);
    const p = pts[i];
    pos.set([p.x + nx, p.y + ny, p.z, p.x - nx, p.y - ny, p.z], i * 6);
    const u = (i / (n - 1)) * uScale;
    uv.set([u, 1, u, 0], i * 4);
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (!geom.index) {
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    geom.setIndex(idx);
  }
  geom.computeBoundingSphere();
}

/** Rounded webbing end cap (in px units). */
function capShape(w: number, len: number, dir: "up" | "down") {
  const s = new THREE.Shape(),
    l = -w / 2,
    r = w / 2,
    c = Math.min(6, w / 2);
  if (dir === "up") {
    s.moveTo(l, -len);
    s.lineTo(r, -len);
    s.lineTo(r, 4 - c);
    s.quadraticCurveTo(r, 4, r - c, 4);
    s.lineTo(l + c, 4);
    s.quadraticCurveTo(l, 4, l, 4 - c);
  } else {
    s.moveTo(l, len);
    s.lineTo(r, len);
    s.lineTo(r, -4 + c);
    s.quadraticCurveTo(r, -4, r - c, -4);
    s.lineTo(l + c, -4);
    s.quadraticCurveTo(l, -4, l, -4 + c);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s, 8);
}

const tube = (pts: number[][], r: number, closed = false, seg = 64) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      closed,
      "centripetal",
    ),
    seg,
    r,
    12,
    closed,
  );

/** Metal snap clasp, in px units, origin at the card's top edge. */
function clasp(g: Geo, metal: THREE.Material, webbing: THREE.Material, seam: THREE.Texture) {
  const c = g.clip,
    o = g.strapW / 2 + 2,
    grp = new THREE.Group();
  const add = (
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    p: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = grp,
  ) => {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(...p);
    parent.add(m);
    return m;
  };
  add(
    tube(
      [
        [-o, c, 0],
        [-0.35 * o, c, 0],
        [0.35 * o, c, 0],
        [o, c, 0],
        [o, c - 4, 0],
        [0.7 * o, c - 9, 0],
        [0, c - 11, 0],
        [-0.7 * o, c - 9, 0],
        [-o, c - 4, 0],
      ],
      2.2,
      true,
      96,
    ),
    metal,
  );
  add(capShape(g.strapW, 9, "down"), webbing, [0, c, -0.6]);
  add(
    new THREE.PlaneGeometry(g.strapW - 6, 3),
    new THREE.MeshBasicMaterial({ map: seam, transparent: true }),
    [0, c + 13, 0.6],
  );
  add(new THREE.TorusGeometry(3, 1.3, 10, 24), metal, [0, c - 13, 0]).rotation.y = Math.PI / 2;
  add(new THREE.CylinderGeometry(3.6, 4.2, 7, 24), metal, [0, c - 19.5, 0]);
  add(new THREE.CylinderGeometry(2.4, 3, 2.4, 20), metal, [0, c - 23.5, 0]);
  const hook = new THREE.Group();
  hook.rotation.y = 1.2;
  grp.add(hook);
  add(
    tube(
      [
        [0, c - 24, 0],
        [-6, c - 27, 0],
        [-8.5, c - 34, 0],
        [-8.5, 6, 0],
        [-6.5, -4, 0],
        [-3, -g.slotTop - 3, 0],
        [1.5, -g.slotTop - 4, 0],
        [4.5, -g.slotTop, 0],
        [4.8, -5, 0],
        [3.4, 0, 0],
      ],
      3.3,
      false,
      96,
    ),
    metal,
    undefined,
    hook,
  );
  add(
    tube(
      [
        [1.6, c - 25, 0],
        [3.6, c - 32, 0],
        [4.2, 6, 0],
        [3.4, 1, 0],
      ],
      1.15,
      false,
      32,
    ),
    metal,
    undefined,
    hook,
  );
  add(new THREE.BoxGeometry(3, 6, 2.6), metal, [-9.4, 10, 0], hook).rotation.z = 0.35;
  return grp;
}

export async function createLanyard(host: HTMLElement, o: LanyardOpts): Promise<Lanyard> {
  rapier ??= initRapier();
  const [, tx] = await Promise.all([rapier, textures(o.geo, o.photo, o.mark)]);
  const { geo: g, anchor } = o;
  // A host hidden while the textures loaded measures 0, which would turn every position into NaN.
  const W = host.clientWidth || 1,
    H = host.clientHeight || 1;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(W, H);
  host.appendChild(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    o.onFail();
  });
  const camera = new THREE.PerspectiveCamera(25, W / H, 0.1, 100);
  camera.position.set(0, 0, 13);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(3, 5, 6);
  scene.add(sun);

  const k = VIEW_H / H; // world units per CSS px
  const toWorld = (x: number, y: number) => new THREE.Vector3((x - W / 2) * k, (H / 2 - y) * k, 0);
  const E = toWorld(anchor.x, anchor.y),
    hasRing = o.ring !== false,
    M = E.clone().add(new THREE.Vector3(0, hasRing ? -g.ring * k : 0, 0));
  const P = (g.strap * k) / 3,
    T = g.cardW * k,
    B = g.cardH * k,
    R = g.clip * k;

  const metal = new THREE.MeshStandardMaterial({
    color: "#c3c8cd",
    metalness: 1,
    roughness: 0.25,
    envMapIntensity: 0.8,
  });
  const webbing = new THREE.MeshBasicMaterial({ color: "#0a0a0a", side: THREE.DoubleSide });
  const lineMat = new THREE.MeshBasicMaterial({ color: o.color });

  // Ring the line threads through, plus the line segment re-drawn in 3D so the ring can occlude it.
  const ring = new THREE.Group();
  ring.position.copy(E);
  ring.rotation.z = -anchor.angle;
  const torus = new THREE.Mesh(new THREE.TorusGeometry(g.ring * k, 3 * k, 16, 56), metal);
  torus.rotation.y = Math.PI / 2 - 0.42;
  ring.add(torus);
  const lineGeom = new THREE.BufferGeometry();
  const hasLine = anchor.pts.length > 1;
  if (hasLine)
    setRibbon(
      lineGeom,
      anchor.pts.map(([x, y]) => toWorld(x, y)),
      o.lineW * k,
    );
  const line = new THREE.Mesh(lineGeom, lineMat);

  const cap = new THREE.Group();
  cap.position.copy(M);
  const capMesh = new THREE.Mesh(capShape(g.strapW, 12, "up"), webbing);
  capMesh.position.z = -0.6 * k;
  capMesh.scale.setScalar(k);
  const capSeam = new THREE.Mesh(
    new THREE.PlaneGeometry((g.strapW - 6) * k, 3 * k),
    new THREE.MeshBasicMaterial({ map: tx.seam, transparent: true }),
  );
  capSeam.position.set(0, -16 * k, 0.6 * k);
  cap.add(capMesh, capSeam);

  const strapGeom = new THREE.BufferGeometry();
  const strap = new THREE.Mesh(
    strapGeom,
    new THREE.MeshBasicMaterial({ map: tx.strap, color: "#ffffff" }),
  );

  const cardObj = new THREE.Group();
  const cardVis = new THREE.Group();
  cardVis.visible = false;
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(T, B),
    new THREE.MeshBasicMaterial({ map: tx.front, transparent: true, alphaTest: 0.5 }),
  );
  front.position.z = 0.002;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(T, B),
    new THREE.MeshBasicMaterial({ map: tx.back, transparent: true, alphaTest: 0.5 }),
  );
  back.position.z = -0.002;
  back.rotation.y = Math.PI;
  const claspGrp = clasp(g, metal, webbing, tx.seam);
  claspGrp.position.y = B / 2;
  claspGrp.scale.setScalar(k);
  cardVis.add(front, back, claspGrp);
  cardObj.add(cardVis);
  scene.add(cardObj, strap);
  if (hasRing) scene.add(ring, cap);
  if (hasLine) scene.add(line);

  // Physics: fixed anchor → 3 rope segments → card on a ball joint.
  // Colliders only supply mass: links and card never collide (membership 1, filter 0), else they jitter against each other after a pull.
  const NO_CONTACT = 0x00010000;
  const zero = { x: 0, y: 0, z: 0 };
  const world = new RAPIER.World({ x: 0, y: -(o.gravity ?? GRAVITY_PX) * k, z: 0 });
  world.timestep = STEP;
  const body = (d: RAPIER.RigidBodyDesc, x: number, y: number) =>
    world.createRigidBody(
      d.setTranslation(x, y, 0).setLinearDamping(4).setAngularDamping(4).setCanSleep(true),
    );
  const fixed = body(RAPIER.RigidBodyDesc.kinematicPositionBased(), M.x, M.y);
  const links = [1, 2, 3].map((i) => {
    const b = body(RAPIER.RigidBodyDesc.dynamic(), M.x, M.y - i * P);
    world.createCollider(RAPIER.ColliderDesc.ball(0.1).setCollisionGroups(NO_CONTACT), b);
    return b;
  });
  const card = body(RAPIER.RigidBodyDesc.dynamic(), M.x, M.y - 3 * P - R - B / 2);
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(T / 2, B / 2, 0.01).setCollisionGroups(NO_CONTACT),
    card,
  );
  [
    [fixed, links[0]],
    [links[0], links[1]],
    [links[1], links[2]],
  ].forEach(([a, b]) => world.createImpulseJoint(RAPIER.JointData.rope(P, zero, zero), a, b, true));
  world.createImpulseJoint(
    RAPIER.JointData.spherical(zero, { x: 0, y: B / 2 + R, z: 0 }),
    links[2],
    card,
    true,
  );
  const all = [links[0], links[1], links[2], card];

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  curve.curveType = "chordal";
  const lerped: THREE.Vector3[] = [];
  const tmp = { v: new THREE.Vector3(), dir: new THREE.Vector3() };
  let out = o.out,
    thrown = o.out,
    active = false,
    raf = 0,
    last = 0,
    acc = 0,
    calm = 0,
    dirty = true,
    readied = false;
  let drag: { offset: THREE.Vector3; ndc: THREE.Vector2 } | null = null;

  // Drag the card with mouse, pen or finger (the canvas itself is pointer-events:none, so listen on window).
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const toNdc = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    return ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
  };
  // Only when nothing from outside the section, like the booking window or the navbar, lies on top.
  const hit = (e: PointerEvent) =>
    cardVis.visible && (o.grabRoot ?? host.parentElement!).contains(e.target as Node)
      ? (ray.setFromCamera(toNdc(e), camera), ray.intersectObjects([front, back], false)[0] ?? null)
      : null;
  let swallowClick = false;
  const setCursor = (c: string) => {
    document.documentElement.style.cursor = c;
  };
  const onDown = (e: PointerEvent) => {
    swallowClick = false; // A touch drag ends without a click, which would leave it set for the next tap.
    if (e.button !== 0 || !e.isPrimary) return;
    const h = hit(e);
    if (!h) return;
    e.preventDefault();
    const t = card.translation();
    drag = { offset: h.point.clone().sub(new THREE.Vector3(t.x, t.y, t.z)), ndc: toNdc(e).clone() };
    card.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    swallowClick = true;
    setCursor("grabbing");
    document.documentElement.style.userSelect = "none";
    wake();
  };
  const onMove = (e: PointerEvent) => {
    if (drag) {
      drag.ndc.copy(toNdc(e));
      wake();
    } else if (e.pointerType === "mouse") setCursor(hit(e) ? "grab" : "");
  };
  const onUp = () => {
    if (!drag) return;
    drag = null;
    card.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    setCursor("");
    document.documentElement.style.userSelect = "";
    wake();
  };
  // A finger on the card drags it instead of scrolling the page (must be non-passive to cancel the scroll).
  const onTouchMove = (e: TouchEvent) => {
    if (drag && e.cancelable) e.preventDefault();
  };
  const onClick = (e: MouseEvent) => {
    if (swallowClick) {
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };
  window.addEventListener("pointerdown", onDown, { capture: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("click", onClick, { capture: true });

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.1, last ? (now - last) / 1000 : STEP);
    last = now;
    ring.visible = cap.visible = strap.visible = cardVis.visible = out;
    line.visible = out && hasLine;
    if (drag) {
      tmp.v.set(drag.ndc.x, drag.ndc.y, 0.5).unproject(camera);
      tmp.dir.copy(tmp.v).sub(camera.position).normalize();
      tmp.v.add(tmp.dir.multiplyScalar(camera.position.length()));
      all.forEach((b) => b.wakeUp());
      card.setNextKinematicTranslation({
        x: tmp.v.x - drag.offset.x,
        y: tmp.v.y - drag.offset.y,
        z: tmp.v.z - drag.offset.z,
      });
    }
    acc += dt;
    while (acc >= STEP) {
      if (!card.isSleeping()) {
        // damp spin around y so the badge settles facing front
        const a = card.angvel(),
          r = card.rotation();
        card.setAngvel({ x: a.x, y: a.y - 0.25 * r.y, z: a.z }, false);
      }
      world.step();
      acc -= STEP;
    }
    let lag = 0;
    [links[0], links[1]].forEach((b, i) => {
      const p = b.translation();
      const l = (lerped[i] ??= new THREE.Vector3(p.x, p.y, p.z));
      const before = l.clone();
      l.lerp(
        tmp.v.set(p.x, p.y, p.z),
        Math.min(1, dt * (10 + 40 * Math.max(0.1, Math.min(1, l.distanceTo(tmp.v))))),
      );
      lag = Math.max(lag, before.distanceTo(l), l.distanceTo(tmp.v));
    });
    const f = fixed.translation();
    curve.points[0].copy(links[2].translation());
    curve.points[1].copy(lerped[1]);
    curve.points[2].copy(lerped[0]);
    // With a ring the strap tucks under its cap; without, it runs right up to the anchor.
    curve.points[3].set(f.x, hasRing ? f.y - 6 * k : f.y, f.z);
    setRibbon(strapGeom, curve.getPoints(32), g.strapW * k, -1);
    cap.rotation.z = Math.atan2(lerped[0].y - f.y, lerped[0].x - f.x) + Math.PI / 2;
    const t = card.translation(),
      q = card.rotation();
    cardObj.position.set(t.x, t.y, t.z);
    cardObj.quaternion.set(q.x, q.y, q.z, q.w);
    renderer.render(scene, camera);
    if (!readied) {
      readied = true;
      requestAnimationFrame(o.onReady);
    }

    let speed = 0;
    all.forEach((b) => {
      if (b.isSleeping()) return;
      const v = b.linvel(),
        a = b.angvel();
      speed = Math.max(speed, Math.hypot(v.x, v.y, v.z), 0.2 * Math.hypot(a.x, a.y, a.z));
    });
    calm = drag ? 0 : speed < 0.02 ? calm + dt : 0;
    if (!drag && calm > 0.5) all.forEach((b) => b.isSleeping() || b.sleep());
    const moving = !!drag || !all.every((b) => b.isSleeping()) || lag > 1e-4 || dirty;
    dirty = false;
    if (active && moving) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function wake() {
    dirty = true;
    if (active && !raf) raf = requestAnimationFrame(frame);
  }

  return {
    setOut(v) {
      out = v;
      if (v && !thrown) {
        // first reveal: toss the card in from the ring
        thrown = true;
        links.forEach((b, i) => {
          b.setTranslation({ x: M.x + (i + 1) * 0.06, y: M.y + 0.02, z: 0 }, true);
          b.setLinvel(zero, true);
        });
        card.setTranslation({ x: M.x + 0.3, y: M.y - B / 2, z: 0 }, true);
        card.setLinvel({ x: 4, y: 0, z: 0 }, true);
        card.setAngvel({ x: 0, y: 2, z: 0 }, true);
      }
      wake();
    },
    setActive(v) {
      active = v;
      if (v) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    },
    setColor(c) {
      lineMat.color.set(c);
      wake();
    },
    setAnchor(x, y) {
      const d = toWorld(x, y).sub(E);
      if (d.lengthSq() < 1e-12) return;
      // A rigid shift: the badge moves with the page instead of swinging.
      E.add(d);
      M.add(d);
      ring.position.copy(E);
      cap.position.copy(M);
      line.position.add(d);
      [fixed, ...all].forEach((b) => {
        const t = b.translation();
        b.setTranslation({ x: t.x + d.x, y: t.y + d.y, z: t.z }, false);
      });
      lerped.forEach((l) => l.add(d));
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("click", onClick, { capture: true });
      if (drag) {
        setCursor("");
        document.documentElement.style.userSelect = "";
      }
      world.free();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      [tx.front, tx.back, tx.strap, tx.seam, scene.environment].forEach((t) => t?.dispose());
      renderer.dispose();
      // dispose() keeps the context alive, and browsers cap live contexts per page.
      renderer.getContext().getExtension("WEBGL_lose_context")?.loseContext();
      renderer.domElement.remove();
    },
  };
}
