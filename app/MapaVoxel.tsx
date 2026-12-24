"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type Via = { tags?: Record<string, string>; geometry: { lat: number; lon: number }[] };
const RAIO = 350; // metros ao redor do ponto
const ESCALA = 0.25;

export default function MapaVoxel({ lat, lon }: { lat: number; lon: number }) {
  const alvo = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState("Carregando o entorno…");

  useEffect(() => {
    const el = alvo.current!;
    const cena = new THREE.Scene();
    cena.background = new THREE.Color("#dbe5f1");
    const camera = new THREE.PerspectiveCamera(40, el.clientWidth / el.clientHeight, 1, 2000);
    camera.position.set(0, 110, 130);
    const render = new THREE.WebGLRenderer({ antialias: true });
    render.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(render.domElement);
    const controle = new OrbitControls(camera, render.domElement);
    controle.maxPolarAngle = 1.3;
    cena.add(new THREE.HemisphereLight("#ffffff", "#667755", 2));
    const sol = new THREE.DirectionalLight("#ffffff", 1.5);
    sol.position.set(60, 100, 40);
    cena.add(sol);

    const cubo = new THREE.BoxGeometry(1, 1, 1);
    const tintas = new Map<string, THREE.MeshLambertMaterial>();
    function bloco(cor: string, l: number, a: number, p: number, x: number, y: number, z: number, giro = 0) {
      if (!tintas.has(cor)) tintas.set(cor, new THREE.MeshLambertMaterial({ color: cor }));
      const m = new THREE.Mesh(cubo, tintas.get(cor));
      m.scale.set(l, a, p);
      m.position.set(x, y, z);
      m.rotation.y = giro;
      cena.add(m);
    }
    bloco("#6fbf4f", 200, 1, 200, 0, -0.5, 0);
    // marcador da estação
    bloco("#ffffff", 1, 16, 1, 0, 8, 0);
    bloco("#f3ee1a", 4, 4, 4, 0, 18, 0);

    const local = (g: Via["geometry"]) => g.map((q) => new THREE.Vector2(
      (q.lon - lon) * 111320 * Math.cos((lat * Math.PI) / 180) * ESCALA,
      -(q.lat - lat) * 110540 * ESCALA,
    ));

    function predio(pts: THREE.Vector2[], i: number) {
      let giro = 0, maior = 0;
      pts.slice(1).forEach((b, k) => {
        const d = b.distanceTo(pts[k]);
        if (d > maior) { maior = d; giro = Math.atan2(b.y - pts[k].y, b.x - pts[k].x); }
      });
      const caixa = new THREE.Box2().setFromPoints(pts.map((q) => q.clone().rotateAround(new THREE.Vector2(), -giro)));
      const t = caixa.getSize(new THREE.Vector2());
      const c = caixa.getCenter(new THREE.Vector2()).rotateAround(new THREE.Vector2(), giro);
      const altura = 3 + (i % 3);
      bloco(["#f4e3b5", "#f7f1e3", "#cdd5df"][i % 3], t.x, altura, t.y, c.x, altura / 2, c.y, -giro);
      for (let n = 0; n < 3; n++)
        bloco(i % 5 ? "#f07030" : "#8b8f99", t.x * (1 - n * 0.22), 0.7, t.y * (1 - n * 0.22), c.x, altura + 0.35 + n * 0.7, c.y, -giro);
      bloco("#2b3440", t.x * 0.2, 1.2, t.y + 0.1, c.x, altura / 2, c.y, -giro);
    }

    function rua(pts: THREE.Vector2[]) {
      pts.slice(1).forEach((b, k) => {
        const a = pts[k], meio = a.clone().add(b).multiplyScalar(0.5), giro = -Math.atan2(b.y - a.y, b.x - a.x);
        bloco("#73767d", a.distanceTo(b) + 1, 0.2, 2.4, meio.x, 0.1, meio.y, giro);
        bloco("#f2c94c", a.distanceTo(b) * 0.4, 0.1, 0.25, meio.x, 0.25, meio.y, giro);
      });
    }

    const cancelar = new AbortController();
    const area = `(around:${RAIO},${lat},${lon})`;
    const consulta = `[out:json][timeout:25];(way[building]${area};way[highway]${area};);out geom;`;
    fetch("https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(consulta), { signal: cancelar.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(({ elements }: { elements: Via[] }) => {
        let casas = 0;
        elements.forEach((v) => {
          if (v.tags?.building) predio(local(v.geometry), casas++);
          else rua(local(v.geometry));
        });
        setAviso(`${casas} construções mapeadas no OpenStreetMap`);
      })
      .catch((e) => { if (e.name !== "AbortError") setAviso("Não foi possível carregar o mapa. Tente recarregar a página."); });

    render.setAnimationLoop(() => { controle.update(); render.render(cena, camera); });
    return () => {
      cancelar.abort();
      render.setAnimationLoop(null);
      controle.dispose();
      cubo.dispose();
      tintas.forEach((t) => t.dispose());
      render.dispose();
      render.domElement.remove();
    };
  }, [lat, lon]);

  return (
    <div>
      <div ref={alvo} className="h-[65vh] w-full overflow-hidden rounded-2xl" />
      <p className="p-2 text-sm">{aviso}. Arraste para girar e use a rolagem para aproximar. Dados © colaboradores do OpenStreetMap.</p>
    </div>
  );
}
