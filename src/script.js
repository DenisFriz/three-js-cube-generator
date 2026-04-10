import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Timer } from "three/addons/misc/Timer.js";

const inputX = document.getElementById("inputX");
const inputY = document.getElementById("inputY");
const inputZ = document.getElementById("inputZ");

const generateButton = document.getElementById("generate");
const explodeButton = document.getElementById("explode");
const collectButton = document.getElementById("collect");

// Store all input values
const inputValues = {};

let exploded = false;
let returning = false;
let generatedMeshes = [];
let initialPositions = [];
let explodePower = 1;

generateButton.addEventListener("click", () => {
  const xValue = Number(inputX.value);
  const yValue = Number(inputY.value);
  const zValue = Number(inputZ.value);

  const isAllValuesValid = [
    validateInputValue(xValue),
    validateInputValue(yValue),
    validateInputValue(zValue),
  ].every((value) => value);

  // if some of values is inccorect than function execution is stopped
  if (!isAllValuesValid) {
    return;
  }

  inputValues.x = xValue;
  inputValues.y = yValue;
  inputValues.z = zValue;

  if (generatedMeshes.length > 0) {
    removeCube();
  }

  generateCube();
});

explodeButton.addEventListener("click", () => {
  if (Object.keys(inputValues).length === 0) {
    return;
  }

  returning = false;
  explodePower++;
  exploded = true;
  regenerateExplosion();
});

collectButton.addEventListener("click", () => {
  if (Object.keys(inputValues).length === 0) {
    return;
  }

  exploded = false;
  returning = true;
  explodePower = 1;
});

function validateInputValue(value, min = 1, max = 20) {
  if (isNaN(value)) {
    alert("Not a number!");
    return false;
  }
  if (value < min || value > max) {
    alert(`Number must be between ${min} and ${max}!`);
    return false;
  }
  return true;
}

const canvas = document.querySelector("canvas.webgl");

const scene = new THREE.Scene();

// Textures
const textureLoader = new THREE.TextureLoader();
const waterTexture = textureLoader.load("/water.jpg");
waterTexture.colorSpace = THREE.SRGBColorSpace;
const fireTexture = textureLoader.load("/fire.jpg");
fireTexture.colorSpace = THREE.SRGBColorSpace;
const wallTexture = textureLoader.load("/wall.jpg");
wallTexture.colorSpace = THREE.SRGBColorSpace;

const TEXTURES = [waterTexture, fireTexture, wallTexture];

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff);
directionalLight.position.set(5, 10, 50);
scene.add(directionalLight);

directionalLight.target.position.set(0, 0, 0);
scene.add(directionalLight.target);

directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 1024;
directionalLight.shadow.mapSize.height = 1024;
directionalLight.shadow.camera.near = 1;
directionalLight.shadow.camera.far = 100;

directionalLight.shadow.camera.left = -20;
directionalLight.shadow.camera.right = 20;
directionalLight.shadow.camera.top = 20;
directionalLight.shadow.camera.bottom = -20;

/**
 * Objects
 */
const cube = new THREE.BoxGeometry(1, 1, 1);
const sphere = new THREE.SphereGeometry(0.5, 32, 32);
const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);

const GEOMETRIES = [cube, sphere, cylinder];

function generateRandomGeometry() {
  const randomGeometryIndex = Math.floor(Math.random() * 3);
  const randomTexturesIndex = Math.floor(Math.random() * 3);

  const mesh = new THREE.Mesh(
    GEOMETRIES[randomGeometryIndex],
    new THREE.MeshStandardMaterial({ map: TEXTURES[randomTexturesIndex] }),
  );

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function generateCube() {
  const total = inputValues.x * inputValues.y * inputValues.z;

  const offsetX = (inputValues.x - 1) / 2;
  const offsetY = (inputValues.y - 1) / 2;
  const offsetZ = (inputValues.z - 1) / 2;

  for (let n = 0; n < total; n++) {
    const mesh = generateRandomGeometry();

    const i = n % inputValues.x;
    const j = Math.floor(n / inputValues.x) % inputValues.y;
    const k = Math.floor(n / (inputValues.x * inputValues.y));

    const initPos = new THREE.Vector3(i - offsetX, j - offsetY, k - offsetZ);

    mesh.position.copy(initPos);
    initialPositions.push(initPos);

    mesh.rotationSpeed = {
      x: Math.random() * 0.1 - 0.05,
      y: Math.random() * 0.1 - 0.05,
      z: Math.random() * 0.1 - 0.05,
    };

    scene.add(mesh);
    generatedMeshes.push(mesh);

    const direction = mesh.position.clone().normalize();

    mesh.velocity = direction.multiplyScalar(0.2 + Math.random() * 0.3);
  }
}

function removeCube() {
  generatedMeshes.forEach((mesh) => scene.remove(mesh));
  generatedMeshes = [];
  initialPositions = [];
  exploded = false;
  returning = false;
  explodePower = 1;
}

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

const camera = new THREE.PerspectiveCamera(
  75,
  sizes.width / sizes.height,
  0.1,
  100,
);
camera.position.set(1, 1, 20);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

function regenerateExplosion() {
  for (let i = 0; i < generatedMeshes.length; i++) {
    const mesh = generatedMeshes[i];

    const direction = mesh.position.clone().normalize();

    mesh.velocity = direction.multiplyScalar(
      (0.2 + Math.random() * 0.3) * explodePower,
    );
  }
}

/**
 * Animate
 */
const timer = new Timer();
const speed = 0.06;
const radius = 20;

const tick = () => {
  timer.update();

  const elapsedTime = timer.getElapsed();
  const directionalLightRotationSpeed = elapsedTime * 0.5;

  controls.update();

  directionalLight.position.set(
    Math.cos(directionalLightRotationSpeed) * radius,
    10,
    Math.sin(directionalLightRotationSpeed) * radius,
  );

  directionalLight.target.position.set(0, 0, 0);
  directionalLight.target.updateMatrixWorld();

  for (let i = 0; i < generatedMeshes.length; i++) {
    const mesh = generatedMeshes[i];

    if (exploded) {
      mesh.position.add(mesh.velocity);
      mesh.velocity.multiplyScalar(0.98);
      mesh.rotation.x += mesh.rotationSpeed.x;
      mesh.rotation.y += mesh.rotationSpeed.y;
      mesh.rotation.z += mesh.rotationSpeed.z;
    } else if (returning) {
      mesh.position.lerp(initialPositions[i], speed);

      mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0, 0.1);
      mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, 0, 0.1);
      mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, 0, 0.1);
    }
  }

  if (
    returning &&
    generatedMeshes.every(
      (m, i) => m.position.distanceTo(initialPositions[i]) < 0.01,
    )
  ) {
    returning = false;
  }

  renderer.render(scene, camera);
  window.requestAnimationFrame(tick);
};

tick();
