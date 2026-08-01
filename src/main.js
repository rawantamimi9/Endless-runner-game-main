import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ==========================================
// 1. إعداد المشهد والكاميرا والـ Renderer
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); 

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 10); 
camera.lookAt(0, 1, -10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; 
document.body.appendChild(renderer.domElement);

// --- 🖥️ ملء الشاشة برمجياً ---
document.body.style.margin = '0';
document.body.style.padding = '0';
document.body.style.overflow = 'hidden';

renderer.domElement.style.position = 'absolute';
renderer.domElement.style.left = '0';
renderer.domElement.style.top = '0';
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';

// --- 🏆 2. إعداد شاشة السكور وشرط الفوز ---
const WINNING_SCORE = 5000; // 🎯 الهدف المطلوبة للفوز

const scoreElement = document.createElement('div');
scoreElement.style.position = 'absolute';
scoreElement.style.top = '20px';
scoreElement.style.left = '20px';
scoreElement.style.color = '#ffffff';
scoreElement.style.fontSize = '28px';
scoreElement.style.fontWeight = 'bold';
scoreElement.style.fontFamily = 'Arial, sans-serif';
scoreElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.6)';
scoreElement.innerHTML = `Score: 0 / ${WINNING_SCORE}`;
document.body.appendChild(scoreElement);

let score = 0;
let isGameOver = false;
let isGameWon = false;

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- 🌐 دالة انحناء العالم ---
function applyCurvature(material) {
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
            #include <begin_vertex>
            transformed.y -= pow(transformed.z * 0.015, 2.0);
            `
        );
    };
}

// ==========================================
// 💡 الإضاءة والشمس
// ==========================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); 
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1); 
dirLight.position.set(10, 20, 10);
dirLight.castShadow = true; 
scene.add(dirLight);

const sunGeo = new THREE.SphereGeometry(6, 32, 32);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
const sunMesh = new THREE.Mesh(sunGeo, sunMat);
sunMesh.position.set(10, 18, -90); 
scene.add(sunMesh);

// ==========================================
// 🌾 الأرضية
// ==========================================
const textureLoader = new THREE.TextureLoader();
const grassTexture = textureLoader.load('/grass.jpg');

grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(20, 100);

const floorGeo = new THREE.BoxGeometry(100, 1, 200);
const floorMat = new THREE.MeshStandardMaterial({ map: grassTexture });
applyCurvature(floorMat); 

const floor = new THREE.Mesh(floorGeo, floorMat);
floor.position.set(0, -0.5, -50);
floor.receiveShadow = true; 
scene.add(floor);

// ==========================================
// 3. تحميل المجسمات
// ==========================================
const loader = new GLTFLoader();

const player = new THREE.Group();
scene.add(player);
let mixer;

loader.load('/character.glb', (gltf) => {
    const model = gltf.scene;
    model.scale.set(0.5, 0.5, 0.5); 

    model.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            applyCurvature(child.material);
        }
    });

    player.add(model);

    if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        const action = mixer.clipAction(gltf.animations[0]);
        action.play();
    }
});

player.position.set(0, 1, 0);

let carrotModel = null;
loader.load('/carrot.glb', (gltf) => {
    carrotModel = gltf.scene;
    carrotModel.scale.set(0.5, 0.5, 0.5); 
    carrotModel.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            applyCurvature(child.material);
        }
    });
});

let currentLane = 0; 
const laneWidth = 3;
let targetX = 0; 

window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' && currentLane < 1) currentLane++;
    if (event.key === 'ArrowLeft' && currentLane > -1) currentLane--;
    targetX = currentLane * laneWidth; 
});

// ==========================================
// 4. إنشاء العوائق والزينة والأكواخ والغيوم
// ==========================================
const obstacles = [];
const decorations = [];

function spawnObstacle() {
    if (!carrotModel || isGameOver || isGameWon) return;

    const obstacle = carrotModel.clone();
    const randomLane = Math.floor(Math.random() * 3) - 1;
    obstacle.position.set(randomLane * laneWidth, 1, -100);
    
    scene.add(obstacle);
    obstacles.push(obstacle);
}

function createCabin() {
    const cabinGroup = new THREE.Group();

    const wallGeo = new THREE.BoxGeometry(3, 2, 3);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    applyCurvature(wallMat);
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = 1;
    walls.castShadow = true;

    const roofGeo = new THREE.ConeGeometry(2.5, 1.5, 4);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xA52A2A });
    applyCurvature(roofMat);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 2.75;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    cabinGroup.add(walls, roof);
    const randomScale = 0.8 + Math.random() * 0.5;
    cabinGroup.scale.set(randomScale, randomScale, randomScale);

    return cabinGroup;
}

function createCloud() {
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });

    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), cloudMat);
    p2.position.set(-1.2, 0, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), cloudMat);
    p3.position.set(1.2, 0, 0);
    const p4 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 8), cloudMat);
    p4.position.set(0, 0.8, 0);

    cloudGroup.add(p1, p2, p3, p4);
    return cloudGroup;
}

function spawnDecoration() {
    if (isGameOver || isGameWon) return;

    const treeGroupLeft = new THREE.Group();
    const treeGroupRight = new THREE.Group();

    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 2);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    applyCurvature(trunkMat);

    const leavesGeo = new THREE.ConeGeometry(1.2, 3, 8);
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57 });
    applyCurvature(leavesMat);

    const trunkL = new THREE.Mesh(trunkGeo, trunkMat);
    const leavesL = new THREE.Mesh(leavesGeo, leavesMat);
    leavesL.position.y = 2;
    trunkL.position.y = 1;
    treeGroupLeft.add(trunkL, leavesL);

    const trunkR = new THREE.Mesh(trunkGeo, trunkMat);
    const leavesR = new THREE.Mesh(leavesGeo, leavesMat);
    leavesR.position.y = 2;
    trunkR.position.y = 1;
    treeGroupRight.add(trunkR, leavesR);

    treeGroupLeft.position.set(-12, 0, -100);
    treeGroupRight.position.set(12, 0, -100);

    scene.add(treeGroupLeft);
    scene.add(treeGroupRight);
    decorations.push(treeGroupLeft, treeGroupRight);

    if (Math.random() > 0.4) {
        const cabinLeft = createCabin();
        cabinLeft.position.set(-18 - Math.random() * 5, 0, -100);
        scene.add(cabinLeft);
        decorations.push(cabinLeft);
    }

    if (Math.random() > 0.4) {
        const cabinRight = createCabin();
        cabinRight.position.set(18 + Math.random() * 5, 0, -100);
        scene.add(cabinRight);
        decorations.push(cabinRight);
    }

    if (Math.random() > 0.3) {
        const cloud = createCloud();
        cloud.position.set((Math.random() - 0.5) * 40, 12 + Math.random() * 6, -100);
        scene.add(cloud);
        decorations.push(cloud);
    }
}

setInterval(() => {
    spawnObstacle();
    spawnDecoration();
}, 1500);

// ==========================================
// 5. الفيزياء والاصطدام 
// ==========================================
let velocityY = 0;
const gravity = -0.015;
let isJumping = false;

window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' && !isJumping && !isGameOver && !isGameWon) {
        velocityY = 0.4; 
        isJumping = true;
    }
});

const playerBox = new THREE.Box3();
const obstacleBox = new THREE.Box3();

let speed = 0.5; 
const clock = new THREE.Clock();

// ==========================================
// 6. حلقة اللعبة الرئيسية (Game Loop)
// ==========================================
function animate() {
    if (isGameOver || isGameWon) return;
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);

    // 📈 حساب السكور
    score += Math.floor(speed * 10);
    scoreElement.innerText = `Score: ${score} / ${WINNING_SCORE}`;

    // 🎉 تحقق من شرط الفوز
    if (score >= WINNING_SCORE) {
        isGameWon = true;
        scoreElement.innerHTML = `🎉 YOU WIN! Final Score: ${score}`;
        scoreElement.style.color = '#4EFE50';
        return;
    }

    player.position.x = THREE.MathUtils.lerp(player.position.x, targetX, 0.1);

    player.position.y += velocityY;
    velocityY += gravity;
    if (player.position.y <= 1) {
        player.position.y = 1;
        isJumping = false;
        velocityY = 0;
    }

    speed += 0.0001; 

    playerBox.setFromObject(player);

    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.position.z += speed; 
        
        obstacleBox.setFromObject(obs);

        if (playerBox.intersectsBox(obstacleBox)) {
            isGameOver = true;
            scoreElement.innerHTML = `💥 GAME OVER | Final Score: ${score}`;
            scoreElement.style.color = '#ff4d4d';
        }

        if (obs.position.z > 10) {
            scene.remove(obs);
            obstacles.splice(i, 1);
        }
    }

    for (let i = decorations.length - 1; i >= 0; i--) {
        let decoGroup = decorations[i];
        decoGroup.position.z += speed;

        if (decoGroup.position.z > 10) {
            scene.remove(decoGroup);
            decorations.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
}

animate();