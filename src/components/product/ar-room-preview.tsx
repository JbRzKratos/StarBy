'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { X, Camera, Sparkles, Box, Smartphone, AlertCircle, RotateCcw } from 'lucide-react';
import type { SplitLayoutStyle, SplitOrientation } from '@/lib/split-poster-pricing';

export interface ArPanel {
  width: string;
  height: string;
  bgPosition: string;
  bgSize: string;
  gradient: string;
  imageSrc?: string | null;
  gridCol?: number;
  gridRow?: number;
}

interface ArRoomPreviewProps {
  panels: ArPanel[];
  layoutStyle?: SplitLayoutStyle;
  orientation?: SplitOrientation;
  isOpen: boolean;
  onClose: () => void;
}

type PreviewMode = 'ar-guide' | 'room' | 'camera' | 'webxr';

const CSS_TO_M = 0.0017;
const GAP = 0.018;

/**
 * Keep /posters/... same-origin inside WebGL TextureLoader and USDZExporter so canvas pixels
 * are never tainted by cross-origin headers (Pages Functions serve /posters/* cleanly).
 */
function toSafeTextureUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  if (rawUrl.startsWith('blob:') || rawUrl.startsWith('data:') || rawUrl.startsWith('/')) {
    return rawUrl;
  }
  try {
    const u = new URL(rawUrl);
    if (u.pathname.startsWith('/posters/')) {
      return u.pathname + u.search;
    }
  } catch {
    // Ignore parse error
  }
  return rawUrl;
}

function parsePercentPair(val: string, fallbackA: number, fallbackB: number): [number, number] {
  const m = String(val || '').match(/([\d.]+)%\s+([\d.]+)%/);
  if (!m) return [fallbackA, fallbackB];
  return [Number.parseFloat(m[1] || String(fallbackA)), Number.parseFloat(m[2] || String(fallbackB))];
}

function applyPanelCropToTexture(tex: THREE.Texture, panel: ArPanel): void {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  const [sizeX, sizeY] = parsePercentPair(panel.bgSize, 100, 100);
  const [posX, posY] = parsePercentPair(panel.bgPosition, 50, 50);

  const rx = 1 / Math.max(1, sizeX / 100);
  const ry = 1 / Math.max(1, sizeY / 100);
  tex.repeat.set(rx, ry);
  tex.offset.x = (posX / 100) * (1 - rx);
  tex.offset.y = (1 - posY / 100) * (1 - ry);
  tex.needsUpdate = true;
}

function computePanelCoordinates(
  panels: ArPanel[],
  layoutStyle?: SplitLayoutStyle,
  orientation?: SplitOrientation,
): Array<{ panel: ArPanel; w: number; h: number; x: number; y: number }> {
  const isGrid = layoutStyle === 'grid' || panels.some((p) => p.gridCol !== undefined);
  let isVerticalStack = layoutStyle === 'classic' && orientation === 'horizontal';

  if (!layoutStyle && !isGrid && panels.length > 1) {
    const firstX = panels[0]?.bgPosition.split(' ')[0];
    isVerticalStack = panels.every((p) => p.bgPosition.split(' ')[0] === firstX);
  }

  if (isGrid && panels.length > 0) {
    const maxCol = Math.max(...panels.map((p) => p.gridCol ?? 0)) + 1;
    const maxRow = Math.max(...panels.map((p) => p.gridRow ?? 0)) + 1;
    const pW = (Number.parseFloat(panels[0]?.width) || 120) * CSS_TO_M;
    const pH = (Number.parseFloat(panels[0]?.height) || 120) * CSS_TO_M;
    const totalW = maxCol * pW + (maxCol - 1) * GAP;
    const totalH = maxRow * pH + (maxRow - 1) * GAP;

    return panels.map((panel) => {
      const col = panel.gridCol ?? 0;
      const row = panel.gridRow ?? 0;
      return {
        panel,
        w: pW,
        h: pH,
        x: -totalW / 2 + col * (pW + GAP) + pW / 2,
        y: totalH / 2 - row * (pH + GAP) - pH / 2,
      };
    });
  }

  if (isVerticalStack) {
    const totalH =
      panels.reduce((acc, p) => acc + (Number.parseFloat(p.height) || 90) * CSS_TO_M, 0) +
      Math.max(0, panels.length - 1) * GAP;
    let cursorY = totalH / 2;
    return panels.map((panel) => {
      const h = (Number.parseFloat(panel.height) || 90) * CSS_TO_M;
      const w = (Number.parseFloat(panel.width) || 60) * CSS_TO_M;
      const y = cursorY - h / 2;
      cursorY -= h + GAP;
      return { panel, w, h, x: 0, y };
    });
  }

  const totalW =
    panels.reduce((acc, p) => acc + (Number.parseFloat(p.width) || 60) * CSS_TO_M, 0) +
    Math.max(0, panels.length - 1) * GAP;
  let cursorX = -totalW / 2;
  return panels.map((panel) => {
    const w = (Number.parseFloat(panel.width) || 60) * CSS_TO_M;
    const h = (Number.parseFloat(panel.height) || 90) * CSS_TO_M;
    const x = cursorX + w / 2;
    cursorX += w + GAP;
    return { panel, w, h, x, y: 0 };
  });
}

/** Force WebXR hit-test hits on walls to stay aligned upright to world gravity (+Y). */
function getWallAlignedHitMatrix(hitMatrix: THREE.Matrix4): THREE.Matrix4 {
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  hitMatrix.decompose(position, quaternion, scale);

  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion).normalize();
  const faceVec = normal.clone();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3();

  if (Math.abs(normal.y) < 0.8) {
    const worldUp = new THREE.Vector3(0, 1, 0);
    rightVec.crossVectors(worldUp, faceVec).normalize();
    upVec.crossVectors(faceVec, rightVec).normalize();
  } else {
    const hitX = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion).normalize();
    rightVec.copy(hitX);
    upVec.crossVectors(faceVec, rightVec).normalize();
  }

  const aligned = new THREE.Matrix4();
  aligned.makeBasis(rightVec, upVec, faceVec);
  aligned.setPosition(position);
  return aligned;
}

export function ArRoomPreview({
  panels,
  layoutStyle,
  orientation,
  isOpen,
  onClose,
}: ArRoomPreviewProps) {
  const [mounted, setMounted] = React.useState(() => typeof document !== 'undefined');
  const [mode, setMode] = React.useState<PreviewMode>('room');
  const [wallTone, setWallTone] = React.useState<'concrete' | 'gallery' | 'charcoal'>('concrete');
  const [scalePct, setScalePct] = React.useState(85);
  const [cameraError, setCameraError] = React.useState<string | null>(null);
  const [xrSupported, setXrSupported] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);
  const [usdzLoading, setUsdzLoading] = React.useState(false);
  const [xrPlaced, setXrPlaced] = React.useState(false);
  const [xrSurfaceFound, setXrSurfaceFound] = React.useState(false);
  const [xrSurfaceTimeout, setXrSurfaceTimeout] = React.useState(false);
  const [dragOffset, setDragOffset] = React.useState({ x: 0, y: 0 });

  const roomMountRef = React.useRef<HTMLDivElement>(null);
  const roomAssemblyRef = React.useRef<THREE.Group | null>(null);
  const webxrMountRef = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const scaleRef = React.useRef(scalePct);
  scaleRef.current = scalePct;

  const dragStateRef = React.useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  const xrSessionRef = React.useRef<XRSession | null>(null);
  const xrResetRef = React.useRef<(() => void) | null>(null);
  const xrPlaceTapRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Detect WebXR / iOS Quick Look support and show pre-AR Guide automatically on AR devices
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const ios =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes('Mac') && 'ontouchend' in document);
    setIsIOS(ios);

    if (ios) {
      if (isOpen) setMode('ar-guide');
      return;
    }

    if (navigator?.xr?.isSessionSupported) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((ok) => {
          const supported = Boolean(ok);
          setXrSupported(supported);
          if (supported && isOpen) {
            setMode('ar-guide');
          }
        })
        .catch(() => setXrSupported(false));
    }
  }, [isOpen]);

  const stopWebXRSession = React.useCallback(async () => {
    const sess = xrSessionRef.current;
    if (sess) {
      xrSessionRef.current = null;
      await sess.end().catch(() => {});
    }
  }, []);

  const handleCloseModal = React.useCallback(() => {
    void stopWebXRSession();
    onClose();
  }, [stopWebXRSession, onClose]);

  // Hide chat bubble while AR/Room modal is open
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      Tawk_API?: { hideWidget?: () => void; showWidget?: () => void };
    };
    if (isOpen) {
      setDragOffset({ x: 0, y: 0 });
      setCameraError(null);
      document.body.classList.add('ar-active');
      try {
        win.Tawk_API?.hideWidget?.();
      } catch {
        // Ignore
      }
    } else {
      void stopWebXRSession();
      document.body.classList.remove('ar-active');
      try {
        win.Tawk_API?.showWidget?.();
      } catch {
        // Ignore
      }
    }
    return () => {
      document.body.classList.remove('ar-active');
      try {
        win.Tawk_API?.showWidget?.();
      } catch {
        // Ignore
      }
    };
  }, [isOpen, stopWebXRSession]);

  // ── Mode 1: Pure Three.js 3D Virtual Room ─────────────────────────────────
  React.useEffect(() => {
    if (!mounted || !isOpen || mode !== 'room' || !roomMountRef.current) return;
    const host = roomMountRef.current;
    const width = host.clientWidth || 800;
    const height = host.clientHeight || 540;

    const scene = new THREE.Scene();
    const wallColors = {
      concrete: 0x26282e,
      gallery: 0xdfdacf,
      charcoal: 0x111216,
    };
    scene.background = new THREE.Color(wallColors[wallTone]);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 20);
    camera.position.set(0, 0.12, 2.25);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 3;
    controls.maxPolarAngle = Math.PI / 1.75;
    controls.minAzimuthAngle = -Math.PI / 4;
    controls.maxAzimuthAngle = Math.PI / 4;
    controls.minDistance = 1.0;
    controls.maxDistance = 3.8;

    const ambient = new THREE.AmbientLight(0xffffff, wallTone === 'gallery' ? 1.15 : 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.3);
    keyLight.position.set(2.5, 3.2, 3.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd8e2ff, 0.45);
    fillLight.position.set(-2.5, 1.5, 2.0);
    scene.add(fillLight);

    const wallMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 5),
      new THREE.MeshStandardMaterial({
        color: wallColors[wallTone],
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    wallMesh.position.set(0, 0, -0.04);
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    const assembly = new THREE.Group();
    const s = scaleRef.current / 100;
    assembly.scale.set(s, s, 1);
    roomAssemblyRef.current = assembly;
    scene.add(assembly);

    const coords = computePanelCoordinates(panels, layoutStyle, orientation);
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');

    const safeUrl = toSafeTextureUrl(panels[0]?.imageSrc);
    const loadedTextures: THREE.Texture[] = [];
    const createdGeos: THREE.BufferGeometry[] = [];
    const createdMats: THREE.Material[] = [];

    const buildMeshes = (baseTex: THREE.Texture | null) => {
      coords.forEach(({ panel, w, h, x, y }) => {
        const geo = new THREE.BoxGeometry(w, h, 0.018);
        createdGeos.push(geo);

        let frontMat: THREE.MeshStandardMaterial;
        if (baseTex) {
          const cloned = baseTex.clone();
          applyPanelCropToTexture(cloned, panel);
          loadedTextures.push(cloned);
          frontMat = new THREE.MeshStandardMaterial({
            map: cloned,
            roughness: 0.55,
            metalness: 0.04,
          });
        } else {
          frontMat = new THREE.MeshStandardMaterial({
            color: 0x2a2d36,
            roughness: 0.6,
          });
        }
        const edgeMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.85 });
        createdMats.push(frontMat, edgeMat);

        const mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, edgeMat]);
        mesh.position.set(x, y, 0);
        mesh.castShadow = true;
        assembly.add(mesh);
      });
    };

    if (safeUrl) {
      texLoader.load(
        safeUrl,
        (tex) => {
          loadedTextures.push(tex);
          buildMeshes(tex);
        },
        undefined,
        () => buildMeshes(null),
      );
    } else {
      buildMeshes(null);
    }

    const handleResize = () => {
      if (!host) return;
      const w = host.clientWidth || 800;
      const h = host.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      roomAssemblyRef.current = null;
      loadedTextures.forEach((t) => t.dispose());
      createdGeos.forEach((g) => g.dispose());
      createdMats.forEach((m) => m.dispose());
      renderer.dispose();
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement);
    };
  }, [mounted, isOpen, mode, wallTone, panels, layoutStyle, orientation]);

  // Smoothly apply scale slider updates to 3D Room without tearing down the WebGL scene
  React.useEffect(() => {
    if (roomAssemblyRef.current) {
      const s = scalePct / 100;
      roomAssemblyRef.current.scale.set(s, s, 1);
    }
  }, [scalePct]);

  // ── Mode 2: Live Camera Stream ────────────────────────────────────────────
  React.useEffect(() => {
    if (!isOpen || mode !== 'camera') return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    setCameraError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera preview is not supported in this browser. Use 3D Virtual Room instead.');
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => {});
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setCameraError(
          err?.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access or switch to 3D Virtual Room.'
            : 'No camera detected on this device. Switch to 3D Virtual Room to inspect your panels.',
        );
      });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [isOpen, mode]);

  // Clear 6-second scanning timeout if surface not found
  React.useEffect(() => {
    if (mode !== 'webxr' || xrPlaced || xrSurfaceFound) {
      setXrSurfaceTimeout(false);
      return;
    }
    const timer = window.setTimeout(() => setXrSurfaceTimeout(true), 6000);
    return () => window.clearTimeout(timer);
  }, [mode, xrPlaced, xrSurfaceFound]);

  // ── Mode 3A: iOS AR Quick Look USDZ Export ────────────────────────────────
  const launchIOSQuickLook = async () => {
    setUsdzLoading(true);
    setCameraError(null);
    try {
      const scene = new THREE.Scene();
      const coords = computePanelCoordinates(panels, layoutStyle, orientation);
      const texLoader = new THREE.TextureLoader();
      texLoader.setCrossOrigin('anonymous');
      const safeUrl = toSafeTextureUrl(panels[0]?.imageSrc);
      const baseTex = safeUrl ? await texLoader.loadAsync(safeUrl).catch(() => null) : null;

      coords.forEach(({ panel, w, h, x, y }) => {
        let mat: THREE.MeshStandardMaterial;
        if (baseTex) {
          const cloned = baseTex.clone();
          applyPanelCropToTexture(cloned, panel);
          mat = new THREE.MeshStandardMaterial({ map: cloned, side: THREE.DoubleSide, roughness: 0.75 });
        } else {
          mat = new THREE.MeshStandardMaterial({ color: 0x333333, side: THREE.DoubleSide });
        }
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        mesh.position.set(x, y, 0);
        scene.add(mesh);
      });

      const exporter = new USDZExporter();
      const arrayBuffer = await (exporter as unknown as { parse: (s: THREE.Scene) => Promise<ArrayBuffer> }).parse(scene);
      const blob = new Blob([arrayBuffer], { type: 'model/vnd.usdz+zip' });
      const usdzUrl = URL.createObjectURL(blob);

      const anchor = document.createElement('a');
      anchor.rel = 'ar';
      anchor.href = usdzUrl;
      const img = document.createElement('img');
      anchor.appendChild(img);
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch (err) {
      console.error('[ArRoomPreview] iOS USDZ export error:', err);
      setCameraError('Could not launch AR Quick Look. Use Live Camera or 3D Room instead.');
      setMode('camera');
    } finally {
      setUsdzLoading(false);
    }
  };

  // ── Mode 3B: Android Chrome True WebXR Hit-Test AR ────────────────────────
  const launchWebXRSession = async () => {
    setCameraError(null);
    setXrPlaced(false);
    setXrSurfaceFound(false);
    setXrSurfaceTimeout(false);
    setMode('webxr');

    // Allow React to mount #xr-overlay and webxrMountRef cleanly
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    try {
      const overlayEl = document.getElementById('xr-overlay') || document.body;
      const session = await navigator.xr!.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: overlayEl },
      });
      xrSessionRef.current = session;

      const host = webxrMountRef.current || document.body;
      const canvas = document.createElement('canvas');
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      host.innerHTML = '';
      host.appendChild(canvas);

      const gl =
        (canvas.getContext('webgl2', { alpha: true, antialias: true, xrCompatible: true }) as WebGL2RenderingContext | null) ||
        (canvas.getContext('webgl', { alpha: true, antialias: true, xrCompatible: true }) as WebGLRenderingContext | null);

      const renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl || undefined,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x000000, 0);
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera();
      scene.add(new THREE.AmbientLight(0xffffff, 1.35));

      // Double-ring wall targeting reticle facing +Z (surface normal)
      const reticleGroup = new THREE.Group();
      reticleGroup.matrixAutoUpdate = false;
      reticleGroup.visible = false;
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.068, 36),
        new THREE.MeshBasicMaterial({ color: 0x3b5eff, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
      );
      const innerDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.012, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
      );
      reticleGroup.add(outerRing, innerDot);
      scene.add(reticleGroup);

      // Multi-panel artwork assembly placed flush onto detected wall (+Z outward normal)
      const anchorGroup = new THREE.Group();
      anchorGroup.matrixAutoUpdate = false;
      anchorGroup.visible = false;
      const scaleContainer = new THREE.Group();
      anchorGroup.add(scaleContainer);

      const coords = computePanelCoordinates(panels, layoutStyle, orientation);
      const texLoader = new THREE.TextureLoader();
      texLoader.setCrossOrigin('anonymous');
      const safeUrl = toSafeTextureUrl(panels[0]?.imageSrc);
      const loadedTextures: THREE.Texture[] = [];
      const createdGeos: THREE.BufferGeometry[] = [];
      const createdMats: THREE.Material[] = [];

      const baseTex = safeUrl ? await texLoader.loadAsync(safeUrl).catch(() => null) : null;
      if (baseTex) loadedTextures.push(baseTex);

      coords.forEach(({ panel, w, h, x, y }) => {
        const geo = new THREE.BoxGeometry(w, h, 0.012);
        createdGeos.push(geo);
        let frontMat: THREE.MeshBasicMaterial;
        if (baseTex) {
          const cloned = baseTex.clone();
          applyPanelCropToTexture(cloned, panel);
          loadedTextures.push(cloned);
          frontMat = new THREE.MeshBasicMaterial({ map: cloned });
        } else {
          frontMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
        }
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0x111216 });
        createdMats.push(frontMat, edgeMat);
        const m = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, edgeMat]);
        // Push panels 6mm forward so the back sits flush on the wall without z-fighting
        m.position.set(x, y, 0.008);
        scaleContainer.add(m);
      });
      scene.add(anchorGroup);

      let placed = false;
      const placeAtReticle = () => {
        if (!placed && reticleGroup.visible) {
          placed = true;
          anchorGroup.matrix.copy(reticleGroup.matrix);
          anchorGroup.visible = true;
          reticleGroup.visible = false;
          setXrPlaced(true);
        }
      };

      xrPlaceTapRef.current = placeAtReticle;
      xrResetRef.current = () => {
        placed = false;
        anchorGroup.visible = false;
        setXrPlaced(false);
        setXrSurfaceTimeout(false);
      };

      const refSpace = await session.requestReferenceSpace('local');
      const viewerSpace = await session.requestReferenceSpace('viewer');
      const hitTestSource = await session.requestHitTestSource?.({ space: viewerSpace });

      session.addEventListener('select', placeAtReticle);

      session.addEventListener('end', () => {
        try {
          hitTestSource?.cancel();
        } catch {
          // Ignore
        }
        renderer.setAnimationLoop(null);
        loadedTextures.forEach((t) => t.dispose());
        createdGeos.forEach((g) => g.dispose());
        createdMats.forEach((m) => m.dispose());
        renderer.dispose();
        host.innerHTML = '';
        xrSessionRef.current = null;
        xrResetRef.current = null;
        xrPlaceTapRef.current = null;
        setMode('ar-guide');
      });

      renderer.setAnimationLoop((_t, frame) => {
        const s = scaleRef.current / 100;
        scaleContainer.scale.set(s, s, 1);

        if (frame && hitTestSource && !placed) {
          const hits = frame.getHitTestResults(hitTestSource);
          if (hits.length > 0) {
            const pose = hits[0].getPose(refSpace);
            if (pose) {
              setXrSurfaceFound(true);
              setXrSurfaceTimeout(false);
              reticleGroup.visible = true;
              const rawMat = new THREE.Matrix4().fromArray(pose.transform.matrix);
              reticleGroup.matrix.copy(getWallAlignedHitMatrix(rawMat));
            }
          }
        }
        renderer.render(scene, camera);
      });
    } catch (err) {
      console.error('[ArRoomPreview] WebXR AR error:', err);
      setCameraError('True AR wall tracking requires Android Chrome with ARCore. Switched to Live Camera AR.');
      setMode('camera');
    }
  };

  if (!mounted || !isOpen) return null;

  const isGrid = layoutStyle === 'grid' || panels.some((p) => p.gridCol !== undefined);
  const cols = isGrid ? Math.max(...panels.map((p) => (p.gridCol ?? 0) + 1)) : panels.length;
  const isHorizontalStack = layoutStyle === 'classic' && orientation === 'horizontal';
  const isWebXR = mode === 'webxr';

  return createPortal(
    <div
      id="xr-overlay"
      className={`fixed inset-0 z-[99995] flex flex-col select-none ${
        isWebXR ? 'bg-transparent pointer-events-none' : 'bg-black/95'
      }`}
    >
      {/* Hidden/Background WebXR canvas host — transparent during immersive-ar */}
      <div
        ref={webxrMountRef}
        className={isWebXR ? 'fixed inset-0 pointer-events-none -z-10' : 'hidden'}
      />

      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 z-20 shrink-0 ${
          isWebXR
            ? 'bg-gradient-to-b from-black/75 to-transparent pointer-events-none'
            : 'border-b border-white/10 bg-[#0E0E10]'
        }`}
      >
        <div className="flex items-center gap-2 font-mono text-xs text-white">
          <Sparkles className="w-4 h-4 text-[#3B5EFF]" />
          <span className="uppercase tracking-widest font-bold">
            {isWebXR
              ? xrPlaced
                ? 'Anchored On Wall'
                : 'Surface Detection Active'
              : 'AR & Room Wall Preview'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {!isWebXR && (
            <>
              <button
                type="button"
                onClick={() => setMode('ar-guide')}
                className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                  mode === 'ar-guide'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-bold'
                    : 'border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{usdzLoading ? 'Preparing AR...' : 'True AR Wall Place'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('room')}
                className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                  mode === 'room'
                    ? 'border-[#3B5EFF] bg-[#3B5EFF]/20 text-white font-bold'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Room</span>
              </button>

              <button
                type="button"
                onClick={() => setMode(mode === 'camera' ? 'room' : 'camera')}
                className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                  mode === 'camera'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 font-bold'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Live Camera</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleCloseModal}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white ml-1"
            aria-label="Close room preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div
        className={`relative flex-1 overflow-hidden flex items-center justify-center ${
          isWebXR ? 'bg-transparent pointer-events-none' : 'bg-[#15161A]'
        }`}
      >
        {/* Mode 0: Pre-AR Instructions & Launch Screen (matching main build guide) */}
        {mode === 'ar-guide' && (
          <div className="w-full h-full flex items-center justify-center px-5 py-8 bg-gradient-to-b from-[#17181E] via-[#121317] to-[#0B0C0E] overflow-y-auto">
            <div className="flex flex-col items-center gap-6 max-w-md w-full">
              <div className="bg-[#121215] text-white px-6 py-6 rounded-2xl border border-white/15 w-full text-left shadow-2xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#3B5EFF] font-bold text-center mb-1">
                  AR Wall Placement
                </p>
                <h3 className="text-xl font-bold text-white mb-5 text-center uppercase tracking-wider">
                  How It Works
                </h3>
                <div className="space-y-3.5 font-mono text-xs sm:text-sm text-white/85">
                  <p className="flex items-start gap-2.5">
                    <span className="text-[#3B5EFF] font-bold">1.</span>
                    <span>
                      Point camera at a <strong className="text-white">well-lit wall</strong>.
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="text-[#3B5EFF] font-bold">2.</span>
                    <span>
                      Slowly move your phone <strong className="text-white">side-to-side</strong> to scan the wall surface.
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="text-[#3B5EFF] font-bold">3.</span>
                    <span>
                      When the <strong className="text-[#3B5EFF]">blue targeting ring</strong> snaps onto the wall, <strong className="text-white">TAP SCREEN</strong> to stick it!
                    </span>
                  </p>
                </div>
              </div>

              {(isIOS || xrSupported) ? (
                <button
                  type="button"
                  disabled={usdzLoading}
                  onClick={isIOS ? launchIOSQuickLook : launchWebXRSession}
                  className="px-8 py-4 w-full rounded-full bg-[#3B5EFF] hover:bg-[#2E4BE0] text-white font-mono text-xs sm:text-sm font-bold uppercase tracking-wider shadow-[0_0_40px_rgba(59,94,255,0.45)] transition-transform active:scale-95 cursor-pointer"
                >
                  {usdzLoading ? 'Preparing AR Model...' : 'Launch True AR →'}
                </button>
              ) : (
                <div className="w-full space-y-3 text-center">
                  <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-400/30 font-mono text-[11px] text-amber-200 leading-relaxed">
                    True wall-surface WebXR tracking runs on Android Chrome (ARCore) and iPhone Safari (Quick Look). On this device, preview with Live Camera or our Interactive 3D Room:
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMode('camera')}
                      className="px-4 py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono text-xs font-bold uppercase tracking-wider hover:bg-emerald-500/30 cursor-pointer"
                    >
                      Live Camera AR
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('room')}
                      className="px-4 py-3 rounded-xl bg-[#3B5EFF] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#2E4BE0] cursor-pointer"
                    >
                      3D Virtual Room
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mode 1: Three.js 3D Room */}
        {mode === 'room' && (
          <>
            <div ref={roomMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-black/60 border border-white/10 font-mono text-[10px] text-white/75 uppercase tracking-widest">
              Drag to orbit 3D Room · Scroll or pinch to zoom
            </div>
          </>
        )}

        {/* Mode 2: Live Camera + Draggable Wall Panels */}
        {mode === 'camera' && (
          <div
            className="relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#2E3036] via-[#23252A] to-[#17181C]"
            onPointerMove={(e) => {
              if (!dragStateRef.current.active) return;
              setDragOffset({
                x: dragStateRef.current.ox + (e.clientX - dragStateRef.current.sx),
                y: dragStateRef.current.oy + (e.clientY - dragStateRef.current.sy),
              });
            }}
            onPointerUp={() => {
              dragStateRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragStateRef.current.active = false;
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />

            {cameraError && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-md w-[90%] px-4 py-3 rounded-xl bg-amber-950/90 border border-amber-400/40 text-amber-200 font-mono text-xs flex items-start gap-2.5 shadow-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{cameraError}</span>
              </div>
            )}

            <div
              onPointerDown={(e) => {
                dragStateRef.current = {
                  active: true,
                  sx: e.clientX,
                  sy: e.clientY,
                  ox: dragOffset.x,
                  oy: dragOffset.y,
                };
              }}
              className="relative z-10 cursor-move touch-none transition-transform duration-75"
              style={{
                transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(${scalePct / 100})`,
                display: isGrid ? 'grid' : 'flex',
                flexDirection: isHorizontalStack ? 'column' : 'row',
                alignItems: 'center',
                gridTemplateColumns: isGrid ? `repeat(${cols}, auto)` : undefined,
                gap: '10px',
              }}
            >
              {panels.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    width: p.width,
                    height: p.height,
                    backgroundImage: p.imageSrc ? `url(${toSafeTextureUrl(p.imageSrc)})` : p.gradient,
                    backgroundPosition: p.bgPosition,
                    backgroundSize: p.bgSize,
                    backgroundRepeat: 'no-repeat',
                  }}
                  className="rounded-sm border border-black/30 shadow-[0_20px_50px_rgba(0,0,0,0.7)]"
                />
              ))}
            </div>

            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-black/60 border border-white/10 font-mono text-[10px] text-white/80 uppercase tracking-widest">
              Drag panels onto wall · Adjust scale below
            </div>
          </div>
        )}

        {/* Mode 3B: WebXR Hit-Test HUD (transparent overlay; taps pass through to AR session!) */}
        {isWebXR && (
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-10 px-5 pointer-events-none">
            {!xrPlaced ? (
              xrSurfaceTimeout ? (
                <div className="bg-red-950/85 border border-red-400/50 rounded-2xl px-5 py-4 text-center max-w-sm shadow-2xl">
                  <p className="font-mono text-xs text-red-200 font-bold mb-1 uppercase tracking-wider">
                    Surface not found
                  </p>
                  <p className="font-mono text-[11px] text-white/80">
                    Point at a flat, well-lit wall and slowly sweep your phone side-to-side.
                  </p>
                </div>
              ) : xrSurfaceFound ? (
                <button
                  type="button"
                  onClick={() => xrPlaceTapRef.current?.()}
                  className="pointer-events-auto px-7 py-3.5 rounded-full bg-[#3B5EFF] border border-blue-300/50 text-white font-mono text-xs font-bold uppercase tracking-wider shadow-[0_0_30px_rgba(59,94,255,0.6)] animate-pulse"
                >
                  Tap Screen or Here to Stick on Wall
                </button>
              ) : (
                <div className="flex flex-col items-center gap-2.5 bg-black/70 px-5 py-3.5 rounded-2xl border border-white/15 backdrop-blur-sm">
                  <div className="w-5 h-5 border-2 border-[#3B5EFF] border-t-transparent rounded-full animate-spin" />
                  <p className="font-mono text-[11px] text-white/90 uppercase tracking-wider text-center">
                    Slowly pan phone across a lit wall...
                  </p>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center gap-3 w-full max-w-xs pointer-events-auto">
                <p className="bg-black/80 text-white px-5 py-2.5 rounded-full border border-white/15 font-mono text-xs font-bold shadow-xl pointer-events-none">
                  Walk around to view the poster!
                </p>
                <div className="w-full px-4 py-2.5 rounded-xl bg-black/80 border border-white/15 flex items-center gap-3 font-mono text-[11px] text-white">
                  <span>Size: {scalePct}%</span>
                  <input
                    type="range"
                    min={35}
                    max={140}
                    value={scalePct}
                    onChange={(e) => setScalePct(Number(e.target.value))}
                    className="flex-1"
                    aria-label="AR poster scale"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => xrResetRef.current?.()}
                  className="px-7 py-3 rounded-full bg-[#3B5EFF] text-white font-mono text-xs font-bold uppercase tracking-wider shadow-[0_0_30px_rgba(59,94,255,0.5)] border border-blue-400/50 inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reposition Poster</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls (hidden during active WebXR session so wall & camera stay fullscreen) */}
      {!isWebXR && (
        <div
          role="region"
          aria-label="Room preview controls"
          className="px-4 sm:px-6 py-3.5 pb-[calc(0.9rem+env(safe-area-inset-bottom,0px))] bg-[#0E0E10] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20"
        >
          {mode === 'room' ? (
            <div className="flex items-center gap-2">
              {(['concrete', 'gallery', 'charcoal'] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setWallTone(tone)}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    wallTone === tone
                      ? 'border-[#3B5EFF] bg-[#3B5EFF]/20 text-white font-bold'
                      : 'border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  {tone} Wall
                </button>
              ))}
            </div>
          ) : (
            <div className="font-mono text-[10px] text-white/60 uppercase tracking-wider">
              {mode === 'ar-guide' ? 'Wall Placement Guide' : 'Live Wall Placement Active'}
            </div>
          )}

          <div className="flex items-center gap-3 font-mono text-xs text-white/80">
            <span>Scale: {scalePct}%</span>
            <input
              type="range"
              min={35}
              max={125}
              value={scalePct}
              onChange={(e) => setScalePct(Number(e.target.value))}
              aria-label="Room poster scale"
            />
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
