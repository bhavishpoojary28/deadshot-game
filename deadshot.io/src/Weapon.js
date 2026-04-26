import * as THREE from 'three';

export class Weapon {
  constructor(camera, scene, botManager) {
    this.camera = camera;
    this.scene = scene;
    this.botManager = botManager;
    this.raycaster = new THREE.Raycaster();

    this.maxAmmo = 30;
    this.ammo = this.maxAmmo;
    this.isReloading = false;
    this.fireRate = 100; // ms between shots
    this.lastShotTime = 0;
    this.damage = 25;

    this.recoilKick = 0; // Current visual recoil offset

    // --- Create 3D FPS Assault Rifle ---
    this.gunGroup = new THREE.Group();
    
    // Materials
    const matteBlack = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
    const metallicGrey = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8, roughness: 0.4 });
    const darkGrey = new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.9 });
    
    // 1. Receiver
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.4), matteBlack);
    this.gunGroup.add(receiver);
    
    // 2. Barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 12), metallicGrey);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.35);
    this.gunGroup.add(barrel);
    
    // 3. Handguard
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.25), darkGrey);
    handguard.position.set(0, 0, -0.25);
    this.gunGroup.add(handguard);

    // 4. Magazine
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), matteBlack);
    mag.rotation.x = -0.15; // Curve slightly forward
    mag.position.set(0, -0.12, -0.05);
    this.gunGroup.add(mag);

    // 5. Pistol Grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.08), darkGrey);
    grip.rotation.x = 0.2; // Slant back
    grip.position.set(0, -0.1, 0.12);
    this.gunGroup.add(grip);
    
    // 6. Optic Sight (Scope)
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12), matteBlack);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.08, -0.02);
    this.gunGroup.add(scope);
    
    const scopeMount = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.04), matteBlack);
    scopeMount.position.set(0, 0.06, -0.02);
    this.gunGroup.add(scopeMount);
    
    // Position gun on screen (bottom right)
    this.gunGroup.position.set(0.35, -0.3, -0.6);
    this.camera.add(this.gunGroup);
    
    // Important: Camera must be in the scene for its children to render
    this.scene.add(this.camera);

    // UI Elements
    this.ammoText = document.getElementById('ammo-text');
    this.reloadWarning = document.getElementById('reload-warning');
    this.crosshair = document.getElementById('crosshair');

    this.updateHUD();
  }

  shoot() {
    if (this.isReloading) return;
    if (this.ammo <= 0) {
      this.reloadWarning.classList.remove('hidden');
      return;
    }

    const now = performance.now();
    if (now - this.lastShotTime < this.fireRate) return;
    this.lastShotTime = now;

    this.ammo--;
    this.updateHUD();

    // Recoil (camera kick up)
    this.camera.rotation.x += 0.05;
    this.recoilKick = 0.05;
    
    // Gun mesh kick back
    this.gunGroup.position.z += 0.05; 
    this.gunGroup.rotation.x -= 0.1;

    // Crosshair visual effect
    this.crosshair.classList.add('shooting');
    setTimeout(() => {
      this.crosshair.classList.remove('shooting');
    }, 50);

    // Raycast from center of screen
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    
    // Check against bots (all meshes in botManager.getBotMeshes())
    if (this.botManager) {
      const bots = this.botManager.getBotMeshes();
      const intersects = this.raycaster.intersectObjects(bots, true);

      if (intersects.length > 0) {
        // Find top level bot mesh (which should have userData pointing to the bot object)
        let hitObj = intersects[0].object;
        while(hitObj.parent && hitObj.userData.bot === undefined && hitObj.parent.type !== "Scene") {
          hitObj = hitObj.parent;
        }

        const bot = hitObj.userData.bot;
        if (bot) {
          bot.takeDamage(this.damage);
        }
      }
    }

    if (this.ammo === 0) {
      this.reloadWarning.classList.remove('hidden');
    }
  }

  reload() {
    if (this.isReloading || this.ammo === this.maxAmmo) return;
    this.isReloading = true;
    this.reloadWarning.classList.add('hidden');
    this.ammoText.innerText = `RELOADING...`;

    setTimeout(() => {
      this.ammo = this.maxAmmo;
      this.isReloading = false;
      this.updateHUD();
    }, 1500); // 1.5s reload time
  }

  updateHUD() {
    this.ammoText.innerText = `${this.ammo} / ${this.maxAmmo}`;
  }

  update(delta) {
    // Recover from recoil slowly
    if (this.recoilKick > 0) {
      const recovery = 1.0 * delta;
      this.camera.rotation.x -= Math.min(recovery, this.recoilKick);
      this.recoilKick -= recovery;
    }
    
    // Recover gun mesh position/rotation
    this.gunGroup.position.lerp(new THREE.Vector3(0.3, -0.25, -0.5), delta * 15);
    this.gunGroup.rotation.x = THREE.MathUtils.lerp(this.gunGroup.rotation.x, 0, delta * 15);
  }
}
