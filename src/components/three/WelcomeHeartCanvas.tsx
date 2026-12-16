import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import type { WelcomeVisualId } from '../../types/surprise';
import {
  createContactShadowTexture,
  createHeartOrbitRibbonCurve,
  createHeartShape,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

interface WelcomeHeartCanvasProps {
  theme: ThemePalette;
  visual?: Exclude<WelcomeVisualId, 'auto'>;
  isTransitioningOut?: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createStarShape(outerR = 1.05, innerR = 0.46, points = 5): THREE.Shape {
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

function createVinylRecordTexture(
  accentHex: string,
  emissiveHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d111d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sheen highlights across vinyl
  const sheenGrad = ctx.createLinearGradient(0, 0, 512, 512);
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric LP microgrooves
  for (let r = 104; r < 248; r += 3) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 9 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Outer gold groove trim
  ctx.beginPath();
  ctx.arc(256, 256, 245, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(247, 208, 138, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Center vinyl label disc
  const labelGrad = ctx.createRadialGradient(256, 256, 12, 256, 256, 98);
  labelGrad.addColorStop(0, '#f7d08a');
  labelGrad.addColorStop(0.55, accentHex);
  labelGrad.addColorStop(1, emissiveHex);
  ctx.fillStyle = labelGrad;
  ctx.beginPath();
  ctx.arc(256, 256, 98, 0, Math.PI * 2);
  ctx.fill();

  // Label inner gold band
  ctx.beginPath();
  ctx.arc(256, 256, 78, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center spindle hole
  ctx.fillStyle = '#0d111d';
  ctx.beginPath();
  ctx.arc(256, 256, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function WelcomeHeartCanvas({
  theme,
  visual = 'heart',
  isTransitioningOut = false,
}: WelcomeHeartCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const transitionRef = useRef(isTransitioningOut);
  transitionRef.current = isTransitioningOut;

  const sceneObjectsRef = useRef<{
    primaryMat?: THREE.MeshPhysicalMaterial;
    innerMat?: THREE.MeshPhysicalMaterial;
    glowLight?: THREE.PointLight;
    scene?: THREE.Scene;
    haloSpriteMat?: THREE.SpriteMaterial;
  }>({});

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (objs.primaryMat) {
      objs.primaryMat.color.set(theme.heartHex);
      objs.primaryMat.emissive.set(theme.heartEmissiveHex);
    }
    if (objs.innerMat) {
      objs.innerMat.color.set(theme.heartEmissiveHex);
      objs.innerMat.emissive.set(theme.heartHex);
    }
    if (objs.glowLight) {
      objs.glowLight.color.set(theme.heartHex);
    }
    if (objs.haloSpriteMat) {
      objs.haloSpriteMat.color.set(theme.heartHex);
    }
    if (objs.scene && objs.scene.fog instanceof THREE.FogExp2) {
      objs.scene.fog.color.set(theme.fogHex);
    }
  }, [theme]);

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

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const auraTex = createSoftGlowTexture(
      'rgba(255, 225, 242, 0.9)',
      'rgba(244, 114, 182, 0.25)'
    );
    disposables.push(auraTex);

    const haloSpriteMat = new THREE.SpriteMaterial({
      map: auraTex,
      color: new THREE.Color(themeRef.current.heartHex),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(haloSpriteMat);
    const haloSprite = new THREE.Sprite(haloSpriteMat);
    haloSprite.position.set(0, 0.35, -1.6);
    haloSprite.scale.set(6.8, 6.8, 1);
    scene.add(haloSprite);

    const bokehSprites: Array<{
      sprite: THREE.Sprite;
      bx: number;
      by: number;
      phase: number;
      speed: number;
    }> = [];
    for (let i = 0; i < 10; i++) {
      const palette = themeRef.current.particleColors;
      const bMat = new THREE.SpriteMaterial({
        map: auraTex,
        color: new THREE.Color(palette[i % palette.length]),
        transparent: true,
        opacity: 0.26 + Math.random() * 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(bMat);
      const sp = new THREE.Sprite(bMat);
      const sc = 1.8 + Math.random() * 2.8;
      sp.scale.set(sc, sc, 1);
      const bx = (Math.random() - 0.5) * 12;
      const by = (Math.random() - 0.5) * 7;
      sp.position.set(bx, by, -3.5 - Math.random() * 4.5);
      scene.add(sp);
      bokehSprites.push({
        sprite: sp,
        bx,
        by,
        phase: Math.random() * Math.PI * 2,
        speed: 0.25 + Math.random() * 0.3,
      });
    }

    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, 0.38, 0);
    scene.add(heroGroup);

    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.55,
      iridescenceIOR: 1.35,
      sheen: 0.85,
      sheenColor: new THREE.Color('#fff1f2'),
      transparent: visual === 'heart' || visual === 'star-trophy',
      opacity: visual === 'heart' || visual === 'star-trophy' ? 0.88 : 1,
    });
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 1.1,
      roughness: 0.18,
      metalness: 0.12,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f7d6a8'),
      metalness: 0.9,
      roughness: 0.16,
      clearcoat: 0.7,
    });
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff6ed'),
      roughness: 0.35,
      metalness: 0.05,
      clearcoat: 0.35,
    });
    disposables.push(primaryMat, innerMat, goldMat, creamMat);

    // Animated sub-parts references
    let innerCoreMesh: THREE.Mesh | null = null;
    let ringA: THREE.Mesh | null = null;
    let ringB: THREE.Mesh | null = null;
    let ribbonMesh: THREE.Mesh | null = null;
    let crestSpinMesh: THREE.Mesh | null = null;
    let vinylDiscGroup: THREE.Group | null = null;
    let tonearmGroup: THREE.Group | null = null;
    let vinylCrownGroup: THREE.Group | null = null;
    const candleFlames: THREE.Mesh[] = [];

    if (visual === 'cake') {
      // 3D Two-Tier Celebration Cake on Gold Stand with Glowing Candles
      const standBaseGeo = new THREE.CylinderGeometry(0.45, 0.72, 0.2, 32);
      const standStemGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.36, 24);
      const standPlateGeo = new THREE.CylinderGeometry(1.38, 1.34, 0.08, 48);
      const tier1Geo = new THREE.CylinderGeometry(1.12, 1.15, 0.76, 48);
      const tier2Geo = new THREE.CylinderGeometry(0.76, 0.78, 0.62, 48);
      const icingTop1Geo = new THREE.CylinderGeometry(1.14, 1.14, 0.12, 48);
      const icingTop2Geo = new THREE.CylinderGeometry(0.78, 0.78, 0.11, 48);
      const pearlGeo = new THREE.SphereGeometry(0.068, 12, 12);
      const candleGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.42, 16);
      const flameGeo = new THREE.ConeGeometry(0.058, 0.17, 14);
      const flameMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fde047'),
        emissive: new THREE.Color('#fb923c'),
        emissiveIntensity: 2.0,
        roughness: 0.15,
      });
      disposables.push(
        standBaseGeo,
        standStemGeo,
        standPlateGeo,
        tier1Geo,
        tier2Geo,
        icingTop1Geo,
        icingTop2Geo,
        pearlGeo,
        candleGeo,
        flameGeo,
        flameMat
      );

      const standBase = new THREE.Mesh(standBaseGeo, goldMat);
      standBase.position.y = -1.06;
      const standStem = new THREE.Mesh(standStemGeo, goldMat);
      standStem.position.y = -0.82;
      const standPlate = new THREE.Mesh(standPlateGeo, goldMat);
      standPlate.position.y = -0.62;
      heroGroup.add(standBase, standStem, standPlate);

      const tier1 = new THREE.Mesh(tier1Geo, primaryMat);
      tier1.position.y = -0.2;
      const icing1 = new THREE.Mesh(icingTop1Geo, creamMat);
      icing1.position.y = 0.21;
      heroGroup.add(tier1, icing1);

      const tier2 = new THREE.Mesh(tier2Geo, creamMat);
      tier2.position.y = 0.54;
      const icing2 = new THREE.Mesh(icingTop2Geo, primaryMat);
      icing2.position.y = 0.87;
      heroGroup.add(tier2, icing2);

      // Decorative frosting pearls
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const p = new THREE.Mesh(pearlGeo, goldMat);
        p.position.set(Math.cos(a) * 1.12, 0.24, Math.sin(a) * 1.12);
        heroGroup.add(p);
      }

      // 5 glowing candles on top tier
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.42;
        const cx = i === 0 ? 0 : Math.cos(a) * r;
        const cz = i === 0 ? 0 : Math.sin(a) * r;

        const candle = new THREE.Mesh(candleGeo, creamMat);
        candle.position.set(cx, 1.13, cz);
        heroGroup.add(candle);

        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(cx, 1.43, cz);
        heroGroup.add(flame);
        candleFlames.push(flame);
      }

      const ringGeo = new THREE.TorusGeometry(1.75, 0.016, 12, 96);
      disposables.push(ringGeo);
      ringA = new THREE.Mesh(ringGeo, goldMat);
      ringA.rotation.x = Math.PI * 0.44;
      heroGroup.add(ringA);
    } else if (visual === 'gift-box') {
      // 3D Satin Gift Box with Metallic Ribbon & Sculpted Bow
      const boxGeo = new THREE.BoxGeometry(1.62, 1.38, 1.62);
      const lidGeo = new THREE.BoxGeometry(1.76, 0.34, 1.76);
      const vRibbon1Geo = new THREE.BoxGeometry(1.66, 1.4, 0.24);
      const vRibbon2Geo = new THREE.BoxGeometry(0.24, 1.4, 1.66);
      const lidRibbon1Geo = new THREE.BoxGeometry(1.8, 0.36, 0.24);
      const lidRibbon2Geo = new THREE.BoxGeometry(0.24, 0.36, 1.8);
      const bowLoopGeo = new THREE.TorusGeometry(0.27, 0.075, 16, 36);
      const bowKnotGeo = new THREE.SphereGeometry(0.14, 16, 16);
      disposables.push(
        boxGeo,
        lidGeo,
        vRibbon1Geo,
        vRibbon2Geo,
        lidRibbon1Geo,
        lidRibbon2Geo,
        bowLoopGeo,
        bowKnotGeo
      );

      const boxMesh = new THREE.Mesh(boxGeo, primaryMat);
      boxMesh.position.y = -0.22;
      heroGroup.add(boxMesh);

      const vr1 = new THREE.Mesh(vRibbon1Geo, goldMat);
      vr1.position.y = -0.22;
      const vr2 = new THREE.Mesh(vRibbon2Geo, goldMat);
      vr2.position.y = -0.22;
      heroGroup.add(vr1, vr2);

      const lidGroup = new THREE.Group();
      lidGroup.position.y = 0.64;
      lidGroup.rotation.z = -0.04;
      lidGroup.add(new THREE.Mesh(lidGeo, primaryMat));
      lidGroup.add(new THREE.Mesh(lidRibbon1Geo, goldMat));
      lidGroup.add(new THREE.Mesh(lidRibbon2Geo, goldMat));

      for (let i = 0; i < 4; i++) {
        const loop = new THREE.Mesh(bowLoopGeo, goldMat);
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        loop.position.set(Math.cos(angle) * 0.26, 0.3, Math.sin(angle) * 0.26);
        loop.rotation.y = -angle;
        loop.rotation.x = Math.PI * 0.3;
        lidGroup.add(loop);
      }
      const knot = new THREE.Mesh(bowKnotGeo, goldMat);
      knot.position.y = 0.28;
      lidGroup.add(knot);
      heroGroup.add(lidGroup);

      const ringGeo = new THREE.TorusGeometry(1.82, 0.018, 12, 96);
      disposables.push(ringGeo);
      ringA = new THREE.Mesh(ringGeo, goldMat);
      ringA.rotation.x = Math.PI * 0.36;
      ringA.rotation.y = Math.PI * 0.14;
      heroGroup.add(ringA);
    } else if (visual === 'lantern') {
      // 3D Glowing Sky Lantern with Warm Silk Body & Rising Flame Core
      const lanternBodyGeo = new THREE.CylinderGeometry(0.92, 0.64, 1.85, 8, 1, false);
      const topRimGeo = new THREE.TorusGeometry(0.92, 0.045, 14, 48);
      const botRimGeo = new THREE.TorusGeometry(0.64, 0.055, 14, 48);
      const flameCoreGeo = new THREE.SphereGeometry(0.28, 24, 24);
      const silkMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(themeRef.current.envelopePaperHex),
        emissive: new THREE.Color(themeRef.current.heartHex),
        emissiveIntensity: 0.72,
        roughness: 0.35,
        transparent: true,
        opacity: 0.9,
      });
      disposables.push(lanternBodyGeo, topRimGeo, botRimGeo, flameCoreGeo, silkMat);

      const bodyMesh = new THREE.Mesh(lanternBodyGeo, silkMat);
      heroGroup.add(bodyMesh);

      const topRim = new THREE.Mesh(topRimGeo, goldMat);
      topRim.rotation.x = Math.PI / 2;
      topRim.position.y = 0.92;
      const botRim = new THREE.Mesh(botRimGeo, goldMat);
      botRim.rotation.x = Math.PI / 2;
      botRim.position.y = -0.92;
      heroGroup.add(topRim, botRim);

      innerCoreMesh = new THREE.Mesh(flameCoreGeo, innerMat);
      innerCoreMesh.position.y = -0.58;
      heroGroup.add(innerCoreMesh);

      const ringGeo = new THREE.TorusGeometry(1.65, 0.015, 12, 96);
      disposables.push(ringGeo);
      ringA = new THREE.Mesh(ringGeo, goldMat);
      ringA.rotation.x = Math.PI * 0.4;
      heroGroup.add(ringA);
    } else if (visual === 'envelope') {
      // 3D Luxury Keepsake Envelope & Peeking Card
      const envGeo = new THREE.BoxGeometry(2.15, 1.42, 0.22);
      const cardGeo = new THREE.BoxGeometry(1.86, 1.15, 0.06);
      const sealGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 32);
      const paperMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(themeRef.current.envelopePaperHex),
        roughness: 0.42,
        metalness: 0.04,
      });
      const flapShape = new THREE.Shape();
      flapShape.moveTo(-1.05, 0);
      flapShape.lineTo(1.05, 0);
      flapShape.lineTo(0, -0.78);
      flapShape.closePath();
      const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.015,
      });
      disposables.push(envGeo, cardGeo, sealGeo, paperMat, flapGeo);

      const envMesh = new THREE.Mesh(envGeo, paperMat);
      heroGroup.add(envMesh);

      const peekCard = new THREE.Mesh(cardGeo, primaryMat);
      peekCard.position.set(0, 0.32, 0.02);
      peekCard.rotation.z = -0.03;
      heroGroup.add(peekCard);

      const flapMesh = new THREE.Mesh(flapGeo, paperMat);
      flapMesh.position.set(0, 0.7, 0.11);
      heroGroup.add(flapMesh);

      const sealMesh = new THREE.Mesh(sealGeo, primaryMat);
      sealMesh.rotation.x = Math.PI / 2;
      sealMesh.position.set(0, -0.05, 0.17);
      heroGroup.add(sealMesh);

      const ringGeo = new THREE.TorusGeometry(1.75, 0.016, 12, 96);
      disposables.push(ringGeo);
      ringA = new THREE.Mesh(ringGeo, goldMat);
      ringA.rotation.x = Math.PI * 0.35;
      heroGroup.add(ringA);
    } else if (visual === 'star-trophy') {
      // 3D Luminous Crystal Star inside Dual Gyro Rings
      const outerStarGeo = new THREE.ExtrudeGeometry(createStarShape(1.18, 0.52, 5), {
        depth: 0.28,
        bevelEnabled: true,
        bevelSegments: 6,
        bevelSize: 0.12,
        bevelThickness: 0.12,
      });
      outerStarGeo.center();
      const innerStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.3, 5), {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 4,
        bevelSize: 0.06,
        bevelThickness: 0.06,
      });
      innerStarGeo.center();
      const ringGeo1 = new THREE.TorusGeometry(1.62, 0.024, 16, 100);
      const ringGeo2 = new THREE.TorusGeometry(1.92, 0.015, 12, 100);
      const orbGeo = new THREE.SphereGeometry(0.085, 14, 14);
      disposables.push(outerStarGeo, innerStarGeo, ringGeo1, ringGeo2, orbGeo);

      innerCoreMesh = new THREE.Mesh(innerStarGeo, innerMat);
      heroGroup.add(innerCoreMesh);

      const outerStar = new THREE.Mesh(outerStarGeo, primaryMat);
      heroGroup.add(outerStar);

      ringA = new THREE.Mesh(ringGeo1, goldMat);
      ringA.rotation.x = Math.PI * 0.36;
      ringA.rotation.y = Math.PI * 0.12;
      for (let i = 0; i < 4; i++) {
        const orb = new THREE.Mesh(orbGeo, goldMat);
        const a = (i / 4) * Math.PI * 2;
        orb.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
        ringA.add(orb);
      }
      heroGroup.add(ringA);

      ringB = new THREE.Mesh(ringGeo2, creamMat);
      ringB.rotation.x = -Math.PI * 0.28;
      ringB.rotation.z = Math.PI * 0.18;
      heroGroup.add(ringB);
    } else if (visual === 'bestie-vinyl') {
      // Spinning 3D Bestie Vinyl LP Record, Metallic Tonearm & Orbiting Star Charms
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const vinylTex = createVinylRecordTexture(
        themeRef.current.heartHex,
        themeRef.current.heartEmissiveHex,
        maxAniso
      );
      const vinylEdgeMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0f1422'),
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.9,
      });
      const vinylFaceMat = new THREE.MeshPhysicalMaterial({
        map: vinylTex,
        roughness: 0.24,
        metalness: 0.22,
        clearcoat: 0.95,
        clearcoatRoughness: 0.12,
      });

      const vinylTilt = new THREE.Group();
      vinylTilt.rotation.x = Math.PI * 0.34;
      vinylTilt.rotation.z = -0.14;
      heroGroup.add(vinylTilt);

      vinylDiscGroup = new THREE.Group();
      vinylTilt.add(vinylDiscGroup);

      const discGeo = new THREE.CylinderGeometry(1.42, 1.42, 0.058, 64);
      const labelHubGeo = new THREE.CylinderGeometry(0.46, 0.48, 0.072, 48);
      const spindleGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.2, 24);
      const outerRimGeo = new THREE.TorusGeometry(1.43, 0.022, 12, 96);
      const gyroRingGeo = new THREE.TorusGeometry(1.88, 0.018, 12, 96);
      const orbitStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.16, 0.07, 5), {
        depth: 0.045,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.015,
      });
      orbitStarGeo.center();

      // Tonearm parts
      const armBaseGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.14, 24);
      const armShaftGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.24, 16);
      const counterWeightGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.16, 20);
      const headShellGeo = new THREE.BoxGeometry(0.11, 0.055, 0.19);

      disposables.push(
        vinylTex,
        vinylEdgeMat,
        vinylFaceMat,
        discGeo,
        labelHubGeo,
        spindleGeo,
        outerRimGeo,
        gyroRingGeo,
        orbitStarGeo,
        armBaseGeo,
        armShaftGeo,
        counterWeightGeo,
        headShellGeo
      );

      const discMesh = new THREE.Mesh(discGeo, [vinylEdgeMat, vinylFaceMat, vinylFaceMat]);
      discMesh.castShadow = !isSoftwareGl;
      vinylDiscGroup.add(discMesh);

      const labelHub = new THREE.Mesh(labelHubGeo, primaryMat);
      vinylDiscGroup.add(labelHub);

      const spindle = new THREE.Mesh(spindleGeo, goldMat);
      spindle.position.y = 0.07;
      vinylDiscGroup.add(spindle);

      const outerRim = new THREE.Mesh(outerRimGeo, goldMat);
      outerRim.rotation.x = Math.PI / 2;
      vinylDiscGroup.add(outerRim);

      // Tonearm turret mounted on upper-right edge
      const armTurret = new THREE.Mesh(armBaseGeo, goldMat);
      armTurret.position.set(1.48, 0.08, -0.78);
      vinylTilt.add(armTurret);

      tonearmGroup = new THREE.Group();
      tonearmGroup.position.set(1.48, 0.16, -0.78);
      tonearmGroup.rotation.y = 0.42;
      vinylTilt.add(tonearmGroup);

      const armShaft = new THREE.Mesh(armShaftGeo, creamMat);
      armShaft.rotation.x = Math.PI / 2;
      armShaft.position.z = 0.48;
      tonearmGroup.add(armShaft);

      const counterWeight = new THREE.Mesh(counterWeightGeo, goldMat);
      counterWeight.rotation.x = Math.PI / 2;
      counterWeight.position.z = -0.18;
      tonearmGroup.add(counterWeight);

      const headShell = new THREE.Mesh(headShellGeo, primaryMat);
      headShell.position.set(-0.08, -0.02, 1.08);
      headShell.rotation.y = -0.35;
      tonearmGroup.add(headShell);

      // Orbiting star ring
      ringA = new THREE.Mesh(gyroRingGeo, goldMat);
      ringA.rotation.x = Math.PI * 0.44;
      ringA.rotation.y = -Math.PI * 0.12;
      for (let i = 0; i < 5; i++) {
        const st = new THREE.Mesh(orbitStarGeo, goldMat);
        const a = (i / 5) * Math.PI * 2;
        st.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0);
        st.rotation.z = a;
        ringA.add(st);
      }
      heroGroup.add(ringA);

      // Levitating Golden Crown On Top of the Bestie Vinyl
      vinylCrownGroup = new THREE.Group();
      vinylCrownGroup.position.set(0, 0.78, 0.28);
      heroGroup.add(vinylCrownGroup);

      const crownBandGeo = new THREE.CylinderGeometry(0.36, 0.3, 0.11, 24);
      const crownSpikeGeo = new THREE.ConeGeometry(0.085, 0.25, 4);
      const crownJewelGeo = new THREE.SphereGeometry(0.044, 12, 12);
      disposables.push(crownBandGeo, crownSpikeGeo, crownJewelGeo);

      vinylCrownGroup.add(new THREE.Mesh(crownBandGeo, goldMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(crownSpikeGeo, goldMat);
        spike.position.set(Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3);
        vinylCrownGroup.add(spike);

        const jewel = new THREE.Mesh(crownJewelGeo, innerMat);
        jewel.position.set(Math.cos(a) * 0.31, 0.3, Math.sin(a) * 0.31);
        vinylCrownGroup.add(jewel);
      }
    } else {
      // Classic 8-Part 3D Iridescent Crystal Heart
      const innerHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.64), {
        depth: 0.24,
        bevelEnabled: true,
        bevelSegments: 5,
        bevelSize: 0.1,
        bevelThickness: 0.1,
        curveSegments: 24,
      });
      innerHeartGeo.center();
      innerCoreMesh = new THREE.Mesh(innerHeartGeo, innerMat);
      heroGroup.add(innerCoreMesh);
      disposables.push(innerHeartGeo);

      const heartGeo = new THREE.ExtrudeGeometry(createHeartShape(1.06), {
        depth: 0.36,
        bevelEnabled: true,
        bevelSegments: 8,
        steps: 2,
        bevelSize: 0.17,
        bevelThickness: 0.17,
        curveSegments: 36,
      });
      heartGeo.center();
      disposables.push(heartGeo);
      const heartMesh = new THREE.Mesh(heartGeo, primaryMat);
      heartMesh.castShadow = !isSoftwareGl;
      heroGroup.add(heartMesh);

      const ringGeo1 = new THREE.TorusGeometry(1.62, 0.024, 16, 100);
      const ringGeo2 = new THREE.TorusGeometry(1.9, 0.014, 12, 100);
      disposables.push(ringGeo1, ringGeo2);

      ringA = new THREE.Mesh(ringGeo1, goldMat);
      ringA.rotation.x = Math.PI * 0.36;
      ringA.rotation.y = Math.PI * 0.12;
      heroGroup.add(ringA);

      ringB = new THREE.Mesh(ringGeo2, creamMat);
      ringB.rotation.x = -Math.PI * 0.28;
      ringB.rotation.z = Math.PI * 0.18;
      heroGroup.add(ringB);

      const ribbonCurve = createHeartOrbitRibbonCurve(1.45, 1, 0.55);
      const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 96, 0.022, 10, true);
      const ribbonMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffd6e4'),
        emissive: new THREE.Color(themeRef.current.heartHex),
        emissiveIntensity: 0.4,
        metalness: 0.55,
        roughness: 0.22,
        clearcoat: 0.9,
      });
      ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
      heroGroup.add(ribbonMesh);
      disposables.push(ribbonGeo, ribbonMat);

      const gemGeo = new THREE.OctahedronGeometry(0.17, 0);
      const gemMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffffff'),
        metalness: 0.1,
        roughness: 0.04,
        clearcoat: 1.0,
        ior: 2.2,
        emissive: new THREE.Color('#ffd6e4'),
        emissiveIntensity: 0.6,
      });
      crestSpinMesh = new THREE.Mesh(gemGeo, gemMat);
      crestSpinMesh.position.set(0, 0.4, 0.39);
      heroGroup.add(crestSpinMesh);
      disposables.push(gemGeo, gemMat);

      const charmGeo = new THREE.ExtrudeGeometry(createHeartShape(0.1), {
        depth: 0.03,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
      });
      charmGeo.center();
      disposables.push(charmGeo);
      for (let i = 0; i < 4; i++) {
        const charm = new THREE.Mesh(charmGeo, goldMat);
        const a = (i / 4) * Math.PI * 2;
        charm.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
        charm.rotation.z = a;
        ringA.add(charm);
      }
    }

    const glowLight = new THREE.PointLight(
      new THREE.Color(themeRef.current.heartHex),
      3.0,
      10,
      1.6
    );
    glowLight.position.set(0, 0.3, 1.5);
    scene.add(glowLight);

    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 1.6);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    disposables.push(shadowTex, shadowPlaneGeo, shadowPlaneMat);
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.65, 0);
    scene.add(shadowPlane);

    // Floating background shapes matched to visual mode (hearts for heart/envelope, stars/gems for others)
    const particleCount = 40;
    const floatGeo =
      visual === 'heart' || visual === 'envelope'
        ? (() => {
            const g = new THREE.ExtrudeGeometry(createHeartShape(0.09), {
              depth: 0.035,
              bevelEnabled: true,
              bevelSegments: 3,
              bevelSize: 0.015,
              bevelThickness: 0.015,
            });
            g.center();
            return g;
          })()
        : new THREE.OctahedronGeometry(0.085, 0);

    const floatMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(floatGeo, floatMat);

    const floatMesh = new THREE.InstancedMesh(floatGeo, floatMat, particleCount);
    floatMesh.frustumCulled = false;

    const seeds = Array.from({ length: particleCount }, (_, i) => {
      const palette = themeRef.current.particleColors;
      _color.set(palette[i % palette.length]);
      floatMesh.setColorAt(i, _color);
      return {
        x: (Math.random() - 0.5) * 13,
        y: (Math.random() - 0.5) * 8.5,
        z: -1.4 - Math.random() * 6.5,
        speed: 0.22 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.9,
      };
    });
    if (floatMesh.instanceColor) floatMesh.instanceColor.needsUpdate = true;
    scene.add(floatMesh);

    const starCount = 130;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
      starPos[i * 3 + 2] = -2.5 - Math.random() * 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      map: auraTex,
      color: new THREE.Color('#fff1f2'),
      size: 0.2,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(starGeo, starMat);
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    sceneObjectsRef.current = {
      primaryMat,
      innerMat,
      glowLight,
      scene,
      haloSpriteMat,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = w < 640 ? 7.6 : 6.4;
      renderer.setSize(w, h);
    };
    onResize();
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
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4, dt);

      if (!prefersReduced) {
        const beat =
          visual === 'heart'
            ? 1 + Math.pow(Math.max(0, Math.sin(t * 2.1)), 6) * 0.075
            : 1 + Math.sin(t * 1.4) * 0.025;
        const targetScale = transitionRef.current ? 1.55 : beat;
        const currentS = THREE.MathUtils.damp(heroGroup.scale.x, targetScale, 5, dt);
        heroGroup.scale.setScalar(currentS);

        if (innerCoreMesh) {
          innerCoreMesh.scale.setScalar(1 + Math.sin(t * 4.2) * 0.06);
          innerMat.emissiveIntensity = 1.0 + Math.sin(t * 2.1) * 0.45;
        }

        for (let i = 0; i < candleFlames.length; i++) {
          const fl = candleFlames[i];
          fl.scale.y = 0.88 + Math.sin(t * 9 + i * 1.7) * 0.18;
          fl.scale.x = 0.9 + Math.cos(t * 7 + i) * 0.12;
        }

        heroGroup.position.y = 0.44 + Math.sin(t * 1.15) * 0.13;
        heroGroup.rotation.y =
          (visual === 'cake' || visual === 'gift-box' || visual === 'lantern'
            ? t * 0.35
            : Math.sin(t * 0.55) * 0.28) +
          pointerSmooth.x * 0.35;
        heroGroup.rotation.x = pointerSmooth.y * 0.18 + (visual === 'cake' ? 0.14 : 0);

        if (ringA) ringA.rotation.z += dt * 0.35;
        if (ringB) ringB.rotation.z -= dt * 0.24;
        if (ribbonMesh) ribbonMesh.rotation.y -= dt * 0.28;
        if (crestSpinMesh) crestSpinMesh.rotation.y += dt * 0.9;
        if (vinylDiscGroup) vinylDiscGroup.rotation.y += dt * 1.15;
        if (tonearmGroup) tonearmGroup.rotation.y = 0.42 + Math.sin(t * 1.1) * 0.045;
        if (vinylCrownGroup) {
          vinylCrownGroup.rotation.y += dt * 0.85;
          vinylCrownGroup.position.y = 0.78 + Math.sin(t * 2.1) * 0.08;
        }
        glowLight.intensity = 2.6 + Math.sin(t * 2.1) * 0.65;

        haloSprite.scale.setScalar(6.5 + Math.sin(t * 2.1) * 0.45);
        for (const b of bokehSprites) {
          b.sprite.position.x = b.bx + Math.sin(t * b.speed + b.phase) * 0.45;
          b.sprite.position.y = b.by + Math.cos(t * b.speed * 0.8 + b.phase) * 0.35;
        }
        stars.rotation.z = t * 0.012;
      }

      for (let i = 0; i < particleCount; i++) {
        const s = seeds[i];
        const yOffset = prefersReduced
          ? s.y
          : ((s.y + t * s.speed + 4.25) % 8.5) - 4.25;
        const xDrift = prefersReduced ? s.x : s.x + Math.sin(t * 0.6 + s.phase) * 0.26;
        _dummy.position.set(xDrift, yOffset, s.z);
        _dummy.rotation.set(
          Math.sin(t * 0.4 + s.phase) * 0.2,
          t * 0.7 + s.phase,
          Math.sin(t * 0.5 + s.phase) * 0.15
        );
        const twinkle = prefersReduced
          ? s.scale
          : s.scale * (0.78 + 0.25 * Math.sin(t * 2.2 + s.phase));
        _dummy.scale.setScalar(twinkle);
        _dummy.updateMatrix();
        floatMesh.setMatrixAt(i, _dummy.matrix);
      }
      floatMesh.instanceMatrix.needsUpdate = true;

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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [visual]);

  if (contextLost) {
    return (
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: theme.bgGradient }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
