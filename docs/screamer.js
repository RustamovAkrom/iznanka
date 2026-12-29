// What the chase looks like: the thing that runs, and the face that fills the screen.
import * as THREE from 'three';

/** A starved, too-long figure: hunched, jointed, with pale eyes and a jaw hanging open. */
export function chaser(height) {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x2a201c, roughness: 0.42, metalness: 0.05 });
  const pale = new THREE.MeshBasicMaterial({ color: 0xf4ead0, toneMapped: false });
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const up = new THREE.Vector3(0, 1, 0);
  const blob = (parent, at, x, y, z, material = skin) => {
    const mesh = new THREE.Mesh(ball, material);
    mesh.position.set(...at);
    mesh.scale.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  /** A tapered length of body from one point to another, rounded where it ends. */
  const bone = (parent, from, to, thick, thin) => {
    const a = new THREE.Vector3(...from);
    const way = new THREE.Vector3(...to).sub(a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(thin, thick, way.length(), 10, 1), skin);
    mesh.position.copy(a).addScaledVector(way, 0.5);
    mesh.quaternion.setFromUnitVectors(up, way.clone().normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    blob(parent, to, thin * 1.25, thin * 1.25, thin * 1.25);
  };
  const joint = (parent, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  // Pelvis, a spine bent forward, ribs showing through.
  blob(group, [0, 1.08, -0.04], 0.15, 0.1, 0.11);
  bone(group, [0, 1.08, -0.05], [0, 1.4, -0.08], 0.07, 0.085);
  bone(group, [0, 1.4, -0.08], [0, 1.72, 0.08], 0.1, 0.13);
  blob(group, [0, 1.62, 0.03], 0.19, 0.22, 0.13).rotation.x = 0.35;
  for (let i = 0; i < 4; i += 1) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.155 - i * 0.012, 0.014, 6, 20, Math.PI), skin);
    rib.position.set(0, 1.66 - i * 0.085, 0.07 - i * 0.03);
    rib.rotation.x = Math.PI / 2 - 0.1;
    group.add(rib);
  }
  for (let i = 0; i < 6; i += 1) blob(group, [0, 1.12 + i * 0.11, -0.13 + Math.max(0, i - 3) * 0.035], 0.028, 0.028, 0.045);

  const legs = [-1, 1].map((side) => {
    const hip = joint(group, side * 0.11, 1.08, -0.04);
    bone(hip, [0, 0, 0], [side * 0.05, -0.52, 0.09], 0.075, 0.045);
    const knee = joint(hip, side * 0.05, -0.52, 0.09);
    bone(knee, [0, 0, 0], [0, -0.53, -0.08], 0.048, 0.028);
    bone(knee, [0, -0.53, -0.08], [side * 0.02, -0.55, 0.14], 0.035, 0.012);
    return { hip, knee };
  });

  const arms = [-1, 1].map((side) => {
    blob(group, [side * 0.21, 1.72, 0.05], 0.075, 0.07, 0.07);
    bone(group, [0, 1.73, 0.05], [side * 0.21, 1.72, 0.05], 0.07, 0.055);
    const shoulder = joint(group, side * 0.22, 1.72, 0.05);
    bone(shoulder, [0, 0, 0], [side * 0.11, -0.55, -0.02], 0.055, 0.032);
    const elbow = joint(shoulder, side * 0.11, -0.55, -0.02);
    bone(elbow, [0, 0, 0], [0, -0.66, 0.16], 0.038, 0.022);
    for (let f = 0; f < 4; f += 1) {
      const spread = (f - 1.5) * 0.04;
      bone(elbow, [0, -0.66, 0.16], [spread, -0.82, 0.22 + Math.abs(spread)], 0.014, 0.008);
      bone(elbow, [spread, -0.82, 0.22 + Math.abs(spread)], [spread * 1.4, -0.94, 0.3], 0.008, 0.002);
    }
    return { shoulder, elbow };
  });

  bone(group, [0, 1.74, 0.09], [0, 1.88, 0.21], 0.06, 0.045);
  const head = joint(group, 0, 1.96, 0.25);
  blob(head, [0, 0.04, 0], 0.13, 0.17, 0.14);
  for (const x of [-0.055, 0.055]) {
    blob(head, [x, 0.055, 0.112], 0.042, 0.038, 0.025, new THREE.MeshBasicMaterial({ color: 0x000000 }));
    blob(head, [x, 0.052, 0.138], 0.011, 0.011, 0.008, pale);
  }
  const jaw = joint(head, 0, -0.07, 0.03);
  blob(jaw, [0, -0.1, 0.055], 0.075, 0.045, 0.07);
  blob(head, [0, -0.1, 0.085], 0.055, 0.075, 0.035, new THREE.MeshBasicMaterial({ color: 0x1c0000 }));
  for (let i = 0; i < 6; i += 1) {
    const x = -0.04 + i * 0.016;
    bone(head, [x, -0.04, 0.125], [x, -0.075, 0.125], 0.006, 0.001);
  }

  group.scale.setScalar(Math.min(1.15, (height - 0.12) / 2.2));
  group.visible = false;
  return {
    group,
    /** A lurching gallop, arms reaching, a head that snaps about. */
    animate(time) {
      const stride = Math.sin(time * 13);
      legs.forEach(({ hip, knee }, i) => {
        const s = i ? -stride : stride;
        hip.rotation.x = s * 0.75 - 0.15;
        knee.rotation.x = Math.max(0, -s) * 1.3;
      });
      arms.forEach(({ shoulder, elbow }, i) => {
        const s = i ? stride : -stride;
        shoulder.rotation.x = -0.9 + s * 0.75;
        shoulder.rotation.z = (i ? 1 : -1) * 0.18;
        elbow.rotation.x = -0.5 - Math.abs(s) * 0.5;
      });
      head.rotation.z = Math.random() < 0.12 ? (Math.random() - 0.5) * 1.5 : head.rotation.z * 0.86;
      jaw.rotation.x = 0.35 + Math.random() * 0.35;
      group.rotation.z = stride * 0.06;
    },
  };
}

/** A face painted afresh each time, so it is never quite the same one. */
export function face() {
  const canvas = document.getElementById('face');
  const g = canvas.getContext('2d');
  const oval = (x, y, rx, ry, fill, blur = 0) => {
    g.save();
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.25, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  canvas.width = canvas.height = 512;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 512);
  oval(256, 260, 170, 235, '#9d9484', 18);
  oval(256, 190, 130, 130, '#c3b9a4', 34);
  for (const x of [182, 330]) {
    oval(x, 205, 48 + Math.random() * 14, 34 + Math.random() * 20, '#050302', 6);
    oval(x + (Math.random() - 0.5) * 16, 208, 5, 5, '#fff6e0');
  }
  oval(256, 375, 62 + Math.random() * 20, 105, '#080101', 5);
  g.fillStyle = '#b8ab90';
  for (let i = 0; i < 9; i += 1) {
    const x = 208 + i * 12;
    g.fillRect(x, 292 + Math.abs(i - 4) * 5, 7, 14 + Math.random() * 20);
    g.fillRect(x, 448 - Math.abs(i - 4) * 6, 6, -(10 + Math.random() * 16));
  }
  // Cracks, veins and grain.
  g.strokeStyle = 'rgba(40, 8, 6, 0.7)';
  for (let i = 0; i < 40; i += 1) {
    let x = 110 + Math.random() * 290;
    let y = 60 + Math.random() * 400;
    g.lineWidth = Math.random() * 2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 6; k += 1) g.lineTo(x += (Math.random() - 0.5) * 26, y += Math.random() * 16);
    g.stroke();
  }
  for (let i = 0; i < 5000; i += 1) {
    g.fillStyle = `rgba(0, 0, 0, ${Math.random() * 0.5})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  canvas.classList.remove('shown');
  void canvas.offsetWidth; // restart the animation
  canvas.classList.add('shown');
}
