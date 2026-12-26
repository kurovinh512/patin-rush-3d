import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ==========================================
// 1. KHỞI TẠO GAME
// ==========================================

const canvas = document.getElementById('gameCanvas');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071426);
scene.fog = new THREE.FogExp2(0x071426, 0.0035);

const camera = new THREE.PerspectiveCamera(
    70, window.innerWidth / window.innerHeight, 0.1, 600
);

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// ==========================================
// 2. ÁNH SÁNG
// ==========================================

scene.add(new THREE.HemisphereLight(0x9bcaff, 0x172035, 2));

const moonLight = new THREE.DirectionalLight(0x9fcfff, 2.5);
moonLight.position.set(-30, 60, 25);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -65;
moonLight.shadow.camera.right = 65;
moonLight.shadow.camera.top = 65;
moonLight.shadow.camera.bottom = -65;
scene.add(moonLight);

const cyanLight = new THREE.PointLight(0x00eaff, 30, 90);
cyanLight.position.set(0, 9, 0);
scene.add(cyanLight);

// ==========================================
// 3. VẬT LIỆU
// ==========================================

const mat = (color, metalness = 0, roughness = 0.7) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

const grassMat = mat(0x102b36);
const roadMat = mat(0x111a2c, 0.4, 0.45);
const darkMat = mat(0x080e1d, 0.4);

const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x35f5ff,
    emissive: 0x00cde8,
    emissiveIntensity: 2
});

const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xff3ca6,
    emissive: 0xe00077,
    emissiveIntensity: 1.8
});

const purpleMat = new THREE.MeshStandardMaterial({
    color: 0x825aff,
    emissive: 0x5420ff,
    emissiveIntensity: 1.5
});

// ==========================================
// 4. MẶT ĐẤT VÀ ĐƯỜNG ĐUA
// ==========================================

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 800),
    grassMat
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

const roadPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -35),
    new THREE.Vector3(22, 2, -65),
    new THREE.Vector3(45, 5, -100),
    new THREE.Vector3(15, 7, -135),
    new THREE.Vector3(-35, 4, -155),
    new THREE.Vector3(-65, 1, -120),
    new THREE.Vector3(-55, 0, -70),
    new THREE.Vector3(-20, 0, -40)
];

const roadCurve = new THREE.CatmullRomCurve3(
    roadPoints, false, 'catmullrom', 0.25
);

const roadGeometry = new THREE.TubeGeometry(
    roadCurve, 250, 7, 12, false
);

const roadSegments = 220;

for (let i = 0; i < roadSegments; i++) {
    const t1 = i / roadSegments;
    const t2 = (i + 1) / roadSegments;

    const p1 = roadCurve.getPointAt(t1);
    const p2 = roadCurve.getPointAt(t2);

    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const direction = p2.clone().sub(p1);
    const length = direction.length();

    const segment = new THREE.Mesh(
        new THREE.BoxGeometry(15, 0.3, length + 0.3),
        roadMat
    );

    segment.position.set(mid.x, mid.y, mid.z);
    segment.rotation.y = Math.atan2(direction.x, direction.z);
    segment.rotation.x = -Math.atan2(
        direction.y,
        Math.sqrt(direction.x ** 2 + direction.z ** 2)
    );

    segment.receiveShadow = true;
    segment.castShadow = true;
    scene.add(segment);

    for (const side of [-1, 1]) {
        const edge = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.12, length),
            side === -1 ? cyanMat : pinkMat
        );

        edge.position.set(
            mid.x + Math.cos(Math.atan2(direction.x, direction.z)) * side * 7.4,
            mid.y + 0.25,
            mid.z - Math.sin(Math.atan2(direction.x, direction.z)) * side * 7.4
        );

        edge.rotation.y = segment.rotation.y;
        scene.add(edge);
    }
}

// ==========================================
// 5. TRANG TRÍ THÀNH PHỐ
// ==========================================

const obstacles = [];
const decorations = [];

function box(x, y, z, sx, sy, sz, material, collision = false) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        material
    );

    mesh.position.set(x, y + sy / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (collision) {
        obstacles.push({
            x,
            z,
            radius: Math.max(sx, sz) * 0.55
        });
    }

    return mesh;
}

function createBuilding(x, z, width, height, depth) {
    const buildingMat = mat(
        [0x14253c, 0x1a2140, 0x172d42, 0x22213f][
            Math.floor(Math.random() * 4)
        ],
        0.3,
        0.5
    );

    box(x, 0, z, width, height, depth, buildingMat, true);

    for (let y = 3; y < height - 1; y += 4) {
        for (let wx = -width / 2 + 1.2; wx < width / 2 - 0.5; wx += 2.5) {
            const window = new THREE.Mesh(
                new THREE.BoxGeometry(0.9, 1.2, 0.08),
                Math.random() > 0.5 ? cyanMat : purpleMat
            );

            window.position.set(x + wx, y, z + depth / 2 + 0.06);
            scene.add(window);
        }
    }

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.5, 0.3, depth + 0.5),
        darkMat
    );

    roof.position.set(x, height + 0.1, z);
    scene.add(roof);
}

function createTree(x, z) {
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.45, 3, 7),
        mat(0x65432d)
    );

    trunk.position.set(x, 1.5, z);
    trunk.castShadow = true;
    scene.add(trunk);

    const leaves = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 5, 8),
        mat(0x126c65)
    );

    leaves.position.set(x, 5, z);
    leaves.castShadow = true;
    scene.add(leaves);

    obstacles.push({ x, z, radius: 1.1 });
}

function createStreetlight(x, z) {
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.14, 8, 8),
        darkMat
    );

    pole.position.set(x, 4, z);
    scene.add(pole);

    const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        cyanMat
    );

    lamp.position.set(x, 8, z);
    scene.add(lamp);

    const light = new THREE.PointLight(0x36eaff, 8, 18);
    light.position.set(x, 7.5, z);
    scene.add(light);
}

for (let i = 0; i < 35; i++) {
    const z = -i * 9 - 10;

    createBuilding(-24 - Math.random() * 12, z, 10, 12 + Math.random() * 22, 10);
    createBuilding(24 + Math.random() * 12, z, 10, 12 + Math.random() * 22, 10);

    if (i % 2 === 0) {
        createStreetlight(-10, z);
        createStreetlight(10, z);
    }

    createTree(-16, z - 4);
    createTree(16, z - 4);
}

// ==========================================
// 6. NHÂN VẬT PATIN
// ==========================================

const player = new THREE.Group();
scene.add(player);

const bodyMat = mat(0x182b50, 0.25);
const whiteMat = mat(0xe7f8ff, 0.15);
const skinMat = mat(0xffc9a7);

const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x32f4ff,
    emissive: 0x00dfff,
    emissiveIntensity: 2
});

function makePart(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
}

const torso = makePart(
    player,
    new THREE.BoxGeometry(0.85, 1.1, 0.45),
    bodyMat,
    0, 1.85, 0
);

const head = makePart(
    player,
    new THREE.SphereGeometry(0.34, 20, 20),
    skinMat,
    0, 2.65, 0
);

const helmet = makePart(
    player,
    new THREE.SphereGeometry(0.37, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    cyanMat,
    0, 2.78, 0
);

const legs = [];

for (const side of [-1, 1]) {
    const leg = makePart(
        player,
        new THREE.BoxGeometry(0.27, 0.8, 0.3),
        whiteMat,
        side * 0.23, 0.95, 0
    );

    legs.push(leg);

    makePart(
        player,
        new THREE.BoxGeometry(0.38, 0.18, 0.65),
        darkMat,
        side * 0.23, 0.38, -0.08
    );

    for (let w = 0; w < 4; w++) {
        const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.095, 0.095, 0.09, 12),
            wheelMat
        );

        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 0.23, 0.28, -0.3 + w * 0.14);
        player.add(wheel);
    }
}

const arms = [];

for (const side of [-1, 1]) {
    const arm = makePart(
        player,
        new THREE.BoxGeometry(0.22, 0.85, 0.22),
        bodyMat,
        side * 0.57, 1.85, 0
    );

    arms.push(arm);
}

player.position.set(0, 0, 4);

// ==========================================
// 7. VẬT CẢN VÀ VẬT PHẨM
// ==========================================

const pickups = [];
const pickupGeometry = new THREE.OctahedronGeometry(0.65);

function createPickup(x, z) {
    const item = new THREE.Mesh(pickupGeometry, cyanMat);

    item.position.set(x, 1.2, z);
    item.userData.baseY = 1.2;
    item.userData.phase = Math.random() * 10;

    scene.add(item);
    pickups.push(item);
}

function createObstacle(x, z, type = 'barrier') {
    if (type === 'barrier') {
        box(x, 0, z, 2.2, 1.2, 0.7, pinkMat, true);
    } else if (type === 'block') {
        box(x, 0, z, 2, 2, 2, purpleMat, true);
    }
}

for (let i = 0; i < 30; i++) {
    const z = -15 - i * 9;
    const lane = [-4, 0, 4][Math.floor(Math.random() * 3)];

    createObstacle(lane, z, Math.random() > 0.5 ? 'barrier' : 'block');
    createPickup([-4, 0, 4][Math.floor(Math.random() * 3)], z - 4);
}

// ==========================================
// 8. HIỆU ỨNG HẠT
// ==========================================

const particles = [];

function burst(position, color, count = 18, power = 5) {
    for (let i = 0; i < count; i++) {
        const particle = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 6, 6),
            new THREE.MeshBasicMaterial({
                color,
                transparent: true
            })
        );

        particle.position.copy(position);

        particle.userData.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * power,
            Math.random() * power,
            (Math.random() - 0.5) * power
        );

        particle.userData.life = 0.6 + Math.random() * 0.6;

        scene.add(particle);
        particles.push(particle);
    }
}

function updateParticles(delta) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.position.addScaledVector(p.userData.velocity, delta);
        p.userData.velocity.y -= 8 * delta;
        p.userData.life -= delta;
        p.material.opacity = Math.max(0, p.userData.life);

        if (p.userData.life <= 0) {
            scene.remove(p);
            p.geometry.dispose();
            p.material.dispose();
            particles.splice(i, 1);
        }
    }
}

// ==========================================
// 9. TRẠNG THÁI GAME
// ==========================================

const keys = {};

let started = false;
let paused = false;
let gameOver = false;

let speed = 0;
let score = 0;
let distance = 0;
let nitro = 100;
let hits = 0;

let verticalVelocity = 0;
let grounded = true;
let jumpCooldown = 0;
let shieldTime = 0;
let shieldCooldown = 0;
let ultimateTime = 0;
let ultimateCooldown = 0;
let shake = 0;

let cameraYaw = 0;
let cameraPitch = 0.2;
let cameraDistance = 8;
let mouseLocked = false;
let driftAngle = 0;

const clock = new THREE.Clock();

const ui = {
    score: document.getElementById('score'),
    distance: document.getElementById('distance'),
    speed: document.getElementById('speed'),
    nitroText: document.getElementById('nitroText'),
    nitroBar: document.getElementById('nitroBar'),
    message: document.getElementById('message')
};

function showMessage(text) {
    ui.message.textContent = text;
    ui.message.style.opacity = '1';

    clearTimeout(showMessage.timer);

    showMessage.timer = setTimeout(() => {
        ui.message.style.opacity = '0';
    }, 1100);
}

// ==========================================
// 10. ĐIỀU KHIỂN
// ==========================================

window.addEventListener('keydown', event => {
    keys[event.code] = true;

    if ([
        'Space', 'ArrowUp', 'ArrowDown',
        'ArrowLeft', 'ArrowRight'
    ].includes(event.code)) {
        event.preventDefault();
    }

    if (!started || paused || gameOver) return;

    if (event.code === 'Space') jump();
    if (event.code === 'KeyE') activateShield();
    if (event.code === 'KeyR') activateUltimate();

    if (event.code === 'KeyI') {
        cameraDistance = Math.max(4, cameraDistance - 1);
    }

    if (event.code === 'KeyO') {
        cameraDistance = Math.min(18, cameraDistance + 1);
    }

    if (event.code === 'Escape') pauseGame();
});

window.addEventListener('keyup', event => {
    keys[event.code] = false;
});

canvas.addEventListener('click', () => {
    if (started && !paused && !gameOver) {
        canvas.requestPointerLock?.();
    }
});

document.addEventListener('pointerlockchange', () => {
    mouseLocked = document.pointerLockElement === canvas;
});

document.addEventListener('mousemove', event => {
    if (!mouseLocked || !started || paused) return;

    cameraYaw -= event.movementX * 0.0025;
    cameraPitch -= event.movementY * 0.0015;

    cameraPitch = THREE.MathUtils.clamp(cameraPitch, -0.05, 0.65);
});

// ==========================================
// 11. KỸ NĂNG
// ==========================================

function jump() {
    if (!grounded || jumpCooldown > 0) return;

    verticalVelocity = 9;
    grounded = false;
    jumpCooldown = 0.25;

    burst(
        player.position.clone().add(new THREE.Vector3(0, 0.3, 0)),
        0x40f5ff,
        12,
        3
    );
}

function activateShield() {
    if (shieldCooldown > 0) return;

    shieldTime = 3;
    shieldCooldown = 10;

    showMessage('ENERGY SHIELD!');
}

function activateUltimate() {
    if (ultimateCooldown > 0) return;

    ultimateTime = 5;
    ultimateCooldown = 18;
    nitro = 100;

    showMessage('ULTIMATE SKATE!');
    burst(player.position, 0xff42bb, 45, 10);
}

// ==========================================
// 12. VA CHẠM
// ==========================================

function checkCollision() {
    for (const obstacle of obstacles) {
        const dx = player.position.x - obstacle.x;
        const dz = player.position.z - obstacle.z;

        if (
            Math.abs(dx) < obstacle.radius + 0.55 &&
            Math.abs(dz) < obstacle.radius + 0.55 &&
            player.position.y < 1.4
        ) {
            if (shieldTime > 0 || ultimateTime > 0) {
                burst(
                    player.position.clone().add(new THREE.Vector3(0, 0.7, 0)),
                    0x40f5ff,
                    20,
                    6
                );

                obstacles.splice(obstacles.indexOf(obstacle), 1);
                return;
            }

            hits++;
            shake = 0.7;
            speed *= 0.25;

            burst(player.position, 0xff3ca6, 25, 7);
            obstacles.splice(obstacles.indexOf(obstacle), 1);

            showMessage('VA CHẠM!');

            if (hits >= 3) {
                endGame();
            }

            return;
        }
    }
}

function collectPickups() {
    for (let i = pickups.length - 1; i >= 0; i--) {
        const item = pickups[i];

        if (item.position.distanceTo(player.position) < 1.8) {
            score += 100;
            nitro = Math.min(100, nitro + 18);

            burst(item.position, 0x40f5ff, 18, 5);

            scene.remove(item);
            pickups.splice(i, 1);
        }
    }
}

// ==========================================
// 13. DI CHUYỂN NHÂN VẬT
// ==========================================

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const movement = new THREE.Vector3();

function updatePlayer(delta) {
    const isNitro = keys.ShiftLeft || keys.ShiftRight;
    const isDrifting = keys.KeyQ;

    let targetSpeed = 12;

    if (isNitro && nitro > 0) {
        targetSpeed = 25;
        nitro = Math.max(0, nitro - 24 * delta);
    } else {
        nitro = Math.min(100, nitro + 7 * delta);
    }

    if (ultimateTime > 0) targetSpeed = 34;

    if (isDrifting) {
        targetSpeed *= 0.65;
        driftAngle = THREE.MathUtils.lerp(driftAngle, 0.45, delta * 5);
    } else {
        driftAngle = THREE.MathUtils.lerp(driftAngle, 0, delta * 5);
    }

    speed = THREE.MathUtils.lerp(speed, targetSpeed, delta * 5);

    if (keys.KeyS || keys.ArrowDown) {
        speed = Math.max(0, speed - delta * 20);
    }

    if (keys.KeyW || keys.ArrowUp) {
        speed = Math.min(36, speed + delta * 15);
    }

    forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

    movement.set(0, 0, 0);

    if (keys.KeyW || keys.ArrowUp) movement.add(forward);
    if (keys.KeyS || keys.ArrowDown) movement.sub(forward);
    if (keys.KeyD || keys.ArrowRight) movement.add(right);
    if (keys.KeyA || keys.ArrowLeft) movement.sub(right);

    if (movement.lengthSq() > 0) {
        movement.normalize();

        const nextX = player.position.x + movement.x * speed * delta;
        const nextZ = player.position.z + movement.z * speed * delta;

        // GIỚI HẠN BẢN ĐỒ ĐÃ ĐƯỢC MỞ RỘNG
        const safeX = THREE.MathUtils.clamp(nextX, -180, 180);
        const safeZ = THREE.MathUtils.clamp(nextZ, -350, 350);

        player.position.x = safeX;
        player.position.z = safeZ;

        const targetRotation = Math.atan2(-movement.x, -movement.z);

        player.rotation.y = THREE.MathUtils.lerp(
            player.rotation.y,
            targetRotation,
            delta * 8
        );
    }

    // Trọng lực và nhảy
    if (!grounded) {
        verticalVelocity -= 23 * delta;
        player.position.y += verticalVelocity * delta;

        if (player.position.y <= 0) {
            player.position.y = 0;
            verticalVelocity = 0;
            grounded = true;

            burst(
                player.position.clone().add(new THREE.Vector3(0, 0.2, 0)),
                0x40f5ff,
                12,
                3
            );
        }
    }

    // Hoạt ảnh trượt
    const moving = movement.lengthSq() > 0;
    const swing = moving
        ? Math.sin(performance.now() * 0.012) * 0.35
        : 0;

    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;

    arms[0].rotation.x = -swing * 0.6;
    arms[1].rotation.x = swing * 0.6;

    torso.rotation.z = -driftAngle * Math.sign(movement.x || 1);

    player.rotation.z = THREE.MathUtils.lerp(
        player.rotation.z,
        -movement.x * 0.18 - driftAngle * 0.4,
        delta * 5
    );

    if (ultimateTime > 0 || isNitro) {
        if (Math.random() < 0.45) {
            burst(
                player.position.clone().add(new THREE.Vector3(0, 0.25, 0.5)),
                ultimateTime > 0 ? 0xff3ca6 : 0x40f5ff,
                2,
                2
            );
        }
    }

    jumpCooldown = Math.max(0, jumpCooldown - delta);
    shieldTime = Math.max(0, shieldTime - delta);
    shieldCooldown = Math.max(0, shieldCooldown - delta);
    ultimateTime = Math.max(0, ultimateTime - delta);
    ultimateCooldown = Math.max(0, ultimateCooldown - delta);

    checkCollision();
    collectPickups();

    distance += speed * delta;
    score += Math.floor(speed * delta * 2);

    updateHUD();
}

// ==========================================
// 14. CAMERA
// ==========================================

const cameraTarget = new THREE.Vector3();

function updateCamera(delta) {
    const horizontal = Math.cos(cameraPitch) * cameraDistance;

    const offset = new THREE.Vector3(
        Math.sin(cameraYaw) * horizontal,
        3.5 + Math.sin(cameraPitch) * cameraDistance,
        Math.cos(cameraYaw) * horizontal
    );

    cameraTarget.copy(player.position);
    cameraTarget.y += 1.5;

    const desired = player.position.clone().add(offset);

    camera.position.lerp(desired, delta * 5);

    if (shake > 0) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;

        shake = Math.max(0, shake - delta * 2);
    }

    camera.lookAt(cameraTarget);
}

// ==========================================
// 15. GIAO DIỆN
// ==========================================

function updateHUD() {
    ui.score.textContent = Math.floor(score).toLocaleString('vi-VN');
    ui.distance.textContent = Math.floor(distance) + ' m';
    ui.speed.textContent = Math.floor(speed * 3.6) + ' km/h';

    ui.nitroText.textContent = Math.floor(nitro) + '%';
    ui.nitroBar.style.width = nitro + '%';
}

// ==========================================
// 16. MENU VÀ TRẠNG THÁI
// ==========================================

function showScreen(id) {
    document.querySelectorAll('.overlay').forEach(el => {
        el.classList.remove('active');
    });

    if (id) {
        document.getElementById(id).classList.add('active');
    }
}

function startGame() {
    started = true;
    paused = false;
    gameOver = false;

    showScreen(null);
    clock.getDelta();

    canvas.requestPointerLock?.();
}

function pauseGame() {
    if (!started || gameOver) return;

    paused = true;
    document.exitPointerLock?.();
    showScreen('pauseScreen');
}

function resumeGame() {
    paused = false;
    showScreen(null);
    clock.getDelta();
}

function endGame() {
    gameOver = true;
    paused = false;

    document.exitPointerLock?.();

    document.getElementById('finalScore').textContent =
        Math.floor(score).toLocaleString('vi-VN');

    document.getElementById('finalDistance').textContent =
        Math.floor(distance) + ' m';

    showScreen('gameOverScreen');
}

function restartGame() {
    player.position.set(0, 0, 4);
    player.rotation.set(0, 0, 0);

    speed = 0;
    score = 0;
    distance = 0;
    nitro = 100;
    hits = 0;

    verticalVelocity = 0;
    grounded = true;

    shieldTime = 0;
    shieldCooldown = 0;
    ultimateTime = 0;
    ultimateCooldown = 0;

    cameraYaw = 0;
    cameraPitch = 0.2;
    cameraDistance = 8;

    updateHUD();
    startGame();
}

// ==========================================
// 17. NÚT GIAO DIỆN
// ==========================================

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', pauseGame);
document.getElementById('resumeBtn').addEventListener('click', resumeGame);

document.getElementById('restartBtn').addEventListener('click', restartGame);
document.getElementById('againBtn').addEventListener('click', restartGame);

// ==========================================
// 18. VÒNG LẶP GAME
// ==========================================

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.04);

    if (started && !paused && !gameOver) {
        updatePlayer(delta);
        updateCamera(delta);

        for (const item of pickups) {
            item.rotation.y += delta * 2;

            item.position.y =
                item.userData.baseY +
                Math.sin(performance.now() * 0.003 + item.userData.phase) * 0.2;
        }

        updateParticles(delta);

        cyanLight.position.set(
            player.position.x,
            9,
            player.position.z
        );
    }

    renderer.render(scene, camera);
}

animate();

// ==========================================
// 19. THAY ĐỔI KÍCH THƯỚC MÀN HÌNH
// ==========================================

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
});

// Hiển thị màn hình bắt đầu
showScreen('startScreen');
updateHUD();