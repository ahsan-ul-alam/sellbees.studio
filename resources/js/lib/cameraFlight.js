import {
    AdditiveBlending,
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    CatmullRomCurve3,
    DoubleSide,
    EdgesGeometry,
    Fog,
    Group,
    LineBasicMaterial,
    LineSegments,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    Points,
    PointsMaterial,
    RepeatWrapping,
    Scene,
    SRGBColorSpace,
    TextureLoader,
    TorusGeometry,
    Vector3,
    WebGLRenderer,
} from 'three';
import { themeColor } from '@/lib/theme';

// Read once from the page's theme (Admin → Appearance) when the scene loads.
const INK = themeColor('ink', '#0a0a0a');
const EMBER = themeColor('ember', '#ffc20e');
const BONE = themeColor('bone', '#f4f1ea');
const UP = new Vector3(0, 1, 0);
const FRAME_ASPECT = 16 / 9;

/**
 * The camera's flight path, flying "into" the screen along -z.
 */
const PATH = [
    [0, 0.5, 14],
    [1.4, 0.2, 5],
    [-1.6, -0.3, -6],
    [1.3, 0.7, -18],
    [-1.5, 0, -30],
    [0.8, -0.3, -42],
    [0, 0, -52],
    [0, 0, -60],
];

const pad = (value) => String(value).padStart(2, '0');

/**
 * Small deterministic random generator, so the scene lays out the same way
 * on every visit.
 */
function seededRandom(seed) {
    let state = seed;

    return () => {
        state |= 0;
        state = (state + 0x6d2b79f5) | 0;
        let next = Math.imul(state ^ (state >>> 15), 1 | state);
        next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;

        return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
}

function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    return [canvas, canvas.getContext('2d')];
}

function canvasTexture(canvas) {
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;

    return texture;
}

/**
 * Soft white radial glow, tinted by each material's colour.
 */
function glowTexture() {
    const [canvas, context] = createCanvas(256, 256);
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.22, 'rgba(255,255,255,0.45)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);

    return canvasTexture(canvas);
}

/**
 * A storyboard card: a big condensed word, viewfinder marks and slate info.
 */
function storyboardTexture({ word, shot }, index, isAccent) {
    const width = 1024;
    const height = 576;
    const [canvas, context] = createCanvas(width, height);

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, isAccent ? '#2e302f' : '#1a1c1b');
    background.addColorStop(1, '#080909');
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    const glow = context.createRadialGradient(width * 0.72, height * 0.3, 0, width * 0.72, height * 0.3, width * 0.55);
    glow.addColorStop(0, isAccent ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.09)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    // Rule-of-thirds grid.
    context.strokeStyle = 'rgba(245,243,239,0.07)';
    context.lineWidth = 2;
    context.beginPath();
    [width / 3, (2 * width) / 3].forEach((x) => {
        context.moveTo(x, 0);
        context.lineTo(x, height);
    });
    [height / 3, (2 * height) / 3].forEach((y) => {
        context.moveTo(0, y);
        context.lineTo(width, y);
    });
    context.stroke();

    // Viewfinder corner brackets.
    const margin = 36;
    const length = 56;
    context.strokeStyle = 'rgba(245,243,239,0.55)';
    context.lineWidth = 4;
    [
        [margin, margin, 1, 1],
        [width - margin, margin, -1, 1],
        [margin, height - margin, 1, -1],
        [width - margin, height - margin, -1, -1],
    ].forEach(([x, y, dx, dy]) => {
        context.beginPath();
        context.moveTo(x, y + dy * length);
        context.lineTo(x, y);
        context.lineTo(x + dx * length, y);
        context.stroke();
    });

    // Centre crosshair.
    context.strokeStyle = 'rgba(245,243,239,0.28)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(width / 2 - 18, height / 2);
    context.lineTo(width / 2 + 18, height / 2);
    context.moveTo(width / 2, height / 2 - 18);
    context.lineTo(width / 2, height / 2 + 18);
    context.stroke();

    // Slate information.
    context.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
    context.textBaseline = 'top';
    context.fillStyle = 'rgba(245,243,239,0.7)';
    context.fillText(`SC ${pad(index + 1)}  ·  ${shot.toUpperCase()}`, 72, 64);
    context.textAlign = 'right';
    context.fillText(`TK ${pad(((index * 7) % 9) + 1)}  ·  24 FPS`, width - 72, 64);
    context.textAlign = 'left';

    context.fillStyle = EMBER;
    context.beginPath();
    context.arc(80, height - 84, 9, 0, Math.PI * 2);
    context.fill();
    context.textBaseline = 'middle';
    context.fillStyle = 'rgba(245,243,239,0.6)';
    context.fillText('REC', 100, height - 84);

    // Headline word, shrunk to fit.
    const label = word.toUpperCase();
    let size = 168;
    context.font = `400 ${size}px Anton, Impact, "Arial Narrow", sans-serif`;
    const measured = context.measureText(label).width;
    const maxWidth = width - 144;

    if (measured > maxWidth) {
        size = Math.floor((size * maxWidth) / measured);
        context.font = `400 ${size}px Anton, Impact, "Arial Narrow", sans-serif`;
    }

    const baseline = height * 0.5 + size * 0.38;
    context.textBaseline = 'alphabetic';
    context.fillStyle = '#f5f3ef';
    context.fillText(label, 72, baseline);
    context.fillStyle = EMBER;
    context.fillRect(72, baseline + 22, 120, 6);

    return canvasTexture(canvas);
}

/**
 * Repeating 35mm film-strip tile: perforations and two frame windows.
 */
function filmStripTexture() {
    const [canvas, context] = createCanvas(512, 128);
    context.fillStyle = '#0d0d0d';
    context.fillRect(0, 0, 512, 128);

    context.fillStyle = 'rgba(245,243,239,0.3)';
    for (let x = 7; x < 512; x += 32) {
        context.fillRect(x, 10, 18, 14);
        context.fillRect(x, 104, 18, 14);
    }

    context.lineWidth = 2;
    [10, 266].forEach((x) => {
        context.fillStyle = 'rgba(255,255,255,0.06)';
        context.fillRect(x, 34, 236, 60);
        context.strokeStyle = 'rgba(245,243,239,0.18)';
        context.strokeRect(x, 34, 236, 60);
    });

    const texture = canvasTexture(canvas);
    texture.wrapS = RepeatWrapping;

    return texture;
}

/**
 * A flat ribbon that follows a curve and slowly twists along its length.
 */
function ribbonGeometry(curve, { segments = 260, width = 1.3, twist = Math.PI * 2 } = {}) {
    const positions = new Float32Array((segments + 1) * 6);
    const uvs = new Float32Array((segments + 1) * 4);
    const indices = [];
    const repeat = curve.getLength() / (width * 4);

    for (let index = 0; index <= segments; index++) {
        const t = index / segments;
        const point = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const side = new Vector3().crossVectors(tangent, UP).normalize();
        const normal = new Vector3().crossVectors(side, tangent).normalize();
        const angle = t * twist;
        const offset = side
            .multiplyScalar(Math.cos(angle))
            .addScaledVector(normal, Math.sin(angle))
            .multiplyScalar(width / 2);

        positions.set([point.x - offset.x, point.y - offset.y, point.z - offset.z, point.x + offset.x, point.y + offset.y, point.z + offset.z], index * 6);
        uvs.set([t * repeat, 0, t * repeat, 1], index * 4);

        if (index < segments) {
            const a = index * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    return geometry;
}

function particleField(count, random, { spreadX, spreadY }) {
    const positions = new Float32Array(count * 3);

    for (let index = 0; index < count; index++) {
        positions[index * 3] = (random() - 0.5) * spreadX;
        positions[index * 3 + 1] = (random() - 0.5) * spreadY;
        positions[index * 3 + 2] = 18 - random() * 84;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));

    return geometry;
}

/**
 * Crop a photo texture to fill a 16:9 frame, like CSS object-fit: cover.
 */
function coverFit(texture) {
    const { width, height } = texture.image;
    const imageAspect = width / height;

    if (imageAspect > FRAME_ASPECT) {
        texture.repeat.set(FRAME_ASPECT / imageAspect, 1);
        texture.offset.set((1 - FRAME_ASPECT / imageAspect) / 2, 0);
    } else {
        texture.repeat.set(1, imageAspect / FRAME_ASPECT);
        texture.offset.set(0, (1 - imageAspect / FRAME_ASPECT) / 2);
    }
}

async function waitForFonts() {
    if (!document.fonts?.load) {
        return;
    }

    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));

    try {
        await Promise.race([Promise.all([document.fonts.load('400 120px Anton'), document.fonts.load('500 24px "JetBrains Mono"')]), timeout]);
    } catch {
        // Fall back to system fonts.
    }
}

/**
 * Build the scroll-driven camera flight scene.
 *
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {{ word: string, shot: string }[]} options.frames Storyboard cards along the path.
 * @param {(string|null)[]} [options.photos] Optional photo URL per frame (ImgBB / Cloudinary).
 * @param {() => number} options.getProgress Scroll progress of the section, 0–1.
 * @param {(state: { progress: number, focalLength: number }) => void} [options.onFrame]
 * @param {boolean} [options.reducedMotion]
 */
export async function createCameraFlight({ canvas, frames, photos = [], getProgress, onFrame, reducedMotion = false }) {
    const isCompact = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
    const renderer = new WebGLRenderer({ canvas, antialias: !isCompact, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 1.75));
    renderer.setClearColor(INK, 1);

    await waitForFonts();

    const random = seededRandom(24);
    const scene = new Scene();
    scene.fog = new Fog(INK, 6, 38);

    const camera = new PerspectiveCamera(48, 1, 0.1, 200);
    let baseFov = 48;
    let isPortrait = false;

    const curve = new CatmullRomCurve3(
        PATH.map(([x, y, z]) => new Vector3(x, y, z)),
        false,
        'catmullrom',
        0.4,
    );

    const lateral = isCompact ? 1.75 : 3.2;
    const frameScale = isCompact ? 0.62 : 1;
    const glow = glowTexture();

    // Storyboard frames lining the path.
    const screenGeometry = new PlaneGeometry(3.2, 1.8);
    const borderGeometry = new EdgesGeometry(new PlaneGeometry(3.34, 1.94));
    const haloGeometry = new PlaneGeometry(6.4, 3.8);
    const textures = frames.map((frame, index) => storyboardTexture(frame, index, index % 4 === 1));
    const floaters = [];
    const screens = [];

    const addFrame = ({ texture, position, lookAt, scale, opacity, isAccent }) => {
        const group = new Group();
        group.position.copy(position);
        group.lookAt(lookAt);
        group.scale.setScalar(scale);

        const screen = new Mesh(screenGeometry, new MeshBasicMaterial({ map: texture, transparent: true, opacity }));
        const border = new LineSegments(borderGeometry, new LineBasicMaterial({ color: isAccent ? EMBER : BONE, transparent: true, opacity: (isAccent ? 0.9 : 0.35) * opacity }));
        const halo = new Mesh(
            haloGeometry,
            new MeshBasicMaterial({ map: glow, color: EMBER, transparent: true, opacity: (isAccent ? 0.5 : 0.16) * opacity, blending: AdditiveBlending, depthWrite: false }),
        );
        halo.position.z = -0.04;

        group.add(halo, screen, border);
        scene.add(group);
        floaters.push({ group, baseY: position.y, phase: random() * Math.PI * 2 });

        return screen;
    };

    frames.forEach((frame, index) => {
        const t = 0.05 + (index / Math.max(frames.length - 1, 1)) * 0.8;
        const point = curve.getPointAt(t);
        const side = new Vector3().crossVectors(curve.getTangentAt(t), UP).normalize();
        const direction = index % 2 === 0 ? -1 : 1;
        const position = point.clone().addScaledVector(side, direction * lateral * (0.9 + random() * 0.3));
        position.y += (random() - 0.5) * 1.1 * frameScale;

        screens.push(
            addFrame({
                texture: textures[index],
                position,
                lookAt: curve.getPointAt(Math.max(0, t - 0.08)),
                scale: frameScale * (0.9 + random() * 0.25),
                opacity: 1,
                isAccent: index % 4 === 1,
            }),
        );
    });

    // Dimmer frames further out, for depth.
    for (let index = 0; index < (isCompact ? 8 : 14); index++) {
        const t = random() * 0.9;
        const point = curve.getPointAt(t);
        const side = new Vector3().crossVectors(curve.getTangentAt(t), UP).normalize();
        const position = point.clone().addScaledVector(side, (random() > 0.5 ? 1 : -1) * lateral * (2 + random() * 2));
        position.y += (random() - 0.5) * 6;

        addFrame({
            texture: textures[index % textures.length],
            position,
            lookAt: curve.getPointAt(Math.max(0, t - 0.1)),
            scale: frameScale * (0.6 + random() * 0.5),
            opacity: 0.32,
            isAccent: false,
        });
    }

    // Film-strip ribbons weaving below and above the camera.
    const filmTexture = filmStripTexture();
    [
        { offset: [-1.2, -1.7, 0], twist: Math.PI * 1.5 },
        { offset: [1.4, 2.1, 0], twist: -Math.PI * 2 },
    ].forEach(({ offset, twist }, index) => {
        const ribbonCurve = new CatmullRomCurve3(
            PATH.map(([x, y, z], pointIndex) => new Vector3(x + offset[0] * (pointIndex % 2 === 0 ? 1 : -0.4), y + offset[1], z + 2)),
            false,
            'catmullrom',
            0.4,
        );
        const map = index === 0 ? filmTexture : filmTexture.clone();
        const ribbon = new Mesh(
            ribbonGeometry(ribbonCurve, { twist, width: isCompact ? 0.9 : 1.3 }),
            new MeshBasicMaterial({ map, transparent: true, opacity: index === 0 ? 0.9 : 0.45, side: DoubleSide, depthWrite: false }),
        );
        scene.add(ribbon);
    });

    // Floating dust and rising embers.
    const spread = { spreadX: isCompact ? 14 : 22, spreadY: 12 };
    const dustMaterial = new PointsMaterial({ size: 0.08, map: glow, color: BONE, transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending });
    const dust = new Points(particleField(isCompact ? 900 : 2000, random, spread), dustMaterial);
    const embersGeometry = particleField(isCompact ? 140 : 260, random, spread);
    const emberSpeeds = Float32Array.from({ length: embersGeometry.attributes.position.count }, () => 0.15 + random() * 0.45);
    const embers = new Points(
        embersGeometry,
        new PointsMaterial({ size: 0.16, map: glow, color: EMBER, transparent: true, opacity: 0.8, depthWrite: false, blending: AdditiveBlending }),
    );
    scene.add(dust, embers);

    // The portal ring the camera flies through, with an anamorphic flare.
    const ringScale = isCompact ? 0.7 : 1;
    const portal = new Group();
    portal.position.copy(curve.getPointAt(0.9));
    portal.lookAt(curve.getPointAt(0.86));
    const ring = new Mesh(new TorusGeometry(2.4 * ringScale, 0.03, 12, 180), new MeshBasicMaterial({ color: EMBER }));
    const outerRing = new Mesh(new TorusGeometry(2.9 * ringScale, 0.012, 8, 160), new MeshBasicMaterial({ color: BONE, transparent: true, opacity: 0.35 }));
    const arc = new Mesh(new TorusGeometry(3.4 * ringScale, 0.02, 8, 120, Math.PI * 1.2), new MeshBasicMaterial({ color: EMBER, transparent: true, opacity: 0.6 }));
    const flare = new Mesh(
        new PlaneGeometry(26, 1.1),
        new MeshBasicMaterial({ map: glow, color: EMBER, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false }),
    );
    const portalGlow = new Mesh(
        new PlaneGeometry(9 * ringScale, 9 * ringScale),
        new MeshBasicMaterial({ map: glow, color: EMBER, transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false }),
    );
    portal.add(portalGlow, ring, outerRing, arc, flare);
    scene.add(portal);

    // A distant light the whole flight heads towards.
    const horizon = new Mesh(
        new PlaneGeometry(1, 1),
        new MeshBasicMaterial({ map: glow, color: EMBER, transparent: true, opacity: 0.18, blending: AdditiveBlending, depthWrite: false, fog: false }),
    );
    horizon.scale.setScalar(60);
    horizon.position.set(0, 0, -110);
    scene.add(horizon);

    // Optional photos from ImgBB / Cloudinary replace the storyboard cards.
    let disposed = false;
    const loader = new TextureLoader();
    loader.setCrossOrigin('anonymous');
    photos.forEach((url, index) => {
        if (!url || !screens[index]) {
            return;
        }

        loader.load(
            url,
            (texture) => {
                if (disposed) {
                    texture.dispose();

                    return;
                }

                texture.colorSpace = SRGBColorSpace;
                coverFit(texture);
                screens[index].material.map = texture;
                screens[index].material.needsUpdate = true;
            },
            undefined,
            () => {
                // Keep the storyboard card if the photo cannot be loaded.
            },
        );
    });

    // Camera state.
    const position = new Vector3();
    const target = new Vector3();
    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    let progress = getProgress();
    let velocity = 0;
    let roll = 0;
    let frameId = null;
    let lastTime = performance.now();

    const placeCamera = (time, delta) => {
        const p = MathUtils.clamp(progress, 0, 1);
        const tangent = curve.getTangentAt(p);
        const ahead = curve.getTangentAt(Math.min(p + 0.04, 1));

        position.copy(curve.getPointAt(p));
        target.copy(position).addScaledVector(tangent, 4);

        // Mouse parallax.
        position.x += pointer.x * 0.25;
        position.y -= pointer.y * 0.15;
        target.x += pointer.x * 0.9;
        target.y -= pointer.y * 0.5;

        // Handheld shake that grows with scroll speed.
        if (!reducedMotion) {
            const amplitude = 0.006 + Math.min(velocity * 0.6, 0.05);
            position.x += (Math.sin(time * 13.1) + Math.sin(time * 7.3)) * 0.5 * amplitude;
            position.y += (Math.sin(time * 11.7) + Math.cos(time * 5.9)) * 0.5 * amplitude;
        }

        camera.position.copy(position);
        camera.lookAt(target);

        // Bank into the curves.
        const desiredRoll = reducedMotion ? 0 : MathUtils.clamp((ahead.x - tangent.x) * -2.4, -0.22, 0.22);
        roll += (desiredRoll - roll) * Math.min(1, delta * 4);
        camera.rotateZ(roll);

        // Dolly-zoom ("vertigo") in the middle of the flight, plus a speed kick.
        const vertigo = MathUtils.smoothstep(p, 0.42, 0.56) * (1 - MathUtils.smoothstep(p, 0.62, 0.74));
        const fov = baseFov + vertigo * 26 + (reducedMotion ? 0 : Math.min(velocity * 8, 6));

        if (Math.abs(camera.fov - fov) > 0.01) {
            camera.fov = fov;
            camera.updateProjectionMatrix();
        }
    };

    const render = (time = performance.now() / 1000, delta = 0) => {
        placeCamera(time, delta);
        renderer.render(scene, camera);
        onFrame?.({ progress: MathUtils.clamp(progress, 0, 1), focalLength: camera.getFocalLength() });
    };

    const tick = (now) => {
        frameId = requestAnimationFrame(tick);

        const delta = Math.min((now - lastTime) / 1000, 0.05);
        const time = now / 1000;
        lastTime = now;

        const previous = progress;
        const goal = getProgress();
        progress = reducedMotion ? goal : progress + (goal - progress) * (1 - Math.exp(-delta * 3.5));

        const speed = Math.abs(progress - previous) / Math.max(delta, 0.001);
        velocity += (speed - velocity) * Math.min(1, delta * 6);

        pointer.x += (pointerTarget.x - pointer.x) * Math.min(1, delta * 3);
        pointer.y += (pointerTarget.y - pointer.y) * Math.min(1, delta * 3);

        if (!reducedMotion) {
            floaters.forEach(({ group, baseY, phase }) => {
                group.position.y = baseY + Math.sin(time * 0.6 + phase) * 0.08;
            });

            const positions = embersGeometry.attributes.position;
            for (let index = 0; index < positions.count; index++) {
                let y = positions.getY(index) + emberSpeeds[index] * delta;

                if (y > spread.spreadY / 2) {
                    y = -spread.spreadY / 2;
                }

                positions.setY(index, y);
            }
            positions.needsUpdate = true;

            dust.rotation.z = time * 0.01;
            ring.rotation.z = time * 0.25;
            arc.rotation.z = -time * 0.6;
            dustMaterial.size = 0.08 * (1 + Math.min(velocity * 3, 1.5));
        }

        render(time, delta);
    };

    return {
        resize(width, height) {
            if (!width || !height) {
                return;
            }

            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            isPortrait = camera.aspect < 1;
            baseFov = isPortrait ? 64 : 48;
            camera.fov = baseFov;
            camera.updateProjectionMatrix();
            render();
        },
        setPointer(x, y) {
            pointerTarget.x = x;
            pointerTarget.y = y;
        },
        start() {
            if (frameId === null && !disposed) {
                lastTime = performance.now();
                frameId = requestAnimationFrame(tick);
            }
        },
        stop() {
            if (frameId !== null) {
                cancelAnimationFrame(frameId);
                frameId = null;
            }
        },
        dispose() {
            this.stop();
            disposed = true;
            scene.traverse((object) => {
                object.geometry?.dispose();
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach((material) => {
                    material?.map?.dispose();
                    material?.dispose();
                });
            });
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
