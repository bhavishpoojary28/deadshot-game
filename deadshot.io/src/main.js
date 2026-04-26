import './style.css';
import * as THREE from 'three';
import { World } from './World.js';
import { Player } from './Player.js';
import { BotManager } from './Bot.js';

let scene, camera, renderer;
let world, player, botManager;
let lastTime = performance.now();
let isPlaying = false;
let survivalStartTime = 0;

// UI Elements
const mainMenu = document.getElementById('main-menu');
const gameOverMenu = document.getElementById('game-over');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const hud = document.getElementById('hud');
const survivalTimeSpan = document.getElementById('survival-time');

init();
animate();

function init() {
  // Scene Setup
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0a);
  scene.fog = new THREE.FogExp2(0x0a0a0a, 0.015);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 2, 5);

  // Renderer
  const container = document.getElementById('app');
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Environment & Managers
  world = new World(scene);
  player = new Player(camera, scene, renderer.domElement, world.collidables, null); // BotManager will be injected
  botManager = new BotManager(scene, player);
  player.botManager = botManager; // Link them
  player.weapon.botManager = botManager;

  // Events
  window.addEventListener('resize', onWindowResize);
  
  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', restartGame);

  // Pointerlock unlock event (pause / game over)
  player.controls.addEventListener('unlock', () => {
    if (player.isDead) {
      showGameOver();
    } else {
      // Simple pause behavior (just show menu again)
      isPlaying = false;
      mainMenu.classList.add('active');
    }
  });

  player.controls.addEventListener('lock', () => {
    isPlaying = true;
    mainMenu.classList.remove('active');
    gameOverMenu.classList.add('hidden');
    gameOverMenu.classList.remove('active');
  });
  
  // Game Over Event from Player
  document.addEventListener('player-died', showGameOver);
}

function startGame() {
  player.controls.lock(); // Request pointer lock
  if (!isPlaying && !player.isDead) {
      survivalStartTime = performance.now();
  }
}

function restartGame() {
  player.isDead = false;
  player.health = player.maxHealth;
  player.updateHUD();
  
  player.weapon.ammo = player.weapon.maxAmmo;
  player.weapon.updateHUD();
  player.weapon.reloadWarning.classList.add('hidden');

  botManager.reset();
  
  // Reset position
  player.controls.object.position.set(0, 2, 0);
  player.velocity.set(0, 0, 0);
  
  gameOverMenu.classList.add('hidden');
  gameOverMenu.classList.remove('active');
  survivalStartTime = performance.now();
  
  setTimeout(() => player.controls.lock(), 100);
}

function showGameOver() {
  isPlaying = false;
  mainMenu.classList.remove('active');
  gameOverMenu.classList.remove('hidden');
  gameOverMenu.classList.add('active');
  
  const survivedTime = Math.floor((performance.now() - survivalStartTime) / 1000);
  survivalTimeSpan.innerText = survivedTime;
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);

  const time = performance.now();
  const delta = (time - lastTime) / 1000;
  lastTime = time;

  if (isPlaying && !player.isDead) {
    player.update(delta);
    botManager.update(delta);
  }

  renderer.render(scene, camera);
}
