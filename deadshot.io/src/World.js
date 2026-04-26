import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.collidables = [];
    this.mapLimit = 100; // 100x100 playable area
    this.init();
  }

  init() {
    this.createLights();
    this.createFloor();
    this.createObstacles();
    this.createBoundaries();
  }

  createLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 250;
    
    // Expand shadow area
    const d = 100;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    
    this.scene.add(dirLight);
  }

  createFloor() {
    const floorGeo = new THREE.PlaneGeometry(this.mapLimit * 2, this.mapLimit * 2);
    // Dark grid style floor
    const floorMat = new THREE.MeshStandardMaterial({ 
      color: 0x1a1a1a,
      roughness: 0.8,
      metalness: 0.2
    });
    
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Grid helper
    const grid = new THREE.GridHelper(this.mapLimit * 2, 40, 0x00ff88, 0x333333);
    grid.position.y = 0.01;
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    this.scene.add(grid);
  }

  createObstacles() {
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxMat1 = new THREE.MeshStandardMaterial({ color: 0x3a3a3a });
    const boxMat2 = new THREE.MeshStandardMaterial({ color: 0x00ff88 });

    // Procedurally scatter a few dozen obstacles
    const numObstacles = 40;
    
    for (let i = 0; i < numObstacles; i++) {
      const isSpecial = Math.random() > 0.8;
      const mesh = new THREE.Mesh(boxGeo, isSpecial ? boxMat2 : boxMat1);
      
      const w = 2 + Math.random() * 8;
      const h = 2 + Math.random() * 6;
      const d = 2 + Math.random() * 8;
      
      mesh.scale.set(w, h, d);
      
      // Random position within limits
      const x = (Math.random() - 0.5) * this.mapLimit * 1.5;
      const z = (Math.random() - 0.5) * this.mapLimit * 1.5;
      
      // Keep clear of center spawn (0,0)
      if (Math.abs(x) < 10 && Math.abs(z) < 10) continue;

      mesh.position.set(x, h/2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      
      // Calculate Bounding Box for collision
      mesh.geometry.computeBoundingBox();
      this.collidables.push(mesh);
      this.scene.add(mesh);
    }
  }

  createBoundaries() {
    const wallGeo = new THREE.BoxGeometry(this.mapLimit * 2, 20, 2);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, metalness: 0.1 });
    const positions = [
      [0, 10, -this.mapLimit], // North
      [0, 10, this.mapLimit],  // South
      [-this.mapLimit, 10, 0], // West
      [this.mapLimit, 10, 0]   // East
    ];
    
    for(let i=0; i<4; i++) {
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(positions[i][0], positions[i][1], positions[i][2]);
        if(i > 1) wall.rotation.y = Math.PI / 2;
        wall.castShadow = true;
        wall.receiveShadow = true;
        
        wall.geometry.computeBoundingBox();
        this.collidables.push(wall);
        this.scene.add(wall);
    }
  }
}
