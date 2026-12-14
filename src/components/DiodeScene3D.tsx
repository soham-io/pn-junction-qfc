import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, Hand, RotateCcw, RotateCw } from 'lucide-react';
import type { DiodeState } from '../physics/diodeModel';

interface DiodeScene3DProps {
  diodeState: DiodeState;
  isPlaying: boolean;
}

type CameraPreset = 'iso' | 'front' | 'top';

interface CarrierParticle {
  x: number;
  y: number;
  z: number;
  phase: number;
  speedJitter: number;
  isMinority: boolean;
}

// Pre-allocated math helpers at module scope to prevent GC churn in tick loop
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _projVec = new THREE.Vector3();
const _camTargetPreset = new THREE.Vector3(0, 0, 0);
const _camPosPreset = new THREE.Vector3(0, 2.5, 9.6);

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070b16';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle sub-grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Major optical bench holes / intersections
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    for (let x = 64; x < 512; x += 64) {
      for (let y = 64; y < 512; y += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const DiodeScene3D: React.FC<DiodeScene3DProps> = ({ diodeState, isPlaying }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  // Latest physics state & playback stored in refs so WebGL scene never tears down on slider change
  const stateRef = useRef<DiodeState>(diodeState);
  const isPlayingRef = useRef<boolean>(isPlaying);
  stateRef.current = diodeState;
  isPlayingRef.current = isPlaying;

  // Label DOM element refs for zero-React-render 60fps world-to-screen projection
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [showLabels, setShowLabels] = useState(true);
  const showLabelsRef = useRef(true);
  showLabelsRef.current = showLabels;

  const [interactionMode, setInteractionMode] = useState<'orbit' | 'pan'>('orbit');
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraTransitionRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(0, 2.3, 9.6),
    targetLook: new THREE.Vector3(0, 0, 0),
  });

  const [contextLost, setContextLost] = useState(false);

  // Sync OrbitControls primary mouse button with Orbit vs Pan mode
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (interactionMode === 'pan') {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
    } else {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [interactionMode]);

  const setPreset = (preset: CameraPreset) => {
    const tr = cameraTransitionRef.current;
    tr.targetLook.set(0, -0.05, 0);
    if (preset === 'iso') {
      tr.targetPos.set(0.6, 2.35, 9.6);
    } else if (preset === 'front') {
      tr.targetPos.set(0, 0.1, 10.4);
    } else if (preset === 'top') {
      tr.targetPos.set(0, 9.5, 1.2);
    }
    tr.active = true;
  };

  useEffect(() => {
    const host = canvasHostRef.current;
    const outer = containerRef.current;
    if (!host || !outer) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = Math.max(320, host.clientWidth || outer.clientWidth);
    const height = Math.max(300, host.clientHeight || outer.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    host.appendChild(canvasEl);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a16);
    scene.fog = new THREE.FogExp2(0x060a16, 0.028);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0.6, 2.35, 9.6);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(0, -0.05, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.addEventListener('start', () => {
      cameraTransitionRef.current.active = false;
    });
    controlsRef.current = controls;

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x090d1a, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
    keyLight.position.set(5.5, 8.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.35);
    rimLight.position.set(-5, 3.5, -6);
    scene.add(rimLight);

    // Optical Lab Bench Ground + Contact Shadow
    const benchTex = createBenchGridTexture();
    benchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const benchGeo = new THREE.PlaneGeometry(42, 28);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTex,
      roughness: 0.78,
      metalness: 0.25,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.rotation.x = -Math.PI / 2;
    benchMesh.position.y = -1.78;
    benchMesh.receiveShadow = true;
    scene.add(benchMesh);

    const contactTex = createContactShadowTexture();
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 5.2), contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -1.755;
    scene.add(contactPlane);

    // =========================================================================
    // COMPOSITE 3D PN JUNCTION DIODE ASSEMBLY (GROUP)
    // =========================================================================
    const diodeGroup = new THREE.Group();
    scene.add(diodeGroup);

    // 1. Insulated Lab Mounting Cradle (grounded to bench y = -1.78)
    const cradleMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      roughness: 0.55,
      metalness: 0.45,
    });
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.08,
    });

    const baseRail = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 2.5), cradleMat);
    baseRail.position.set(0, -1.67, 0);
    baseRail.castShadow = true;
    baseRail.receiveShadow = true;
    diodeGroup.add(baseRail);

    const pillarPositions = [-4.4, -1.9, 1.9, 4.4];
    pillarPositions.forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 1.9), ceramicMat);
      pillar.position.set(px, -1.32, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      diodeGroup.add(pillar);
    });

    // 2. Semiconductor Crystal Dimensions
    const SEMI_HALF_LEN = 3.8; // P: -3.8..0, N: 0..+3.8
    const SEMI_H = 2.05;
    const SEMI_D = 2.25;

    // P-Type Crystal Shell (Left: Purple)
    const pShellGeo = new THREE.BoxGeometry(SEMI_HALF_LEN, SEMI_H, SEMI_D);
    const pShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x9333ea,
      emissive: 0x3b0764,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pShellMesh = new THREE.Mesh(pShellGeo, pShellMat);
    pShellMesh.position.set(-SEMI_HALF_LEN / 2, 0, 0);
    pShellMesh.renderOrder = 3;
    diodeGroup.add(pShellMesh);

    const pEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(pShellGeo),
      new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72 })
    );
    pEdges.position.copy(pShellMesh.position);
    diodeGroup.add(pEdges);

    // N-Type Crystal Shell (Right: Electric Blue)
    const nShellGeo = new THREE.BoxGeometry(SEMI_HALF_LEN, SEMI_H, SEMI_D);
    const nShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      emissive: 0x0c2461,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const nShellMesh = new THREE.Mesh(nShellGeo, nShellMat);
    nShellMesh.position.set(SEMI_HALF_LEN / 2, 0, 0);
    nShellMesh.renderOrder = 3;
    diodeGroup.add(nShellMesh);

    const nEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(nShellGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    nEdges.position.copy(nShellMesh.position);
    diodeGroup.add(nEdges);

    // 3. Anode (+ / P-side) and Cathode (- / N-side) Metallic Terminals
    const buildTerminal = (side: -1 | 1, plateColor: number, ringColor: number) => {
      const termGroup = new THREE.Group();
      const plateMat = new THREE.MeshStandardMaterial({
        color: plateColor,
        metalness: 0.92,
        roughness: 0.2,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, SEMI_H + 0.12, SEMI_D + 0.12), plateMat);
      plate.position.set(side * (SEMI_HALF_LEN + 0.13), 0, 0);
      plate.castShadow = true;
      termGroup.add(plate);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.56, 0.32, 24),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28 })
      );
      collar.rotation.z = Math.PI / 2;
      collar.position.set(side * (SEMI_HALF_LEN + 0.42), 0, 0);
      collar.castShadow = true;
      termGroup.add(collar);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 24), plateMat);
      post.rotation.z = Math.PI / 2;
      post.position.set(side * (SEMI_HALF_LEN + 1.02), 0, 0);
      post.castShadow = true;
      termGroup.add(post);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.26, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 })
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * (SEMI_HALF_LEN + 1.56), 0, 0);
      termGroup.add(cap);

      const ringMat = new THREE.MeshStandardMaterial({
        color: ringColor,
        emissive: ringColor,
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.2,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 12, 28), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * (SEMI_HALF_LEN + 0.62), 0, 0);
      termGroup.add(ring);

      return { group: termGroup, ringMat };
    };

    const anodeTerminal = buildTerminal(-1, 0xd97706, 0xf97316);
    const cathodeTerminal = buildTerminal(1, 0x94a3b8, 0x06b6d4);
    diodeGroup.add(anodeTerminal.group, cathodeTerminal.group);

    // 4. Dynamic Depletion Region & PN Junction Interface
    // Base width = 1 unit so scale.x directly sets world width
    const depletionBoxGeo = new THREE.BoxGeometry(1, SEMI_H - 0.04, SEMI_D - 0.04);
    const depletionBoxMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.3,
      roughness: 0.25,
      metalness: 0.0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const depletionMesh = new THREE.Mesh(depletionBoxGeo, depletionBoxMat);
    depletionMesh.renderOrder = 2;
    diodeGroup.add(depletionMesh);

    const wallGeo = new THREE.PlaneGeometry(SEMI_D - 0.06, SEMI_H - 0.06);
    const pWallMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const nWallMat = pWallMat.clone();
    const pDepletionWall = new THREE.Mesh(wallGeo, pWallMat);
    pDepletionWall.rotation.y = Math.PI / 2;
    const nDepletionWall = new THREE.Mesh(wallGeo, nWallMat);
    nDepletionWall.rotation.y = Math.PI / 2;
    diodeGroup.add(pDepletionWall, nDepletionWall);

    // Central Metallurgical PN Junction Interface Plane
    const junctionMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const junctionPlane = new THREE.Mesh(new THREE.PlaneGeometry(SEMI_D, SEMI_H), junctionMat);
    junctionPlane.rotation.y = Math.PI / 2;
    junctionPlane.renderOrder = 4;
    diodeGroup.add(junctionPlane);

    // 5. Fixed Space-Charge Lattice Ions (Immobile B- on P-side, P+ on N-side)
    const ION_GRID_X = [0.22, 0.56, 0.92, 1.32];
    const ION_GRID_YZ: [number, number][] = [
      [-0.55, -0.58],
      [0.55, -0.58],
      [-0.55, 0.58],
      [0.55, 0.58],
    ];
    const ionGeo = new THREE.SphereGeometry(0.085, 14, 14);
    const acceptorIons: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; absX: number }[] = [];
    const donorIons: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; absX: number }[] = [];

    ION_GRID_X.forEach((ax) => {
      ION_GRID_YZ.forEach(([iy, iz]) => {
        // Negative acceptor ion on P-side (-ax)
        const accMat = new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          emissive: 0x9333ea,
          emissiveIntensity: 0.5,
          roughness: 0.35,
          metalness: 0.2,
          transparent: true,
          opacity: 0.85,
        });
        const accMesh = new THREE.Mesh(ionGeo, accMat);
        accMesh.position.set(-ax, iy, iz);
        diodeGroup.add(accMesh);
        acceptorIons.push({ mesh: accMesh, mat: accMat, absX: ax });

        // Positive donor ion on N-side (+ax)
        const donMat = new THREE.MeshStandardMaterial({
          color: 0x60a5fa,
          emissive: 0x2563eb,
          emissiveIntensity: 0.5,
          roughness: 0.35,
          metalness: 0.2,
          transparent: true,
          opacity: 0.85,
        });
        const donMesh = new THREE.Mesh(ionGeo, donMat);
        donMesh.position.set(ax, iy, iz);
        diodeGroup.add(donMesh);
        donorIons.push({ mesh: donMesh, mat: donMat, absX: ax });
      });
    });

    // 6. Electric Field Vectors (N -> P, pointing in -X direction across depletion zone)
    const eFieldGroup = new THREE.Group();
    diodeGroup.add(eFieldGroup);
    const eFieldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.2,
    });
    const fieldOffsets: [number, number][] = [
      [0, 0],
      [0.48, 0.52],
      [-0.48, 0.52],
      [0.48, -0.52],
      [-0.48, -0.52],
    ];
    const eArrows: THREE.Group[] = [];
    const shaftGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10);
    const headGeo = new THREE.ConeGeometry(0.085, 0.24, 12);

    fieldOffsets.forEach(([fy, fz]) => {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, eFieldMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = 0.1;
      const head = new THREE.Mesh(headGeo, eFieldMat);
      head.rotation.z = Math.PI / 2; // Cone tip points in -X direction!
      head.position.x = -0.34;
      arrow.add(shaft, head);
      arrow.position.set(0, fy, fz);
      eFieldGroup.add(arrow);
      eArrows.push(arrow);
    });

    // 7. Mobile Charge Carriers: Holes (h+ Orange) & Electrons (e- Cyan) using InstancedMesh
    const CARRIER_COUNT = 52;
    const holeGeo = new THREE.TorusGeometry(0.075, 0.026, 10, 18); // Ring-like hole carrier visual
    const holeMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 1.0,
      roughness: 0.25,
      metalness: 0.1,
    });
    const holeInstanced = new THREE.InstancedMesh(holeGeo, holeMat, CARRIER_COUNT);
    holeInstanced.frustumCulled = false;
    diodeGroup.add(holeInstanced);

    const electronGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const electronMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.15,
    });
    const electronInstanced = new THREE.InstancedMesh(electronGeo, electronMat, CARRIER_COUNT);
    electronInstanced.frustumCulled = false;
    diodeGroup.add(electronInstanced);

    // Initialize particle positions deterministically
    const holes: CarrierParticle[] = [];
    const electrons: CarrierParticle[] = [];
    for (let i = 0; i < CARRIER_COUNT; i++) {
      const frac = i / CARRIER_COUNT;
      const yVal = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 0.78;
      const zVal = ((Math.cos(i * 78.233) * 19341.123) % 1) * 0.85;
      const ySigned = ((i % 2 === 0 ? 1 : -1) * (0.14 + Math.abs(yVal) * 0.68));
      const zSigned = (((i % 3) - 1) * 0.55 + zVal * 0.25);

      holes.push({
        x: -0.7 - frac * 2.95,
        y: THREE.MathUtils.clamp(ySigned, -0.8, 0.8),
        z: THREE.MathUtils.clamp(zSigned, -0.85, 0.85),
        phase: i * 0.73,
        speedJitter: 0.82 + ((i * 7) % 10) * 0.036,
        isMinority: i < 3,
      });

      electrons.push({
        x: 0.7 + frac * 2.95,
        y: THREE.MathUtils.clamp(-ySigned, -0.8, 0.8),
        z: THREE.MathUtils.clamp(-zSigned, -0.85, 0.85),
        phase: i * 1.17,
        speedJitter: 0.82 + ((i * 5) % 10) * 0.036,
        isMinority: i < 3,
      });
    }

    // Label anchors in 3D world coordinates
    const labelAnchors: { id: string; getPos: (halfW: number) => THREE.Vector3 }[] = [
      { id: 'anode', getPos: () => new THREE.Vector3(-4.85, 0.95, 0) },
      { id: 'p_region', getPos: (hw) => new THREE.Vector3((-3.7 - hw) * 0.5, 1.32, 0) },
      { id: 'depletion', getPos: () => new THREE.Vector3(0, -1.32, 0.9) },
      { id: 'junction', getPos: () => new THREE.Vector3(0, 1.38, 0) },
      { id: 'efield', getPos: () => new THREE.Vector3(0, 0.0, 1.18) },
      { id: 'n_region', getPos: (hw) => new THREE.Vector3((3.7 + hw) * 0.5, 1.32, 0) },
      { id: 'cathode', getPos: () => new THREE.Vector3(4.85, 0.95, 0) },
    ];

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let currentDepletionHalfW = stateRef.current.depletionWidthNormalized * 1.5;
    let simClockTime = 0;
    let lastTimestamp = performance.now();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const s = stateRef.current;
      const playing = isPlayingRef.current;
      if (playing) {
        simClockTime += dt;
      }

      // Smoothly transition camera preset if active
      if (cameraTransitionRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraTransitionRef.current.targetPos.x,
          6,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraTransitionRef.current.targetPos.y,
          6,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraTransitionRef.current.targetPos.z,
          6,
          dt
        );
        controls.target.lerp(cameraTransitionRef.current.targetLook, 1 - Math.exp(-6 * dt));
        if (camera.position.distanceTo(cameraTransitionRef.current.targetPos) < 0.04) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.update();

      // 1. Damped Depletion Region Width
      // Normalized depletionWidthNormalized is [0.14 .. 1.0]; map to world half-width [0.22 .. 1.55]
      const targetHalfW = THREE.MathUtils.clamp(s.depletionWidthNormalized * 1.55, 0.22, 1.55);
      currentDepletionHalfW = THREE.MathUtils.damp(currentDepletionHalfW, targetHalfW, 8.5, dt);

      depletionMesh.scale.x = currentDepletionHalfW * 2;
      pDepletionWall.position.x = -currentDepletionHalfW;
      nDepletionWall.position.x = currentDepletionHalfW;

      // Highlight junction plane brightly during active forward current
      const forwardGlow = s.regime === 'forward' ? Math.min(0.85, 0.35 + Math.abs(s.carrierDriftFactor) * 0.45) : 0.35;
      junctionMat.opacity = forwardGlow;
      depletionBoxMat.opacity = s.regime === 'reverse' ? 0.24 : 0.14;

      // 2. Terminal Polarity Rings
      if (s.regime === 'forward') {
        anodeTerminal.ringMat.color.setHex(0xf97316);
        anodeTerminal.ringMat.emissive.setHex(0xea580c);
        anodeTerminal.ringMat.emissiveIntensity = 1.25;
        cathodeTerminal.ringMat.color.setHex(0x22d3ee);
        cathodeTerminal.ringMat.emissive.setHex(0x06b6d4);
        cathodeTerminal.ringMat.emissiveIntensity = 1.25;
      } else if (s.regime === 'reverse') {
        anodeTerminal.ringMat.color.setHex(0x38bdf8);
        anodeTerminal.ringMat.emissive.setHex(0x0284c7);
        anodeTerminal.ringMat.emissiveIntensity = 1.1;
        cathodeTerminal.ringMat.color.setHex(0xf59e0b);
        cathodeTerminal.ringMat.emissive.setHex(0xd97706);
        cathodeTerminal.ringMat.emissiveIntensity = 1.1;
      } else {
        anodeTerminal.ringMat.color.setHex(0x64748b);
        anodeTerminal.ringMat.emissive.setHex(0x334155);
        anodeTerminal.ringMat.emissiveIntensity = 0.35;
        cathodeTerminal.ringMat.color.setHex(0x64748b);
        cathodeTerminal.ringMat.emissive.setHex(0x334155);
        cathodeTerminal.ringMat.emissiveIntensity = 0.35;
      }

      // 3. Space-charge Ions visibility inside depletion region
      for (let i = 0; i < acceptorIons.length; i++) {
        const exposed = acceptorIons[i].absX <= currentDepletionHalfW + 0.08;
        acceptorIons[i].mat.opacity = exposed ? 0.92 : 0.16;
        acceptorIons[i].mat.emissiveIntensity = exposed ? 0.75 : 0.12;
        acceptorIons[i].mesh.scale.setScalar(exposed ? 1.05 : 0.72);
      }
      for (let i = 0; i < donorIons.length; i++) {
        const exposed = donorIons[i].absX <= currentDepletionHalfW + 0.08;
        donorIons[i].mat.opacity = exposed ? 0.92 : 0.16;
        donorIons[i].mat.emissiveIntensity = exposed ? 0.75 : 0.12;
        donorIons[i].mesh.scale.setScalar(exposed ? 1.05 : 0.72);
      }

      // 4. Electric Field Vector Arrows across Depletion Zone
      const eScale = THREE.MathUtils.clamp(s.electricFieldStrengthNormalized * 2.1, 0.32, 2.35);
      eFieldMat.emissiveIntensity = 0.4 + s.electricFieldStrengthNormalized * 1.1;
      for (let i = 0; i < eArrows.length; i++) {
        eArrows[i].scale.set(eScale, 0.8 + s.electricFieldStrengthNormalized * 0.45, 0.8 + s.electricFieldStrengthNormalized * 0.45);
      }

      // 5. Animate Holes (h+) and Electrons (e-)
      const drift = s.carrierDriftFactor;
      const thermalAmp = playing ? 0.055 : 0;

      for (let i = 0; i < CARRIER_COUNT; i++) {
        const h = holes[i];
        const e = electrons[i];

        if (playing) {
          if (s.regime === 'forward') {
            // Holes drift +X (P -> N); Electrons drift -X (N -> P)
            const speed = (0.45 + drift * 2.8) * h.speedJitter;
            h.x += speed * dt;
            if (h.x > 3.72) h.x = -3.72;

            const eSpeed = (0.45 + drift * 2.8) * e.speedJitter;
            e.x -= eSpeed * dt;
            if (e.x < -3.72) e.x = 3.72;
          } else if (s.regime === 'reverse') {
            if (h.isMinority) {
              // Subtle minority carrier saturation current trickle across barrier
              h.x -= 0.42 * h.speedJitter * dt;
              if (h.x < -3.72) h.x = 3.72;
            } else {
              // Majority holes pulled back away from widened depletion region
              const minClear = -currentDepletionHalfW - 0.15;
              if (h.x > minClear) {
                h.x -= (1.5 + Math.abs(drift) * 2.2) * dt;
              } else {
                h.x += Math.sin(simClockTime * 2.4 + h.phase) * 0.008;
              }
              h.x = THREE.MathUtils.clamp(h.x, -3.7, minClear);
            }

            if (e.isMinority) {
              e.x += 0.42 * e.speedJitter * dt;
              if (e.x > 3.72) e.x = -3.72;
            } else {
              const maxClear = currentDepletionHalfW + 0.15;
              if (e.x < maxClear) {
                e.x += (1.5 + Math.abs(drift) * 2.2) * dt;
              } else {
                e.x += Math.cos(simClockTime * 2.4 + e.phase) * 0.008;
              }
              e.x = THREE.MathUtils.clamp(e.x, maxClear, 3.7);
            }
          } else {
            // Zero bias: thermal jitter inside respective neutral P and N regions
            const pLimit = -currentDepletionHalfW - 0.16;
            const nLimit = currentDepletionHalfW + 0.16;
            h.x += Math.sin(simClockTime * 2.8 + h.phase) * 0.012;
            h.x = THREE.MathUtils.clamp(h.x, -3.68, pLimit);
            e.x += Math.cos(simClockTime * 2.8 + e.phase) * 0.012;
            e.x = THREE.MathUtils.clamp(e.x, nLimit, 3.68);
          }
        }

        const hy = h.y + Math.sin(simClockTime * 3.1 + h.phase) * thermalAmp;
        const hz = h.z + Math.cos(simClockTime * 2.5 + h.phase) * thermalAmp;
        _pos.set(h.x, hy, hz);
        _quat.setFromEuler(
          // Gentle spin on hole torus
          new THREE.Euler(simClockTime * 0.6 + h.phase, simClockTime * 0.4, 0)
        );
        _mat4.compose(_pos, _quat, _scale);
        holeInstanced.setMatrixAt(i, _mat4);

        const ey = e.y + Math.cos(simClockTime * 3.4 + e.phase) * thermalAmp;
        const ez = e.z + Math.sin(simClockTime * 2.7 + e.phase) * thermalAmp;
        _pos.set(e.x, ey, ez);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        electronInstanced.setMatrixAt(i, _mat4);
      }

      holeInstanced.instanceMatrix.needsUpdate = true;
      electronInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      // 6. Update projected 3D HTML labels directly on DOM nodes
      if (showLabelsRef.current) {
        const w = host.clientWidth;
        const h = host.clientHeight;
        for (let i = 0; i < labelAnchors.length; i++) {
          const anchor = labelAnchors[i];
          const el = labelRefs.current[anchor.id];
          if (!el) continue;
          _projVec.copy(anchor.getPos(currentDepletionHalfW)).project(camera);
          if (_projVec.z > 1 || _projVec.z < -1) {
            el.style.opacity = '0';
          } else {
            const sx = ((_projVec.x + 1) / 2) * w;
            const sy = ((-_projVec.y + 1) / 2) * h;
            el.style.opacity = '1';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
          }
        }
      }

      if (isSoftwareGl) {
        afterDraw(() => {
          tick(performance.now());
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!host) return;
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(300, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      benchTex.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === host) {
        host.removeChild(canvasEl);
      }
    };
  }, []);

  const anodeSign = diodeState.regime === 'reverse' ? '−' : '+';
  const cathodeSign = diodeState.regime === 'reverse' ? '+' : '−';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[430px] sm:h-[470px] lg:h-[520px] rounded-xl overflow-hidden border border-slate-800/90 bg-[#060a16]"
    >
      {/* Dedicated isolated WebGL canvas host */}
      <div ref={canvasHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060a16] text-slate-300 p-6 text-center z-20">
          <p className="font-display text-lg font-semibold text-white">3D Viewport Paused</p>
          <p className="text-sm text-slate-400 mt-1">
            WebGL rendering context was interrupted. Reload or resize the window to restore the 3D diode model.
          </p>
        </div>
      )}

      {/* Projected 3D Semantic Labels Layer (No backdrop-blur over WebGL) */}
      {showLabels && !contextLost && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10 select-none">
          <div
            ref={(el) => {
              labelRefs.current['anode'] = el;
            }}
            className="absolute top-0 left-0 px-2 py-0.5 rounded bg-[#0b1122]/90 border border-orange-500/40 text-[11px] font-mono text-orange-300 whitespace-nowrap"
          >
            Anode ({anodeSign})
          </div>
          <div
            ref={(el) => {
              labelRefs.current['p_region'] = el;
            }}
            className="absolute top-0 left-0 px-2.5 py-0.5 rounded bg-[#0b1122]/90 border border-purple-500/45 text-[11px] font-medium text-purple-200 whitespace-nowrap"
          >
            P-Type (Holes h⁺)
          </div>
          <div
            ref={(el) => {
              labelRefs.current['junction'] = el;
            }}
            className="absolute top-0 left-0 px-2 py-0.5 rounded bg-[#0b1122]/90 border border-cyan-400/50 text-[11px] font-mono text-cyan-200 whitespace-nowrap"
          >
            PN Junction
          </div>
          <div
            ref={(el) => {
              labelRefs.current['depletion'] = el;
            }}
            className="absolute top-0 left-0 px-2.5 py-0.5 rounded bg-[#0b1122]/90 border border-amber-400/50 text-[11px] font-mono text-amber-200 whitespace-nowrap"
          >
            Depletion: {diodeState.depletionWidthUm.toFixed(2)} µm
          </div>
          <div
            ref={(el) => {
              labelRefs.current['efield'] = el;
            }}
            className="absolute top-0 left-0 px-2 py-0.5 rounded bg-[#0b1122]/90 border border-amber-500/40 text-[10px] font-mono text-amber-300 whitespace-nowrap"
          >
            E-Field (N → P)
          </div>
          <div
            ref={(el) => {
              labelRefs.current['n_region'] = el;
            }}
            className="absolute top-0 left-0 px-2.5 py-0.5 rounded bg-[#0b1122]/90 border border-blue-500/45 text-[11px] font-medium text-sky-200 whitespace-nowrap"
          >
            N-Type (Electrons e⁻)
          </div>
          <div
            ref={(el) => {
              labelRefs.current['cathode'] = el;
            }}
            className="absolute top-0 left-0 px-2 py-0.5 rounded bg-[#0b1122]/90 border border-cyan-500/40 text-[11px] font-mono text-cyan-300 whitespace-nowrap"
          >
            Cathode ({cathodeSign})
          </div>
        </div>
      )}

      {/* Top-Left Minimal Legend (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0a1020]/90 border border-slate-700/60 text-xs text-slate-300">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-orange-400" />
          Holes (h⁺)
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400" />
          Electrons (e⁻)
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-400/70" />
          Depletion / E⃗
        </span>
      </div>

      {/* Top-Right Compact Camera & Label Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-[#0a1020]/90 border border-slate-700/60 rounded-lg p-1">
        <button
          type="button"
          onClick={() => setPreset('iso')}
          className="px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/80 rounded transition-colors whitespace-nowrap"
          title="3D Isometric View"
        >
          3D Iso
        </button>
        <button
          type="button"
          onClick={() => setPreset('front')}
          className="px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/80 rounded transition-colors whitespace-nowrap"
          title="Front Cross-Section"
        >
          Front
        </button>
        <button
          type="button"
          onClick={() => setPreset('top')}
          className="px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-cyan-300 hover:bg-slate-800/80 rounded transition-colors whitespace-nowrap"
          title="Top View"
        >
          Top
        </button>
        <div className="w-px h-4 bg-slate-700/70 mx-0.5" />
        <button
          type="button"
          onClick={() => setInteractionMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
          className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            interactionMode === 'pan'
              ? 'bg-cyan-500/20 text-cyan-300'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
          }`}
          title="Toggle between Orbit (Rotate) and Pan (Move) on Left Drag"
        >
          {interactionMode === 'pan' ? <Hand className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
          <span>{interactionMode === 'pan' ? 'Move' : 'Rotate'}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            showLabels ? 'text-cyan-300 hover:bg-slate-800/80' : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
          }`}
          title="Toggle 3D Region Labels"
        >
          {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">Labels</span>
        </button>
        <button
          type="button"
          onClick={() => setPreset('iso')}
          className="p-1 text-slate-300 hover:text-white hover:bg-slate-800/80 rounded transition-colors"
          title="Reset Camera View"
          aria-label="Reset Camera View"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Mouse Controls Guide */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded bg-[#0a1020]/90 border border-slate-800 text-[11px] font-mono text-slate-400">
        {interactionMode === 'orbit' ? 'Left-Drag: Rotate' : 'Left-Drag: Move'} · Scroll: Zoom · Right-Drag: Move
      </div>
    </div>
  );
};
