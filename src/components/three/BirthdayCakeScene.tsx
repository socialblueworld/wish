import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

export type CakeStage = 'idle' | 'wishing' | 'blowing' | 'celebrate' | 'ready';

interface BirthdayCakeSceneProps {
  theme: ThemePalette;
  stage: CakeStage;
  onCakeClick: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function BirthdayCakeScene({ theme, stage, onCakeClick }: BirthdayCakeSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<CakeStage>(stage);
  stageRef.current = stage;

  const themeRef = useRef<ThemePalette>(theme);
  themeRef.current = theme;

  const onClickRef = useRef(onCakeClick);
  onClickRef.current = onCakeClick;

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

    camera.position.set(0, 1.35, 6.2);
    camera.lookAt(0, 0.25, 0);

    const glowTex = createSoftGlowTexture(
      'rgba(255, 228, 165, 0.95)',
      'rgba(245, 158, 11, 0.22)'
    );
    const disposables: Array<{ dispose: () => void }> = [envTex, glowTex];

    // Studio lighting + warm candle point light
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.45);
    keyLight.position.set(3.2, 5.2, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(themeRef.current.heartHex, 0.9);
    rimLight.position.set(-4, 2.5, -3.5);
    scene.add(rimLight);

    const candleLight = new THREE.PointLight(0xffb85c, 2.2, 8, 1.6);
    candleLight.position.set(0, 1.85, 0.4);
    scene.add(candleLight);

    // Cake stand & frosted tiers
    const cakeGroup = new THREE.Group();
    cakeGroup.position.set(0, -0.35, 0);
    scene.add(cakeGroup);

    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e6b85c'),
      metalness: 0.85,
      roughness: 0.24,
    });
    const bottomFrostingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff5f7'),
      roughness: 0.48,
      metalness: 0.04,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
    });
    const topFrostingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex).lerp(new THREE.Color('#ffffff'), 0.52),
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.35,
    });
    const dripMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.ribbonHex || themeRef.current.heartHex),
      roughness: 0.25,
      metalness: 0.08,
      clearcoat: 0.72,
    });
    const candleWaxMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fde68a'),
      roughness: 0.4,
      metalness: 0.05,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.96,
    });
    disposables.push(
      goldMat,
      bottomFrostingMat,
      topFrostingMat,
      dripMat,
      candleWaxMat,
      flameMat
    );

    // Pedestal stand
    const plateGeo = new THREE.CylinderGeometry(1.78, 1.68, 0.1, 40);
    const stemGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.75, 24);
    const footGeo = new THREE.CylinderGeometry(0.85, 0.95, 0.1, 32);
    const tier1Geo = new THREE.CylinderGeometry(1.38, 1.42, 0.78, 40);
    const tier2Geo = new THREE.CylinderGeometry(0.92, 0.95, 0.64, 36);
    const dripBeadGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const candleGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.56, 14);
    const flameGeo = new THREE.ConeGeometry(0.065, 0.2, 12);
    disposables.push(
      plateGeo,
      stemGeo,
      footGeo,
      tier1Geo,
      tier2Geo,
      dripBeadGeo,
      candleGeo,
      flameGeo
    );

    const plate = new THREE.Mesh(plateGeo, goldMat);
    plate.position.y = -0.05;
    cakeGroup.add(plate);

    const stem = new THREE.Mesh(stemGeo, goldMat);
    stem.position.y = -0.46;
    cakeGroup.add(stem);

    const foot = new THREE.Mesh(footGeo, goldMat);
    foot.position.y = -0.84;
    cakeGroup.add(foot);

    const tier1 = new THREE.Mesh(tier1Geo, bottomFrostingMat);
    tier1.position.y = 0.39;
    cakeGroup.add(tier1);

    const tier2 = new THREE.Mesh(tier2Geo, topFrostingMat);
    tier2.position.y = 1.1;
    cakeGroup.add(tier2);

    // Decorative frosting pearl rings around both tiers
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const bead = new THREE.Mesh(dripBeadGeo, dripMat);
      bead.position.set(Math.cos(angle) * 1.36, 0.74, Math.sin(angle) * 1.36);
      bead.scale.set(0.95, 1.35, 0.95);
      cakeGroup.add(bead);
    }

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const bead = new THREE.Mesh(dripBeadGeo, goldMat);
      bead.position.set(Math.cos(angle) * 0.9, 1.39, Math.sin(angle) * 0.9);
      bead.scale.set(0.65, 0.65, 0.65);
      cakeGroup.add(bead);
    }

    // 5 candles with flames & halos
    interface CandleEntry {
      flame: THREE.Mesh;
      halo: THREE.Sprite;
      phase: number;
      extinguishedAt: number;
    }

    const candles: CandleEntry[] = [];
    const candleOffsets = [
      { x: 0, z: 0 },
      { x: -0.42, z: -0.22 },
      { x: 0.42, z: -0.22 },
      { x: -0.34, z: 0.34 },
      { x: 0.34, z: 0.34 },
    ];

    candleOffsets.forEach((pos, idx) => {
      const candle = new THREE.Mesh(candleGeo, candleWaxMat);
      candle.position.set(pos.x, 1.68, pos.z);
      cakeGroup.add(candle);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(pos.x, 2.07, pos.z);
      cakeGroup.add(flame);

      const haloMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffc66d,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(haloMat);
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(pos.x, 2.06, pos.z);
      halo.scale.set(0.68, 0.68, 1);
      cakeGroup.add(halo);

      candles.push({
        flame,
        halo,
        phase: idx * 1.35,
        extinguishedAt: idx * 0.14,
      });
    });

    // Sparkle & blow-out smoke instanced particles
    const particleCount = isSoftwareGl ? 70 : 140;
    const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    disposables.push(sparkGeo, sparkMat);

    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, particleCount);
    sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(sparks);

    const sparkState = Array.from({ length: particleCount }, (_, idx) => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.35 + Math.random() * 2.2;
      return {
        x: Math.cos(angle) * radius,
        y: -0.6 + Math.random() * 3.1,
        z: Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 0.025,
        vy: 0.008 + Math.random() * 0.02,
        vz: (Math.random() - 0.5) * 0.025,
        scale: 0.4 + Math.random() * 0.9,
        phase: idx * 0.4,
      };
    });

    const pColors = themeRef.current.particleColors;
    for (let i = 0; i < particleCount; i++) {
      _color.set(pColors[i % pColors.length]);
      sparks.setColorAt(i, _color);
    }
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;

    // Interactive click raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(cakeGroup, true);
      setHovered(hits.length > 0 && stageRef.current === 'idle');
    };
    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(cakeGroup, true);
      if (hits.length > 0 && stageRef.current === 'idle') {
        onClickRef.current();
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let blowTimer = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const st = stageRef.current;

      // Gentle celebration cake rotation
      if (!prefersReduced) {
        cakeGroup.rotation.y += dt * (st === 'celebrate' || st === 'ready' ? 0.55 : 0.24);
        cakeGroup.position.y = -0.35 + Math.sin(t * 1.4) * 0.04;
      }

      if (st === 'blowing' || st === 'celebrate' || st === 'ready') {
        blowTimer += dt;
      } else {
        blowTimer = 0;
      }

      // Update candle flames (flicker -> lean in breeze -> blow out -> wisps)
      let litCount = 0;
      candles.forEach((c) => {
        if (st === 'idle' || st === 'wishing') {
          litCount++;
          const flicker = 0.88 + Math.sin(t * 11 + c.phase) * 0.16;
          c.flame.visible = true;
          c.flame.scale.set(flicker, 0.92 + Math.cos(t * 9 + c.phase) * 0.14, flicker);
          c.flame.rotation.z =
            st === 'wishing'
              ? Math.sin(t * 18 + c.phase) * 0.28
              : Math.sin(t * 4.5 + c.phase) * 0.08;
          c.halo.visible = true;
          c.halo.scale.setScalar(0.65 + Math.sin(t * 8 + c.phase) * 0.09);
        } else if (st === 'blowing' && blowTimer < c.extinguishedAt + 0.35) {
          litCount++;
          const fade = Math.max(0, 1 - Math.max(0, blowTimer - c.extinguishedAt) / 0.35);
          c.flame.visible = fade > 0.04;
          c.flame.rotation.z = 0.65;
          c.flame.scale.setScalar(fade);
          c.halo.visible = fade > 0.05;
          c.halo.scale.setScalar(0.6 * fade);
        } else {
          c.flame.visible = false;
          c.halo.visible = false;
        }
      });

      candleLight.intensity = litCount > 0 ? 1.8 + Math.sin(t * 10) * 0.25 : 0.35;

      // Update celebratory sparkles
      const burstBoost = st === 'celebrate' || st === 'ready' ? 2.4 : st === 'blowing' ? 1.8 : 1;
      for (let i = 0; i < particleCount; i++) {
        const s = sparkState[i];
        if (!prefersReduced) {
          s.y += s.vy * burstBoost;
          s.x += s.vx * burstBoost + Math.sin(t + s.phase) * 0.003;
          s.z += s.vz * burstBoost;
          if (s.y > 3.0) {
            s.y = -0.8;
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.3 + Math.random() * 2.1;
            s.x = Math.cos(ang) * rad;
            s.z = Math.sin(ang) * rad;
          }
        }
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(t + s.phase, t * 1.2 + s.phase, 0);
        const pulse = s.scale * (0.7 + Math.sin(t * 3.5 + s.phase) * 0.35);
        _dummy.scale.setScalar(pulse);
        _dummy.updateMatrix();
        sparks.setMatrixAt(i, _dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, animate, (id) => {
          rafId = id;
        });
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
        <button
          type="button"
          onClick={onCakeClick}
          className="px-6 py-4 rounded-2xl border text-base font-medium cursor-pointer"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            color: theme.textPrimary,
          }}
        >
          Make a Wish & Blow Candles 🎂
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${hovered ? 'cursor-pointer' : 'cursor-default'}`}
      aria-label="Interactive 3D birthday cake"
    />
  );
}
