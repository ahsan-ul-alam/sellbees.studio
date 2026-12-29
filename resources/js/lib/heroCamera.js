import {
    ACESFilmicToneMapping,
    Box3,
    CanvasTexture,
    CapsuleGeometry,
    CircleGeometry,
    Color,
    CylinderGeometry,
    DirectionalLight,
    DoubleSide,
    Group,
    HemisphereLight,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    PMREMGenerator,
    RepeatWrapping,
    Scene,
    SphereGeometry,
    SRGBColorSpace,
    TorusGeometry,
    Vector3,
    WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mixHex } from '@/lib/color';
import { themeColor } from '@/lib/theme';

// The brand accents follow the page's theme (Admin → Appearance).
const EMBER = themeColor('ember', '#ffc20e');
const EMBER_DIM = mixHex(EMBER, '#000000', 0.35);

const CAMERA_DISTANCE = 7.5;
const CAMERA_FOV = 30;
const MODEL_WIDTH = 1.9;
const Y_AXIS = new Vector3(0, 1, 0);

const pad = (value) => String(value).padStart(2, '0');
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function createMaterials() {
    return {
        body: new MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.46, metalness: 0.35 }),
        rubber: new MeshStandardMaterial({ color: 0x111214, roughness: 0.92, metalness: 0.05 }),
        metal: new MeshStandardMaterial({ color: 0x8d9096, roughness: 0.26, metalness: 1 }),
        darkMetal: new MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.34, metalness: 0.9 }),
        hole: new MeshStandardMaterial({ color: 0x030303, roughness: 1 }),
        glass: new MeshPhysicalMaterial({
            color: 0x05070c,
            roughness: 0.03,
            metalness: 0.15,
            clearcoat: 1,
            clearcoatRoughness: 0.02,
            iridescence: 1,
            iridescenceIOR: 1.35,
            iridescenceThicknessMinimum: 180,
            iridescenceThicknessMaximum: 620,
        }),
        ember: new MeshStandardMaterial({ color: EMBER, emissive: EMBER, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.2 }),
        tally: new MeshStandardMaterial({ color: EMBER, emissive: EMBER, emissiveIntensity: 1.8, roughness: 0.3 }),
        skin: new MeshPhysicalMaterial({ color: 0x9c6a52, roughness: 0.62, sheen: 0.45, sheenColor: new Color(0xd9826a), sheenRoughness: 0.6 }),
        sleeve: new MeshStandardMaterial({ color: 0x17181a, roughness: 0.95 }),
    };
}

function ridgeTexture(repeat) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 8;
    const context = canvas.getContext('2d');
    context.fillStyle = '#0c0d0e';
    context.fillRect(0, 0, 64, 8);
    context.fillStyle = '#2c2e31';
    for (let x = 0; x < 64; x += 8) {
        context.fillRect(x, 0, 3, 8);
    }

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.repeat.set(repeat, 1);

    return texture;
}

/**
 * The flip-out monitor shows the camera "recording" the hero headline.
 */
/**
 * Draw one line of text, squeezed horizontally when it is wider than maxWidth.
 */
function fitText(context, text, x, y, maxWidth) {
    if (!text) {
        return;
    }

    const width = context.measureText(text).width;
    const scale = width > maxWidth ? maxWidth / width : 1;

    context.save();
    context.translate(x, y);
    context.scale(scale, 1);
    context.fillText(text, 0, 0);
    context.restore();
}

function createScreen(lines = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 384;
    const context = canvas.getContext('2d');
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;

    const draw = (seconds) => {
        const background = context.createLinearGradient(0, 0, 640, 384);
        background.addColorStop(0, '#202221');
        background.addColorStop(1, '#060606');
        context.fillStyle = background;
        context.fillRect(0, 0, 640, 384);

        context.strokeStyle = 'rgba(245,243,239,0.12)';
        context.lineWidth = 2;
        context.beginPath();
        [213, 426].forEach((x) => {
            context.moveTo(x, 0);
            context.lineTo(x, 384);
        });
        [128, 256].forEach((y) => {
            context.moveTo(0, y);
            context.lineTo(640, y);
        });
        context.stroke();

        context.font = '400 50px Anton, Impact, sans-serif';
        context.textBaseline = 'alphabetic';
        context.fillStyle = '#f5f3ef';
        fitText(context, (lines.top ?? '').toUpperCase(), 40, 190, 560);
        context.fillStyle = EMBER;
        fitText(context, (lines.bottom ?? '').toUpperCase(), 40, 250, 560);

        context.font = '500 20px "JetBrains Mono", monospace';
        context.textBaseline = 'middle';
        context.fillStyle = Math.floor(seconds * 2) % 2 === 0 ? EMBER : EMBER_DIM;
        context.beginPath();
        context.arc(48, 40, 9, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#f5f3ef';
        const total = Math.floor(seconds);
        context.fillText(`REC  00:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}:${pad(Math.floor((seconds % 1) * 24))}`, 68, 40);
        context.textAlign = 'right';
        context.fillText('4K 24p', 600, 40);
        context.textAlign = 'left';
        context.fillStyle = 'rgba(245,243,239,0.6)';
        context.fillText('ISO 800   F2.8   1/48   5600K', 40, 344);
        texture.needsUpdate = true;
    };

    draw(0);

    return { texture, draw };
}

function zCylinder(radiusTop, radiusBottom, length, material, { x = 0, y = 0, z = 0, openEnded = false, segments = 64 } = {}) {
    const mesh = new Mesh(new CylinderGeometry(radiusTop, radiusBottom, length, segments, 1, openEnded), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);

    return mesh;
}

function roundedBox(width, height, depth, radius, material, [x, y, z]) {
    const mesh = new Mesh(new RoundedBoxGeometry(width, height, depth, 4, radius), material);
    mesh.position.set(x, y, z);

    return mesh;
}

/**
 * A capsule stretched between two points: one bone of the hand.
 */
function limb(from, to, radius, material) {
    const start = new Vector3(...from);
    const end = new Vector3(...to);
    const direction = new Vector3().subVectors(end, start);
    const mesh = new Mesh(new CapsuleGeometry(radius, Math.max(direction.length(), 0.001), 8, 16), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(Y_AXIS, direction.normalize());

    return mesh;
}

function chain(points, radius, material) {
    return points.slice(1).map((point, index) => limb(points[index], point, radius, material));
}

/**
 * Compact full-frame cinema camera (FX3-style form factor, unbranded) held
 * in a right hand. Lens points along +z; the grip is on the -x side.
 */
function buildCameraRig(materials, screenLines) {
    const parts = new Group();

    // Body, grip and lens mount.
    parts.add(roundedBox(1.3, 0.78, 0.62, 0.07, materials.body, [0, 0, 0]));
    parts.add(roundedBox(0.36, 0.76, 0.36, 0.12, materials.rubber, [-0.47, 0, 0.44]));
    parts.add(zCylinder(0.3, 0.3, 0.05, materials.metal, { x: 0.12, y: -0.02, z: 0.335 }));

    // Lens.
    const lensX = 0.12;
    const lensY = -0.02;
    parts.add(zCylinder(0.28, 0.28, 0.18, materials.body, { x: lensX, y: lensY, z: 0.45 }));
    const focusRing = zCylinder(0.305, 0.305, 0.2, new MeshStandardMaterial({ map: ridgeTexture(36), roughness: 0.8, metalness: 0.2 }), { x: lensX, y: lensY, z: 0.64 });
    parts.add(focusRing);
    parts.add(zCylinder(0.312, 0.312, 0.02, materials.metal, { x: lensX, y: lensY, z: 0.75 }));
    const indexRing = new Mesh(new TorusGeometry(0.313, 0.006, 8, 96), materials.ember);
    indexRing.position.set(lensX, lensY, 0.735);
    parts.add(indexRing);
    parts.add(zCylinder(0.3, 0.3, 0.14, new MeshStandardMaterial({ map: ridgeTexture(28), roughness: 0.85, metalness: 0.15 }), { x: lensX, y: lensY, z: 0.83 }));
    parts.add(zCylinder(0.32, 0.32, 0.16, materials.body, { x: lensX, y: lensY, z: 0.98 }));
    const hoodMaterial = materials.rubber.clone();
    hoodMaterial.side = DoubleSide;
    parts.add(zCylinder(0.37, 0.33, 0.16, hoodMaterial, { x: lensX, y: lensY, z: 1.14, openEnded: true }));
    const frontRing = new Mesh(new TorusGeometry(0.3, 0.012, 8, 96), materials.metal);
    frontRing.position.set(lensX, lensY, 1.062);
    parts.add(frontRing);

    // Domed front element with coated, iridescent reflections.
    const glass = new Mesh(new SphereGeometry(0.5, 64, 16, 0, Math.PI * 2, 0, 0.62), materials.glass);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(lensX, lensY, 1.06 - 0.5 * Math.cos(0.62));
    parts.add(glass);

    // Top handle with XLR audio unit.
    parts.add(roundedBox(0.08, 0.14, 0.12, 0.02, materials.body, [-0.25, 0.46, 0]));
    parts.add(roundedBox(0.08, 0.14, 0.12, 0.02, materials.body, [0.48, 0.46, 0]));
    parts.add(roundedBox(0.95, 0.1, 0.16, 0.04, materials.rubber, [0.12, 0.57, 0]));
    parts.add(roundedBox(0.44, 0.2, 0.26, 0.04, materials.body, [0.3, 0.55, 0.26]));
    [0.2, 0.4].forEach((x) => {
        parts.add(zCylinder(0.055, 0.055, 0.03, materials.metal, { x, y: 0.55, z: 0.4, segments: 32 }));
        parts.add(zCylinder(0.04, 0.04, 0.034, materials.hole, { x, y: 0.55, z: 0.401, segments: 32 }));
    });

    // Controls, tally lamp and cooling vents.
    const dial = new Mesh(new CylinderGeometry(0.075, 0.075, 0.05, 48), new MeshStandardMaterial({ map: ridgeTexture(12), roughness: 0.5, metalness: 0.8 }));
    dial.position.set(0.42, 0.415, -0.14);
    parts.add(dial);
    const recordButton = new Mesh(new CylinderGeometry(0.035, 0.035, 0.03, 32), materials.ember);
    recordButton.position.set(-0.47, 0.395, 0.5);
    parts.add(recordButton);
    const tally = new Mesh(new CircleGeometry(0.025, 24), materials.tally);
    tally.position.set(0.55, 0.28, 0.311);
    parts.add(tally);
    for (let index = 0; index < 7; index++) {
        parts.add(roundedBox(0.014, 0.035, 0.42, 0.006, materials.hole, [0.652, -0.24 + index * 0.08, -0.02]));
    }

    // Flip-out monitor, hinged on the back edge.
    const screen = createScreen(screenLines);
    const monitor = new Group();
    monitor.position.set(0.62, -0.02, -0.31);
    monitor.add(roundedBox(0.78, 0.5, 0.045, 0.02, materials.body, [-0.39, 0, -0.025]));
    const display = new Mesh(new PlaneGeometry(0.7, 0.42), new MeshBasicMaterial({ map: screen.texture, toneMapped: false }));
    display.position.set(-0.39, 0, -0.049);
    display.rotation.y = Math.PI;
    monitor.add(display);
    parts.add(monitor);

    // Right hand gripping the camera.
    const { skin, sleeve } = materials;
    const palm = roundedBox(0.13, 0.5, 0.5, 0.06, skin, [-0.72, -0.02, 0.36]);
    palm.rotation.z = 0.08;
    parts.add(palm);
    const thenar = new Mesh(new SphereGeometry(0.13, 24, 16), skin);
    thenar.scale.set(0.7, 1, 1);
    thenar.position.set(-0.75, -0.05, 0.12);
    parts.add(thenar);

    [
        { y: 0.16, radius: 0.062, reach: -0.35 },
        { y: 0.0, radius: 0.06, reach: -0.35 },
        { y: -0.16, radius: 0.052, reach: -0.41 },
    ].forEach(({ y, radius, reach }) => {
        parts.add(
            ...chain(
                [
                    [-0.72, y, 0.56],
                    [-0.66, y, 0.69],
                    [-0.48, y - 0.01, 0.7],
                    [reach, y - 0.02, 0.665],
                ],
                radius,
                skin,
            ),
        );
    });
    parts.add(
        ...chain(
            [
                [-0.72, 0.3, 0.5],
                [-0.64, 0.43, 0.56],
                [-0.52, 0.45, 0.58],
                [-0.44, 0.42, 0.56],
            ],
            0.06,
            skin,
        ),
    );
    parts.add(
        ...chain(
            [
                [-0.72, 0, 0.18],
                [-0.73, 0.14, -0.05],
                [-0.68, 0.24, -0.24],
                [-0.6, 0.26, -0.36],
            ],
            0.068,
            skin,
        ),
    );
    // Wrist and forearm in real proportions (wrist to elbow ≈ 1.4× the hand), the
    // forearm covered by a sleeve from mid-way, then the upper arm turning back
    // toward the viewer so it leaves the frame instead of hanging down the screen.
    const elbow = [-1.2, -1.5, 0.62];
    parts.add(limb([-0.76, -0.24, 0.34], [-0.86, -0.55, 0.38], 0.13, skin));
    parts.add(limb([-0.86, -0.55, 0.38], [-1.0, -0.98, 0.47], 0.15, skin));
    parts.add(limb([-0.98, -0.93, 0.46], elbow, 0.19, sleeve));
    // Long enough to always run off the bottom of the frame, so it never ends in view.
    parts.add(limb(elbow, [-0.95, -8, 1.8], 0.23, sleeve));
    const cuff = new Mesh(new TorusGeometry(0.19, 0.035, 12, 48), sleeve);
    cuff.position.set(-0.98, -0.93, 0.46);
    cuff.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(-0.22, -0.57, 0.16).normalize());
    parts.add(cuff);

    // Pivot around the middle of body + lens.
    parts.position.set(0, -0.05, -0.42);

    return { parts, focusRing, monitor, screen, tally: materials.tally };
}

async function loadCustomModel(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.sub(center);

    const wrapper = new Group();
    wrapper.add(model);
    wrapper.scale.setScalar(MODEL_WIDTH / Math.max(size.x, size.y, size.z));

    return wrapper;
}

async function waitForFonts() {
    if (!document.fonts?.load) {
        return;
    }

    try {
        await Promise.race([
            Promise.all([document.fonts.load('400 50px Anton'), document.fonts.load('500 20px "JetBrains Mono"')]),
            new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
    } catch {
        // System fonts are fine.
    }
}

/**
 * Hero product shot: a hand-held cinema camera that holds focus centre
 * stage, then glides to the side and turns its lens on the headline as the
 * visitor scrolls.
 *
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {string|null} [options.modelUrl] Optional .glb model to use instead of the built-in camera.
 * @param {() => number} options.getProgress Scroll progress of the hero stage, 0–1.
 * @param {(state: { x: number, y: number, progress: number }) => void} [options.onFrame] Screen position of the camera.
 * @param {boolean} [options.reducedMotion]
 */
export async function createHeroCamera({ canvas, modelUrl = null, screenLines = {}, getProgress, onFrame, reducedMotion = false }) {
    // Phones and high-density screens already look sharp at 1.5×; rendering at 2× with
    // antialiasing on top costs ~2× the GPU time per frame and makes scrolling stutter.
    const isCompact = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 1.75);
    const renderer = new WebGLRenderer({ canvas, antialias: pixelRatio < 1.5, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = ACESFilmicToneMapping;

    await waitForFonts();

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const key = new DirectionalLight(0xfff1e6, 2.4);
    key.position.set(4, 5, 6);
    const rim = new DirectionalLight(0xffffff, 2.6);
    rim.position.set(-5, 2.5, -4);
    const kicker = new DirectionalLight(0xdfe4ec, 1.1);
    kicker.position.set(5, -1, -3);
    scene.add(key, rim, kicker, new HemisphereLight(0x9aa4b5, 0x121212, 0.45));

    const camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 50);
    camera.position.set(0, 0, CAMERA_DISTANCE);

    const materials = createMaterials();
    let rig = null;

    if (modelUrl) {
        try {
            rig = { parts: await loadCustomModel(modelUrl) };
        } catch {
            rig = null;
        }
    }

    rig ??= buildCameraRig(materials, screenLines);

    const pivot = new Group();
    const sway = new Group();
    sway.add(rig.parts);
    pivot.add(sway);
    scene.add(pivot);

    // Layout depends on the viewport's shape.
    let layout = { startScale: 1.55, endScale: 1.15, start: new Vector3(0, -0.05, 0), end: new Vector3(1.8, 0, 0), endYaw: -1.0, endPitch: 0.06 };

    const computeLayout = (aspect) => {
        const halfHeight = CAMERA_DISTANCE * Math.tan(MathUtils.degToRad(CAMERA_FOV / 2));
        const halfWidth = halfHeight * aspect;
        const startScale = Math.min(1.55, (halfWidth * 2 * 0.62) / MODEL_WIDTH);

        // Phones: start dead centre, then on scroll glide up and shrink a little so the
        // camera sits centred above the headline (which rises from the bottom).
        if (aspect < 1) {
            return {
                startScale,
                endScale: startScale * 0.66,
                start: new Vector3(0, 0, 0),
                end: new Vector3(0, halfHeight * 0.52, 0),
                // Turn a little and tilt the lens down at the headline below.
                endYaw: -0.35,
                endPitch: 0.32,
            };
        }

        return {
            startScale,
            endScale: Math.min(1.05, startScale * 0.75),
            start: new Vector3(0, -0.05, 0),
            end: new Vector3(halfWidth * 0.44, 0.05, 0),
            // Turn the lens toward the headline on the left.
            endYaw: -1.0,
            endPitch: 0.06,
        };
    };

    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const projected = new Vector3();
    let size = { width: 1, height: 1 };
    let progress = getProgress();
    let focusStartedAt = null;
    let lastScreenDraw = 0;
    let frameId = null;
    let lastTime = performance.now();
    const startedAt = performance.now();

    const update = (time, delta) => {
        const goal = getProgress();
        progress = reducedMotion ? goal : progress + (goal - progress) * (1 - Math.exp(-delta * 9));

        pointer.x += (pointerTarget.x - pointer.x) * Math.min(1, delta * 3);
        pointer.y += (pointerTarget.y - pointer.y) * Math.min(1, delta * 3);

        const move = easeInOut(MathUtils.smoothstep(progress, 0.02, 0.55));

        pivot.position.lerpVectors(layout.start, layout.end, move);
        pivot.position.y += Math.sin(move * Math.PI) * 0.25;
        pivot.scale.setScalar(MathUtils.lerp(layout.startScale, layout.endScale, move));
        pivot.rotation.set(
            MathUtils.lerp(0.1, layout.endPitch, move) + pointer.y * 0.08,
            MathUtils.lerp(0.45, layout.endYaw, move) + pointer.x * 0.14,
            MathUtils.lerp(0.03, -0.04, move),
        );

        // Handheld breathing.
        if (!reducedMotion) {
            sway.rotation.set(Math.sin(time * 0.9) * 0.02, Math.sin(time * 0.6) * 0.025, Math.sin(time * 0.7) * 0.015);
            sway.position.y = Math.sin(time * 1.1) * 0.02;
        }

        if (rig.monitor) {
            rig.monitor.rotation.y = -2.5 * easeInOut(MathUtils.smoothstep(progress, 0.2, 0.6));
        }

        if (rig.focusRing) {
            const pull = focusStartedAt === null ? 0 : reducedMotion ? 1 : easeInOut(Math.min(1, (time * 1000 - focusStartedAt) / 1400));
            rig.focusRing.rotation.y = pull * 2.4 + progress * 2;
        }

        if (rig.tally) {
            rig.tally.emissiveIntensity = Math.floor(time * 2) % 2 === 0 ? 2.4 : 0.4;
        }

        if (rig.screen && time - lastScreenDraw > 0.25) {
            rig.screen.draw(time - startedAt / 1000);
            lastScreenDraw = time;
        }

        projected.setFromMatrixPosition(pivot.matrixWorld).project(camera);
    };

    const render = (time = performance.now() / 1000, delta = 0) => {
        update(time, delta);
        renderer.render(scene, camera);
        onFrame?.({
            x: ((projected.x + 1) / 2) * size.width,
            y: ((1 - projected.y) / 2) * size.height,
            progress: MathUtils.clamp(progress, 0, 1),
        });
    };

    const tick = (now) => {
        frameId = requestAnimationFrame(tick);
        const delta = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        render(now / 1000, delta);
    };

    let disposed = false;

    return {
        resize(width, height) {
            if (!width || !height) {
                return;
            }

            size = { width, height };
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            layout = computeLayout(camera.aspect);
            render();
        },
        setPointer(x, y) {
            pointerTarget.x = x;
            pointerTarget.y = y;
        },
        focusPull() {
            focusStartedAt = performance.now();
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
                const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
                objectMaterials.forEach((material) => {
                    material?.map?.dispose();
                    material?.dispose();
                });
            });
            environment.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
