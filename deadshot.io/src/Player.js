import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Weapon } from './Weapon.js';

export class Player {
  constructor(camera, scene, domElement, collidables, botManager) {
    this.camera = camera;
    this.scene = scene;
    this.controls = new PointerLockControls(camera, domElement);
    this.collidables = collidables;
    this.botManager = botManager;
    
    // Player Stats
    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.isDead = false;

    // Movement Setup
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.canJump = false;
    
    // Config
    this.speed = 40.0;
    this.sprintSpeedMultiplier = 1.8;
    this.isSprinting = false;
    this.mass = 100.0;
    this.playerHeight = 2.0;

    // Initialize HTML overlays elements
    this.healthFill = document.getElementById('health-bar-fill');
    this.healthText = document.getElementById('health-text');
    this.damageOverlay = document.getElementById('damage-overlay');

    // Weapon
    this.weapon = new Weapon(this.camera, this.scene, this.botManager);

    this.initEvents();
  }

  initEvents() {
    const onKeyDown = (event) => {
      if (this.isDead) return;
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          this.moveForward = true;
          break;
        case 'ArrowLeft':
        case 'KeyA':
          this.moveLeft = true;
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.moveBackward = true;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.moveRight = true;
          break;
        case 'Space':
          if (this.canJump) this.velocity.y += 30;
          this.canJump = false;
          break;
        case 'ShiftLeft':
          this.isSprinting = true;
          break;
        case 'KeyR':
          this.weapon.reload();
          break;
      }
    };

    const onKeyUp = (event) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          this.moveForward = false;
          break;
        case 'ArrowLeft':
        case 'KeyA':
          this.moveLeft = false;
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.moveBackward = false;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.moveRight = false;
          break;
        case 'ShiftLeft':
          this.isSprinting = false;
          break;
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    
    // Shooting
    document.addEventListener('mousedown', (e) => {
      if (this.controls.isLocked && e.button === 0 && !this.isDead) { // Left click
        this.weapon.shoot();
      }
    });

    this.updateHUD();
  }

  takeDamage(amount) {
    if (this.isDead) return;
    this.health -= amount;
    
    // Flash damage overlay
    this.damageOverlay.classList.add('active');
    setTimeout(() => {
        this.damageOverlay.classList.remove('active');
    }, 150);

    if (this.health <= 0) {
      this.health = 0;
      this.die();
    }
    this.updateHUD();
  }

  die() {
    this.isDead = true;
    this.controls.unlock();
    document.dispatchEvent(new Event('player-died'));
  }

  updateHUD() {
    this.healthText.innerText = `${Math.floor(this.health)} HP`;
    const percentage = (this.health / this.maxHealth) * 100;
    this.healthFill.style.width = `${percentage}%`;
    if (percentage < 30) {
      this.healthFill.style.background = '#ff0000';
    } else {
      this.healthFill.style.background = 'linear-gradient(90deg, #00ff88, #00cc6a)';
    }
  }

  update(delta) {
    if (!this.controls.isLocked || this.isDead) return;

    // Apply friction/damping to velocity X/Z
    this.velocity.x -= this.velocity.x * 10.0 * delta;
    this.velocity.z -= this.velocity.z * 10.0 * delta;

    // Apply gravity
    this.velocity.y -= 9.8 * this.mass * delta;
    
    this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
    this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
    this.direction.normalize(); // Ensure diagonal movement isn't faster

    const currentSpeed = this.isSprinting ? this.speed * this.sprintSpeedMultiplier : this.speed;

    if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * currentSpeed * delta;
    if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * currentSpeed * delta;

    // Pre-calculate next position
    const oldPos = this.controls.object.position.clone();
    
    this.controls.moveRight(-this.velocity.x * delta);
    this.controls.moveForward(-this.velocity.z * delta);
    this.controls.object.position.y += Math.max(this.velocity.y * delta, -5.0); // terminal velocity

    const newPos = this.controls.object.position.clone();

    // Floor Collision
    if (newPos.y < this.playerHeight) {
      this.velocity.y = 0;
      this.controls.object.position.y = this.playerHeight;
      this.canJump = true;
    }

    // AABB Wall Collision logic
    const playerBox = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(newPos.x, newPos.y - this.playerHeight / 2, newPos.z), 
      new THREE.Vector3(1, this.playerHeight, 1) // Approx size of player
    );

    let hitWall = false;
    for (const mesh of this.collidables) {
        const wallBox = new THREE.Box3().setFromObject(mesh);
        if (playerBox.intersectsBox(wallBox)) {
            hitWall = true;
            break;
        }
    }

    if (hitWall) {
      // Revert X/Z if colliding
      this.controls.object.position.x = oldPos.x;
      this.controls.object.position.z = oldPos.z;
    }
    
    // Weapon visual recoil updates
    this.weapon.update(delta);
  }
}
