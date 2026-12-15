// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
import * as THREE from 'three';

function tagHotspot(object, hotspotKey) {
  object.userData.hotspotKey = hotspotKey;
  object.traverse((child) => {
    child.userData.hotspotKey = hotspotKey;
  });
}

export function buildTown(scene) {
  const root = new THREE.Group();
  root.name = 'BanqiaoWinterTown';
  scene.add(root);

  const pickables = [];
  const disposableGeometries = [];
  const disposableMaterials = [];

  const trackGeo = (g) => (disposableGeometries.push(g), g);
  const trackMat = (m) => (disposableMaterials.push(m), m);

  // 1. 微縮底座與積雪層
  const baseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.1 }));
  const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eef5ff', roughness: 0.92, metalness: 0.02 }));
  const baseMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.6, 0.7, 48)), baseMat);
  baseMesh.position.y = -0.35;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  const snowGround = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.95, 7.15, 0.28, 48)), snowMat);
  snowGround.position.y = 0.12;
  snowGround.receiveShadow = true;
  root.add(snowGround);

  // 2. 聖誕樹
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-1.6, 0.25, -0.8);
  const trunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 1.0, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.9 }))
  );
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f5c43', roughness: 0.78 }));
  const tiers = [
    { r: 1.95, h: 1.8, y: 1.55 },
    { r: 1.5, h: 1.55, y: 2.75 },
    { r: 1.02, h: 1.35, y: 3.85 }
  ];
  tiers.forEach((t) => {
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(t.r, t.h, 18)), foliageMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    treeGroup.add(cone);
  });

  const star = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#f3d27a', emissive: '#c69734', emissiveIntensity: 0.65 }))
  );
  star.position.y = 4.78;
  treeGroup.add(star);

  tagHotspot(treeGroup, 'tree');
  root.add(treeGroup);
  pickables.push(treeGroup);

  // 3. 板橋雙鐵意象：車站剪影、雙軌月台、台鐵／高鐵列車剪影
  const stationGroup = new THREE.Group();
  stationGroup.position.set(1.8, 0.25, -2.5);

  const stationMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, metalness: 0.25 }));
  const stationBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 1.9, 1.5)), stationMat);
  stationBody.position.y = 0.95;
  stationBody.castShadow = true;
  stationGroup.add(stationBody);

  const arch = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 1.62, 24, 1, false, 0, Math.PI)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.6 }))
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 1.9, 0);
  stationGroup.add(arch);

  const railMat = trackMat(new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.35 }));
  const trackBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.14, 1.4)), railMat);
  trackBed.position.set(-1.6, 0.08, 2.55);
  root.add(trackBed);

  // 高鐵流線剪影車組
  const hsrGroup = new THREE.Group();
  hsrGroup.position.set(-1.5, 0.58, 2.3);
  const hsrBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.8, 0.62, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 }))
  );
  const hsrStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.82, 0.14, 0.46)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#d97757', roughness: 0.4 }))
  );
  hsrStripe.position.y = -0.06;
  hsrGroup.add(hsrBody, hsrStripe);
  root.add(hsrGroup);

  // 台鐵剪影車組
  const traGroup = new THREE.Group();
  traGroup.position.set(1.6, 0.58, 2.85);
  const traBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.5, 0.6, 0.42)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 }))
  );
  const traBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.52, 0.12, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#e2c07d', roughness: 0.4 }))
  );
  traBand.position.y = 0.08;
  traGroup.add(traBody, traBand);
  root.add(traGroup);

  tagHotspot(stationGroup, 'station');
  tagHotspot(hsrGroup, 'station');
  tagHotspot(traGroup, 'station');
  root.add(stationGroup);
  pickables.push(stationGroup, hsrGroup, traGroup);

  // 4. 小屋與發光窗景
  const houseGroup = new THREE.Group();
  houseGroup.position.set(-3.1, 0.25, 1.9);
  const houseBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 1.5, 1.8)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#8b4a3c', roughness: 0.8 }))
  );
  houseBody.position.y = 0.75;
  houseBody.castShadow = true;
  houseGroup.add(houseBody);

  const roof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.75, 1.15, 4)),
    snowMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.05;
  houseGroup.add(roof);

  const winMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#f5b942',
    emissiveIntensity: 0.9
  }));
  const winMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.55, 0.12)), winMat);
  winMesh.position.set(0, 0.85, 0.92);
  houseGroup.add(winMesh);

  tagHotspot(houseGroup, 'windows');
  root.add(houseGroup);
  pickables.push(houseGroup);

  // 5. 禮物盒群組
  const giftsGroup = new THREE.Group();
  giftsGroup.position.set(0.3, 0.25, 0.85);
  const giftSpecs = [
    { x: -0.45, z: 0.1, s: 0.58, color: '#b94a3e' },
    { x: 0.38, z: -0.1, s: 0.48, color: '#2b6cb0' },
    { x: 0.02, z: 0.52, s: 0.4, color: '#c69734' }
  ];
  giftSpecs.forEach((g) => {
    const box = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(g.s, g.s, g.s)),
      trackMat(new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.55 }))
    );
    box.position.set(g.x, g.s * 0.5, g.z);
    box.castShadow = true;
    giftsGroup.add(box);
  });
  tagHotspot(giftsGroup, 'gifts');
  root.add(giftsGroup);
  pickables.push(giftsGroup);

  // 6. 雲朵群
  const cloudsGroup = new THREE.Group();
  cloudsGroup.position.set(0, 6.2, 0);
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.95 }));
  const cloudCenters = [
    [-2.8, 0, -1.2],
    [2.6, 0.35, -1.8],
    [0.2, 0.2, 2.2]
  ];
  cloudCenters.forEach(([cx, cy, cz], idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(cx, cy, cz);
    cluster.userData.cloudIndex = idx;
    const puffs = [
      [0, 0, 0, 0.95],
      [-0.75, -0.1, 0.1, 0.65],
      [0.72, -0.05, -0.1, 0.7]
    ];
    puffs.forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 14, 12)), cloudMat);
      m.position.set(px, py, pz);
      cluster.add(m);
    });
    cloudsGroup.add(cluster);
    pickables.push(cluster);
  });
  root.add(cloudsGroup);

  // 7. 聖誕老公公與麋鹿雪橇
  const santaSleighGroup = new THREE.Group();
  santaSleighGroup.name = 'SantaSleighRig';
  santaSleighGroup.position.set(3.4, 3.8, 1.2);
  const sleighBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.45, 0.75)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#9f2a2a', roughness: 0.45 }))
  );
  const sleighTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.12, 0.82)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#e2c07d', metalness: 0.6, roughness: 0.3 }))
  );
  sleighTrim.position.y = 0.22;
  const deer = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.38)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#7c5335', roughness: 0.75 }))
  );
  deer.position.set(1.25, 0.08, 0);
  santaSleighGroup.add(sleighBody, sleighTrim, deer);
  tagHotspot(santaSleighGroup, 'santa');
  root.add(santaSleighGroup);
  pickables.push(santaSleighGroup);

  const anchors = {
    treeTop: new THREE.Vector3(-1.6, 4.4, -0.8),
    cloudsGroup,
    santaSleighGroup,
    townCenter: new THREE.Vector3(0, 1.4, 0)
  };

  const update = (elapsed, _dt, mode) => {
    hsrGroup.position.x = -1.5 + Math.sin(elapsed * 0.45) * 1.4;
    traGroup.position.x = 1.6 - Math.cos(elapsed * 0.35) * 1.2;

    cloudsGroup.children.forEach((c, i) => {
      c.position.y = cloudCenters[i][1] + Math.sin(elapsed * 0.8 + i) * 0.14;
    });

    winMat.emissiveIntensity = mode === 'formal' ? 0.55 : 1.05;
  };

  const dispose = () => {
    scene.remove(root);
    disposableGeometries.forEach((g) => g.dispose());
    disposableMaterials.forEach((m) => m.dispose());
  };

  return { root, pickables, anchors, update, dispose };
}
