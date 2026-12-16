import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createContactShadowTexture,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

export type FriendshipVaultStage =
  | 'idle'
  | 'charge'
  | 'burst'
  | 'celebrate'
  | 'ready';

interface FriendshipVaultSceneProps {
  theme: ThemePalette;
  stage: FriendshipVaultStage;
  onVaultClick: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createStarShape(outerR = 0.72, innerR = 0.32, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildRoyalCrown(
  goldMat: THREE.Material,
  jewelMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const crown = new THREE.Group();

  const rimGeo = new THREE.CylinderGeometry(0.46, 0.4, 0.14, 24);
  const spikeGeo = new THREE.ConeGeometry(0.11, 0.34, 4);
  const orbGeo = new THREE.SphereGeometry(0.055, 12, 12);
  disposables.push(rimGeo, spikeGeo, orbGeo);

  const rim = new THREE.Mesh(rimGeo, goldMat);
  crown.add(rim);

  const spikes = 5;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const sp = new THREE.Mesh(spikeGeo, goldMat);
    sp.position.set(Math.cos(a) * 0.38, 0.22, Math.sin(a) * 0.38);
    sp.rotation.z = -Math.cos(a) * 0.16;
    sp.rotation.x = Math.sin(a) * 0.16;
    crown.add(sp);

    const jewel = new THREE.Mesh(orbGeo, jewelMat);
    jewel.position.set(Math.cos(a) * 0.41, 0.39, Math.sin(a) * 0.41);
    crown.add(jewel);
  }

  return crown;
}

function buildBrotherhoodFist(
  goldMat: THREE.Material,
  cuffMat: THREE.Material,
  neonMat: THREE.Material,
  side: 'left' | 'right',
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const fist = new THREE.Group();
  const dir = side === 'left' ? 1 : -1;

  const cuffGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.34, 12);
  const neonBandGeo = new THREE.TorusGeometry(0.24, 0.028, 10, 28);
  const palmGeo = new THREE.BoxGeometry(0.44, 0.44, 0.42);
  const knuckleGeo = new THREE.BoxGeometry(0.12, 0.1, 0.11);
  const thumbGeo = new THREE.BoxGeometry(0.26, 0.14, 0.14);
  disposables.push(cuffGeo, neonBandGeo, palmGeo, knuckleGeo, thumbGeo);

  const cuff = new THREE.Mesh(cuffGeo, cuffMat);
  cuff.rotation.z = Math.PI / 2;
  cuff.position.x = -dir * 0.38;
  fist.add(cuff);

  const neonBand = new THREE.Mesh(neonBandGeo, neonMat);
  neonBand.rotation.y = Math.PI / 2;
  neonBand.position.x = -dir * 0.24;
  fist.add(neonBand);

  const palm = new THREE.Mesh(palmGeo, goldMat);
  palm.position.x = dir * 0.02;
  fist.add(palm);

  // 4 sculpted impact knuckles facing inward
  const zOffsets = [-0.145, -0.048, 0.048, 0.145];
  for (const zOff of zOffsets) {
    const kn = new THREE.Mesh(knuckleGeo, goldMat);
    kn.position.set(dir * 0.25, 0.06, zOff);
    fist.add(kn);
  }

  // Thumb locked neatly across top edge
  const thumb = new THREE.Mesh(thumbGeo, goldMat);
  thumb.position.set(dir * 0.08, 0.24, side === 'left' ? 0.14 : -0.14);
  thumb.rotation.z = -dir * 0.18;
  fist.add(thumb);

  return fist;
}

function createMiniVinylTexture(accentHex: string, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f1320';
  ctx.fillRect(0, 0, 256, 256);

  // Concentric vinyl grooves
  for (let r = 46; r < 124; r += 3) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Record label
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 44);
  grad.addColorStop(0, '#f7d08a');
  grad.addColorStop(0.6, accentHex);
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 44, 0, Math.PI * 2);
  ctx.fill();

  // Spindle hole
  ctx.fillStyle = '#0f1320';
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function FriendshipVaultScene({
  theme,
  stage,
  onVaultClick,
}: FriendshipVaultSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<FriendshipVaultStage>(stage);
  stageRef.current = stage;

  const themeRef = useRef<ThemePalette>(theme);
  themeRef.current = theme;

  const onClickRef = useRef(onVaultClick);
  onClickRef.current = onVaultClick;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();
    const { renderer, scene, camera, envTex } = setupStudioRenderer(
      container,
      isSoftwareGl,
      themeRef.current.fogHex
    );

    camera.position.set(0, 1.45, 6.9);
    camera.lookAt(0, 0.35, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();
    const auraTex = createSoftGlowTexture(
      'rgba(224, 242, 254, 0.95)',
      'rgba(56, 189, 248, 0.35)'
    );
    const miniVinylTex = createMiniVinylTexture(themeRef.current.heartHex, maxAniso);

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      shadowTex,
      auraTex,
      miniVinylTex,
    ];

    // Contact grounding shadow
    const shadowGeo = new THREE.PlaneGeometry(5.6, 3.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.35, 0);
    shadowMesh.renderOrder = 1;
    scene.add(shadowMesh);
    disposables.push(shadowGeo, shadowMat);

    // Master vault assembly
    const vaultGroup = new THREE.Group();
    vaultGroup.position.set(0, -0.1, 0);
    scene.add(vaultGroup);

    // Materials
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#13192b'),
      roughness: 0.28,
      metalness: 0.65,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f7d08a'),
      roughness: 0.18,
      metalness: 0.9,
      clearcoat: 0.65,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissiveIntensity: 0.38,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      iridescence: 0.65,
      iridescenceIOR: 1.4,
      transparent: true,
      opacity: 0.84,
    });
    const trophyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fde047'),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.82,
      clearcoat: 0.9,
    });
    const neonRimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.2,
    });
    const vinylTopMat = new THREE.MeshPhysicalMaterial({
      map: miniVinylTex,
      roughness: 0.25,
      metalness: 0.35,
      clearcoat: 0.9,
    });
    disposables.push(obsidianMat, goldMat, crystalMat, trophyMat, neonRimMat, vinylTopMat);

    // 1. Turntable Pedestal Base
    const basePlinthGeo = new THREE.CylinderGeometry(1.75, 1.98, 0.34, 48);
    const stepPlinthGeo = new THREE.CylinderGeometry(1.36, 1.5, 0.22, 48);
    const neonRimGeo = new THREE.TorusGeometry(1.56, 0.036, 14, 72);
    disposables.push(basePlinthGeo, stepPlinthGeo, neonRimGeo);

    const basePlinth = new THREE.Mesh(basePlinthGeo, obsidianMat);
    basePlinth.position.y = -1.08;
    basePlinth.receiveShadow = !isSoftwareGl;
    basePlinth.castShadow = !isSoftwareGl;

    const stepPlinth = new THREE.Mesh(stepPlinthGeo, obsidianMat);
    stepPlinth.position.y = -0.82;
    stepPlinth.castShadow = !isSoftwareGl;

    const neonRim = new THREE.Mesh(neonRimGeo, neonRimMat);
    neonRim.rotation.x = Math.PI / 2;
    neonRim.position.y = -0.9;
    vaultGroup.add(basePlinth, stepPlinth, neonRim);

    // 2. Central Hexagonal Crystal Capsule Core
    const capsuleGeo = new THREE.CylinderGeometry(0.86, 0.86, 1.48, 6);
    const eqBandGeo = new THREE.TorusGeometry(0.95, 0.042, 16, 48);
    const capDomeGeo = new THREE.CylinderGeometry(0.55, 0.88, 0.24, 6);
    disposables.push(capsuleGeo, eqBandGeo, capDomeGeo);

    const capsuleGroup = new THREE.Group();
    capsuleGroup.position.y = 0.08;
    vaultGroup.add(capsuleGroup);

    const capsuleMesh = new THREE.Mesh(capsuleGeo, crystalMat);
    capsuleMesh.castShadow = !isSoftwareGl;
    capsuleGroup.add(capsuleMesh);

    const eqBand = new THREE.Mesh(eqBandGeo, goldMat);
    eqBand.rotation.x = Math.PI / 2;
    capsuleGroup.add(eqBand);

    const botCap = new THREE.Mesh(capDomeGeo, obsidianMat);
    botCap.position.y = -0.82;
    botCap.rotation.x = Math.PI;
    capsuleGroup.add(botCap);

    // 3. 4 Hinged Golden Petal Shields surrounding the vault
    const petalPivots: THREE.Group[] = [];
    const petalGeo = new THREE.BoxGeometry(0.62, 1.38, 0.09);
    const petalTrimGeo = new THREE.BoxGeometry(0.46, 1.18, 0.11);
    disposables.push(petalGeo, petalTrimGeo);

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const radialWrap = new THREE.Group();
      radialWrap.rotation.y = angle;
      capsuleGroup.add(radialWrap);

      const hinge = new THREE.Group();
      hinge.position.set(0, -0.68, 0.94);
      radialWrap.add(hinge);

      const petal = new THREE.Mesh(petalGeo, obsidianMat);
      petal.position.y = 0.69;
      petal.castShadow = !isSoftwareGl;
      const petalTrim = new THREE.Mesh(petalTrimGeo, goldMat);
      petalTrim.position.y = 0.69;
      hinge.add(petal, petalTrim);

      petalPivots.push(hinge);
    }

    // 4. Twin 3D Brotherhood Fist-Bump Gauntlets + Rising Royal Crown & Trophy Star On Top
    const fistsRoot = new THREE.Group();
    fistsRoot.position.set(0, 0.18, 0.08);
    vaultGroup.add(fistsRoot);

    const leftFist = buildBrotherhoodFist(
      goldMat,
      obsidianMat,
      neonRimMat,
      'left',
      disposables
    );
    leftFist.position.set(-1.18, 0, 0);

    const rightFist = buildBrotherhoodFist(
      goldMat,
      obsidianMat,
      neonRimMat,
      'right',
      disposables
    );
    rightFist.position.set(1.18, 0, 0);
    fistsRoot.add(leftFist, rightFist);

    // Expanding shockwave halo on fist-bump collision
    const shockwaveGeo = new THREE.TorusGeometry(0.65, 0.045, 14, 64);
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fde047'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(shockwaveGeo, shockwaveMat);
    const shockwaveRing = new THREE.Mesh(shockwaveGeo, shockwaveMat);
    shockwaveRing.rotation.x = Math.PI / 2;
    shockwaveRing.position.set(0, 0.2, 0.08);
    vaultGroup.add(shockwaveRing);

    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 0.1, 0);
    vaultGroup.add(trophyGroup);

    const trophyStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.46, 0.2, 5), {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.06,
      bevelThickness: 0.06,
    });
    trophyStarGeo.center();
    const trophyCollarGeo = new THREE.CylinderGeometry(0.2, 0.28, 0.18, 24);
    const trophyHaloGeo = new THREE.TorusGeometry(0.86, 0.022, 12, 64);
    disposables.push(trophyStarGeo, trophyCollarGeo, trophyHaloGeo);

    const crownMesh = buildRoyalCrown(goldMat, neonRimMat, disposables);
    crownMesh.position.y = 0.22;

    const trophyStarMesh = new THREE.Mesh(trophyStarGeo, trophyMat);
    trophyStarMesh.position.y = 0.72;
    trophyStarMesh.castShadow = !isSoftwareGl;

    const trophyCollar = new THREE.Mesh(trophyCollarGeo, goldMat);
    trophyCollar.position.y = -0.04;

    const trophyHalo = new THREE.Mesh(trophyHaloGeo, neonRimMat);
    trophyHalo.position.y = 0.38;
    trophyHalo.rotation.x = Math.PI * 0.2;
    trophyGroup.add(crownMesh, trophyStarMesh, trophyCollar, trophyHalo);

    // 5. Rising Holographic Light Beam
    const beamGeo = new THREE.CylinderGeometry(0.75, 1.12, 3.6, 32, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(beamGeo, beamMat);
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 1.05;
    vaultGroup.add(beamMesh);

    // 6. 3 Orbiting Friendship Charms (Mini Vinyl Disc, Star Charm, Faceted Diamond)
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 0.25;
    vaultGroup.add(orbitGroup);

    const orbitRingGeo = new THREE.TorusGeometry(1.88, 0.014, 10, 96);
    const miniVinylGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 32);
    const miniStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.26, 0.11, 5), {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    miniStarGeo.center();
    const diamondGeo = new THREE.OctahedronGeometry(0.24, 0);
    disposables.push(orbitRingGeo, miniVinylGeo, miniStarGeo, diamondGeo);

    const orbitRing = new THREE.Mesh(orbitRingGeo, goldMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitGroup.add(orbitRing);

    const charmVinyl = new THREE.Mesh(miniVinylGeo, vinylTopMat);
    charmVinyl.position.set(1.88, 0.22, 0);
    charmVinyl.rotation.x = Math.PI * 0.38;

    const charmStar = new THREE.Mesh(miniStarGeo, trophyMat);
    charmStar.position.set(-1.35, -0.05, 1.32);

    const charmDiamond = new THREE.Mesh(diamondGeo, crystalMat);
    charmDiamond.position.set(-1.1, 0.28, -1.52);

    orbitGroup.add(charmVinyl, charmStar, charmDiamond);

    // 7. 90-Particle 3D Firework & Confetti Shell InstancedMesh
    const fireworkCount = 90;
    const fwGeo = new THREE.OctahedronGeometry(0.068, 0);
    const fwMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.2,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.95,
    });
    disposables.push(fwGeo, fwMat);

    const fwInstanced = new THREE.InstancedMesh(fwGeo, fwMat, fireworkCount);
    fwInstanced.frustumCulled = false;

    const palette = themeRef.current.particleColors;
    const sparks = Array.from({ length: fireworkCount }, (_, i) => {
      _color.set(palette[i % palette.length]);
      fwInstanced.setColorAt(i, _color);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 1.6 + Math.random() * 2.4;
      return {
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.abs(Math.cos(phi)) * speed * 1.15 + 1.35,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        angle: (i / fireworkCount) * Math.PI * 2,
        orbitR: 1.55 + Math.random() * 0.95,
        orbitY: -0.4 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.85,
      };
    });
    if (fwInstanced.instanceColor) fwInstanced.instanceColor.needsUpdate = true;
    scene.add(fwInstanced);

    // Point light inside vault
    const vaultLight = new THREE.PointLight(
      new THREE.Color(themeRef.current.heartHex),
      2.4,
      10,
      1.6
    );
    vaultLight.position.set(0, 0.5, 1.3);
    scene.add(vaultLight);

    // Glow backdrop sprite
    const glowSpriteMat = new THREE.SpriteMaterial({
      map: auraTex,
      color: new THREE.Color(themeRef.current.heartHex),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(glowSpriteMat);
    const glowSprite = new THREE.Sprite(glowSpriteMat);
    glowSprite.position.set(0, 0.4, -1.6);
    glowSprite.scale.set(6.2, 6.2, 1);
    scene.add(glowSprite);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const updateHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([vaultGroup], true);
      return hits.length > 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
      setHovered(updateHit(e.clientX, e.clientY));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (updateHit(e.clientX, e.clientY)) {
        onClickRef.current();
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = w < 640 ? 8.3 : 6.9;
      renderer.setSize(w, h);
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let burstAge = 0;
    let wasBursting = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const s = stageRef.current;

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, dt);

      const isOpened = s === 'burst' || s === 'celebrate' || s === 'ready';
      const isCharging = s === 'charge';

      if (isOpened && !wasBursting) {
        burstAge = 0;
        wasBursting = true;
      } else if (!isOpened) {
        wasBursting = false;
      }
      if (isOpened) {
        burstAge += dt;
      }

      if (!prefersReduced) {
        // Gentle idle hover & charge shake
        const shake = isCharging ? Math.sin(t * 36) * 0.045 : 0;
        vaultGroup.position.y = -0.1 + Math.sin(t * 1.35) * 0.08;
        vaultGroup.rotation.y =
          (isCharging ? t * 1.45 : isOpened ? t * 0.42 : Math.sin(t * 0.45) * 0.25) +
          pointerSmooth.x * 0.35 +
          shake;
        vaultGroup.rotation.x = pointerSmooth.y * 0.14;

        // Articulated petals hinge outward when unlocked or charging
        const targetPetalAngle = isOpened ? Math.PI * 0.45 : isCharging ? 0.22 : 0.0;
        for (const p of petalPivots) {
          p.rotation.x = THREE.MathUtils.damp(p.rotation.x, targetPetalAngle, 5.5, dt);
        }

        // Capsule opens slightly then reveals the Fist-Bump + Crown inside
        const targetCapsuleScale = isOpened ? 0.42 : isCharging ? 1.08 : 1.0;
        const cScale = THREE.MathUtils.damp(capsuleGroup.scale.x, targetCapsuleScale, 5.5, dt);
        capsuleGroup.scale.setScalar(cScale);
        crystalMat.emissiveIntensity = isCharging ? 0.95 : isOpened ? 0.72 : 0.38;

        // Brotherhood Fist-Bump Choreography
        const targetFistX = isCharging ? 1.62 : isOpened ? 0.27 : 1.16;
        const targetFistY = isOpened ? 0.14 : Math.sin(t * 2.2) * 0.06;
        const targetFistTilt = isCharging ? 0.22 : isOpened ? 0.0 : 0.08;

        leftFist.position.x = THREE.MathUtils.damp(leftFist.position.x, -targetFistX, 11, dt);
        rightFist.position.x = THREE.MathUtils.damp(rightFist.position.x, targetFistX, 11, dt);
        leftFist.position.y = THREE.MathUtils.damp(leftFist.position.y, targetFistY, 8, dt);
        rightFist.position.y = THREE.MathUtils.damp(rightFist.position.y, targetFistY, 8, dt);
        leftFist.rotation.z = THREE.MathUtils.damp(leftFist.rotation.z, targetFistTilt, 9, dt);
        rightFist.rotation.z = THREE.MathUtils.damp(rightFist.rotation.z, -targetFistTilt, 9, dt);

        // Impact Shockwave Ring
        if (isOpened && burstAge < 1.35) {
          const prog = burstAge / 1.35;
          shockwaveRing.scale.setScalar(0.6 + prog * 4.4);
          shockwaveMat.opacity = Math.max(0, (1 - prog) * 0.92);
        } else {
          shockwaveMat.opacity = 0;
        }

        // Rising Royal Crown & Champion Star Trophy "ON TOP"
        const targetTrophyY = isOpened ? 1.15 + Math.sin(t * 2.1) * 0.09 : 0.12;
        const targetTrophyScale = isOpened ? 1.24 : 0.55;
        trophyGroup.position.y = THREE.MathUtils.damp(trophyGroup.position.y, targetTrophyY, 4.5, dt);
        const ts = THREE.MathUtils.damp(trophyGroup.scale.x, targetTrophyScale, 4.5, dt);
        trophyGroup.scale.setScalar(ts);
        crownMesh.rotation.y += dt * (isOpened ? 0.9 : 0.4);
        trophyStarMesh.rotation.y += dt * (isOpened ? 1.75 : 0.6);
        trophyHalo.rotation.z -= dt * 0.85;

        // Holographic beam
        const targetBeamOpacity = isOpened ? 0.28 + Math.sin(t * 3.5) * 0.06 : isCharging ? 0.14 : 0.0;
        beamMat.opacity = THREE.MathUtils.damp(beamMat.opacity, targetBeamOpacity, 5, dt);

        // Orbiting friendship charms
        orbitGroup.rotation.y += dt * (isCharging ? 1.9 : isOpened ? 0.95 : 0.45);
        charmVinyl.rotation.y += dt * 2.4;
        charmStar.rotation.y -= dt * 1.4;
        charmDiamond.rotation.y += dt * 1.7;

        vaultLight.intensity = isOpened ? 3.8 : isCharging ? 3.3 : 2.2 + Math.sin(t * 2.2) * 0.45;
        glowSprite.scale.setScalar(isOpened ? 7.6 + Math.sin(t * 2.4) * 0.5 : 5.8);
      }

      // 3D Firework & Celebration Particles
      for (let i = 0; i < fireworkCount; i++) {
        const sp = sparks[i];
        if (isOpened && !prefersReduced) {
          // Looping cyclical firework shells + confetti drift
          const cycle = (burstAge + (i % 3) * 0.42) % 3.2;
          const x = sp.vx * cycle;
          const y = 0.65 + sp.vy * cycle - 0.5 * 2.1 * cycle * cycle;
          const z = sp.vz * cycle;
          const fade = Math.max(0.05, 1 - cycle / 3.2);
          _dummy.position.set(x, y, z);
          _dummy.rotation.set(t * 2.4 + sp.phase, t * 1.9, sp.phase);
          _dummy.scale.setScalar(sp.scale * (0.4 + fade * 1.15));
        } else {
          const ang = sp.angle + (prefersReduced ? 0 : t * (isCharging ? 1.1 : 0.25));
          const rad = isCharging ? sp.orbitR * 0.72 : sp.orbitR;
          const y = sp.orbitY + (prefersReduced ? 0 : Math.sin(t * 1.4 + sp.phase) * 0.18);
          _dummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
          _dummy.rotation.set(t * 0.8 + sp.phase, t * 0.6, sp.phase);
          _dummy.scale.setScalar(sp.scale * (0.55 + 0.25 * Math.sin(t * 2.4 + sp.phase)));
        }
        _dummy.updateMatrix();
        fwInstanced.setMatrixAt(i, _dummy.matrix);
      }
      fwInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center text-white/75 text-sm">
        Friendship Vault celebration is ready. Tap the action button below.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative select-none"
      style={{ cursor: hovered ? 'pointer' : 'grab' }}
      aria-label="Interactive 3D Friendship Vault celebration"
    />
  );
}
