import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Target,
  Zap,
} from 'lucide-react';
import {
  LiveSimParams,
  LiveSimState,
  PLANT_CONSTANTS,
  stepLevitationSimulation,
} from '../simulator/levitatorEngine';

type CameraPresetId = 'iso' | 'top' | 'side' | 'coils';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { label: 'Isométrica', pos: [8.4, 6.9, 9.0], target: [0, 1.3, 0] },
  top: { label: 'Superior X-Y', pos: [0.01, 13.0, 0.01], target: [0, 1.1, 0] },
  side: { label: 'Lateral X-Z', pos: [0, 2.3, 12.0], target: [0, 1.6, 0] },
  coils: { label: 'Bobinas', pos: [5.2, 4.1, 5.6], target: [0, 0.95, 0] },
};

interface Levitator3DViewportProps {
  simStateRef: React.MutableRefObject<LiveSimState>;
  params: LiveSimParams;
  paused: boolean;
  onTogglePause: () => void;
  onDropFar: () => void;
  onFingerPush: () => void;
  onManuscriptTest: () => void;
  onCalibrate: () => void;
  onReset: () => void;
  onTelemetryTick: (snapshot: {
    tSim: number;
    pxMm: number;
    pyMm: number;
    pzMm: number;
    deltaZmm: number;
    pwmX: number;
    pwmY: number;
    pwmZ: number;
    collided: boolean;
    hardware: LiveSimState['hardware'];
    history: LiveSimState['history'];
    serialLog: string[];
  }) => void;
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _colorCoilPos = new THREE.Color('#f59e0b');
const _colorCoilNeg = new THREE.Color('#38bdf8');
const _colorCoilIdle = new THREE.Color('#3a2518');
const _colorMoonWarm = new THREE.Color('#ffe09b');
const _colorMoonCapture = new THREE.Color('#7dd3fc');
const _colorTmp = new THREE.Color();

function createMoonTextures(): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const ctxA = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const ctxB = bumpCanvas.getContext('2d')!;

  ctxA.fillStyle = '#ece3cc';
  ctxA.fillRect(0, 0, w, h);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, w, h);

  // Deterministic seeded craters & maria
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  // Soft lunar maria patches
  for (let i = 0; i < 24; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 18 + rand() * 44;
    const grad = ctxA.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(168, 156, 134, 0.36)');
    grad.addColorStop(1, 'rgba(168, 156, 134, 0)');
    ctxA.fillStyle = grad;
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();
  }

  // Distinct rimmed craters for albedo and bump
  for (let i = 0; i < 130; i++) {
    const x = rand() * w;
    const y = 14 + rand() * (h - 28);
    const r = 2.5 + rand() * 13;

    // Albedo interior & bright rim
    ctxA.fillStyle = 'rgba(145, 134, 114, 0.34)';
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    ctxA.strokeStyle = 'rgba(255, 248, 232, 0.5)';
    ctxA.lineWidth = 1.2;
    ctxA.beginPath();
    ctxA.arc(x, y, r * 1.06, 0, Math.PI * 2);
    ctxA.stroke();

    // Bump depression + raised rim
    ctxB.fillStyle = 'rgba(40, 40, 40, 0.55)';
    ctxB.beginPath();
    ctxB.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctxB.fill();

    ctxB.strokeStyle = 'rgba(225, 225, 225, 0.65)';
    ctxB.lineWidth = 1.6;
    ctxB.beginPath();
    ctxB.arc(x, y, r * 1.05, 0, Math.PI * 2);
    ctxB.stroke();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;

  return { albedo, bump };
}

function createCopperWindingTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 128;
  const h = 128;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctxM = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const ctxB = cBump.getContext('2d')!;

  for (let y = 0; y < h; y++) {
    const wave = Math.sin((y / h) * Math.PI * 36);
    const r = Math.round(175 + wave * 34);
    const g = Math.round(92 + wave * 24);
    const b = Math.round(42 + wave * 12);
    ctxM.fillStyle = `rgb(${r},${g},${b})`;
    ctxM.fillRect(0, y, w, 1);

    const bVal = Math.round(128 + wave * 95);
    ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    ctxB.fillRect(0, y, w, 1);
  }

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#191f2a';
  ctx.fillRect(0, 0, size, size);

  // Subtle millimeter grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  const step = size / 16;
  for (let i = 0; i <= 16; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  // Axis crosshairs & concentric calibration rings
  const c = size / 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(c, 0);
  ctx.lineTo(c, size);
  ctx.moveTo(0, c);
  ctx.lineTo(size, c);
  ctx.stroke();

  for (const r of [90, 155, 220]) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Axis labels
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('+X', size - 36, c - 8);
  ctx.fillText('-X', 12, c - 8);
  ctx.fillText('+Y', c + 8, 22);
  ctx.fillText('-Y', c + 8, size - 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export const Levitator3DViewport: React.FC<Levitator3DViewportProps> = ({
  simStateRef,
  params,
  paused,
  onTogglePause,
  onDropFar,
  onFingerPush,
  onManuscriptTest,
  onCalibrate,
  onReset,
  onTelemetryTick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const pausedRef = useRef(paused);
  const onTelemetryRef = useRef(onTelemetryTick);
  const showGuidesRef = useRef(true);
  const cameraTransitionRef = useRef<{
    active: boolean;
    preset: CameraPresetId;
  }>({ active: false, preset: 'iso' });

  const [activePreset, setActivePreset] = useState<CameraPresetId>('iso');
  const [showGuides, setShowGuides] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [badgeStatus, setBadgeStatus] = useState<{
    label: string;
    color: string;
    radialMm: string;
    heightMm: string;
  }>({
    label: 'Región 2: Captura (GS)',
    color: '#38bdf8',
    radialMm: '6,5',
    heightMm: '18,5',
  });

  paramsRef.current = params;
  pausedRef.current = paused;
  onTelemetryRef.current = onTelemetryTick;
  showGuidesRef.current = showGuides;

  const handleSelectCamera = (preset: CameraPresetId) => {
    setActivePreset(preset);
    cameraTransitionRef.current = { active: true, preset };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe) per threejs skill
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f141c);
    scene.fog = new THREE.FogExp2(0x0f141c, 0.02);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // OrbitControls (cancel damping on software WebGL)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const cancelCamTransition = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelCamTransition);

    // 3-point warm/cool studio lighting rig (<= 1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(0xcbdfff, 0x262320, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(7.5, 12.0, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-7.0, 5.0, -6.5);
    scene.add(rimLight);

    // Unshadowed point light tracking the wireless moon lamp
    const moonPointLight = new THREE.PointLight(0xffe09b, 2.2, 8.5, 1.8);
    scene.add(moonPointLight);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const gridTex = createBenchGridTexture();
    gridTex.anisotropy = maxAniso;
    const copperTex = createCopperWindingTextures();
    copperTex.map.anisotropy = maxAniso;
    const moonTex = createMoonTextures();
    moonTex.albedo.anisotropy = maxAniso;
    const shadowTex = createContactShadowTexture();
    textures.push(gridTex, copperTex.map, copperTex.bump, moonTex.albedo, moonTex.bump, shadowTex);

    // =========================================================================
    // 1. LABORATORY PLINTH & CALIBRATED BASE (Coordinate mapping: Plant X -> +X, Plant Y -> -Z, Plant Z -> +Y)
    // =========================================================================
    const baseGroup = new THREE.Group();
    scene.add(baseGroup);

    const plinthGeo = new THREE.CylinderGeometry(6.6, 6.9, 0.55, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.78,
      metalness: 0.18,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.275;
    plinthMesh.receiveShadow = true;
    baseGroup.add(plinthMesh);
    geometries.push(plinthGeo);
    materials.push(plinthMat);

    const gridPlateGeo = new THREE.CircleGeometry(6.35, 48);
    const gridPlateMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gridTex,
      roughness: 0.62,
      metalness: 0.12,
    });
    const gridPlate = new THREE.Mesh(gridPlateGeo, gridPlateMat);
    gridPlate.rotation.x = -Math.PI / 2;
    gridPlate.position.y = 0.02; // Offset >= 0.02 to prevent Z-fighting
    gridPlate.receiveShadow = true;
    baseGroup.add(gridPlate);
    geometries.push(gridPlateGeo);
    materials.push(gridPlateMat);

    // Brushed aluminum base bezel trim
    const bezelGeo = new THREE.TorusGeometry(6.55, 0.09, 12, 64);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.85,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.rotation.x = Math.PI / 2;
    bezelMesh.position.y = 0.0;
    baseGroup.add(bezelMesh);
    geometries.push(bezelGeo);
    materials.push(bezelMat);

    // =========================================================================
    // 2. CIRCULAR FERRITE RING MAGNET (90 mm OD, 61 mm ID, 13 mm height)
    // =========================================================================
    const ringGroup = new THREE.Group();
    baseGroup.add(ringGroup);

    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, PLANT_CONSTANTS.rImanExtCm, 0, Math.PI * 2, false);
    const ringHole = new THREE.Path();
    ringHole.absarc(0, 0, PLANT_CONSTANTS.rImanIntCm, 0, Math.PI * 2, true);
    ringShape.holes.push(ringHole);

    const ferriteGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: PLANT_CONSTANTS.hImanCm - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 56,
    });
    const ferriteMat = new THREE.MeshStandardMaterial({
      color: 0x333a44,
      roughness: 0.72,
      metalness: 0.28,
    });
    const ferriteMesh = new THREE.Mesh(ferriteGeo, ferriteMat);
    ferriteMesh.rotation.x = -Math.PI / 2;
    ferriteMesh.position.y = 0.07;
    ferriteMesh.castShadow = true;
    ferriteMesh.receiveShadow = true;
    ringGroup.add(ferriteMesh);
    geometries.push(ferriteGeo);
    materials.push(ferriteMat);

    // Top pole accent ring
    const poleTrimGeo = new THREE.RingGeometry(3.65, 3.85, 56);
    const poleTrimMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.32,
      metalness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const poleTrim = new THREE.Mesh(poleTrimGeo, poleTrimMat);
    poleTrim.rotation.x = -Math.PI / 2;
    poleTrim.position.y = PLANT_CONSTANTS.hImanCm + 0.03;
    ringGroup.add(poleTrim);
    geometries.push(poleTrimGeo);
    materials.push(poleTrimMat);

    // =========================================================================
    // 3. FOUR STABILIZING CROSS COILS (22x13 mm, X+, X-, Y+, Y-)
    // =========================================================================
    const coilCoreGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.32, 20);
    const coilBodyGeo = new THREE.CylinderGeometry(1.02, 1.02, 1.06, 28);
    const coilFlangeGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.11, 28);
    const coilHaloGeo = new THREE.TorusGeometry(1.06, 0.055, 10, 32);
    geometries.push(coilCoreGeo, coilBodyGeo, coilFlangeGeo, coilHaloGeo);

    const coilCoreMat = new THREE.MeshStandardMaterial({
      color: 0x262b33,
      roughness: 0.65,
      metalness: 0.55,
    });
    const coilFlangeMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.78,
      metalness: 0.08,
    });
    materials.push(coilCoreMat, coilFlangeMat);

    type CoilVisual = {
      windingMat: THREE.MeshStandardMaterial;
      haloMat: THREE.MeshStandardMaterial;
    };

    const buildCoil = (plantX: number, plantY: number): CoilVisual => {
      const grp = new THREE.Group();
      // Plant (x, y) -> Three.js (x, -y) on XZ plane
      grp.position.set(plantX, 0.02, -plantY);

      const core = new THREE.Mesh(coilCoreGeo, coilCoreMat);
      core.position.y = 0.66;
      core.castShadow = true;
      grp.add(core);

      const windingMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: copperTex.map,
        bumpMap: copperTex.bump,
        bumpScale: 0.04,
        roughness: 0.28,
        metalness: 0.84,
        emissive: new THREE.Color('#3a2518'),
        emissiveIntensity: 0.05,
      });
      materials.push(windingMat);

      const body = new THREE.Mesh(coilBodyGeo, windingMat);
      body.position.y = 0.66;
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const flangeBot = new THREE.Mesh(coilFlangeGeo, coilFlangeMat);
      flangeBot.position.y = 0.08;
      grp.add(flangeBot);

      const flangeTop = new THREE.Mesh(coilFlangeGeo, coilFlangeMat);
      flangeTop.position.y = 1.24;
      grp.add(flangeTop);

      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0.1,
        roughness: 0.3,
        metalness: 0.2,
      });
      materials.push(haloMat);

      const halo = new THREE.Mesh(coilHaloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.31;
      grp.add(halo);

      baseGroup.add(grp);
      return { windingMat, haloMat };
    };

    const dCoil = PLANT_CONSTANTS.distBobinaCm;
    const coilVisuals = {
      xp: buildCoil(dCoil, 0),
      xn: buildCoil(-dCoil, 0),
      yp: buildCoil(0, dCoil),
      yn: buildCoil(0, -dCoil),
    };

    // =========================================================================
    // 4. CENTRAL PCB PEDESTAL, 3x LINEAR HALL 49E SENSORS & WIRELESS FLAT COIL
    // =========================================================================
    const sensorHub = new THREE.Group();
    sensorHub.position.y = 0.02;
    baseGroup.add(sensorHub);

    // Wireless flat power coil (concentric copper ring)
    const wirelessCoilGeo = new THREE.TorusGeometry(0.62, 0.045, 8, 32);
    const wirelessCoilMat = new THREE.MeshStandardMaterial({
      color: 0xd97724,
      roughness: 0.25,
      metalness: 0.88,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.15,
    });
    const wirelessCoil = new THREE.Mesh(wirelessCoilGeo, wirelessCoilMat);
    wirelessCoil.rotation.x = Math.PI / 2;
    wirelessCoil.position.y = 0.06;
    sensorHub.add(wirelessCoil);
    geometries.push(wirelessCoilGeo);
    materials.push(wirelessCoilMat);

    // Green central PCB mount
    const pcbGeo = new THREE.CylinderGeometry(0.54, 0.56, 0.12, 16);
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.45,
      metalness: 0.2,
    });
    const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
    pcbMesh.position.y = 0.12;
    sensorHub.add(pcbMesh);
    geometries.push(pcbGeo);
    materials.push(pcbMat);

    // 3x Hall 49E sensors (TO-92 flat packages on X, Y, Z)
    const hallBodyGeo = new THREE.BoxGeometry(0.2, 0.24, 0.09);
    const hallBodyMat = new THREE.MeshStandardMaterial({
      color: 0x171717,
      roughness: 0.55,
      metalness: 0.15,
    });
    const hallLeadGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6);
    const hallLeadMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.2,
      metalness: 0.92,
    });
    geometries.push(hallBodyGeo, hallLeadGeo);
    materials.push(hallBodyMat, hallLeadMat);

    const addHallSensor = (x: number, y: number, z: number, rotY: number, rotX = 0) => {
      const hGrp = new THREE.Group();
      hGrp.position.set(x, y, z);
      hGrp.rotation.set(rotX, rotY, 0);
      const body = new THREE.Mesh(hallBodyGeo, hallBodyMat);
      body.position.y = 0.24;
      hGrp.add(body);
      for (const lx of [-0.06, 0, 0.06]) {
        const lead = new THREE.Mesh(hallLeadGeo, hallLeadMat);
        lead.position.set(lx, 0.08, 0);
        hGrp.add(lead);
      }
      sensorHub.add(hGrp);
    };
    addHallSensor(0.24, 0.18, 0, Math.PI / 2); // HALL_X (GPIO34)
    addHallSensor(0, 0.18, -0.24, 0); // HALL_Y (GPIO35)
    addHallSensor(-0.18, 0.18, 0.18, Math.PI / 4, Math.PI / 2); // HALL_Z (GPIO32)

    // =========================================================================
    // 5. REFERENCE GUIDES (30 mm Capture Well, Dynamic Orbit Ring, 3D Trail)
    // =========================================================================
    const guidesGroup = new THREE.Group();
    scene.add(guidesGroup);

    const capturePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      capturePts.push(new THREE.Vector3(3.0 * Math.cos(a), PLANT_CONSTANTS.zEqCm, 3.0 * Math.sin(a)));
    }
    const captureGeo = new THREE.BufferGeometry().setFromPoints(capturePts);
    const captureMat = new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 0.24,
      gapSize: 0.16,
      transparent: true,
      opacity: 0.65,
    });
    const captureLine = new THREE.Line(captureGeo, captureMat);
    captureLine.computeLineDistances();
    guidesGroup.add(captureLine);
    geometries.push(captureGeo);
    materials.push(captureMat);

    // Dynamic target orbit ring (unit radius scaled dynamically)
    const orbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    const orbitLine = new THREE.Line(orbitGeo, orbitMat);
    orbitLine.visible = false;
    guidesGroup.add(orbitLine);
    geometries.push(orbitGeo);
    materials.push(orbitMat);

    // Pre-allocated 3D trail line (80 points)
    const maxTrail = 80;
    const trailPositions = new Float32Array(maxTrail * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.frustumCulled = false;
    guidesGroup.add(trailLine);
    geometries.push(trailGeo);
    materials.push(trailMat);

    // =========================================================================
    // 6. LEVITATING 200g MOON (Composite 4-Part Group + Projected Contact Shadow)
    // =========================================================================
    const moonGroup = new THREE.Group();
    scene.add(moonGroup);

    const moonRadius = 1.32; // Clear gap above 1.3 cm coils at 2.2 cm equilibrium
    const moonSphereGeo = new THREE.SphereGeometry(moonRadius, 36, 28);
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: moonTex.albedo,
      bumpMap: moonTex.bump,
      bumpScale: 0.045,
      roughness: 0.82,
      metalness: 0.04,
      emissive: new THREE.Color('#ffe09b'),
      emissiveIntensity: 0.28,
    });
    const moonMesh = new THREE.Mesh(moonSphereGeo, moonMat);
    moonMesh.position.y = moonRadius; // Pivot at moon bottom-center so pz = gap height
    moonMesh.castShadow = true;
    moonGroup.add(moonMesh);
    geometries.push(moonSphereGeo);
    materials.push(moonMat);

    // Embedded bottom neodymium levitation magnet puck
    const puckGeo = new THREE.CylinderGeometry(0.46, 0.44, 0.14, 24);
    const puckMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.92,
    });
    const puckMesh = new THREE.Mesh(puckGeo, puckMat);
    puckMesh.position.y = 0.06;
    moonGroup.add(puckMesh);
    geometries.push(puckGeo);
    materials.push(puckMat);

    // Equatorial crimson spin reference needle (marca_giro)
    const spinNeedleGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.65, 10);
    const spinNeedleMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.25,
    });
    const spinNeedle = new THREE.Mesh(spinNeedleGeo, spinNeedleMat);
    spinNeedle.rotation.z = -Math.PI / 2;
    spinNeedle.position.set(moonRadius + 0.16, moonRadius, 0);
    moonGroup.add(spinNeedle);
    geometries.push(spinNeedleGeo);
    materials.push(spinNeedleMat);

    // Soft projected shadow on the plinth directly below the moon
    const moonShadowGeo = new THREE.CircleGeometry(1.5, 28);
    const moonShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const moonShadow = new THREE.Mesh(moonShadowGeo, moonShadowMat);
    moonShadow.rotation.x = -Math.PI / 2;
    moonShadow.position.y = 0.04;
    scene.add(moonShadow);
    geometries.push(moonShadowGeo);
    materials.push(moonShadowMat);

    // Pre-warm shaders on GPU only
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // =========================================================================
    // RENDER & PHYSICS LOOP (Software-WebGL safe via afterDraw)
    // =========================================================================
    let frameId = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let lastHudEmitMs = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const updateCoilVisual = (vis: CoilVisual, pwmVal: number) => {
      const norm = Math.min(1, Math.abs(pwmVal) / PLANT_CONSTANTS.pwmMax);
      if (norm < 0.03) {
        vis.windingMat.emissive.copy(_colorCoilIdle);
        vis.windingMat.emissiveIntensity = 0.04;
        vis.haloMat.color.copy(_colorCoilIdle);
        vis.haloMat.emissive.copy(_colorCoilIdle);
        vis.haloMat.emissiveIntensity = 0.05;
      } else {
        const col = pwmVal >= 0 ? _colorCoilPos : _colorCoilNeg;
        vis.windingMat.emissive.copy(col);
        vis.windingMat.emissiveIntensity = 0.12 + norm * 0.52;
        vis.haloMat.color.copy(col);
        vis.haloMat.emissive.copy(col);
        vis.haloMat.emissiveIntensity = 0.25 + norm * 0.95;
      }
    };

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const dtReal = Math.min(0.045, Math.max(0.005, (now - lastTimeMs) / 1000));
      lastTimeMs = now;

      const st = simStateRef.current;
      const p = paramsRef.current;

      if (!pausedRef.current) {
        const substeps = Math.max(1, Math.min(8, Math.round(dtReal / PLANT_CONSTANTS.dtSec)));
        stepLevitationSimulation(st, p, substeps);
      }

      // Sync Moon 3D position (Plant X -> +X, Plant Y -> -Z, Plant Z -> +Y)
      moonGroup.position.set(st.px, st.pz, -st.py);
      moonGroup.rotation.y = st.spinVisualAngle;
      // Subtle physical tilt proportional to lateral velocity
      moonGroup.rotation.z = THREE.MathUtils.clamp(-st.vx * 0.035, -0.22, 0.22);
      moonGroup.rotation.x = THREE.MathUtils.clamp(-st.vy * 0.035, -0.22, 0.22);

      // Update moon emissive tint & wireless power light
      const isCapture = st.hardware.enCaptura && p.mode !== 'openloop';
      _colorTmp.copy(isCapture ? _colorMoonCapture : _colorMoonWarm);
      moonMat.emissive.copy(_colorTmp);
      moonMat.emissiveIntensity =
        (isCapture ? 0.34 : 0.26) * st.hardware.wirelessLedIntensity;

      moonPointLight.position.set(st.px, st.pz + 0.8, -st.py);
      moonPointLight.color.copy(_colorTmp);
      moonPointLight.intensity = 1.9 * st.hardware.wirelessLedIntensity;

      // Update projected contact shadow
      moonShadow.position.set(st.px, 0.04, -st.py);
      const shadowScale = THREE.MathUtils.clamp(1.25 - (st.pz - 1.5) * 0.14, 0.55, 1.35);
      moonShadow.scale.set(shadowScale, shadowScale, 1);
      moonShadowMat.opacity = THREE.MathUtils.clamp(0.55 - (st.pz - 1.5) * 0.09, 0.16, 0.55);

      // Update 4 coil visual excitations
      updateCoilVisual(coilVisuals.xp, st.hardware.coilXp);
      updateCoilVisual(coilVisuals.xn, st.hardware.coilXn);
      updateCoilVisual(coilVisuals.yp, st.hardware.coilYp);
      updateCoilVisual(coilVisuals.yn, st.hardware.coilYn);

      // Update guides visibility (orbit ring unused in 2D stabilization)
      guidesGroup.visible = showGuidesRef.current;
      orbitLine.visible = false;

      // Update 3D trail in-place (zero allocations)
      const count = Math.min(maxTrail, st.trail.length);
      for (let i = 0; i < count; i++) {
        const pt = st.trail[st.trail.length - count + i];
        trailPositions[i * 3] = pt.x;
        trailPositions[i * 3 + 1] = pt.z + 0.35;
        trailPositions[i * 3 + 2] = -pt.y;
      }
      trailGeo.setDrawRange(0, count);
      (trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      // Smooth exponential camera preset transition
      if (cameraTransitionRef.current.active) {
        const targetCfg = CAMERA_PRESETS[cameraTransitionRef.current.preset];
        _camGoalPos.set(...targetCfg.pos);
        _camGoalTarget.set(...targetCfg.target);
        const lambda = 7.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, lambda, dtReal);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, lambda, dtReal);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, lambda, dtReal);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, lambda, dtReal);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, lambda, dtReal);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, lambda, dtReal);
        if (
          camera.position.distanceTo(_camGoalPos) < 0.04 &&
          controls.target.distanceTo(_camGoalTarget) < 0.04
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Throttle React telemetry & HUD badge updates to ~10 Hz (100 ms)
      if (now - lastHudEmitMs >= 100) {
        lastHudEmitMs = now;
        const radMm = Math.hypot(st.px, st.py) * 10;
        let label = 'Región 3: Estacionaria';
        let color = '#22c55e';
        if (st.collided) {
          label = 'Colisión en Anillo (42 mm)';
          color = '#ef4444';
        } else if (st.hardware.safetyCutoff) {
          label = 'Región 1: Corte Térmico (>340 ADC)';
          color = '#f97316';
        } else if (p.mode === 'openloop') {
          label = 'Lazo Abierto (Earnshaw)';
          color = '#f97316';
        } else if (p.mode === 'analog') {
          label = 'Modo 1: Analógico HCNT (PD fijo)';
          color = '#a78bfa';
        } else if (st.hardware.enCaptura) {
          label = 'Región 2: Captura (GS)';
          color = '#38bdf8';
        }

        setBadgeStatus({
          label,
          color,
          radialMm: radMm.toFixed(1).replace('.', ','),
          heightMm: (st.pz * 10).toFixed(1).replace('.', ','),
        });

        onTelemetryRef.current({
          tSim: st.tSim,
          pxMm: st.px * 10,
          pyMm: st.py * 10,
          pzMm: st.pz * 10,
          deltaZmm: (st.pz - PLANT_CONSTANTS.zEqCm) * 10,
          pwmX: st.pwmX,
          pwmY: st.pwmY,
          pwmZ: st.pwmZ,
          collided: st.collided,
          hardware: { ...st.hardware },
          history: st.history.slice(),
          serialLog: st.serialLog.slice(),
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCamTransition);
      controls.dispose();
      envTarget.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simStateRef]);

  return (
    <div
      className="relative w-full h-[380px] sm:h-[520px] bg-[#0F141C] border border-[#263042] overflow-hidden select-none"
      data-testid="levitator-3d-viewport"
      data-state={paused ? 'paused' : 'running'}
    >
      {/* Dedicated empty mount container for WebGLRenderer */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Spec Badge (solid dark rgba, NO backdrop-blur, static color swatch) */}
      <div className="pointer-events-none absolute top-3 left-3 bg-[#111722]/90 border border-[#2A3548] px-3 py-1.5 text-[11px] text-[#E2E8F0]">
        <div className="flex items-center gap-2 font-medium">
          <span
            className="inline-block w-2 h-2 rounded-xs shrink-0"
            style={{ backgroundColor: badgeStatus.color }}
            aria-hidden="true"
          />
          <span>{badgeStatus.label}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-[#94A3B8] font-code tabular-nums">
          <span>r = {badgeStatus.radialMm} mm</span>
          <span>z = {badgeStatus.heightMm} mm</span>
          <span>m = 250 g</span>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (Zero mid-canvas occlusion, NO backdrop-filter) */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-[min(820px,96%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-medium text-[#CBD5E1] bg-[#131A26] border border-b-0 border-[#2E3B50] hover:bg-[#1C2637] cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
              Ocultar controles
            </>
          ) : (
            <>
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
              Mostrar controles 3D
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full bg-[#131A26]/95 border border-[#2E3B50] px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[#E2E8F0]">
            {/* Physical Disturbance Actions */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#1E3A8A] hover:bg-[#2549AD] text-white rounded-xs font-medium cursor-pointer"
              >
                {paused ? (
                  <>
                    <Play className="w-3 h-3" aria-hidden="true" />
                    Reanudar
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" aria-hidden="true" />
                    Pausar
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onManuscriptTest}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-[#E2E8F0] rounded-xs cursor-pointer"
                title="Aplicar desplazamiento inicial lateral del artículo (x₀ = 6,0 mm)"
              >
                <Zap className="w-3 h-3 text-[#F97316]" aria-hidden="true" />
                Ensayo x₀ = 6 mm
              </button>

              <button
                type="button"
                onClick={onDropFar}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-[#E2E8F0] rounded-xs cursor-pointer"
                title="Soltar la esfera a 15 mm del centro"
              >
                <Target className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
                Soltar 1,5 cm
              </button>

              <button
                type="button"
                onClick={onFingerPush}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-[#E2E8F0] rounded-xs cursor-pointer"
                title="Aplicar empuje lateral mecánico"
              >
                <Hand className="w-3 h-3 text-[#FBBF24]" aria-hidden="true" />
                Empujar
              </button>

              {params.mode === 'atmega' && (
                <button
                  type="button"
                  onClick={onCalibrate}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-[#E2E8F0] rounded-xs cursor-pointer"
                  title="Ejecutar calibrarCentro() (100 muestras ADC)"
                >
                  <Crosshair className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
                  Calibrar
                </button>
              )}

              <button
                type="button"
                onClick={onReset}
                aria-label="Reiniciar posición inicial"
                className="inline-flex items-center justify-center p-1 bg-[#1E293B] hover:bg-[#2B3A52] border border-[#334155] text-[#CBD5E1] rounded-xs cursor-pointer"
                title="Reiniciar estado"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            {/* Camera Presets & Guide Toggle */}
            <div className="flex flex-wrap items-center gap-0.5">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => handleSelectCamera(presetKey)}
                  className={`px-1.5 py-1 text-[10.5px] rounded-xs cursor-pointer transition-colors ${
                    activePreset === presetKey
                      ? 'bg-[#334155] text-white font-medium'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#1E293B]'
                  }`}
                >
                  {CAMERA_PRESETS[presetKey].label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowGuides((g) => !g)}
                aria-label={showGuides ? 'Ocultar guías magnéticas' : 'Mostrar guías magnéticas'}
                className="inline-flex items-center justify-center p-1 text-[#94A3B8] hover:text-white hover:bg-[#1E293B] rounded-xs cursor-pointer"
                title="Alternar anillo de captura y estela 3D"
              >
                {showGuides ? (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
