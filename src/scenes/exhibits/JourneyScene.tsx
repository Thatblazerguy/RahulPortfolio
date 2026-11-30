import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { smooth, weights } from '../personal/rig';
import { places } from '../../data/academics';
import { MONO, applyPresence, canvasTexture, useDispose, type RigRef } from './common';

const R = 1.25;
const DEG = Math.PI / 180;

/** lat/lon → point on the sphere; lon 0 faces +Z. */
function ll(lat: number, lon: number, r = R, out = new THREE.Vector3()) {
  return out.set(Math.cos(lat * DEG) * Math.sin(lon * DEG) * r, Math.sin(lat * DEG) * r, Math.cos(lat * DEG) * Math.cos(lon * DEG) * r);
}

/**
 * Journey globe: a pearl sphere with a technical graticule, two chrome pins
 * (Dubai, Bengaluru) and a great-circle route that draws itself while a
 * marker travels from one to the other. The globe turns to follow it.
 */
export function JourneyScene({ rig, anchor, scale }: { rig: RigRef; anchor: [number, number, number]; scale: number }) {
  const root = useRef<THREE.Group>(null!);
  const globe = useRef<THREE.Group>(null!);
  const traveller = useRef<THREE.Mesh>(null!);
  const pulses = useRef<THREE.Mesh[]>([]);

  const res = useMemo(() => {
    const sphere = new THREE.SphereGeometry(R, 96, 64);
    const sphereMat = new THREE.MeshPhysicalMaterial({ color: '#F4F6F9', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color('#ffffff') });
    // graticule
    const pts: number[] = [];
    const v = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (let lat = -75; lat <= 75; lat += 15) {
      for (let lon = 0; lon < 360; lon += 3) {
        ll(lat, lon, R * 1.002, v);
        ll(lat, lon + 3, R * 1.002, w);
        pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
      }
    }
    for (let lon = 0; lon < 360; lon += 15) {
      for (let lat = -90; lat < 90; lat += 3) {
        ll(lat, lon, R * 1.002, v);
        ll(lat + 3, lon, R * 1.002, w);
        pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
      }
    }
    const grid = new THREE.BufferGeometry();
    grid.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const gridMat = new THREE.LineBasicMaterial({ color: '#AEB6C1', transparent: true, opacity: 0.55, depthWrite: false });
    // route: great circle, lifted in the middle
    const a = ll(places.dubai.lat, places.dubai.lon, 1);
    const b = ll(places.bengaluru.lat, places.bengaluru.lon, 1);
    const routePts: THREE.Vector3[] = [];
    const SEG = 120;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const p = new THREE.Vector3().copy(a).lerp(b, t).normalize();
      p.multiplyScalar(R * (1.005 + Math.sin(t * Math.PI) * 0.28));
      routePts.push(p);
    }
    const routeCurve = new THREE.CatmullRomCurve3(routePts);
    const route = new THREE.TubeGeometry(routeCurve, SEG, 0.012, 6, false);
    const routeMat = new THREE.MeshBasicMaterial({ color: PALETTE.blue, toneMapped: false });
    const pin = new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8).translate(0, 0.11, 0);
    const head = new THREE.SphereGeometry(0.045, 20, 14);
    const ring = new THREE.RingGeometry(0.06, 0.075, 48);
    const mats = {
      chrome: new THREE.MeshStandardMaterial({ color: '#E6EAF0', metalness: 1, roughness: 0.1 }),
      red: new THREE.MeshPhysicalMaterial({ color: PALETTE.red, roughness: 0.25, clearcoat: 1 }),
      blue: new THREE.MeshPhysicalMaterial({ color: PALETTE.blue, roughness: 0.25, clearcoat: 1, emissive: PALETTE.blue, emissiveIntensity: 0.25 }),
      pulseRed: new THREE.MeshBasicMaterial({ color: PALETTE.red, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      pulseBlue: new THREE.MeshBasicMaterial({ color: PALETTE.blue, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    };
    const label = (text: string, color: string) => {
      const tex = canvasTexture(512, 128, (g) => {
        g.font = `600 56px ${MONO}`;
        g.fillStyle = 'rgba(255,255,255,0.88)';
        const w = g.measureText(text).width + 56;
        g.beginPath();
        g.roundRect(4, 20, w, 88, 44);
        g.fill();
        g.fillStyle = color;
        g.fillText(text, 32, 84);
      });
      return { tex, mat: new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }) };
    };
    const labels = [label('DUBAI', PALETTE.red), label('BENGALURU', '#2F6BF0')];
    return { sphere, sphereMat, grid, gridMat, route, routeMat, routeCurve, pin, head, ring, mats, labels };
  }, []);
  useDispose(
    useMemo(
      () => [res.sphere, res.sphereMat, res.grid, res.gridMat, res.route, res.routeMat, res.pin, res.head, res.ring, ...Object.values(res.mats), ...res.labels.flatMap((l) => [l.tex, l.mat])],
      [res],
    ),
  );

  const pins = useMemo(
    () =>
      [places.dubai, places.bengaluru].map((p) => {
        const pos = ll(p.lat, p.lon, R);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
        return { pos, quat };
      }),
    [],
  );

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const indexCount = res.route.index!.count;

  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const s = r.stage;
    const w = weights.globe(s);
    applyPresence(root.current, w, scale * 1.85);
    if (!root.current.visible) return;
    // Planet close-up: a large sphere whose front face carries the route.
    root.current.position.set(anchor[0] + 0.45, anchor[1] - 0.2, anchor[2] - 2.0);

    const k = weights.route(s);
    // Centre the Gulf → India region; drift from Dubai toward Bengaluru as the route is flown.
    const midLon = (places.dubai.lon + places.bengaluru.lon) / 2;
    const midLat = (places.dubai.lat + places.bengaluru.lat) / 2;
    const lon = midLon + (k - 0.5) * 10;
    const lat = midLat + (0.5 - k) * 4;
    const spinIn = (1 - w) * 1.2;
    globe.current.rotation.order = 'XYZ';
    globe.current.rotation.y = THREE.MathUtils.damp(globe.current.rotation.y, -lon * DEG + spinIn + r.pointer.x * 0.08, 3, dt);
    globe.current.rotation.x = THREE.MathUtils.damp(globe.current.rotation.x, lat * DEG + r.pointer.y * 0.04, 3, dt);

    // Route draws itself; the marker rides its leading edge.
    res.route.setDrawRange(0, Math.floor((indexCount / 6) * k) * 6);
    res.routeCurve.getPointAt(Math.min(0.999, Math.max(0.001, k)), tmp);
    traveller.current.position.copy(tmp);
    traveller.current.visible = k > 0.01 && k < 0.995;

    // Pulses: Dubai while you are there, Bengaluru once you arrive.
    const t = (r.time * 0.6) % 1;
    pulses.current.forEach((p, i) => {
      if (!p) return;
      const on = i === 0 ? 1 - smooth((k - 0.2) / 0.3) : smooth((k - 0.8) / 0.2);
      p.scale.setScalar(1 + t * 2.4);
      (p.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7 * on;
    });
  });

  return (
    <group ref={root} visible={false}>
      <group ref={globe}>
        <mesh geometry={res.sphere} material={res.sphereMat} />
        <lineSegments geometry={res.grid} material={res.gridMat} />
        <mesh geometry={res.route} material={res.routeMat} />
        {pins.map((p, i) => (
          <group key={i} position={p.pos} quaternion={p.quat}>
            <mesh geometry={res.pin} material={res.mats.chrome} />
            <mesh geometry={res.head} material={i === 0 ? res.mats.red : res.mats.blue} position={[0, 0.22, 0]} />
            <mesh
              geometry={res.ring}
              material={i === 0 ? res.mats.pulseRed : res.mats.pulseBlue}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.004, 0]}
              ref={(el) => {
                if (el) pulses.current[i] = el;
              }}
            />
            <sprite material={res.labels[i].mat} position={[0.07, 0.24, 0]} scale={[0.34, 0.085, 1]} center={new THREE.Vector2(0, 0.5)} />
          </group>
        ))}
        <mesh ref={traveller} geometry={res.head} material={res.mats.blue} scale={0.8} />
      </group>
    </group>
  );
}
