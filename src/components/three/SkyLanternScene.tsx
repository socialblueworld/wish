import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

export type LanternStage = 'idle' | 'lighting' | 'rising' | 'celebrate' | 'ready';

interface SkyLanternSceneProps {
  theme: ThemePalette;
  stage: LanternStage;
  onLanternClick: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function SkyLanternScene({ theme, stage, onLanternClick }: SkyLanternSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<LanternStage>(stage);
  stageRef.current = stage;

  const themeRef = useRef<ThemePalette>(theme);
  themeRef.current = theme;

  const onClickRef = useRef(onLanternClick);
  onClickRef.current = onLanternClick;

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

    camera.position.set(0, 0.3, 7.6);
    camera.lookAt(0, 0.4, 0);

    const glowTex = createSoftGlowTexture(
      'rgba(255, 224, 150, 0.96)',
      'rgba(245, 158, 11, 0.25)'
    );

    const disposables: Array<{ dispose: () => void }> = [envTex, glowTex];

    // Paper shade & warm inner core materials
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff1d6'),
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.45,
      roughness: 0.72,
      metalness: 0.02,
      transmission: 0.28,
      thickness: 0.4,
      side: THREE.DoubleSide,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b45309'),
      roughness: 0.45,
      metalness: 0.4,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fde68a'),
    });
    disposables.push(shadeMat, rimMat, flameMat);

    // Reusable geometries
    const shadeGeo = new THREE.CylinderGeometry(0.54, 0.34, 1.05, 18, 1, true);
    const capGeo = new THREE.CircleGeometry(0.54, 18);
    const rimGeo = new THREE.TorusGeometry(0.34, 0.02, 8, 24);
    const flameGeo = new THREE.SphereGeometry(0.11, 14, 12);
    disposables.push(shadeGeo, capGeo, rimGeo, flameGeo);

    const lanternSpecs = [
      { x: 0, y: -0.3, z: 0.7, scale: 1.15, phase: 0.1, speed: 1.0 },
      { x: -1.75, y: 0.25, z: -0.5, scale: 0.85, phase: 1.4, speed: 0.92 },
      { x: 1.85, y: 0.1, z: -0.7, scale: 0.88, phase: 2.6, speed: 1.08 },
      { x: -1.05, y: -0.95, z: -1.35, scale: 0.72, phase: 3.9, speed: 0.86 },
      { x: 1.15, y: -0.85, z: -1.5, scale: 0.74, phase: 5.1, speed: 0.96 },
      { x: 0.15, y: 1.45, z: -2.1, scale: 0.58, phase: 2.0, speed: 0.8 },
    ];

    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    const lanterns = lanternSpecs.map((spec) => {
      const g = new THREE.Group();
      g.position.set(spec.x, spec.y, spec.z);
      g.scale.setScalar(spec.scale);

      const shade = new THREE.Mesh(shadeGeo, shadeMat);
      g.add(shade);

      const cap = new THREE.Mesh(capGeo, shadeMat);
      cap.position.y = 0.525;
      cap.rotation.x = -Math.PI / 2;
      g.add(cap);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = -0.52;
      rim.rotation.x = Math.PI / 2;
      g.add(rim);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = -0.34;
      g.add(flame);

      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const halo = new THREE.Sprite(spriteMat);
      halo.scale.set(2.3, 2.3, 1);
      halo.position.y = -0.05;
      g.add(halo);
      disposables.push(spriteMat);

      masterGroup.add(g);
      return { group: g, spec, spriteMat, flame };
    });

    // Golden rising embers (InstancedMesh)
    const EMBER_COUNT = 54;
    const emberGeo = new THREE.OctahedronGeometry(0.045, 0);
    const emberMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    const embers = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
    embers.frustumCulled = false;
    scene.add(embers);
    disposables.push(emberGeo, emberMat);

    const emberData = Array.from({ length: EMBER_COUNT }, (_, i) => ({
      x: (Math.random() - 0.5) * 6.5,
      y: (Math.random() - 0.5) * 5.2,
      z: -2.2 + Math.random() * 2.5,
      spd: 0.35 + Math.random() * 0.65,
      scale: 0.5 + Math.random() * 0.9,
      color: i % 3 === 0 ? '#fde68a' : themeRef.current.particleColors[i % 3],
    }));

    emberData.forEach((e, idx) => {
      _dummy.position.set(e.x, e.y, e.z);
      _dummy.scale.setScalar(e.scale);
      _dummy.updateMatrix();
      embers.setMatrixAt(idx, _dummy.matrix);
      _color.set(e.color);
      embers.setColorAt(idx, _color);
    });
    embers.instanceMatrix.needsUpdate = true;
    if (embers.instanceColor) embers.instanceColor.needsUpdate = true;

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
        const hits = raycaster.intersectObject(masterGroup, true);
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
      const hits = raycaster.intersectObject(masterGroup, true);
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
    let igniteLevel = 0;
    let riseLevel = 0;

    const animate = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      elapsed += delta;

      const cur = stageRef.current;
      const motionMult = prefersReduced ? 0.18 : 1;

      if (cur !== 'idle') {
        igniteLevel = THREE.MathUtils.damp(igniteLevel, 1, 3.8, delta);
      }
      if (cur === 'rising' || cur === 'celebrate' || cur === 'ready') {
        riseLevel = THREE.MathUtils.damp(riseLevel, 1, 1.4, delta);
      }

      shadeMat.emissiveIntensity = 0.42 + igniteLevel * 0.95;

      masterGroup.rotation.y = THREE.MathUtils.damp(
        masterGroup.rotation.y,
        pointerX * 0.14,
        3.5,
        delta
      );
      masterGroup.rotation.x = THREE.MathUtils.damp(
        masterGroup.rotation.x,
        pointerY * -0.07,
        3.5,
        delta
      );

      lanterns.forEach((l, i) => {
        const swayX = Math.sin(elapsed * 0.85 + l.spec.phase) * 0.16 * motionMult;
        const bobY = Math.sin(elapsed * 1.3 + l.spec.phase) * 0.09 * motionMult;
        const ascent = riseLevel * (2.6 + (i % 3) * 0.75) * l.spec.speed;
        l.group.position.x = l.spec.x + swayX;
        l.group.position.y = l.spec.y + bobY + ascent;
        l.group.rotation.z = Math.sin(elapsed * 0.9 + l.spec.phase) * 0.06;
        l.group.rotation.y = elapsed * 0.25 + l.spec.phase;

        const flicker = 0.92 + Math.sin(elapsed * 9 + l.spec.phase) * 0.12;
        l.flame.scale.setScalar((0.75 + igniteLevel * 0.65) * flicker);
        l.spriteMat.opacity = (0.38 + igniteLevel * 0.52) * flicker;
      });

      const emberSpeedMult = cur === 'idle' ? 1 : 2.2;
      emberData.forEach((e, idx) => {
        const yWrapped =
          ((e.y + elapsed * e.spd * emberSpeedMult * motionMult + 2.8) % 5.6) - 2.8;
        const driftX = e.x + Math.sin(elapsed * 0.9 + idx) * 0.18;
        _dummy.position.set(driftX, yWrapped, e.z);
        _dummy.rotation.set(elapsed + idx, elapsed * 0.7, 0);
        const s = e.scale * (0.75 + igniteLevel * 0.55);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        embers.setMatrixAt(idx, _dummy.matrix);
      });
      embers.instanceMatrix.needsUpdate = true;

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
          onClick={onLanternClick}
          className="px-6 py-4 rounded-2xl border text-base font-medium cursor-pointer"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            color: theme.textPrimary,
          }}
        >
          Tap to light & release wish lanterns
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative"
      style={{ cursor: hovered && stage === 'idle' ? 'pointer' : 'default' }}
      aria-label="Interactive 3D sky lanterns"
    />
  );
}
