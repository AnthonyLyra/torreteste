"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Todas as posições são pixels da imagem de referência (1308 x 689), projetados no chão.
type P = [number, number];
const chao = ([x, y]: P) => new THREE.Vector2(((x - 654) * 100) / (y + 800), -130000 / (y + 800) + 114);

export default function MapaCampus({ leituras }: { leituras: [string, string][] }) {
  const alvo = useRef<HTMLDivElement>(null);
  const voltar = useRef(() => {});
  const aproximar = useRef(() => {});
  const marcar = useRef<(v: boolean) => void>(() => {});
  const [sel, setSel] = useState(false);

  useEffect(() => marcar.current(sel), [sel]);

  useEffect(() => {
    const el = alvo.current!;
    const cena = new THREE.Scene();
    cena.background = new THREE.Color("#f7f7f8");
    const camera = new THREE.PerspectiveCamera(23, 1, 1, 2000);
    const render = new THREE.WebGLRenderer({ antialias: true });
    render.setPixelRatio(window.devicePixelRatio);
    el.appendChild(render.domElement);
    const controle = new OrbitControls(camera, render.domElement);
    controle.maxPolarAngle = 1.35;
    voltar.current = () => { camera.position.set(0, 100, 114); controle.target.set(0, 0, 0); controle.update(); };
    voltar.current();
    aproximar.current = () => {
      const v = chao([520, 556]);
      controle.target.set(v.x, 3, v.y);
      camera.position.set(v.x, 16, v.y + 55);
      controle.update();
    };
    const medir = () => {
      const a = el.clientWidth / el.clientHeight;
      camera.aspect = a;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.205 * Math.max(1, 1.9 / a)));
      camera.updateProjectionMatrix();
      render.setSize(el.clientWidth, el.clientHeight);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);

    const cor = (c: string) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    function volume(pontos: P[], altura: number, topo: string, lado: string, furos: P[][] = []) {
      const contorno = (l: P[]) => l.map((p) => { const v = chao(p); return new THREE.Vector2(v.x, -v.y); });
      const forma = new THREE.Shape(contorno(pontos));
      forma.holes.push(...furos.map((f) => new THREE.Path(contorno(f))));
      const geo = new THREE.ExtrudeGeometry(forma, { depth: altura, bevelEnabled: false });
      const m = new THREE.Mesh(geo, [cor(topo), cor(lado)]);
      m.rotation.x = -Math.PI / 2;
      cena.add(m);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: "#aeb3bb" })));
    }

    // prédios
    volume([[150,195],[500,201],[500,176],[636,178],[636,204],[1018,211],[1052,262],[1083,262],[1108,352],[83,331]], 4.5, "#e9eaee", "#c3c5c9", [
      [[264,238],[389,240],[382,285],[252,283]],
      [[474,262],[712,266],[718,303],[474,300]],
      [[815,265],[935,267],[948,291],[822,289]],
    ]);

    // ruas
    function rua(pontos: P[], largura: number, tom = "#a9bacb", y = 0.05) {
      const curva = new THREE.CatmullRomCurve3(pontos.map((p) => { const v = chao(p); return new THREE.Vector3(v.x, y, v.y); }), false, "centripetal");
      const pts = curva.getPoints(120);
      const vert: THREE.Vector3[] = [];
      const borda = pts.map((p, i) => {
        const d = pts[Math.min(i + 1, 120)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
        const n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(largura / 2);
        return [p.clone().add(n), p.clone().sub(n)];
      });
      for (let i = 0; i < 120; i++) {
        const [a, b] = borda[i], [c, d] = borda[i + 1];
        vert.push(a, b, c, b, d, c);
      }
      cena.add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(vert), cor(tom)));
    }
    rua([[1045,163],[1080,215],[1300,540],[1380,660]], 2.6);
    rua([[425,665],[438,510],[475,495],[575,494],[640,480],[760,400],[840,397],[1000,406],[1075,393],[1108,352]], 2.3, "#a9bacb", 0.07);
    rua([[-80,655],[650,668],[1380,685]], 3.2, "#cfd8e2", 0.08);
    rua([[-40,485],[430,494]], 0.8, "#e4e6ea", 0.04);

    // containers
    function peca(l: number, a: number, p: number, x: number, y: number, z: number, tom: string, pai: THREE.Object3D) {
      const geo = new THREE.BoxGeometry(l, a, p);
      const m = new THREE.Mesh(geo, cor(tom));
      m.position.set(x, y, z);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: "#51616f" })));
      pai.add(m);
      return m;
    }
    function container(pontos: P[]) {
      const [a, b, c, d] = pontos.map(chao);
      const ini = a.clone().add(d).multiplyScalar(0.5), fim = b.clone().add(c).multiplyScalar(0.5);
      const comp = ini.distanceTo(fim), larg = a.distanceTo(d);
      const g = new THREE.Group();
      g.position.set((ini.x + fim.x) / 2, 0, (ini.y + fim.y) / 2);
      g.rotation.y = -Math.atan2(fim.y - ini.y, fim.x - ini.x);
      cena.add(g);
      peca(comp, 3, larg, 0, 1.5, 0, "#7d9cbc", g);
      peca(comp + 0.2, 0.25, larg + 0.2, 0, 3.1, 0, "#dfe5ec", g);
      for (let x = -comp / 2 + 0.6; x < comp / 2 - 0.3; x += 0.7) peca(0.15, 2.7, larg + 0.15, x, 1.5, 0, "#6d8cad", g);
    }
    // os pontos seguem o lado mais comprido de cada retângulo
    container([[1167,467],[1209,548],[1246,547],[1196,461]]);
    container([[1095,553],[1202,558],[1218,592],[1111,588]]);

    // detalhes (ilustrativos)
    cena.add(new THREE.HemisphereLight("#ffffff", "#8a9a80", 2.6));
    const luz = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    function solto(geo: THREE.BufferGeometry, tom: string, x: number, y: number, z: number) {
      const m = new THREE.Mesh(geo, luz(tom));
      m.position.set(x, y, z);
      cena.add(m);
      return m;
    }

    // gramados
    const grama: P[][] = [
      [[110,362],[400,368],[405,470],[60,465]],
      [[60,510],[400,515],[390,640],[20,632]],
      [[590,520],[830,430],[1060,425],[1020,455],[830,460],[800,650],[590,645]],
    ];
    grama.forEach((g) => volume(g, 0.02, "#d5ead0", "#d5ead0"));

    // pistas extras, calçada e faixa central
    rua([[590,365],[595,430],[575,494]], 0.9, "#e4e6ea", 0.1);
    for (let x = -40; x < 1340; x += 55) rua([[x, 655 + (x + 80) * 0.02], [x + 25, 655.5 + (x + 80) * 0.02]], 0.22, "#ffffff", 0.12);
    for (let y = 510; y < 650; y += 26) rua([[420, y], [455, y + 1]], 0.55, "#ffffff", 0.13);

    // estacionamento e carros
    volume([[130,515],[385,520],[380,590],[105,583]], 0.04, "#dde1e7", "#dde1e7");
    for (let x = 140; x <= 380; x += 40) rua([[x, 522], [x - 4, 556]], 0.15, "#ffffff", 0.1);
    function carro(px: number, py: number, tom: string, giro: number) {
      const v = chao([px, py]), g = new THREE.Group();
      g.position.set(v.x, 0, v.y);
      g.rotation.y = giro;
      cena.add(g);
      peca(2.6, 0.7, 1.3, 0, 0.55, 0, tom, g);
      peca(1.3, 0.6, 1.2, -0.2, 1.2, 0, "#eef4fa", g);
    }
    carro(160, 540, "#e4694f", Math.PI / 2);
    carro(240, 541, "#f2c94c", Math.PI / 2);
    carro(358, 543, "#5b8fd6", Math.PI / 2);
    carro(260, 668, "#ffffff", 0);
    carro(850, 676, "#e4694f", 0);

    // árvores
    const arvores: P[] = [
      [130,385],[190,390],[250,388],[310,395],[370,392],[90,440],[150,455],[330,450],[390,440],
      [60,625],[130,630],[220,622],[300,628],[370,615],[720,570],[770,620],[690,470],
      [320,265],[595,283],[870,278],
    ];
    arvores.forEach((a, i) => {
      const v = chao(a), t = 0.9 + (i % 3) * 0.2;
      solto(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 8), "#9a7456", v.x, 0.7, v.y);
      solto(new THREE.IcosahedronGeometry(1.3 * t, 1), ["#6fbf73", "#8ccf7e", "#57a96b"][i % 3], v.x, 1.4 + t, v.y);
    });

    // janelas, porta e equipamentos no telhado
    const e = chao([83, 331]), d = chao([1105, 352]);
    const inclinacao = -Math.atan2(d.y - e.y, d.x - e.x);
    for (let i = 1; i < 26; i++) {
      const v = e.clone().lerp(d, i / 26);
      [1.4, 3.1].forEach((y) => {
        if (i === 13 && y < 2) return;
        solto(new THREE.BoxGeometry(1.5, 0.9, 0.12), "#8fb1d1", v.x, y, v.y + 0.08).rotation.y = inclinacao;
      });
    }
    const porta = e.clone().lerp(d, 0.5);
    solto(new THREE.BoxGeometry(2.6, 2.4, 0.2), "#4f6d8c", porta.x, 1.2, porta.y + 0.1).rotation.y = inclinacao;
    ([[180,285],[430,290],[760,300],[990,305],[570,235]] as P[]).forEach((a) => {
      const v = chao(a);
      solto(new THREE.BoxGeometry(2.2, 0.7, 1.4), "#cfd4da", v.x, 4.9, v.y);
    });

    // postes
    ([[420,480],[520,478],[640,460],[720,405],[840,382],[960,388]] as P[]).forEach((a) => {
      const v = chao(a);
      solto(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), "#7b8794", v.x, 1.5, v.y);
      solto(new THREE.SphereGeometry(0.4, 10, 10), "#ffd86b", v.x, 3.1, v.y);
    });

    // cerca da área dos containers
    const cerca = ([[1042,452],[1197,449],[1290,597],[1101,596],[1042,452]] as P[]).map(chao);
    cerca.slice(1).forEach((b, i) => {
      const a = cerca[i], n = Math.ceil(a.distanceTo(b) / 1.6), m = a.clone().add(b).multiplyScalar(0.5);
      for (let k = 0; k < n; k++) {
        const v = a.clone().lerp(b, k / n);
        solto(new THREE.BoxGeometry(0.15, 1.2, 0.15), "#7b8794", v.x, 0.6, v.y);
      }
      solto(new THREE.BoxGeometry(a.distanceTo(b), 0.1, 0.1), "#7b8794", m.x, 1.1, m.y).rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
    });

    // portaria (modelada a partir da foto; u = largura, v = altura)
    const port = new THREE.Group();
    const base = chao([505, 556]);
    port.position.set(base.x, 0, base.y);
    port.scale.setScalar(0.9);
    cena.add(port);
    const item = (l: number, a: number, p: number, x: number, y: number, z: number, tom: string) => peca(l, a, p, x, y, z, tom, port);
    item(4.8, 1.7, 3, 0, 0.85, -1.5, "#4fae7c");
    item(4.8, 5, 3, 0, 4.2, -1.5, "#e8e9e4");
    item(5, 1, 3.1, 0, 7.2, -1.6, "#b9bbb6");
    [-1.7, -0.6, 0.5, 1.6].forEach((x) => item(1, 1, 0.1, x, 2.35, 0.05, "#2b3440"));
    [-2.15, 2.15].forEach((x) => item(0.5, 0.25, 0.12, x, 1.8, 0.05, "#b3322c"));
    item(0.7, 0.6, 0.5, 2.7, 4, -0.6, "#f4f4f2"); // ar-condicionado

    const placa = document.createElement("canvas");
    placa.width = 512; placa.height = 160;
    const t = placa.getContext("2d")!;
    t.fillStyle = "#e8e9e4"; t.fillRect(0, 0, 512, 160);
    t.fillStyle = "#24513c"; t.font = "bold 40px sans-serif"; t.textAlign = "center";
    t.fillText("INSTITUTO FEDERAL", 256, 65); t.fillText("CAMPUS PENEDO", 256, 120);
    const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(placa) }));
    letreiro.position.set(0, 4.1, 0.03);
    port.add(letreiro);

    // arco vermelho com cobertura verde
    const curva = new THREE.SplineCurve([[-3.8, 5.6], [-1, 6.7], [2.2, 6.8], [5.3, 5.9], [8, 4.2], [10.2, 2.4], [11.8, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
    const cima = curva.getPoints(40);
    const faixa = new THREE.Shape([...cima, ...cima.map((v) => new THREE.Vector2(v.x, v.y - 0.9)).reverse()]);
    const arco = new THREE.Mesh(new THREE.ExtrudeGeometry(faixa, { depth: 0.4, bevelEnabled: false }), [cor("#b3322c"), cor("#8f2621")]);
    arco.position.z = 0.15;
    port.add(arco);
    cima.slice(1).forEach((b, i) => {
      const a = cima[i];
      item(a.distanceTo(b) + 0.05, 0.22, 1.5, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.12, 0.3, "#2f9e6e").rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    });
    for (let i = 17; i < 38; i += 3) {
      const furo = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), cor("#3d1412"));
      furo.position.set(cima[i].x, cima[i].y - 0.45, 0.57);
      port.add(furo);
    }

    // muros, grades e portões
    function grade(de: number, ate: number, altura: number) {
      for (let x = de; x <= ate; x += 0.55) item(0.08, altura, 0.08, x, altura / 2, -0.3, "#2f7d55");
      [altura, altura * 0.55].forEach((y) => item(ate - de, 0.1, 0.1, (de + ate) / 2, y, -0.3, "#2f7d55"));
    }
    grade(-7.4, -2.6, 3.1);
    grade(2.6, 4.6, 3.1);
    grade(4.8, 12.5, 2.6);
    item(2, 0.9, 0.4, -8.4, 0.45, -0.2, "#f1f1ec");
    item(8, 0.9, 0.4, 8.6, 0.45, -0.2, "#f1f1ec");

    // cobertura verde à esquerda, placa de pare e poste
    [-10.2, -6.8].forEach((x) => {
      item(0.15, 2.8, 0.15, x, 1.4, -2.6, "#f1f1ec");
      item(3.2, 0.2, 2.6, x, 2.9, -2.6, "#2f9e6e");
    });
    item(0.1, 2.6, 0.1, -4.2, 1.3, 0.8, "#9ca3af");
    const pare = new THREE.Mesh(new THREE.CircleGeometry(0.45, 8), cor("#c62828"));
    pare.position.set(-4.2, 2.8, 0.87);
    port.add(pare);
    item(0.35, 6.4, 0.35, 10.8, 3.2, 1.2, "#23845a");
    item(0.8, 2, 0.6, 10.8, 7.4, 1.2, "#f4f4f2");

    // torre
    const torre = new THREE.Group();
    const centro = chao([930, 511]);
    torre.position.set(centro.x, 0, centro.y);
    cena.add(torre);
    const anel = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.4, 64), cor("#fbc02d"));
    anel.rotation.x = -Math.PI / 2;
    anel.position.y = 0.15;
    torre.add(anel);
    const barra = (a: number[], b: number[], r = 0.12) => {
      const de = new THREE.Vector3(...(a as [number, number, number])), ate = new THREE.Vector3(...(b as [number, number, number]));
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, de.distanceTo(ate), 8), cor("#4b5563"));
      m.position.copy(de).add(ate).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ate.sub(de).normalize());
      torre.add(m);
    };
    barra([0, 0, 0], [0, 11, 0], 0.22);
    [[2.5, 1.4], [-2.5, 1.4], [0, -2.8]].forEach(([x, z]) => barra([x, 0, z], [0, 6, 0], 0.07));
    barra([-2, 10, 0], [2, 10, 0]);
    [-2, -1.4].forEach((x) => peca(0.5, 0.5, 0.5, x, 10.5, 0, "#1f2937", torre)); // anemômetro
    peca(1.3, 0.8, 0.1, 2, 10.6, 0, "#e4694f", torre); // direção do vento
    peca(0.7, 0.4, 0.7, 0, 11.2, 0, "#ffffff", torre); // radiação solar
    for (let i = 0; i < 4; i++) peca(1.1, 0.18, 1.1, 0, 7 + i * 0.35, 0, "#ffffff", torre); // temperatura e umidade
    peca(0.9, 1.2, 0.9, 2.6, 2, 0, "#d1d5db", torre); // pluviômetro
    barra([2.6, 0, 0], [2.6, 1.5, 0]);
    peca(2.4, 0.15, 1.6, 0, 3.8, 1, "#24456b", torre).rotation.x = 0.6; // painel solar

    function rotulo(texto: string, x: number, y: number, z: number) {
      const tela = document.createElement("canvas");
      tela.width = 512; tela.height = 64;
      const c = tela.getContext("2d")!;
      c.font = "32px sans-serif"; c.textAlign = "center"; c.fillStyle = "#4b6478";
      c.strokeStyle = "#fff"; c.lineWidth = 6;
      c.strokeText(texto, 256, 42); c.fillText(texto, 256, 42);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tela), depthTest: false }));
      s.scale.set(28, 3.5, 1);
      s.position.set(x, y, z);
      cena.add(s);
    }
    const ifal = chao([590, 245]);
    rotulo("IFAL - Campus Penedo", ifal.x, 7, ifal.y);
    rotulo("Torre meteorológica", centro.x, 14, centro.y);

    marcar.current = (v) => { (anel.material as THREE.MeshBasicMaterial).color.set(v ? "#111827" : "#fbc02d"); };
    const raio = new THREE.Raycaster(), mouse = new THREE.Vector2();
    let inicio = [0, 0];
    const acha = (e: PointerEvent) => {
      const r = render.domElement.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raio.setFromCamera(mouse, camera);
      return raio.intersectObject(torre, true).length > 0;
    };
    render.domElement.onpointerdown = (e) => { inicio = [e.clientX, e.clientY]; };
    render.domElement.onpointerup = (e) => { if (Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) < 6) setSel(acha(e)); };
    render.domElement.onpointermove = (e) => { render.domElement.style.cursor = acha(e) ? "pointer" : "grab"; };

    render.setAnimationLoop(() => render.render(cena, camera));
    return () => {
      render.setAnimationLoop(null);
      observador.disconnect();
      controle.dispose();
      cena.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        [m.material].flat().forEach((x) => x?.dispose());
      });
      render.dispose();
      render.domElement.remove();
    };
  }, []);

  const botao = "rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-300/50 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95 motion-reduce:transform-none";
  return (
    <div className="relative">
      <div ref={alvo} className="aspect-[19/10] min-h-80 w-full overflow-hidden rounded-2xl" />
      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
        <button className={botao} aria-pressed={sel} onClick={() => setSel(!sel)}>Selecionar torre</button>
        <button className={botao} onClick={() => voltar.current()}>Voltar à vista inicial</button>
        <button className={botao} onClick={() => aproximar.current()}>Ver portaria</button>
      </div>
      {sel && (
        <div className="absolute bottom-3 left-3 rounded-2xl bg-slate-800/90 p-4 text-sm text-white" aria-live="polite">
          <strong>Torre IFAL Penedo (dados de exemplo)</strong>
          {leituras.map(([n, v]) => (<p key={n} className="flex justify-between gap-6"><span>{n}</span><span>{v}</span></p>))}
        </div>
      )}
    </div>
  );
}
