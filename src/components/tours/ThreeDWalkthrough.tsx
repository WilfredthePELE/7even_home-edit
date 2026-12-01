/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Compass, Layers, Footprints, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TourRoomSpec {
  id: string;
  name: string;
  imageUrl?: string;
}

export interface WalkthroughPropertySpec {
  id?: string;
  title?: string;
  type?: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  amenities?: string[];
}

interface RoomCameraTarget {
  id: string;
  name: string;
  eye: THREE.Vector3;
  lookAt: THREE.Vector3;
  waypoint: THREE.Vector3;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software|Mesa/i.test(name);
  } catch {
    return true;
  }
}

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shade = (y / plankH) % 2 === 0 ? '#be8f60' : '#cfa376';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 512, plankH - 2);
    ctx.fillStyle = 'rgba(72, 42, 18, 0.22)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    const offset = ((y / plankH) % 2) * 128;
    for (let x = offset; x < 512; x += 256) {
      ctx.fillRect(x, y, 2, plankH);
    }
    ctx.strokeStyle = 'rgba(90, 55, 25, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 6; g < plankH - 4; g += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y + g);
      ctx.bezierCurveTo(170, y + g + 2, 340, y + g - 2, 512, y + g);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return tex;
}

function createTravertineTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#eae3d7';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(196, 179, 155, 0.22)' : 'rgba(255, 252, 245, 0.35)';
    const y = (i * 17) % 512;
    ctx.fillRect(0, y, 512, 5 + (i % 7));
  }
  ctx.strokeStyle = 'rgba(160, 146, 128, 0.35)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

function createRugTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#efe7dc';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#d35400';
  ctx.lineWidth = 10;
  ctx.strokeRect(26, 26, 460, 460);
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.fillStyle = 'rgba(185, 71, 0, 0.14)';
  ctx.beginPath();
  ctx.moveTo(256, 92);
  ctx.lineTo(400, 256);
  ctx.lineTo(256, 420);
  ctx.lineTo(112, 256);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArtworkTexture(seed = 0): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = seed % 2 === 0 ? '#f4ede4' : '#ece5da';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#b94700';
  ctx.beginPath();
  ctx.arc(seed % 2 === 0 ? 190 : 320, 192, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(seed % 2 === 0 ? 230 : 95, 90, 155, 210);
  ctx.strokeStyle = '#fdfdfc';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 192, 128, 0.2, Math.PI * 1.45);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function ThreeDWalkthrough({
  property,
  scenes,
  onFallbackToPhotos,
}: {
  property?: WalkthroughPropertySpec;
  scenes?: TourRoomSpec[];
  onFallbackToPhotos?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'walkthrough' | 'dollhouse'>('walkthrough');
  const [activeRoomIdx, setActiveRoomIdx] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const hasPoolOrTerrace = useMemo(() => {
    const typeLower = (property?.type || '').toLowerCase();
    const amens = (property?.amenities || []).join(' ').toLowerCase();
    return typeLower === 'villa' || typeLower === 'house' || amens.includes('pool');
  }, [property]);

  const roomSpecs = useMemo<RoomCameraTarget[]>(() => {
    const names = [
      scenes?.[0]?.name || 'Living Lounge',
      scenes?.[1]?.name || 'Kitchen & Dining',
      scenes?.[2]?.name || 'Master Suite',
      scenes?.[3]?.name || (hasPoolOrTerrace ? 'Pool & Terrace' : 'Spa Bath & Balcony'),
    ];
    return [
      {
        id: scenes?.[0]?.id || 'room-0',
        name: names[0],
        eye: new THREE.Vector3(-4.0, 1.65, -0.35),
        lookAt: new THREE.Vector3(-3.6, 1.2, -3.5),
        waypoint: new THREE.Vector3(-3.6, 0.04, -1.6),
      },
      {
        id: scenes?.[1]?.id || 'room-1',
        name: names[1],
        eye: new THREE.Vector3(3.6, 1.65, -0.2),
        lookAt: new THREE.Vector3(3.8, 1.15, -3.6),
        waypoint: new THREE.Vector3(3.6, 0.04, -1.5),
      },
      {
        id: scenes?.[2]?.id || 'room-2',
        name: names[2],
        eye: new THREE.Vector3(-3.5, 1.65, 4.9),
        lookAt: new THREE.Vector3(-3.6, 1.1, 1.6),
        waypoint: new THREE.Vector3(-3.5, 0.04, 3.2),
      },
      {
        id: scenes?.[3]?.id || 'room-3',
        name: names[3],
        eye: new THREE.Vector3(3.6, 1.65, 5.1),
        lookAt: new THREE.Vector3(3.8, 1.0, 1.7),
        waypoint: new THREE.Vector3(3.6, 0.04, 3.2),
      },
    ];
  }, [scenes, hasPoolOrTerrace]);

  const modeRef = useRef<'walkthrough' | 'dollhouse'>(mode);
  const goToRoomRef = useRef<(idx: number) => void>(() => {});
  const resetViewRef = useRef<() => void>(() => {});

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eae4da');
    scene.fog = new THREE.Fog('#eae4da', 22, 46);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);
    camera.position.copy(roomSpecs[0].eye);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 8;
    controls.maxDistance = 24;
    controls.target.set(0, 0.8, 0.5);
    controls.enabled = false;

    const disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] } = {
      geometries: [],
      materials: [],
      textures: [],
    };
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.textures.push(t);
      return t;
    };

    const woodTex = trackTex(createWoodTexture());
    const travTex = trackTex(createTravertineTexture());
    const rugTex = trackTex(createRugTexture());
    const artTex1 = trackTex(createArtworkTexture(0));
    const artTex2 = trackTex(createArtworkTexture(1));

    const matWood = trackMat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.48, metalness: 0.04 }));
    const matDarkWalnut = trackMat(new THREE.MeshStandardMaterial({ color: '#4d3321', roughness: 0.45, metalness: 0.06 }));
    const matStone = trackMat(new THREE.MeshStandardMaterial({ map: travTex, roughness: 0.35, metalness: 0.05 }));
    const matWall = trackMat(new THREE.MeshStandardMaterial({ color: '#f6f2eb', roughness: 0.85 }));
    const matWallWarm = trackMat(new THREE.MeshStandardMaterial({ color: '#eadfcf', roughness: 0.85 }));
    const matSofa = trackMat(new THREE.MeshStandardMaterial({ color: '#dfd6c8', roughness: 0.9 }));
    const matAccentOrange = trackMat(new THREE.MeshStandardMaterial({ color: '#b94700', roughness: 0.72 }));
    const matSlate = trackMat(new THREE.MeshStandardMaterial({ color: '#2c3e50', roughness: 0.65 }));
    const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: '#c89b3c', roughness: 0.25, metalness: 0.85 }));
    const matGlass = trackMat(new THREE.MeshPhysicalMaterial({
      color: '#dcebf2',
      transmission: 0.68,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0,
      ior: 1.5,
    }));
    const matRug = trackMat(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
    const matArt1 = trackMat(new THREE.MeshStandardMaterial({ map: artTex1, roughness: 0.6 }));
    const matArt2 = trackMat(new THREE.MeshStandardMaterial({ map: artTex2, roughness: 0.6 }));
    const matLinen = trackMat(new THREE.MeshStandardMaterial({ color: '#faf8f4', roughness: 0.88 }));
    const matLampGlow = trackMat(new THREE.MeshStandardMaterial({ color: '#fff2d6', emissive: '#ffcf86', emissiveIntensity: 0.9, roughness: 0.4 }));
    const matPoolWater = trackMat(new THREE.MeshPhysicalMaterial({
      color: '#2596be',
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.45,
      transparent: true,
      opacity: 0.85,
    }));
    const matLeaf = trackMat(new THREE.MeshStandardMaterial({ color: '#3b6e4c', roughness: 0.7 }));

    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      castShadow = true,
      receiveShadow = true
    ) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      parent.add(m);
      return m;
    };

    // Lighting rig
    scene.add(new THREE.HemisphereLight('#fffaf0', '#b8ab9a', 1.15));
    const sunLight = new THREE.DirectionalLight('#fff5e6', 2.1);
    sunLight.position.set(10, 15, 8);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 36;
      sunLight.shadow.camera.left = -10;
      sunLight.shadow.camera.right = 10;
      sunLight.shadow.camera.top = 10;
      sunLight.shadow.camera.bottom = -10;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const interiorFill1 = new THREE.PointLight('#ffe7c2', 1.4, 10, 1.5);
    interiorFill1.position.set(-3.8, 2.5, -2.0);
    scene.add(interiorFill1);
    const interiorFill2 = new THREE.PointLight('#ffe7c2', 1.3, 10, 1.5);
    interiorFill2.position.set(3.8, 2.5, -2.0);
    scene.add(interiorFill2);
    const interiorFill3 = new THREE.PointLight('#ffdfba', 1.2, 10, 1.5);
    interiorFill3.position.set(-3.5, 2.4, 2.8);
    scene.add(interiorFill3);

    // Base Architectural Shell
    const shell = new THREE.Group();
    scene.add(shell);

    // Subtle ground surround
    const ground = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(54, 54)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#ded8ce', roughness: 0.95 }))
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    shell.add(ground);

    // Floor quadrants
    addBox(shell, 7.8, 0.14, 5.8, -3.9, -0.07, -2.5, matWood, false, true); // Living floor
    addBox(shell, 7.8, 0.14, 5.8, 3.9, -0.07, -2.5, matStone, false, true); // Kitchen floor
    addBox(shell, 7.8, 0.14, 5.8, -3.9, -0.07, 3.3, matWood, false, true); // Master bedroom floor
    addBox(shell, 7.8, 0.14, 5.8, 3.9, -0.07, 3.3, hasPoolOrTerrace ? matWood : matStone, false, true); // Pool/Bath floor

    // Perimeter cutaway walls (lower in dollhouse, full architectural framing)
    const wallH = 3.1;
    // Back wall (-5.4) with panoramic window gap on living side
    addBox(shell, 2.2, wallH, 0.18, -6.7, wallH / 2, -5.4, matWallWarm);
    addBox(shell, 3.4, 0.48, 0.18, -3.9, 0.24, -5.4, matWallWarm);
    addBox(shell, 3.4, 0.42, 0.18, -3.9, wallH - 0.21, -5.4, matWallWarm);
    addBox(shell, 3.4, wallH - 0.9, 0.05, -3.9, 1.55, -5.4, matGlass, false, false);
    addBox(shell, 10.0, wallH, 0.18, 2.8, wallH / 2, -5.4, matWall);
    // Left wall (-7.8)
    addBox(shell, 0.18, wallH, 11.6, -7.8, wallH / 2, 0.4, matWall);
    // Right wall (+7.8) — half cutaway glass on terrace side
    addBox(shell, 0.18, wallH, 5.8, 7.8, wallH / 2, -2.5, matWall);
    addBox(shell, 0.18, hasPoolOrTerrace ? 1.1 : wallH, 5.8, 7.8, (hasPoolOrTerrace ? 1.1 : wallH) / 2, 3.3, matWallWarm);
    // Front wall (+6.2) low cutaway parapet so dollhouse always shows interior cleanly
    addBox(shell, 15.6, 0.9, 0.16, 0, 0.45, 6.2, matWallWarm);

    // Interior partial partition walls with wide doorways so player can walk cleanly between rooms
    addBox(shell, 0.14, wallH, 2.4, 0, wallH / 2, -4.2, matWall);
    addBox(shell, 0.14, wallH, 2.4, 0, wallH / 2, 4.9, matWall);
    addBox(shell, 2.6, wallH, 0.14, -6.5, wallH / 2, 0.4, matWall);
    addBox(shell, 2.2, wallH, 0.14, 6.7, wallH / 2, 0.4, matWall);

    // ─── 1. LIVING LOUNGE (Front-Left Quadrant: x ~ -3.8, z ~ -2.6) ───
    const livingGroup = new THREE.Group();
    scene.add(livingGroup);
    // Area rug
    addBox(livingGroup, 4.2, 0.02, 3.1, -3.7, 0.01, -2.5, matRug, false, true);
    // L-Shaped Sofa (Composite 7-part Group)
    const sofa = new THREE.Group();
    sofa.position.set(-3.9, 0, -3.5);
    addBox(sofa, 3.2, 0.32, 0.95, 0, 0.24, 0, matSofa); // main base
    addBox(sofa, 1.0, 0.32, 1.35, -1.1, 0.24, 1.05, matSofa); // chaise
    addBox(sofa, 3.2, 0.56, 0.22, 0, 0.58, -0.38, matSofa); // backrest
    addBox(sofa, 0.2, 0.46, 0.95, 1.5, 0.48, 0, matSofa); // right arm
    addBox(sofa, 0.48, 0.38, 0.16, -0.8, 0.56, -0.18, matAccentOrange); // accent pillow 1
    addBox(sofa, 0.48, 0.38, 0.16, 0.75, 0.56, -0.18, matSlate); // accent pillow 2
    addBox(sofa, 3.0, 0.08, 0.8, 0, 0.04, 0, matDarkWalnut); // plinth legs
    livingGroup.add(sofa);

    // Coffee Table (Composite)
    const coffeeTable = new THREE.Group();
    coffeeTable.position.set(-3.5, 0, -2.0);
    addBox(coffeeTable, 1.5, 0.06, 0.85, 0, 0.38, 0, matStone);
    addBox(coffeeTable, 1.15, 0.34, 0.55, 0, 0.17, 0, matDarkWalnut);
    const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 14)), matAccentOrange);
    vase.position.set(0.25, 0.52, 0);
    coffeeTable.add(vase);
    livingGroup.add(coffeeTable);

    // Media Console & Wall Art on left wall
    addBox(livingGroup, 0.48, 0.5, 2.4, -7.4, 0.28, -2.4, matDarkWalnut);
    addBox(livingGroup, 0.06, 1.05, 1.85, -7.65, 1.65, -2.4, matSlate); // large TV screen
    addBox(livingGroup, 0.05, 1.1, 1.5, -7.66, 1.75, -0.1, matArt1);

    // Standing Brass Floor Lamp
    const floorLamp = new THREE.Group();
    floorLamp.position.set(-1.9, 0, -3.7);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 1.75, 12)), matBrass);
    pole.position.y = 0.88;
    const shade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 0.32, 18)), matLampGlow);
    shade.position.y = 1.78;
    floorLamp.add(pole, shade);
    livingGroup.add(floorLamp);

    // ─── 2. KITCHEN & DINING (Back-Right Quadrant: x ~ 3.8, z ~ -2.5) ───
    const kitchenGroup = new THREE.Group();
    scene.add(kitchenGroup);
    // Back walnut cabinetry run
    addBox(kitchenGroup, 4.8, 0.9, 0.72, 4.2, 0.45, -4.95, matDarkWalnut);
    addBox(kitchenGroup, 4.82, 0.06, 0.75, 4.2, 0.92, -4.95, matStone);
    addBox(kitchenGroup, 4.8, 0.95, 0.42, 4.2, 2.25, -5.1, matDarkWalnut);
    // Waterfall Marble Island
    addBox(kitchenGroup, 3.0, 0.92, 1.05, 3.8, 0.46, -3.2, matStone);
    // 3 Barstools along island
    for (let s = -1; s <= 1; s++) {
      const stool = new THREE.Group();
      stool.position.set(3.8 + s * 0.9, 0, -2.42);
      addBox(stool, 0.42, 0.07, 0.4, 0, 0.66, 0, matAccentOrange);
      addBox(stool, 0.42, 0.26, 0.06, 0, 0.81, 0.17, matAccentOrange);
      const stLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.64, 10)), matDarkWalnut);
      stLeg.position.y = 0.32;
      stool.add(stLeg);
      kitchenGroup.add(stool);
    }
    // Dining Table + 4 Chairs
    const dining = new THREE.Group();
    dining.position.set(4.1, 0, -0.75);
    addBox(dining, 2.1, 0.08, 1.05, 0, 0.76, 0, matDarkWalnut);
    addBox(dining, 0.22, 0.72, 0.62, -0.65, 0.36, 0, matDarkWalnut);
    addBox(dining, 0.22, 0.72, 0.62, 0.65, 0.36, 0, matDarkWalnut);
    [
      [-0.55, -0.72, 0],
      [0.55, -0.72, 0],
      [-0.55, 0.72, Math.PI],
      [0.55, 0.72, Math.PI],
    ].forEach(([cx, cz, ry]) => {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, cz);
      ch.rotation.y = ry;
      addBox(ch, 0.44, 0.06, 0.44, 0, 0.45, 0, matSofa);
      addBox(ch, 0.44, 0.42, 0.06, 0, 0.68, -0.19, matDarkWalnut);
      addBox(ch, 0.38, 0.44, 0.38, 0, 0.22, 0, matDarkWalnut);
      dining.add(ch);
    });
    // Brass pendant globes above dining
    [-0.5, 0, 0.5].forEach((px) => {
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 8)), matBrass);
      cord.position.set(px, 2.55, 0);
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), matLampGlow);
      globe.position.set(px, 2.1, 0);
      dining.add(cord, globe);
    });
    kitchenGroup.add(dining);

    // ─── 3. MASTER SUITE (Front-Left Bedroom Quadrant: x ~ -3.8, z ~ 2.9) ───
    const bedroomGroup = new THREE.Group();
    scene.add(bedroomGroup);
    // Accent slatted headboard on partition wall (z ~ 0.65)
    addBox(bedroomGroup, 3.4, 2.3, 0.14, -3.6, 1.15, 0.58, matDarkWalnut);
    addBox(bedroomGroup, 1.3, 0.95, 0.05, -3.6, 1.85, 0.68, matArt2);
    // King Bed
    const bed = new THREE.Group();
    bed.position.set(-3.6, 0, 1.75);
    addBox(bed, 2.25, 0.28, 2.35, 0, 0.18, 0, matDarkWalnut); // platform
    addBox(bed, 2.0, 0.26, 2.12, 0, 0.42, 0.04, matLinen); // mattress
    addBox(bed, 2.04, 0.12, 1.45, 0, 0.56, 0.35, matLinen); // duvet
    addBox(bed, 2.06, 0.06, 0.55, 0, 0.61, 0.78, matAccentOrange); // terracotta throw
    addBox(bed, 0.72, 0.14, 0.42, -0.46, 0.6, -0.78, matSofa); // pillow L
    addBox(bed, 0.72, 0.14, 0.42, 0.46, 0.6, -0.78, matSofa); // pillow R
    addBox(bed, 1.5, 0.38, 0.45, 0, 0.2, 1.5, matSofa); // foot bench
    bedroomGroup.add(bed);
    // Bedside Nightstands + Lamps
    [-1.42, 1.42].forEach((nx) => {
      addBox(bedroomGroup, 0.52, 0.48, 0.45, -3.6 + nx, 0.24, 0.92, matDarkWalnut);
      const lampGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), matLampGlow);
      lampGlobe.position.set(-3.6 + nx, 0.64, 0.92);
      bedroomGroup.add(lampGlobe);
    });
    // Wardrobe & Plant
    addBox(bedroomGroup, 0.62, 2.35, 2.2, -7.35, 1.18, 2.6, matDarkWalnut);
    const planter = new THREE.Group();
    planter.position.set(-6.7, 0, 4.9);
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 14)), matStone);
    pot.position.y = 0.21;
    const crown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45, 1)), matLeaf);
    crown.position.y = 0.98;
    planter.add(pot, crown);
    bedroomGroup.add(planter);

    // ─── 4. POOL TERRACE OR SPA BATHROOM (Front-Right Quadrant: x ~ 3.8, z ~ 3.2) ───
    const fourthGroup = new THREE.Group();
    scene.add(fourthGroup);
    if (hasPoolOrTerrace) {
      // Plunge Pool + Sun Loungers + Tropical Planter
      addBox(fourthGroup, 3.8, 0.16, 2.7, 4.2, 0.03, 3.4, matStone); // coping rim
      addBox(fourthGroup, 3.4, 0.18, 2.3, 4.2, 0.06, 3.4, matPoolWater, false, false);
      // 2 Sun Loungers
      [-0.65, 0.65].forEach((lx) => {
        const lounger = new THREE.Group();
        lounger.position.set(1.5, 0, 2.8 + lx * 1.6);
        addBox(lounger, 1.8, 0.22, 0.72, 0, 0.18, 0, matSofa);
        addBox(lounger, 0.55, 0.34, 0.72, -0.65, 0.32, 0, matAccentOrange);
        fourthGroup.add(lounger);
      });
      // Outdoor palm planter
      const palmPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 14)), matDarkWalnut);
      palmPot.position.set(6.7, 0.25, 4.9);
      const palmTop = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.55, 1)), matLeaf);
      palmTop.position.set(6.7, 1.25, 4.9);
      fourthGroup.add(palmPot, palmTop);
    } else {
      // Spa Bath & Balcony
      addBox(fourthGroup, 2.4, 0.85, 0.58, 3.8, 0.65, 0.82, matStone); // Floating double vanity
      addBox(fourthGroup, 2.2, 1.1, 0.05, 3.8, 1.85, 0.58, matGlass, false, false); // Mirror
      // Freestanding soaking tub
      const tubOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.72, 0.62, 24)), matStone);
      tubOuter.scale.set(1.35, 1, 0.82);
      tubOuter.position.set(4.1, 0.31, 3.4);
      fourthGroup.add(tubOuter);
      const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 10)), matBrass);
      spout.position.set(5.4, 0.48, 3.4);
      fourthGroup.add(spout);
    }

    // ─── INTERACTIVE 3D FLOOR WAYPOINTS (Raycaster Targets) ───
    const waypointMeshes: THREE.Mesh[] = [];
    const ringGeo = trackGeo(new THREE.RingGeometry(0.24, 0.36, 32));
    const discGeo = trackGeo(new THREE.CircleGeometry(0.23, 24));
    roomSpecs.forEach((rm, idx) => {
      const wpGroup = new THREE.Group();
      wpGroup.position.copy(rm.waypoint);
      const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: '#b94700', side: THREE.DoubleSide }));
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      const discMat = trackMat(
        new THREE.MeshBasicMaterial({ color: '#fff8f2', transparent: true, opacity: 0.75, side: THREE.DoubleSide })
      );
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = -0.005;
      disc.userData = { roomIndex: idx };
      ring.userData = { roomIndex: idx };
      wpGroup.add(ring, disc);
      scene.add(wpGroup);
      waypointMeshes.push(disc, ring);
    });

    // Walkthrough Camera State (Spherical Yaw/Pitch + Smooth Lerp)
    let yaw = 0;
    let pitch = -0.06;
    const setOrientationFromRoom = (rm: RoomCameraTarget) => {
      const dir = rm.lookAt.clone().sub(rm.eye).normalize();
      yaw = Math.atan2(-dir.x, -dir.z);
      pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.8, 0.8));
    };
    setOrientationFromRoom(roomSpecs[0]);

    let targetCamPos = roomSpecs[0].eye.clone();
    let targetYaw = yaw;
    let targetPitch = pitch;
    let lerpingToRoom = false;

    const goToRoom = (idx: number) => {
      const rm = roomSpecs[idx] || roomSpecs[0];
      setActiveRoomIdx(idx);
      const dir = rm.lookAt.clone().sub(rm.eye).normalize();
      targetCamPos = rm.eye.clone();
      targetYaw = Math.atan2(-dir.x, -dir.z);
      targetPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.75, 0.75));
      lerpingToRoom = true;
      if (modeRef.current === 'dollhouse') {
        controls.target.set(rm.waypoint.x * 0.55, 0.7, rm.waypoint.z * 0.55);
      }
    };
    goToRoomRef.current = goToRoom;

    const resetView = () => {
      if (modeRef.current === 'dollhouse') {
        camera.position.set(0, 12.5, 13.5);
        controls.target.set(0, 0.5, 0.3);
        controls.update();
      } else {
        goToRoom(activeRoomIdx);
      }
    };
    resetViewRef.current = resetView;

    // Switch controls cleanly when toggling mode
    const syncMode = () => {
      if (modeRef.current === 'dollhouse') {
        controls.enabled = true;
        camera.position.set(0, 12.5, 13.5);
        controls.target.set(0, 0.5, 0.3);
        controls.update();
        lerpingToRoom = false;
      } else {
        controls.enabled = false;
        const rm = roomSpecs[activeRoomIdx] || roomSpecs[0];
        camera.position.copy(rm.eye);
        setOrientationFromRoom(rm);
        targetCamPos = rm.eye.clone();
        targetYaw = yaw;
        targetPitch = pitch;
        lerpingToRoom = false;
      }
    };

    // Pointer Look & Waypoint Click (Raycaster)
    let pointerDown: { x: number; y: number; moved: boolean } | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = { x: e.clientX, y: e.clientY, moved: false };
      if (modeRef.current === 'walkthrough') {
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDown) return;
      const dx = e.clientX - pointerDown.x;
      const dy = e.clientY - pointerDown.y;
      if (Math.hypot(dx, dy) > 4) pointerDown.moved = true;
      if (modeRef.current === 'walkthrough') {
        lerpingToRoom = false;
        yaw += dx * 0.0045;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.0038, -0.78, 0.78);
        pointerDown.x = e.clientX;
        pointerDown.y = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = pointerDown && !pointerDown.moved;
      pointerDown = null;
      renderer.domElement.style.cursor = 'grab';
      if (!wasClick) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(waypointMeshes, false);
      if (hits.length > 0) {
        const roomIdx = hits[0].object.userData?.roomIndex;
        if (typeof roomIdx === 'number') {
          if (modeRef.current === 'dollhouse') {
            modeRef.current = 'walkthrough';
            setMode('walkthrough');
          }
          goToRoom(roomIdx);
        }
      }
    };

    // Keyboard WASD / Arrow Navigation
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        keys.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ResizeObserver for clean container resizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 320);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let lastMode = modeRef.current;
    let rafId = 0;
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (modeRef.current !== lastMode) {
        lastMode = modeRef.current;
        syncMode();
      }

      if (modeRef.current === 'dollhouse') {
        controls.update();
      } else {
        if (lerpingToRoom) {
          camera.position.lerp(targetCamPos, Math.min(1, dt * 5.2));
          // Shortest angle interpolation
          const dyaw = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
          yaw += dyaw * Math.min(1, dt * 5.2);
          pitch += (targetPitch - pitch) * Math.min(1, dt * 5.2);
          if (camera.position.distanceTo(targetCamPos) < 0.04) {
            lerpingToRoom = false;
          }
        }

        // Manual WASD / Arrow movement inside floor bounds
        const speed = 3.2 * dt;
        forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
        let moved = false;
        if (keys.has('KeyW') || keys.has('ArrowUp')) {
          camera.position.addScaledVector(forward, speed);
          moved = true;
        }
        if (keys.has('KeyS') || keys.has('ArrowDown')) {
          camera.position.addScaledVector(forward, -speed);
          moved = true;
        }
        if (keys.has('KeyA') || keys.has('ArrowLeft')) {
          camera.position.addScaledVector(right, -speed);
          moved = true;
        }
        if (keys.has('KeyD') || keys.has('ArrowRight')) {
          camera.position.addScaledVector(right, speed);
          moved = true;
        }
        if (moved) {
          lerpingToRoom = false;
          camera.position.x = THREE.MathUtils.clamp(camera.position.x, -7.1, 7.1);
          camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.8, 5.5);
          camera.position.y = 1.65;
        }

        const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      envTex.dispose();
      pmremGenerator.dispose();
      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [roomSpecs, hasPoolOrTerrace]);

  if (webglFailed) {
    return (
      <div className="bg-[#F8F7F4] rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <Compass size={28} className="mx-auto text-[#b94700]" />
        <h3 className="font-heading text-lg font-semibold text-[#0A0A0A]">Interactive Room Panorama Ready</h3>
        <p className="text-sm text-gray-600 max-w-md mx-auto">
          Your browser cannot initialize hardware 3D WebGL. Explore the multi-room panorama gallery instead.
        </p>
        {onFallbackToPhotos && (
          <button
            type="button"
            onClick={onFallbackToPhotos}
            className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#b94700] text-white text-xs font-semibold cursor-pointer"
          >
            Open Room Panoramas
          </button>
        )}
      </div>
    );
  }

  const currentRoom = roomSpecs[activeRoomIdx] || roomSpecs[0];

  return (
    <div className="bg-[#181614] text-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
      {/* Top Bar Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#1F1C19] border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#b94700]/20 border border-[#b94700]/40 text-[#ff9f5a] flex items-center justify-center shrink-0">
            <Sparkles size={15} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {currentRoom.name} · 3D Interactive Walkthrough
            </p>
            <p className="text-[11px] text-white/65 truncate">
              {mode === 'walkthrough'
                ? 'Drag to look around · WASD / Arrows to walk · Click orange floor rings'
                : 'Drag to orbit floorplan · Scroll to zoom · Click any room ring to step inside'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('walkthrough')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors',
              mode === 'walkthrough'
                ? 'bg-[#b94700] text-white'
                : 'bg-white/10 text-white/80 hover:bg-white/15'
            )}
          >
            <Footprints size={13} />
            <span>Walkthrough</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('dollhouse')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors',
              mode === 'dollhouse'
                ? 'bg-[#b94700] text-white'
                : 'bg-white/10 text-white/80 hover:bg-white/15'
            )}
          >
            <Layers size={13} />
            <span>3D Dollhouse</span>
          </button>
          <button
            type="button"
            onClick={() => resetViewRef.current()}
            aria-label="Reset 3D camera"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 text-white/85 hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div
        ref={mountRef}
        className="w-full h-[360px] sm:h-[440px] md:h-[480px] relative select-none"
        aria-label={`Interactive 3D architectural walkthrough of ${property?.title || 'residence'}`}
      />

      {/* Room Switcher Bar */}
      <nav
        aria-label="3D Walkthrough Rooms"
        className="flex items-center gap-2 overflow-x-auto px-4 py-3 bg-[#1F1C19] border-t border-white/10 no-scrollbar"
      >
        {roomSpecs.map((room, idx) => (
          <button
            key={room.id}
            type="button"
            aria-pressed={activeRoomIdx === idx}
            onClick={() => goToRoomRef.current(idx)}
            className={cn(
              'px-3.5 h-9 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border',
              activeRoomIdx === idx
                ? 'bg-[#f4d6b8] text-[#5c2c0e] border-[#f4d6b8]'
                : 'bg-transparent text-white/80 border-white/20 hover:bg-white/10'
            )}
          >
            {room.name}
          </button>
        ))}
      </nav>
    </div>
  );
}
