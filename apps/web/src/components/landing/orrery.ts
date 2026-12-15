import * as THREE from 'three';
import { dialUrl } from './dial';

// A decorative orrery. Positions are art-directed, never used for a Kundali.
const tau = 2 * Math.PI;

function planetTexture(banded: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(512, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 512; x++) {
      const u = x * tau / 512;
      const wave = y + 1.4 * Math.sin(u * 4 + y / 8) + Math.sin(u * 13 + y);
      const n = banded
        ? Math.sin(wave * .21) + .6 * Math.cos(wave * .73) + .25 * Math.sin(2 * wave)
        : Math.sin(u * 11 + Math.cos(y * .15) * 3) * Math.cos(wave / 6) + .48 * Math.sin(u * 34 + wave);
      const v = 185 + n * 36 + (Math.random() - .5) * (banded ? 22 : 85);
      const k = (y * 512 + x) * 4;
      image.data[k] = v + (banded ? 15 : 0);
      image.data[k + 1] = v;
      image.data[k + 2] = v - (banded ? 21 : 0);
      image.data[k + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function buildOrrery(canvas: HTMLCanvasElement) {
  const loader = new THREE.TextureLoader();
  const [dial, sun, rashis] = await Promise.all([
    loader.loadAsync(dialUrl), loader.loadAsync('/images/surya.webp'), loader.loadAsync('/images/rashis.webp'),
  ]);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 60);
  camera.position.z = 20;
  const scene = new THREE.Scene();
  const world = new THREE.Group();
  const wheel = new THREE.Group();
  scene.add(world);
  world.add(wheel);
  const stone = planetTexture(false);
  const bands = planetTexture(true);
  dial.colorSpace = sun.colorSpace = THREE.SRGBColorSpace;
  const dialMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.56, 7.56),
    new THREE.MeshBasicMaterial({ map: dial, transparent: true, alphaTest: .03 }));
  wheel.add(dialMesh);
  rashis.colorSpace = THREE.SRGBColorSpace;
  const figureMaterial = new THREE.MeshBasicMaterial({ map: rashis, alphaTest: .66, transparent: true });
  const figures = Array.from({ length: 12 }, (_, i) => {
    const shape = new THREE.PlaneGeometry(.66, .66);
    const uv = shape.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, (i % 4 + uv.getX(j)) / 4, (2 - Math.floor(i / 4) + uv.getY(j)) / 3);
    }
    const figure = new THREE.Mesh(shape, figureMaterial);
    const theta = i * tau / 12;
    figure.position.set(2.81 * Math.sin(theta), 2.81 * Math.cos(theta), .06);
    wheel.add(figure);
    return figure;
  });

  const gold = new THREE.MeshStandardMaterial({ color: 0xffb851, roughness: .31, metalness: .55 });
  const key = new THREE.DirectionalLight(0xfff0cc, 3.6);
  key.position.set(-5, 7, 4);
  const rim = new THREE.DirectionalLight(0xffa044, 3);
  rim.position.set(5, -3, -3);
  scene.add(key, rim, new THREE.AmbientLight(0xffeadf, .28), new THREE.PointLight(0xffbb61, 29));
  for (const r of [2.35, 3.2, 3.5]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(r, .021, 8, 200), gold);
    hoop.position.z = .035;
    wheel.add(hoop);
  }

  // A raised central boss; the black space between the gilded rays is keyed out.
  const relief = new THREE.PlaneGeometry(3.55, 3.55, 64, 64);
  const pos = relief.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    pos.setZ(i, .11 + .46 * Math.max(0, 1 - r * r));
  }
  const sunMesh = new THREE.Mesh(relief, new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { sun: { value: sun } },
    vertexShader: `
      varying vec2 tex;
      void main(){tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D sun;
      void main(){
        vec3 c=texture2D(sun,tex).rgb;
        if(c.r < .008) discard;
        gl_FragColor=vec4(c, smoothstep(.008,.09,c.r));
        #include <colorspace_fragment>
      }
    `,
  }));
  world.add(sunMesh);

  // Inclined tracks carry lit spheres above and behind the dial.
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  function orbit(radius: number, tilt: number, angle: number, opacity: number) {
    const group = new THREE.Group();
    group.rotation.order = 'ZXY';
    group.rotation.x = tilt;
    group.rotation.z = angle;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .0065, 5, 256),
      new THREE.MeshBasicMaterial({ color: 0xffcf81, transparent: true, opacity, depthWrite: false }));
    group.add(ring);
    world.add(group);
    return group;
  }
  const tracks = [orbit(4.17, .18, 0, .6), orbit(4.79, 1.1, .49, .6), orbit(4.88, -.93, -.38, .45)];
  const planets = [
    { radius: 4.17, phase: .84, speed: .021, size: .45, color: 0xffe0aa, track: 0, rings: true },
    { radius: 4.17, phase: 2.35, speed: .021, size: .29, color: 0xeee7df, track: 0 },
    { radius: 4.17, phase: 4.95, speed: .021, size: .19, color: 0xffc978, track: 0 },
    { radius: 4.79, phase: 3.26, speed: -.034, size: .41, color: 0xffbd8f, track: 1, bands: true },
    { radius: 4.79, phase: .17, speed: -.034, size: .135, color: 0xffdcac, track: 1 },
    { radius: 4.88, phase: -.43, speed: .039, size: .285, color: 0xe97443, track: 2 },
    { radius: 4.88, phase: 3.45, speed: .039, size: .16, color: 0xe9aa64, track: 2 },
  ].map(spec => {
    const body = new THREE.Group();
    tracks[spec.track].add(body);
    const map = spec.bands || spec.rings ? bands : stone;
    const globe = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({
      color: spec.color, roughness: .85, map, bumpMap: map, bumpScale: spec.rings ? .006 : .035,
    }));
    globe.scale.setScalar(spec.size);
    body.add(globe);
    if (spec.rings) {
      for (const [a, b, opacity] of [[1.22, 1.38, .45], [1.39, 1.76, .9], [1.82, 1.96, .7], [2, 2.08, .34]]) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(spec.size * a, spec.size * b, 96),
          new THREE.MeshBasicMaterial({ color: 0xffd49a, side: THREE.DoubleSide, transparent: true, opacity }));
        ring.rotation.x = 1.29;
        body.add(ring);
      }
    }
    body.quaternion.copy(tracks[spec.track].quaternion).invert();
    body.rotateZ(spec.bands ? -.29 : .43);
    return { ...spec, body, globe };
  });

  let paused = false, visible = false, frame = 0, last = 0, elapsed = 0;
  let dragX: number | null = null, spin = 0, pitch = 0, yaw = 0;
  function draw() {
    world.rotation.set(-.065 + pitch, -.14 + yaw + .045 * Math.sin(elapsed * .35), 0);
    wheel.rotation.z = spin - .014 * elapsed;
    // Keep all figures upright as the observer turns the wheel.
    for (const figure of figures) figure.rotation.z = -wheel.rotation.z;
    for (const p of planets) {
      const theta = p.phase + elapsed * p.speed + spin * .7;
      p.body.position.set(p.radius * Math.cos(theta), p.radius * Math.sin(theta), 0);
      p.globe.rotation.y = elapsed * .14;
    }
    renderer.render(scene, camera);
  }
  function animate(now: number) {
    if (now - last >= 1000 / 32) {
      elapsed += Math.min((now - last) / 1000, .06);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(animate);
  }
  function resize() {
    const density = Math.max(1.4, Math.min(2, window.devicePixelRatio));
    const size = Math.max(1, Math.round(canvas.clientWidth * density));
    renderer.setSize(size, size, false);
    draw();
  }
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    dragX = e.clientX;
  }
  function move(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    if (dragX !== null) {
      spin += (e.clientX - dragX) * tau / rect.width;
      dragX = e.clientX;
    }
    if (!paused) {
      yaw = ((e.clientX - rect.left) / rect.width - .5) * .42;
      pitch = ((e.clientY - rect.top) / rect.height - .5) * .4;
    } else if (dragX !== null) draw();
  }
  function up() { dragX = null; }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  const bounds = new ResizeObserver(resize);
  bounds.observe(canvas);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('lostpointercapture', up);
  resize();
  return {
    setPaused(value: boolean) { paused = value; schedule(); },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      bounds.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('lostpointercapture', up);
      const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>([dial, sun, rashis, bands, stone]);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          resources.add(object.geometry);
          resources.add(object.material);
        }
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
