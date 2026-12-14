import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createContactShadowTexture,
  createHeartShape,
  createLinenRoughnessTexture,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

export type GiftBoxStage =
  | 'idle'
  | 'untie-ribbon'
  | 'lid-open'
  | 'keepsake-rise'
  | 'celebrate'
  | 'ready';

interface GiftBoxSceneProps {
  theme: ThemePalette;
  stage: GiftBoxStage;
  onGiftClick: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function GiftBoxScene({ theme, stage, onGiftClick }: GiftBoxSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<GiftBoxStage>(stage);
  stageRef.current = stage;

  const themeRef = useRef<ThemePalette>(theme);
  themeRef.current = theme;

  const onClickRef = useRef(onGiftClick);
  onClickRef.current = onGiftClick;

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

    camera.position.set(0, 1.35, 6.6);
    camera.lookAt(0, 0.25, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const linenTex = createLinenRoughnessTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const auraTex = createSoftGlowTexture(
      'rgba(255, 228, 240, 0.92)',
      'rgba(244, 114, 182, 0.28)'
    );

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      linenTex,
      shadowTex,
      auraTex,
    ];

    // Contact grounding shadow
    const shadowGeo = new THREE.PlaneGeometry(5.2, 3.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.25, 0);
    shadowMesh.renderOrder = 1;
    scene.add(shadowMesh);
    disposables.push(shadowGeo, shadowMat);

    // Master gift assembly
    const giftGroup = new THREE.Group();
    giftGroup.position.set(0, -0.15, 0);
    scene.add(giftGroup);

    const boxMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.envelopePaperHex),
      roughness: 0.68,
      roughnessMap: linenTex,
      metalness: 0.04,
      clearcoat: 0.14,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f7d08a'),
      roughness: 0.22,
      metalness: 0.85,
    });
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.ribbonHex),
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const innerVelvetMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(themeRef.current.waxSealHex),
      roughness: 0.85,
      metalness: 0.05,
    });
    disposables.push(boxMat, trimMat, ribbonMat, innerVelvetMat);

    // 1. Box Base (Hollow walls + bottom + gold trim)
    const baseGroup = new THREE.Group();
    giftGroup.add(baseGroup);

    const floorGeo = new THREE.BoxGeometry(2.3, 0.14, 2.3);
    const floorMesh = new THREE.Mesh(floorGeo, boxMat);
    floorMesh.position.y = -0.78;
    floorMesh.castShadow = !isSoftwareGl;
    floorMesh.receiveShadow = !isSoftwareGl;
    baseGroup.add(floorMesh);

    const velvetFloorGeo = new THREE.BoxGeometry(2.02, 0.06, 2.02);
    const velvetFloor = new THREE.Mesh(velvetFloorGeo, innerVelvetMat);
    velvetFloor.position.y = -0.68;
    baseGroup.add(velvetFloor);

    const wallFBGeo = new THREE.BoxGeometry(2.3, 1.45, 0.12);
    const wallLRGeo = new THREE.BoxGeometry(0.12, 1.45, 2.06);
    const frontWall = new THREE.Mesh(wallFBGeo, boxMat);
    frontWall.position.set(0, -0.08, 1.09);
    frontWall.castShadow = !isSoftwareGl;
    const backWall = new THREE.Mesh(wallFBGeo, boxMat);
    backWall.position.set(0, -0.08, -1.09);
    backWall.castShadow = !isSoftwareGl;
    const leftWall = new THREE.Mesh(wallLRGeo, boxMat);
    leftWall.position.set(-1.09, -0.08, 0);
    leftWall.castShadow = !isSoftwareGl;
    const rightWall = new THREE.Mesh(wallLRGeo, boxMat);
    rightWall.position.set(1.09, -0.08, 0);
    rightWall.castShadow = !isSoftwareGl;
    baseGroup.add(frontWall, backWall, leftWall, rightWall);

    // Subtle gold rim along upper edge of base
    const goldRimGeo = new THREE.BoxGeometry(2.34, 0.05, 2.34);
    const goldRim = new THREE.Mesh(goldRimGeo, trimMat);
    goldRim.position.y = 0.62;
    baseGroup.add(goldRim);

    // Vertical ribbon straps wrapped on base
    const strapFBGeo = new THREE.BoxGeometry(0.36, 1.48, 2.34);
    const strapLRGeo = new THREE.BoxGeometry(2.34, 1.48, 0.36);
    const strapFB = new THREE.Mesh(strapFBGeo, ribbonMat);
    strapFB.position.y = -0.09;
    const strapLR = new THREE.Mesh(strapLRGeo, ribbonMat);
    strapLR.position.y = -0.09;
    baseGroup.add(strapFB, strapLR);

    disposables.push(floorGeo, velvetFloorGeo, wallFBGeo, wallLRGeo, goldRimGeo, strapFBGeo, strapLRGeo);

    // 2. Removable Lid + Cross Ribbons
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.68, 0);
    giftGroup.add(lidGroup);

    const lidTopGeo = new THREE.BoxGeometry(2.5, 0.34, 2.5);
    const lidTop = new THREE.Mesh(lidTopGeo, boxMat);
    lidTop.castShadow = !isSoftwareGl;
    lidTop.receiveShadow = !isSoftwareGl;
    lidGroup.add(lidTop);

    const lidTrimGeo = new THREE.BoxGeometry(2.54, 0.04, 2.54);
    const lidTrim = new THREE.Mesh(lidTrimGeo, trimMat);
    lidTrim.position.y = -0.15;
    lidGroup.add(lidTrim);

    const lidRibbonAGeo = new THREE.BoxGeometry(0.38, 0.37, 2.54);
    const lidRibbonBGeo = new THREE.BoxGeometry(2.54, 0.37, 0.38);
    const lidRibbonA = new THREE.Mesh(lidRibbonAGeo, ribbonMat);
    const lidRibbonB = new THREE.Mesh(lidRibbonBGeo, ribbonMat);
    lidGroup.add(lidRibbonA, lidRibbonB);
    disposables.push(lidTopGeo, lidTrimGeo, lidRibbonAGeo, lidRibbonBGeo);

    // 3. Sculpted 4-Loop Satin Bow (unties & lifts off in step 1)
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.22, 0);
    lidGroup.add(bowGroup);

    const knotGeo = new THREE.SphereGeometry(0.18, 24, 18);
    const knotMesh = new THREE.Mesh(knotGeo, ribbonMat);
    knotMesh.scale.set(1.1, 0.85, 1.1);
    bowGroup.add(knotMesh);

    const loopGeo = new THREE.TorusGeometry(0.28, 0.075, 14, 32, Math.PI * 1.45);
    const loopAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    loopAngles.forEach((ang, idx) => {
      const loop = new THREE.Mesh(loopGeo, ribbonMat);
      loop.rotation.y = ang;
      loop.rotation.x = Math.PI * 0.32;
      loop.position.set(
        Math.cos(ang) * 0.22,
        0.09 + (idx % 2) * 0.03,
        Math.sin(ang) * 0.22
      );
      bowGroup.add(loop);
    });
    disposables.push(knotGeo, loopGeo);

    // 4. Emerging Glowing Heart Keepsake
    const keepsakeGroup = new THREE.Group();
    keepsakeGroup.position.set(0, -0.35, 0);
    keepsakeGroup.scale.setScalar(0.01);
    giftGroup.add(keepsakeGroup);

    const heartShape = createHeartShape(0.62);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 5,
      curveSegments: 24,
    });
    heartGeo.center();
    const heartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    keepsakeGroup.add(heartMesh);

    // Gold halo ring around keepsake heart
    const haloGeo = new THREE.TorusGeometry(0.95, 0.025, 12, 48);
    const haloMesh = new THREE.Mesh(haloGeo, trimMat);
    haloMesh.rotation.x = Math.PI * 0.38;
    keepsakeGroup.add(haloMesh);

    const auraMat = new THREE.SpriteMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const auraSprite = new THREE.Sprite(auraMat);
    auraSprite.scale.set(2.9, 2.9, 1);
    keepsakeGroup.add(auraSprite);

    disposables.push(heartGeo, heartMat, haloGeo, auraMat);

    // 5. Celebration Sparkle Burst (InstancedMesh)
    const PARTICLE_COUNT = 44;
    const pGeo = new THREE.OctahedronGeometry(0.06, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.25,
      metalness: 0.6,
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.45,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    particles.frustumCulled = false;
    particles.visible = false;
    giftGroup.add(particles);
    disposables.push(pGeo, pMat);

    const pData = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const ang = (i / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.7 + Math.random() * 1.4;
      return {
        ang,
        spd,
        yOffset: Math.random() * 1.6,
        scale: 0.65 + Math.random() * 0.85,
        color: themeRef.current.particleColors[i % 3],
      };
    });

    pData.forEach((p, idx) => {
      _dummy.position.set(0, 0, 0);
      _dummy.scale.setScalar(0.01);
      _dummy.updateMatrix();
      particles.setMatrixAt(idx, _dummy.matrix);
      _color.set(p.color);
      particles.setColorAt(idx, _color);
    });
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    particles.computeBoundingSphere();

    // Pointer hover + click raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerX = 0;
    let pointerY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerNdc.set(pointerX, pointerY);

      if (stageRef.current === 'idle') {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(giftGroup, true);
        setHovered(hits.length > 0);
      } else {
        setHovered(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (stageRef.current !== 'idle') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(giftGroup, true);
      if (hits.length > 0) {
        onClickRef.current();
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;
    let bowProgress = 0;
    let lidProgress = 0;
    let riseProgress = 0;
    let burstTimer = 0;

    const animate = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      elapsed += delta;

      const curStage = stageRef.current;

      // Sync theme colors cleanly
      boxMat.color.set(themeRef.current.envelopePaperHex);
      ribbonMat.color.set(themeRef.current.ribbonHex);
      heartMat.color.set(themeRef.current.heartHex);
      heartMat.emissive.set(themeRef.current.heartEmissiveHex);

      // Idle float & subtle hover tilt
      const motionMult = prefersReduced ? 0.15 : 1;
      giftGroup.position.y = -0.15 + Math.sin(elapsed * 1.6) * 0.06 * motionMult;
      const targetRotY =
        curStage === 'idle'
          ? Math.sin(elapsed * 0.7) * 0.18 + pointerX * 0.22
          : pointerX * 0.15;
      const targetRotX = pointerY * -0.1;
      giftGroup.rotation.y = THREE.MathUtils.damp(giftGroup.rotation.y, targetRotY, 4.5, delta);
      giftGroup.rotation.x = THREE.MathUtils.damp(giftGroup.rotation.x, targetRotX, 4.5, delta);

      const boxScale = curStage === 'idle' && hovered ? 1.035 : 1;
      giftGroup.scale.setScalar(THREE.MathUtils.damp(giftGroup.scale.x, boxScale, 6, delta));

      // Stage transitions
      if (curStage !== 'idle') {
        bowProgress = THREE.MathUtils.damp(bowProgress, 1, 5.2, delta);
      }
      if (
        curStage === 'lid-open' ||
        curStage === 'keepsake-rise' ||
        curStage === 'celebrate' ||
        curStage === 'ready'
      ) {
        lidProgress = THREE.MathUtils.damp(lidProgress, 1, 3.6, delta);
      }
      if (
        curStage === 'keepsake-rise' ||
        curStage === 'celebrate' ||
        curStage === 'ready'
      ) {
        riseProgress = THREE.MathUtils.damp(riseProgress, 1, 3.2, delta);
      }

      // Bow untie animation
      bowGroup.scale.setScalar(Math.max(0.01, 1 - bowProgress * 0.85));
      bowGroup.position.y = 0.22 + bowProgress * 0.85;
      bowGroup.rotation.y = bowProgress * Math.PI * 1.5;
      bowGroup.visible = bowProgress < 0.92;

      // Lid lift and tilt back gracefully off the box
      lidGroup.position.y = 0.68 + lidProgress * 1.45;
      lidGroup.position.z = -lidProgress * 1.25;
      lidGroup.rotation.x = -lidProgress * 0.68;
      lidGroup.rotation.z = lidProgress * 0.18;

      // Heart keepsake rises from inside the open box
      keepsakeGroup.position.y = THREE.MathUtils.lerp(-0.35, 1.12, riseProgress) + Math.sin(elapsed * 2.2) * 0.05 * riseProgress;
      keepsakeGroup.scale.setScalar(Math.max(0.01, riseProgress * 1.15));
      heartMesh.rotation.y = elapsed * 0.85;
      haloMesh.rotation.z = elapsed * 0.55;
      auraMat.opacity = riseProgress * 0.72;

      // Confetti / sparkle burst
      if (curStage === 'celebrate' || curStage === 'ready' || curStage === 'keepsake-rise') {
        particles.visible = true;
        burstTimer += delta;
        pData.forEach((p, idx) => {
          const cycle = (burstTimer * 0.65 + idx * 0.03) % 1.4;
          const r = 0.35 + cycle * p.spd * 1.75;
          const y = 0.2 + cycle * 2.1 - cycle * cycle * 0.8 + p.yOffset * 0.25;
          _dummy.position.set(Math.cos(p.ang) * r, y, Math.sin(p.ang) * r);
          _dummy.rotation.set(elapsed * 2 + idx, elapsed * 1.6, idx);
          const fade = Math.max(0.01, (1 - cycle / 1.4) * p.scale);
          _dummy.scale.setScalar(fade);
          _dummy.updateMatrix();
          particles.setMatrixAt(idx, _dummy.matrix);
        });
        particles.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, animate, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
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
      <div className="w-full h-full flex items-center justify-center p-6 text-center">
        <button
          type="button"
          onClick={onGiftClick}
          className="px-6 py-4 rounded-2xl border text-base font-medium cursor-pointer"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            color: theme.textPrimary,
          }}
        >
          Tap to unwrap your gift
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative"
      style={{ cursor: hovered && stage === 'idle' ? 'pointer' : 'default' }}
      aria-label="Interactive 3D gift box"
    />
  );
}
