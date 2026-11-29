import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  inject,
  PLATFORM_ID
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import * as T from 'three';

@Component({
  selector: 'app-mopping-scene',
  standalone: true,
  template: `
    <canvas
      #canvas
      aria-label="3D animation of a cleaner mopping a floor clean"
      role="img"
      class="w-full h-full block"
    ></canvas>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
    `
  ]
})
export class MoppingSceneComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  private platformId = inject(PLATFORM_ID);

  private animFrameId: number | null = null;
  private renderer: T.WebGLRenderer | null = null;
  private resizeHandler: (() => void) | null = null;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.initScene();
  }

  ngOnDestroy(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
    this.renderer?.dispose();
  }

  private initScene(): void {
    const cv = this.canvasRef.nativeElement;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true });
    this.renderer = r;
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;

    const sc = new T.Scene();
    sc.background = new T.Color(0x14243a);
    sc.fog = new T.Fog(0x14243a, 11, 26);

    const cam = new T.PerspectiveCamera(50, 1, 0.1, 60);
    sc.add(new T.AmbientLight(0xffffff, 0.55));

    const key = new T.DirectionalLight(0xffffff, 0.95);
    key.position.set(3, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const sh = key.shadow.camera;
    sh.left = -9;
    sh.right = 9;
    sh.top = 9;
    sh.bottom = -9;
    sh.far = 30;
    sc.add(key);

    const tc = document.createElement('canvas');
    tc.width = tc.height = 512;
    const tx = tc.getContext('2d')!;
    tx.fillStyle = '#8d97a3';
    tx.fillRect(0, 0, 512, 512);
    for (let a = 0; a < 2; a++) {
      for (let b = 0; b < 2; b++) {
        const vv = (212 + Math.random() * 18) | 0;
        tx.fillStyle = `rgb(${vv},${vv + 3},${vv + 7})`;
        tx.fillRect(a * 256 + 4, b * 256 + 4, 248, 248);
      }
    }
    const tt = new T.CanvasTexture(tc);
    tt.wrapS = tt.wrapT = T.RepeatWrapping;
    tt.repeat.set(25, 25);
    tt.anisotropy = 8;

    const fl = new T.Mesh(
      new T.PlaneGeometry(60, 60),
      new T.MeshStandardMaterial({ map: tt, roughness: 0.25, metalness: 0.05 })
    );
    fl.rotation.x = -Math.PI / 2;
    fl.receiveShadow = true;
    sc.add(fl);

    /* grime layer: mop erases it, so the floor is cleaned wherever it passes */
    const W = 1024;
    const H = 512;
    const S = 64;
    const g = document.createElement('canvas');
    g.width = W;
    g.height = H;
    const gx = g.getContext('2d')!;
    gx.fillStyle = 'rgba(78,98,124,.16)';
    gx.fillRect(0, 0, W, H);

    for (let p = 0; p < 70; p++) {
      const cx0 = Math.random() * W;
      const cy0 = Math.random() * H;
      const pr = 15 + Math.random() * 50;
      for (let q2 = 0; q2 < 28; q2++) {
        const an = Math.random() * 6.28;
        const rr = Math.random() * pr;
        const x1 = cx0 + Math.cos(an) * rr;
        const y1 = cy0 + Math.sin(an) * rr * 0.7;
        const r1 = 6 + Math.random() * pr * 0.45;
        const gd2 = gx.createRadialGradient(x1, y1, 0, x1, y1, r1);
        gd2.addColorStop(0, 'rgba(66,32,20,.9)');
        gd2.addColorStop(0.7, 'rgba(104,50,28,.75)');
        gd2.addColorStop(1, 'rgba(120,58,32,0)');
        gx.fillStyle = gd2;
        gx.beginPath();
        gx.arc(x1, y1, r1, 0, 7);
        gx.fill();
      }
      gx.fillStyle = 'rgba(190,232,238,.18)';
      gx.beginPath();
      gx.ellipse(cx0 - pr * 0.2, cy0 - pr * 0.15, pr * 0.25, pr * 0.1, -0.4, 0, 7);
      gx.fill();
    }

    for (let p2 = 0; p2 < 1500; p2++) {
      gx.fillStyle = `rgba(${(70 + Math.random() * 40) | 0},34,20,${0.4 + Math.random() * 0.5})`;
      gx.beginPath();
      gx.arc(Math.random() * W, Math.random() * H, 0.8 + Math.random() * 2.6, 0, 7);
      gx.fill();
    }

    for (let i = 0; i < 250; i++) {
      gx.fillStyle = `rgba(${(50 + Math.random() * 50) | 0},${(38 + Math.random() * 30) | 0},22,${0.15 + Math.random() * 0.3})`;
      gx.beginPath();
      gx.arc(Math.random() * W, Math.random() * H, 4 + Math.random() * 36, 0, 7);
      gx.fill();
    }

    for (let i = 0; i < 700; i++) {
      gx.fillStyle = `rgba(40,30,18,${0.3 + Math.random() * 0.4})`;
      gx.beginPath();
      gx.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 0, 7);
      gx.fill();
    }

    gx.globalCompositeOperation = 'destination-out';
    [
      [0, 0, 90, 0],
      [W, 0, W - 90, 0],
      [0, 0, 0, 90],
      [0, H, 0, H - 90]
    ].forEach((p, n) => {
      const gd = gx.createLinearGradient(p[0], p[1], p[2], p[3]);
      gd.addColorStop(0, 'rgba(0,0,0,1)');
      gd.addColorStop(1, 'rgba(0,0,0,0)');
      gx.fillStyle = gd;
      if (n < 2) gx.fillRect(n ? W - 90 : 0, 0, 90, H);
      else gx.fillRect(0, n === 2 ? 0 : H - 90, W, 90);
    });
    gx.globalCompositeOperation = 'source-over';

    const dc = document.createElement('canvas');
    dc.width = W;
    dc.height = H;
    const dx = dc.getContext('2d')!;
    dx.drawImage(g, 0, 0);
    const tex = new T.CanvasTexture(dc);
    const ov = new T.Mesh(
      new T.PlaneGeometry(16, 8),
      new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    ov.rotation.x = -Math.PI / 2;
    ov.position.y = 0.015;
    sc.add(ov);

    /* person */
    const M = (c: number, ro?: number) => new T.MeshStandardMaterial({ color: c, roughness: ro || 0.7 });
    const skin = M(0xc58c6b, 0.6);
    const shirt = M(0x1b3556, 0.8);
    const pants = M(0x2b2f36, 0.85);
    const shoe = M(0x15171a, 0.5);
    const sole = M(0xeeeeee, 0.6);
    const hair = M(0x1d130e, 0.9);
    const glove = M(0xf2c230, 0.45);
    const cap = M(0xb7461b, 0.75);
    const dark = M(0x0b0b0b, 0.4);

    const P = new T.Group();
    P.scale.setScalar(1.45);
    sc.add(P);

    const mesh = (
      geo: T.BufferGeometry,
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      par?: T.Object3D
    ) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      (par || P).add(m);
      return m;
    };

    const sph = (
      rad: number,
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      sx?: number,
      sy?: number,
      sz?: number,
      par?: T.Object3D
    ) => {
      const m = mesh(new T.SphereGeometry(rad, 24, 18), mat, x, y, z, par);
      m.scale.set(sx || 1, sy || 1, sz || 1);
      return m;
    };

    const leg = (x: number) => {
      const h = new T.Group();
      h.position.set(x, 0.95, 0);
      P.add(h);
      mesh(new T.CylinderGeometry(0.088, 0.07, 0.47, 18), pants, 0, -0.235, 0, h);
      sph(0.07, pants, 0, -0.47, 0, 1, 1, 1, h);
      const k = new T.Group();
      k.position.y = -0.47;
      h.add(k);
      mesh(new T.CylinderGeometry(0.068, 0.05, 0.44, 18), pants, 0, -0.22, 0, k);
      mesh(new T.BoxGeometry(0.11, 0.07, 0.27), shoe, 0, -0.47, 0.06, k);
      mesh(new T.BoxGeometry(0.115, 0.02, 0.28), sole, 0, -0.51, 0.06, k);
      return { h, k };
    };

    const LL = leg(-0.1);
    const LR = leg(0.1);
    sph(0.17, pants, 0, 0.98, 0, 1.05, 0.8, 0.72);
    const tor = mesh(new T.CylinderGeometry(0.2, 0.165, 0.6, 28), shirt, 0, 1.27, 0);
    tor.scale.set(1.15, 1, 0.68);
    sph(0.215, shirt, 0, 1.5, 0, 1.2, 0.35, 0.62);
    [-1, 1].forEach((s) => sph(0.062, shirt, s * 0.225, 1.49, 0, 1, 1, 1));
    mesh(new T.CylinderGeometry(0.045, 0.05, 0.1, 14), skin, 0, 1.6, 0);
    sph(0.1, skin, 0, 1.73, 0.005, 0.88, 1.15, 1);
    [-1, 1].forEach((s) => {
      sph(0.018, skin, s * 0.087, 1.73, 0, 0.6, 1, 1);
      sph(0.009, dark, s * 0.037, 1.745, 0.085, 1, 1, 0.5);
      mesh(new T.BoxGeometry(0.04, 0.007, 0.01), hair, s * 0.037, 1.77, 0.088);
    });
    sph(0.017, skin, 0, 1.72, 0.1, 1, 1.3, 1);
    const cp = mesh(
      new T.SphereGeometry(0.108, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      cap,
      0,
      1.765,
      0
    );
    cp.scale.set(0.95, 1.05, 1.08);
    cp.rotation.x = -0.1;
    const br = mesh(new T.BoxGeometry(0.15, 0.01, 0.1), cap, 0, 1.775, 0.12);
    br.rotation.x = 0.18;
    sph(0.055, hair, 0, 1.74, -0.075, 1, 1, 0.8);

    const uA: T.Mesh[] = [];
    const fA: T.Mesh[] = [];
    const jt: T.Mesh[] = [];
    const gl: T.Mesh[] = [];
    [-1, 1].forEach((_, i) => {
      uA[i] = mesh(new T.CylinderGeometry(0.04, 0.05, 1, 16), shirt, 0, 0, 0);
      fA[i] = mesh(new T.CylinderGeometry(0.03, 0.04, 1, 16), skin, 0, 0, 0);
      jt[i] = sph(0.042, skin, 0, 0, 0);
      gl[i] = sph(0.05, glove, 0, 0, 0, 1, 0.9, 1);
    });

    /* mop */
    const piv = new T.Group();
    piv.position.set(0, 1.0, 0.38);
    P.add(piv);
    mesh(new T.CylinderGeometry(0.018, 0.02, 1.75, 12), M(0xdddddd, 0.35), 0, -0.43, 0, piv);
    const head = mesh(new T.BoxGeometry(1, 0.06, 0.24), M(0x3b4b63, 0.5), 0, -1.3, 0, piv);
    const sm = M(0xe8e4da, 0.9);
    for (let k = 0; k < 60; k++) {
      const a = k / 59 - 0.5;
      const st = mesh(
        new T.CylinderGeometry(0.014, 0.022, 0.26, 6),
        sm,
        a * 0.95,
        -1.42,
        (Math.random() - 0.5) * 0.2,
        piv
      );
      st.rotation.x = (Math.random() - 0.5) * 0.4;
      st.rotation.z = a * 0.4;
    }

    P.traverse((o) => {
      if ((o as T.Mesh).isMesh) o.castShadow = true;
    });

    const Y = new T.Vector3(0, 1, 0);
    const V = new T.Vector3();
    const A = new T.Vector3();
    const B = new T.Vector3();
    const E = new T.Vector3();
    const Sh = new T.Vector3();

    const limb = (m: T.Mesh, a: T.Vector3, b: T.Vector3) => {
      const d = B.copy(b).sub(a);
      const l = d.length();
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(Y, d.normalize());
      m.scale.y = l;
    };

    const hands = [new T.Vector3(0, 0.3, 0), new T.Vector3(0, 0, 0)];
    let ox = 0;

    const size = () => {
      const w = cv.parentElement?.clientWidth || window.innerWidth;
      const h = cv.parentElement?.clientHeight || window.innerHeight;
      r.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      const d = w > 900;
      ox = d ? 2.6 : 0;
      cam.position.set(0, d ? 4.3 : 6, d ? 9.5 : 11.5);
      cam.lookAt(ox * 0.5, d ? 1.2 : 0.2, 0.6);
      ov.position.x = ox;
      ov.position.z = 1;
    };

    this.resizeHandler = size;
    window.addEventListener('resize', size);
    size();

    const clock = new T.Clock();
    let prev: [number, number] | null = null;
    let fr = 0;

    const loop = () => {
      const t = rm ? 3 : clock.getElapsedTime();
      fr++;
      const D = 5.2;
      const TT = 6.4;
      const n = Math.floor(t / TT);
      const u = t - n * TT;
      const m8 = n % 8;
      const m9 = (n + 1) % 8;
      const lanes = [-0.4, 0.4, 1.2, 2, 2.8];
      const zA = lanes[m8 < 5 ? m8 : 8 - m8];
      const zB = lanes[m9 < 5 ? m9 : 8 - m9];
      const d = n % 2 ? -1 : 1;
      let x: number;
      let z = zA;
      let rot: number;
      let wk = 0;

      if (u < D) {
        const s0 = u / D;
        const e0 = 0.5 - 0.5 * Math.cos(Math.PI * s0);
        x = ox + d * (-2.9 + 5.8 * e0);
        rot = -d * Math.PI / 2;
        wk = Math.min(1, Math.sin(Math.PI * s0) * 3);
      } else {
        const q = (u - D) / (TT - D);
        const e2 = q * q * (3 - 2 * q);
        x = ox + d * 2.9;
        z = zA + (zB - zA) * e2;
        rot = -d * Math.PI / 2 + d * Math.PI * e2;
      }

      const ph = t * 5.2;
      const sw = Math.sin(ph) * wk;
      P.position.set(x, Math.abs(Math.cos(ph)) * 0.014 * wk, z);
      P.rotation.y = rot;
      piv.rotation.set(-0.55 + 0.1 * Math.sin(t * 5.2 + 0.6), 0, Math.sin(t * 2.6) * 0.5);
      LL.h.rotation.x = sw * 0.35;
      LR.h.rotation.x = -sw * 0.35;
      LL.k.rotation.x = Math.max(0, -sw) * 0.6;
      LR.k.rotation.x = Math.max(0, sw) * 0.6;
      tor.rotation.set(0.07, -Math.sin(t * 2.6) * 0.12, 0);
      P.updateMatrixWorld(true);

      [-1, 1].forEach((s, i) => {
        A.copy(hands[i]);
        piv.localToWorld(A);
        P.worldToLocal(A);
        Sh.set(s * 0.225, 1.49, 0);
        E.copy(Sh).add(A).multiplyScalar(0.5);
        E.x += s * 0.09;
        E.y -= 0.1;
        E.z -= 0.02;
        limb(uA[i], Sh, E);
        limb(fA[i], E, A);
        jt[i].position.copy(E);
        gl[i].position.copy(A);
      });

      /* clean the floor where the mop head goes */
      P.updateMatrixWorld(true);
      head.getWorldPosition(V);
      const e = head.matrixWorld.elements;
      const ang = Math.atan2(e[2], e[0]);
      const px0 = ov.position.x - 8;
      const pz0 = ov.position.z - 4;
      const cx = (V.x - px0) * S;
      const cy = (V.z - pz0) * S;
      if (!prev) prev = [cx, cy];
      dx.globalCompositeOperation = 'destination-out';
      dx.fillStyle = 'rgba(0,0,0,1)';
      for (let j = 1; j <= 4; j++) {
        const f = j / 4;
        const qx = prev[0] + (cx - prev[0]) * f;
        const qy = prev[1] + (cy - prev[1]) * f;
        dx.save();
        dx.translate(qx, qy);
        dx.rotate(ang);
        dx.fillRect(-48, -15, 96, 30);
        dx.restore();
      }
      prev = [cx, cy];
      dx.globalCompositeOperation = 'source-over';
      if (fr % 8 === 0) {
        dx.globalAlpha = 0.012;
        dx.drawImage(g, 0, 0);
        dx.globalAlpha = 1;
      }
      tex.needsUpdate = true;

      r.render(sc, cam);
      if (!rm) {
        this.animFrameId = requestAnimationFrame(loop);
      }
    };

    loop();
  }
}
