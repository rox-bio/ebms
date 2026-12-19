import { animate as animeAnimate, stagger } from 'animejs';
import { TRICOLOR_HEX } from '../config.js';

export function mountTricolorRibbon(container) {
  const wrapper = document.createElement('div');
  wrapper.className =
    'pointer-events-none fixed bottom-0 left-0 z-0 w-[280px] h-[180px] sm:w-[380px] sm:h-[220px] opacity-85 dark:opacity-65 overflow-hidden';
  wrapper.setAttribute('aria-hidden', 'true');
  container.appendChild(wrapper);

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isLowPower =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    window.innerWidth < 640;

  if (prefersReduced || isLowPower) {
    return mountSvgFallback(wrapper, prefersReduced);
  }

  let cleanup = () => wrapper.remove();
  let cancelled = false;

  // Lazy-load Three.js on desktop / capable devices
  import('three')
    .then((THREE) => {
      if (cancelled) return;
      const width = wrapper.clientWidth || 380;
      const height = wrapper.clientHeight || 220;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      wrapper.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0, 5.2);

      // Build 3 parallel ribbon bands: Blue 45%, Red 45%, Yellow 10%
      const bands = [
        { color: TRICOLOR_HEX.blue, yOffset: 0.38, thickness: 0.45 },
        { color: TRICOLOR_HEX.yellow, yOffset: 0.0, thickness: 0.10 },
        { color: TRICOLOR_HEX.red, yOffset: -0.38, thickness: 0.45 },
      ];

      const meshes = bands.map((b) => {
        const geom = new THREE.PlaneGeometry(6.8, b.thickness * 1.15, 44, 1);
        const mat = new THREE.MeshBasicMaterial({
          color: b.color,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.y = b.yOffset - 0.65;
        mesh.rotation.z = 0.22;
        scene.add(mesh);
        return { mesh, geom, basePos: geom.attributes.position.array.slice() };
      });

      let speedBoost = 1;
      const onPointerMove = (e) => {
        const nearBottomLeft = e.clientX < 420 && e.clientY > window.innerHeight - 280;
        speedBoost = nearBottomLeft ? 2.1 : 1;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      let time = 0;
      let rafId = null;
      const animateLoop = () => {
        if (document.hidden) {
          rafId = requestAnimationFrame(animateLoop);
          return;
        }
        time += 0.018 * speedBoost;
        meshes.forEach((item, idx) => {
          const pos = item.geom.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = item.basePos[i * 3];
            const y = item.basePos[i * 3 + 1];
            const wave = Math.sin(x * 1.15 + time + idx * 0.45) * 0.22;
            pos.setXYZ(i, x, y + wave, Math.cos(x * 0.9 + time) * 0.15);
          }
          pos.needsUpdate = true;
        });
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(animateLoop);
      };
      rafId = requestAnimationFrame(animateLoop);

      cleanup = () => {
        cancelled = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onPointerMove);
        meshes.forEach((m) => {
          m.geom.dispose();
          m.mesh.material.dispose();
        });
        renderer.dispose();
        wrapper.remove();
      };
    })
    .catch(() => {
      if (!cancelled) cleanup = mountSvgFallback(wrapper, false);
    });

  return () => {
    cancelled = true;
    cleanup();
  };
}

function mountSvgFallback(wrapper, reducedMotion) {
  wrapper.innerHTML = `
    <svg viewBox="0 0 380 220" class="w-full h-full">
      <path class="rb-blue" d="M-20,165 C80,105 180,210 370,130" stroke="${TRICOLOR_HEX.blue}" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.55"/>
      <path class="rb-yellow" d="M-20,182 C85,122 185,225 370,145" stroke="${TRICOLOR_HEX.yellow}" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.8"/>
      <path class="rb-red" d="M-20,198 C90,138 190,240 370,162" stroke="${TRICOLOR_HEX.red}" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.55"/>
    </svg>
  `;

  if (!reducedMotion) {
    animeAnimate(wrapper.querySelectorAll('path'), {
      translateY: [-6, 6],
      alternate: true,
      loop: true,
      ease: 'inOutSine',
      duration: 3200,
      delay: stagger(200),
    });
  }

  return () => wrapper.remove();
}
