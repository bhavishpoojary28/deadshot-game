import * as THREE from 'three';

export class Bot {
  constructor(scene, position, player) {
    this.scene = scene;
    this.player = player;
    this.isDead = false;
    this.health = 50;
    this.speed = 10;
    
    this.walkTime = Math.random() * 100; // Offset for walk animation

    // Create bot mesh group
    this.mesh = new THREE.Group();
    this.mesh.position.copy(position);
    this.mesh.position.y = 0; // Base of feet
    
    // Tactical uniform materials (cloned per bot so damage flashes don't affect all meshes)
    this.mats = {
        uniform: new THREE.MeshStandardMaterial({ color: 0x4a5d23, roughness: 0.9 }), // Olive Drab
        vest: new THREE.MeshStandardMaterial({ color: 0x1f2214, roughness: 0.9 }),    // Dark tactical vest
        skin: new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.6 }),    // Tan skin
        dark: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }),    // Boots/Visor
        metal: new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.2 })
    };

    // --- Build Character Silhouette ---
    // Torso (Vest)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.4), this.mats.vest);
    torso.position.y = 1.05;
    torso.castShadow = true;
    this.mesh.add(torso);

    // Shoulders
    const shoulderGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const shoulderL = new THREE.Mesh(shoulderGeo, this.mats.uniform);
    shoulderL.position.set(0.45, 1.45, 0);
    this.mesh.add(shoulderL);
    const shoulderR = new THREE.Mesh(shoulderGeo, this.mats.uniform);
    shoulderR.position.set(-0.45, 1.45, 0);
    this.mesh.add(shoulderR);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.4), this.mats.skin);
    head.position.y = 1.85;
    head.castShadow = true;
    this.mesh.add(head);

    // Helmet
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.45), this.mats.uniform);
    helmet.position.y = 2.0;
    this.mesh.add(helmet);

    // Tactical Visor / Glasses
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.45), this.mats.dark);
    eye.position.y = 1.85;
    eye.position.z = 0.02;
    this.mesh.add(eye);

    // Arms (Pivot from shoulders)
    this.armL = new THREE.Group();
    this.armL.position.set(0.45, 1.45, 0);
    const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), this.mats.uniform);
    armMeshL.position.y = -0.45;
    armMeshL.castShadow = true;
    this.armL.add(armMeshL);
    this.mesh.add(this.armL);
    
    this.armR = new THREE.Group();
    this.armR.position.set(-0.45, 1.45, 0);
    const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), this.mats.uniform);
    armMeshR.position.y = -0.45;
    armMeshR.castShadow = true;
    // Slant right arm forward slightly to hold gun
    this.armR.rotation.x = -0.3;
    this.armR.add(armMeshR);
    this.mesh.add(this.armR);

    // Enemy Weapon
    const enemyGun = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.6), this.mats.metal);
    enemyGun.position.set(-0.45, 0.9, -0.3);
    this.mesh.add(enemyGun);

    // Legs (Pivot from hips)
    this.legL = new THREE.Group();
    this.legL.position.set(0.2, 0.5, 0);
    const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6, 0.25), this.mats.uniform);
    legMeshL.position.y = -0.3;
    legMeshL.castShadow = true;
    this.legL.add(legMeshL);
    
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.3), this.mats.dark);
    bootL.position.set(0, -0.7, 0.05);
    this.legL.add(bootL);
    this.mesh.add(this.legL);

    this.legR = new THREE.Group();
    this.legR.position.set(-0.2, 0.5, 0);
    const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6, 0.25), this.mats.uniform);
    legMeshR.position.y = -0.3;
    legMeshR.castShadow = true;
    this.legR.add(legMeshR);
    
    const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.3), this.mats.dark);
    bootR.position.set(0, -0.7, 0.05);
    this.legR.add(bootR);
    this.mesh.add(this.legR);

    this.mesh.userData.bot = this;
    
    this.parts = [torso, head, armMeshL, armMeshR, legMeshL, legMeshR, eye, helmet, enemyGun];
    for (const part of this.parts) {
        part.userData.bot = this;
    }

    this.scene.add(this.mesh);
    
    this.lastFireTime = 0;
    this.fireRate = 500; // ms
  }

  takeDamage(amount) {
    if (this.isDead) return;
    this.health -= amount;
    
    // Flash white when hit
    this.mats.uniform.color.setHex(0xffffff);
    this.mats.vest.color.setHex(0xffffff);
    this.mats.skin.color.setHex(0xffffff);
    this.mats.dark.color.setHex(0xffffff);
    this.mats.metal.color.setHex(0xffffff);
    
    setTimeout(() => {
      if (!this.isDead) {
          this.mats.uniform.color.setHex(0x4a5d23);
          this.mats.vest.color.setHex(0x1f2214);
          this.mats.skin.color.setHex(0xd2b48c);
          this.mats.dark.color.setHex(0x111111);
          this.mats.metal.color.setHex(0x222222);
      }
    }, 100);

    if (this.health <= 0) {
      this.die();
    }
  }

  die() {
    this.isDead = true;
    this.scene.remove(this.mesh);
  }

  update(delta) {
    if (this.isDead || this.player.isDead) return;

    const playerPos = this.player.controls.object.position;
    
    // Move towards player
    const direction = new THREE.Vector3().subVectors(playerPos, this.mesh.position);
    direction.y = 0; // Don't look up/down
    const distance = direction.length();
    
    direction.normalize();

    // Look at player (smoothly if possible, but immediate is fine for simplicity)
    const targetLook = new THREE.Vector3(playerPos.x, this.mesh.position.y, playerPos.z);
    this.mesh.lookAt(targetLook);

    // Stop and shoot if in range (15 units), else chase
    if (distance > 15) {
        this.mesh.position.addScaledVector(direction, this.speed * delta);
        
        // Walk Animation
        this.walkTime += delta * 15;
        this.armL.rotation.x = Math.sin(this.walkTime) * 0.5;
        // Keep right arm pointing somewhat forward while walking
        this.armR.rotation.x = -0.3 + Math.sin(this.walkTime + Math.PI) * 0.1; 
        
        this.legL.rotation.x = Math.sin(this.walkTime + Math.PI) * 0.6;
        this.legR.rotation.x = Math.sin(this.walkTime) * 0.6;
    } else {
        // Idle Animation
        this.walkTime += delta * 2;
        this.armL.rotation.x = Math.sin(this.walkTime) * 0.1;
        this.armR.rotation.x = -0.3; // Aiming
        this.legL.rotation.x = 0;
        this.legR.rotation.x = 0;

        // Attack
        const now = performance.now();
        if (now - this.lastFireTime > this.fireRate) {
            this.lastFireTime = now;
            // Deal damage
             this.player.takeDamage(2);
             
             // Simple shoot recoil animation
             this.armR.rotation.x = -0.5;
        }
    }
  }
}

export class BotManager {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.bots = [];
    this.killCount = 0;
    this.killCountSpan = document.getElementById('kill-count');
    this.spawnTimer = 0;
    this.spawnInterval = 3000; // ms
    this.maxBots = 10;
    
    // Initial spawn
    for(let i=0; i<3; i++) this.spawnBot();
  }

  getBotMeshes() {
    return this.bots.map(bot => bot.mesh);
  }

  spawnBot() {
    if (this.bots.length >= this.maxBots) return;

    // Spawn randomly on map outline
    const angle = Math.random() * Math.PI * 2;
    const radius = 50; // spawn distance
    
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    
    const bot = new Bot(this.scene, new THREE.Vector3(x, 0, z), this.player);
    this.bots.push(bot);
  }

  update(delta) {
    // Spawn logic
    this.spawnTimer += delta * 1000;
    if (this.spawnTimer > this.spawnInterval) {
        this.spawnTimer = 0;
        this.spawnBot();
    }

    // Update existing bots
    for (let i = this.bots.length - 1; i >= 0; i--) {
        const bot = this.bots[i];
        bot.update(delta);

        if (bot.isDead) {
            this.bots.splice(i, 1);
            this.killCount++;
            this.killCountSpan.innerText = this.killCount;
            
            // Update HUD score
            const hudScore = document.getElementById('hud-kill-count');
            if (hudScore) hudScore.innerText = this.killCount;
            
            // Trigger 30-second delay before healing player
            setTimeout(() => {
                if (!this.player.isDead && this.player.health > 0) {
                    this.player.health = this.player.maxHealth;
                    this.player.updateHUD();
                }
            }, 30000);

            // Maybe speed up spawns on kill
            this.spawnInterval = Math.max(1000, this.spawnInterval - 50); 
        }
    }
  }

  reset() {
      for (const bot of this.bots) {
          this.scene.remove(bot.mesh);
      }
      this.bots = [];
      this.killCount = 0;
      this.killCountSpan.innerText = '0';
      const hudScore = document.getElementById('hud-kill-count');
      if (hudScore) hudScore.innerText = '0';
      this.spawnInterval = 4000;
      this.spawnTimer = 0;
      
      for(let i=0; i<3; i++) this.spawnBot();
  }
}
