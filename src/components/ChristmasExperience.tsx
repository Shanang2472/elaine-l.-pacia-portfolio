import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Lightbulb, Snowflake, Sparkles } from 'lucide-react';
import * as THREE from 'three';

type SceneControls = {
  toggleLights: () => void;
  toggleSnow: () => void;
  toggleFireplace: () => void;
  fireworks: () => void;
  rotate: (direction: number) => void;
  zoom: (distance: number) => void;
};

const NEEDLE_COUNT = 7600;
const SNOW_COUNT = 900;

function makeNeedles(tree: THREE.Group) {
  const geometry = new THREE.ConeGeometry(0.018, 0.24, 4);
  const material = new THREE.MeshStandardMaterial({
    color: '#34794d',
    roughness: 0.88,
    vertexColors: true,
  });
  const needles = new THREE.InstancedMesh(geometry, material, NEEDLE_COUNT);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 19371;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const shades = ['#164a32', '#1b5939', '#246b43', '#34794d', '#488958'];

  for (let index = 0; index < NEEDLE_COUNT; index += 1) {
    const height = 0.95 + random() * 6.7;
    const radiusAtHeight = 2.48 * (1 - (height - 0.85) / 7.15);
    const radius = radiusAtHeight * (0.25 + random() * 0.78);
    const angle = random() * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    dummy.rotation.set(
      -0.5 - random() * 0.7,
      angle + (random() - 0.5) * 0.75,
      (random() - 0.5) * 0.7,
    );
    dummy.scale.set(0.7 + random() * 0.7, 0.7 + random() * 1.4, 0.7 + random() * 0.7);
    dummy.updateMatrix();
    needles.setMatrixAt(index, dummy.matrix);
    color.set(shades[Math.floor(random() * shades.length)]);
    needles.setColorAt(index, color);
  }

  needles.instanceMatrix.needsUpdate = true;
  if (needles.instanceColor) needles.instanceColor.needsUpdate = true;
  tree.add(needles);
}

function makeStar() {
  const shape = new THREE.Shape();
  const outer = 0.58;
  const inner = 0.25;
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outer : inner;
    const angle = Math.PI / 2 + (point * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  const star = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: '#ffe9a8',
      emissive: '#ffb72f',
      emissiveIntensity: 2.4,
      metalness: 0.75,
      roughness: 0.2,
    }),
  );
  star.position.y = 8.02;
  star.rotation.y = Math.PI;
  return star;
}

function addRoom(scene: THREE.Scene, fireplaceLight: THREE.PointLight) {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 16),
    new THREE.MeshStandardMaterial({ color: '#17263a', roughness: 0.95 }),
  );
  wall.position.set(0, 6, -6.4);
  scene.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshStandardMaterial({ color: '#362c2a', roughness: 0.34, metalness: 0.12 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const window = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 3.8),
    new THREE.MeshBasicMaterial({ color: '#132c48' }),
  );
  glass.position.z = -6.2;
  window.add(glass);
  const stars = new THREE.Group();
  for (let index = 0; index < 95; index += 1) {
    const point = new THREE.Mesh(
      new THREE.SphereGeometry(0.012 + Math.random() * 0.022, 5, 5),
      new THREE.MeshBasicMaterial({ color: index % 8 === 0 ? '#b9dcff' : '#fff1c7' }),
    );
    point.position.set((Math.random() - 0.5) * 4.25, (Math.random() - 0.5) * 3.55, -6.12);
    stars.add(point);
  }
  window.add(stars);
  window.position.set(-4.4, 5.25, 0);
  scene.add(window);

  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#603e2c', roughness: 0.65 });
  const frameParts: Array<{ x: number; y: number; width: number; height: number }> = [
    { x: -2.31, y: 0, width: 0.12, height: 4.05 },
    { x: 2.31, y: 0, width: 0.12, height: 4.05 },
    { x: 0, y: -1.96, width: 4.75, height: 0.12 },
    { x: 0, y: 1.96, width: 4.75, height: 0.12 },
  ];
  for (const frame of frameParts) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(frame.width, frame.height, 0.16), frameMaterial);
    rail.position.set(-4.4 + frame.x, 5.25 + frame.y, -6.05);
    scene.add(rail);
  }
  const crossbarV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.85, 0.12), frameMaterial);
  crossbarV.position.set(-4.4, 5.25, -5.98);
  scene.add(crossbarV);
  const crossbarH = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.08, 0.12), frameMaterial);
  crossbarH.position.set(-4.4, 5.25, -5.98);
  scene.add(crossbarH);

  const fireplace = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#493b37', roughness: 0.8 });
  const firebox = new THREE.MeshStandardMaterial({ color: '#100c10', roughness: 1, emissive: '#a92f14', emissiveIntensity: 0.8 });
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.34, 0.72), stone);
  mantle.position.set(0, 2.32, 0);
  fireplace.add(mantle);
  const surround = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.1, 0.5), stone);
  surround.position.set(0, 1.22, 0);
  fireplace.add(surround);
  const opening = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.25, 0.06), firebox);
  opening.position.set(0, 1.22, 0.28);
  fireplace.add(opening);
  const flames = new THREE.Group();
  for (let index = 0; index < 5; index += 1) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.13 + (index % 2) * 0.04, 0.62 + (index % 3) * 0.12, 9),
      new THREE.MeshBasicMaterial({ color: index % 2 === 0 ? '#ff7433' : '#ffc44d' }),
    );
    flame.position.set(-0.65 + index * 0.32, 0.65, 0.48);
    flames.add(flame);
  }
  fireplace.add(flames);
  for (const side of [-1, 1]) {
    for (let brick = 0; brick < 4; brick += 1) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.45, 0.55), stone);
      block.position.set(side * (1.42 + (brick % 2) * 0.02), 0.45 + brick * 0.49, 0.02);
      fireplace.add(block);
    }
  }
  fireplace.position.set(-4.7, 0, -3.2);
  scene.add(fireplace);
  fireplaceLight.position.set(-4.7, 1.4, -2.6);
  return { fireplace, fireplaceLight, flames };
}

function addPresents(tree: THREE.Group) {
  const presents = new THREE.Group();
  const boxes = [
    { x: -0.8, z: 0.35, width: 1.2, height: 0.72, depth: 0.85, color: '#8f1f2c' },
    { x: 0.65, z: 0.35, width: 1.05, height: 0.95, depth: 0.82, color: '#174d39' },
    { x: 0.1, z: 1.02, width: 0.84, height: 0.62, depth: 0.72, color: '#b9853d' },
  ];
  for (const box of boxes) {
    const gift = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(box.width, box.height, box.depth),
      new THREE.MeshStandardMaterial({
        color: box.color,
        roughness: 0.25,
        metalness: 0.22,
      }),
    );
    body.position.y = box.height / 2;
    gift.add(body);
    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: '#f1cf7b',
      metalness: 0.76,
      roughness: 0.2,
      emissive: '#b67a23',
      emissiveIntensity: 0.25,
    });
    const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(box.width * 0.13, box.height + 0.02, box.depth + 0.02), ribbonMaterial);
    ribbonX.position.y = box.height / 2;
    gift.add(ribbonX);
    const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(box.width + 0.02, box.height + 0.02, box.depth * 0.13), ribbonMaterial);
    ribbonZ.position.y = box.height / 2;
    gift.add(ribbonZ);
    gift.position.set(box.x, 0, box.z);
    presents.add(gift);
  }
  tree.add(presents);
}

export function ChristmasExperience() {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<SceneControls | null>(null);
  const [lightsOn, setLightsOn] = useState(true);
  const [snowOn, setSnowOn] = useState(true);
  const [fireplaceOn, setFireplaceOn] = useState(true);
  const [ready, setReady] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (error) {
      console.error('Unable to initialize the interactive Christmas scene.', error);
      setSceneUnavailable(true);
      setReady(false);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111b2b');
    scene.fog = new THREE.FogExp2('#111b2b', 0.018);
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(0, 4.55, 17.5);
    camera.lookAt(0, 4.05, 0);

    scene.add(new THREE.HemisphereLight('#cfdeff', '#271a18', 1.35));
    const moon = new THREE.DirectionalLight('#b7d4ff', 2.2);
    moon.position.set(-7, 11, 6);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.left = -12;
    moon.shadow.camera.right = 12;
    moon.shadow.camera.top = 12;
    moon.shadow.camera.bottom = -12;
    moon.shadow.camera.far = 30;
    scene.add(moon);
    const warmFill = new THREE.PointLight('#ffbb66', 420, 20, 2);
    warmFill.position.set(3.8, 4.6, 3.8);
    scene.add(warmFill);
    const fireplaceLight = new THREE.PointLight('#ff702e', 280, 9, 2);
    const room = addRoom(scene, fireplaceLight);
    scene.add(fireplaceLight);

    const tree = new THREE.Group();
    tree.position.set(1.8, 0, -0.3);
    scene.add(tree);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.36, 1.2, 12),
      new THREE.MeshStandardMaterial({ color: '#68452d', roughness: 0.92 }),
    );
    trunk.position.y = 0.6;
    trunk.castShadow = true;
    tree.add(trunk);

    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(2.55, 7.45, 20, 8),
      new THREE.MeshStandardMaterial({ color: '#155538', roughness: 0.96, metalness: 0.02 }),
    );
    foliage.position.y = 4.25;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    tree.add(foliage);
    for (let tier = 0; tier < 9; tier += 1) {
      const progress = tier / 8;
      const branch = new THREE.Mesh(
        new THREE.ConeGeometry(2.7 * (1 - progress * 0.88), 1.55, 18, 1, true),
        new THREE.MeshStandardMaterial({
          color: tier % 2 === 0 ? '#17553a' : '#1c6440',
          roughness: 0.92,
          side: THREE.DoubleSide,
        }),
      );
      branch.position.y = 0.95 + progress * 6.45;
      branch.castShadow = true;
      tree.add(branch);
    }
    makeNeedles(tree);

    const spiralPoints: THREE.Vector3[] = [];
    for (let index = 0; index <= 300; index += 1) {
      const progress = index / 300;
      const angle = progress * Math.PI * 2 * 7.5;
      const radius = 2.48 * (1 - progress * 0.94);
      spiralPoints.push(new THREE.Vector3(Math.cos(angle) * radius, 0.95 + progress * 6.65, Math.sin(angle) * radius));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const garland = new THREE.Mesh(
      new THREE.TubeGeometry(garlandCurve, 380, 0.045, 6, false),
      new THREE.MeshStandardMaterial({ color: '#c18e42', metalness: 0.72, roughness: 0.25, emissive: '#6f451d', emissiveIntensity: 0.28 }),
    );
    tree.add(garland);

    const bulbs: Array<{ mesh: THREE.Mesh; phase: number; light?: THREE.PointLight }> = [];
    const bulbColors = ['#ffe2a0', '#e6434e', '#55c992', '#7cbcff'];
    const bulbGeometry = new THREE.SphereGeometry(0.055, 9, 8);
    for (let index = 0; index < 150; index += 1) {
      const progress = index / 150;
      const angle = progress * Math.PI * 2 * 9.5;
      const radius = 2.52 * (1 - progress * 0.94);
      const bulbColor = bulbColors[index % bulbColors.length];
      const material = new THREE.MeshStandardMaterial({
        color: bulbColor,
        emissive: bulbColor,
        emissiveIntensity: 1.8,
        roughness: 0.18,
      });
      const bulb = new THREE.Mesh(bulbGeometry, material);
      bulb.position.set(Math.cos(angle) * radius, 0.95 + progress * 6.65, Math.sin(angle) * radius);
      tree.add(bulb);
      const light = index % 15 === 0 ? new THREE.PointLight(bulbColor, 4, 2.2, 2) : undefined;
      if (light) {
        light.position.copy(bulb.position);
        tree.add(light);
      }
      bulbs.push({ mesh: bulb, phase: Math.random() * Math.PI * 2, light });
    }

    const ornaments: THREE.Group[] = [];
    const ornamentPalette = ['#a51e2d', '#d2a143', '#174e3c', '#f0d99c'];
    for (let index = 0; index < 34; index += 1) {
      const progress = 0.14 + (index % 17) / 20;
      const angle = index * 2.399;
      const radius = (2.43 * (1 - progress * 0.9)) * (0.88 + Math.random() * 0.12);
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(angle) * radius, 0.95 + progress * 6.65, Math.sin(angle) * radius);
      const size = index % 5 === 0 ? 0.23 : 0.16;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(size, 24, 20),
        new THREE.MeshPhysicalMaterial({
          color: ornamentPalette[index % ornamentPalette.length],
          metalness: 0.82,
          roughness: 0.13,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
        }),
      );
      ball.castShadow = true;
      pivot.add(ball);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(size * 0.22, size * 0.28, 0.1, 10),
        new THREE.MeshStandardMaterial({ color: '#e5c276', metalness: 0.82, roughness: 0.22 }),
      );
      cap.position.y = size + 0.04;
      pivot.add(cap);
      ornaments.push(pivot);
      tree.add(pivot);
    }

    const star = makeStar();
    tree.add(star);
    const starLight = new THREE.PointLight('#ffd979', 85, 6, 2);
    starLight.position.set(0, 8.1, 0);
    tree.add(starLight);
    addPresents(tree);

    const lanterns: THREE.Group[] = [];
    for (const x of [-2.1, 4.1]) {
      const lantern = new THREE.Group();
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.62, 0.38),
        new THREE.MeshPhysicalMaterial({ color: '#ffd796', emissive: '#ff9e38', emissiveIntensity: 0.45, transparent: true, opacity: 0.65, roughness: 0.2 }),
      );
      glass.position.y = 0.58;
      lantern.add(glass);
      const frameMat = new THREE.MeshStandardMaterial({ color: '#55412e', metalness: 0.62, roughness: 0.35 });
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.045), frameMat);
        post.position.set(side * 0.19, 0.58, side * 0.19);
        lantern.add(post);
      }
      const glow = new THREE.PointLight('#ffb34e', 10, 4, 2);
      glow.position.y = 0.6;
      lantern.add(glow);
      lantern.position.set(x, 0, 1.7);
      scene.add(lantern);
      lanterns.push(lantern);
    }

    const candles: THREE.Group[] = [];
    for (const x of [-3.6, 3.35]) {
      const candle = new THREE.Group();
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: '#f0dfc0', roughness: 0.78 }),
      );
      wax.position.y = 0.36;
      candle.add(wax);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#ffb54d' }),
      );
      flame.scale.set(0.68, 1.8, 0.68);
      flame.position.y = 0.83;
      candle.add(flame);
      candle.position.set(x, 0, 1.2);
      scene.add(candle);
      candles.push(candle);
    }

    const snowPositions = new Float32Array(SNOW_COUNT * 3);
    for (let index = 0; index < SNOW_COUNT; index += 1) {
      snowPositions[index * 3] = (Math.random() - 0.5) * 22;
      snowPositions[index * 3 + 1] = Math.random() * 12;
      snowPositions[index * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snow = new THREE.Points(
      snowGeometry,
      new THREE.PointsMaterial({ color: '#f5f8ff', size: 0.055, transparent: true, opacity: 0.76, sizeAttenuation: true }),
    );
    scene.add(snow);

    const fireworkGeometry = new THREE.BufferGeometry();
    const fireworkPositions = new Float32Array(180 * 3);
    fireworkGeometry.setAttribute('position', new THREE.BufferAttribute(fireworkPositions, 3));
    const firework = new THREE.Points(
      fireworkGeometry,
      new THREE.PointsMaterial({ color: '#ffd36d', size: 0.09, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    scene.add(firework);
    let fireworkStarted = 0;
    const triggerFireworks = () => {
      const positions = fireworkGeometry.attributes.position as THREE.BufferAttribute;
      const color = new THREE.Color(['#ffd36d', '#ff5964', '#78d7ac'][Math.floor(Math.random() * 3)]);
      (firework.material as THREE.PointsMaterial).color.copy(color);
      for (let index = 0; index < 180; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const elevation = Math.acos(2 * Math.random() - 1);
        const radius = 1.4 + Math.random() * 2.2;
        positions.setXYZ(
          index,
          4.7 + Math.sin(elevation) * Math.cos(angle) * radius,
          6.8 + Math.cos(elevation) * radius,
          -3.6 + Math.sin(elevation) * Math.sin(angle) * radius,
        );
      }
      positions.needsUpdate = true;
      (firework.material as THREE.PointsMaterial).opacity = 1;
      fireworkStarted = performance.now();
    };

    let lightsEnabled = true;
    let snowEnabled = true;
    let fireplaceEnabled = true;
    let targetRotation = 0;
    controlsRef.current = {
      toggleLights: () => {
        lightsEnabled = !lightsEnabled;
        bulbs.forEach(({ mesh, light }) => {
          mesh.visible = lightsEnabled;
          if (light) light.visible = lightsEnabled;
        });
        star.visible = lightsEnabled;
        starLight.visible = lightsEnabled;
      },
      toggleSnow: () => {
        snowEnabled = !snowEnabled;
        snow.visible = snowEnabled;
      },
      toggleFireplace: () => {
        fireplaceEnabled = !fireplaceEnabled;
        fireplaceLight.visible = fireplaceEnabled;
        room.flames.visible = fireplaceEnabled;
        room.fireplace.traverse((object) => {
          if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial && object.material.color.getHex() === 0x100c10) {
            object.material.emissive.set(fireplaceEnabled ? '#a92f14' : '#000000');
            object.material.emissiveIntensity = fireplaceEnabled ? 0.8 : 0;
          }
        });
      },
      fireworks: triggerFireworks,
      rotate: (direction) => {
        targetRotation += direction * (Math.PI / 6);
      },
      zoom: (distance) => {
        camera.position.z = THREE.MathUtils.clamp(camera.position.z + distance, 10.5, 25);
      },
    };

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', 'Decorative interactive 3D Christmas tree. Use the scene controls to adjust it.');
    canvas.setAttribute('role', 'img');

    const resizeObserver = new ResizeObserver(() => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      if (mount.clientWidth < 640) {
        camera.position.set(1.35, 4.55, 21.5);
        camera.lookAt(1.35, 4.05, 0);
      } else {
        camera.position.set(0, 4.55, 17.5);
        camera.lookAt(0, 4.05, 0);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    });
    resizeObserver.observe(mount);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrame = 0;
    let nextAutomaticFirework = 17 + Math.random() * 18;
    const clock = new THREE.Clock();
    const animate = () => {
      animationFrame = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      if (!reducedMotion && elapsed > nextAutomaticFirework) {
        triggerFireworks();
        nextAutomaticFirework = elapsed + 19 + Math.random() * 25;
      }
      if (!reducedMotion) {
        tree.rotation.y += (targetRotation - tree.rotation.y) * 0.045;
        tree.rotation.y += Math.sin(elapsed * 0.3) * 0.0007;
        ornaments.forEach((ornament, index) => {
          ornament.rotation.y = Math.sin(elapsed * 0.35 + index) * 0.18;
          ornament.rotation.x = Math.cos(elapsed * 0.28 + index) * 0.1;
        });
        lanterns.forEach((lantern, index) => { lantern.rotation.y = Math.sin(elapsed * 0.6 + index) * 0.025; });
        candles.forEach((candle, index) => { candle.children[1].scale.y = 1.8 + Math.sin(elapsed * 8 + index) * 0.2; });
        room.flames.children.forEach((flame, index) => {
          flame.scale.y = 1 + Math.sin(elapsed * 7 + index * 1.8) * 0.14;
          flame.rotation.z = Math.sin(elapsed * 4 + index) * 0.06;
        });
        bulbs.forEach(({ mesh, light, phase }) => {
          const glow = 0.55 + (Math.sin(elapsed * 2.2 + phase) + 1) * 0.65;
          (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = glow;
          if (light) light.intensity = glow * 2.2;
        });
        const positions = snow.geometry.attributes.position as THREE.BufferAttribute;
        for (let index = 0; index < SNOW_COUNT; index += 1) {
          let y = positions.getY(index) - (0.012 + (index % 5) * 0.003);
          if (y < -0.2) y = 11.8;
          positions.setY(index, y);
          positions.setX(index, positions.getX(index) + Math.sin(elapsed * 0.5 + index) * 0.0015);
        }
        positions.needsUpdate = true;
      }
      if (fireworkStarted) {
        const age = (performance.now() - fireworkStarted) / 1700;
        (firework.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - age);
        if (age >= 1) fireworkStarted = 0;
      }
      renderer.render(scene, camera);
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      controlsRef.current = null;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="christmas-experience no-print" aria-label="Interactive Christmas tree experience">
      <div className="christmas-scene" ref={mountRef}>
        {!ready && <div className="christmas-scene-fallback" aria-hidden="true" />}
      </div>
      <div className="christmas-scene-bottom">
        <div className="christmas-controls" aria-label="Christmas scene controls">
          {sceneUnavailable && <span className="christmas-scene-error" role="status">3D scene unavailable in this browser.</span>}
          <button type="button" disabled={!ready} onClick={() => { controlsRef.current?.toggleLights(); setLightsOn((value) => !value); }} aria-pressed={lightsOn} title="Toggle Christmas lights">
            <Lightbulb size={17} /> <span>Lights</span>
          </button>
          <button type="button" disabled={!ready} onClick={() => { controlsRef.current?.toggleSnow(); setSnowOn((value) => !value); }} aria-pressed={snowOn} title="Toggle snowfall">
            <Snowflake size={17} /> <span>Snow</span>
          </button>
          <button type="button" disabled={!ready} onClick={() => { controlsRef.current?.toggleFireplace(); setFireplaceOn((value) => !value); }} aria-pressed={fireplaceOn} title="Toggle fireplace">
            <Flame size={17} /> <span>Fireplace</span>
          </button>
          <button type="button" disabled={!ready} onClick={() => controlsRef.current?.fireworks()} title="Trigger Christmas fireworks">
            <Sparkles size={17} /> <span>Fireworks</span>
          </button>
          <div className="christmas-zoom-controls" aria-label="Rotate controls">
            <button type="button" disabled={!ready} onClick={() => controlsRef.current?.rotate(-1)} aria-label="Rotate tree left" title="Rotate tree left">
              <ChevronLeft size={17} />
            </button>
            <button type="button" disabled={!ready} onClick={() => controlsRef.current?.rotate(1)} aria-label="Rotate tree right" title="Rotate tree right">
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="christmas-zoom-controls" aria-label="Zoom controls">
            <button type="button" disabled={!ready} onClick={() => controlsRef.current?.zoom(-1.5)} aria-label="Zoom in">+</button>
            <button type="button" disabled={!ready} onClick={() => controlsRef.current?.zoom(1.5)} aria-label="Zoom out">−</button>
          </div>
        </div>
      </div>
    </section>
  );
}
