// Slingshot position (right side of screen)
let slingshotPos;
let aimAngle = -Math.PI / 2; // Start aimed left
const launchSpeed = 12;
const aimLineLength = 60;
let gravity;
let sky;
let ground;
let slingShotAvatar;
let cloud;
let cloudX = 0;
let cloudY = 0;

// Projectile: position and velocity as p5.Vectors
let projectile = {
  pos: null,
  vel: null,
  active: false
};

// Destructible stone wall: blocks have optional physics (falling, vx, vy, angle, angularVel)
let wallBlocks = [];
let wallBottomY = 0; // bottom row of wall (those blocks don't need support from below)
let rockImages = []; // rock1.png through rock5.png
const brickGravity = 0.35;
const brickImpactTransfer = 0.25;
const supportTolerance = 20; // max gap to count as "block below"

function preload() {
  for (let i = 1; i <= 5; i++) {
    rockImages.push(loadImage('assets/rock' + i + '.png'));
  }
  sky = loadImage('assets/sky.png');
  ground = loadImage('assets/grass.png');
  slingShotAvatar = loadImage('assets/avatar-with-slingshot.png');
  cloud = loadImage('assets/cloud.png');
}

function setup() {
  createCanvas(800, 600);
  if (cloud && cloud.width > 0) {
    cloud.resize(width / 20, height / 20);
  }
  slingshotPos = createVector(80, height / 2);
  projectile.pos = createVector(0, 0);
  projectile.vel = createVector(0, 0);
  gravity = createVector(0, 0.3);
  initStoneWall();
}

// Platform under the avatar (right side)
const platformWidth = 100;
const platformHeight = 200;

function draw() {
  image(sky, 0, 0, width, height);
  image(ground, 0, 0, width, height);
  cloudX += 0.1;
  if (cloudX > width) {
    cloudX = 0;
    cloudY = random(0, height/2);
  }
  if (cloud && cloud.width > 0) {
    image(cloud, cloudX, cloudY, width / 5, height / 5);
  }
  // Platform for avatar to stand on
  drawAvatarPlatform();

  drawAvatar();
  // Top of screen = aim up-right, bottom = aim down-right (shooting right)
  if (!projectile.active) {
    aimAngle = map(mouseY, 0, height, radians(-80), radians(80));
  }

  // Update projectile and check wall collision
  if (projectile.active) {
    projectile.vel.add(gravity);
    projectile.pos.add(projectile.vel);
    for (let b of wallBlocks) {
      if (b.destroyed || b.falling) continue;
      if (projectile.pos.x >= b.x && projectile.pos.x <= b.x + b.w &&
          projectile.pos.y >= b.y && projectile.pos.y <= b.y + b.h) {
        b.falling = true;
        b.vx = projectile.vel.x * brickImpactTransfer;
        b.vy = projectile.vel.y * brickImpactTransfer;
        b.angle = 0;
        b.angularVel = random(-0.1, 0.1);
      }
    }
    if (projectile.pos.x < -20 || projectile.pos.x > width + 20 ||
        projectile.pos.y < -20 || projectile.pos.y > height + 20) {
      projectile.active = false;
    }
  }

  // If no block below a static block, it falls (and is destroyed when off-screen). Bottom row is an exception.
  for (let b of wallBlocks) {
    if (b.destroyed || b.falling) continue;
    const myBottom = b.y + b.h;
    const onGround = myBottom >= height - supportTolerance;
    const onBottomRow = myBottom >= wallBottomY - supportTolerance; // bottom row doesn't need support
    let hasSupport = onGround || onBottomRow;
    if (!hasSupport) {
      for (let other of wallBlocks) {
        if (other === b || other.destroyed) continue;
        const gap = myBottom - other.y; // other.y is top of other
        const overlapX = b.x < other.x + other.w && b.x + b.w > other.x;
        if (gap >= 0 && gap <= supportTolerance && overlapX) {
          hasSupport = true;
          break;
        }
      }
    }
    if (!hasSupport) {
      b.falling = true;
      b.vx = 0;
      b.vy = 0;
      b.angularVel = 0;
    }
  }

  // Update brick physics (falling bricks)
  for (let b of wallBlocks) {
    if (!b.falling) continue;
    b.vy += brickGravity;
    b.x += b.vx;
    b.y += b.vy;
    b.angle += b.angularVel;
    if (b.y > height + 80) b.destroyed = true;
  }

  // Destructible stone wall (middle of screen)
  drawWallFloor();
  drawDestructibleWall();

  // Aim line (direction vector from angle)
  stroke(100);
  strokeWeight(2);
  let aimDir = p5.Vector.fromAngle(aimAngle);
  let aimEnd = p5.Vector.add(slingshotPos, p5.Vector.mult(aimDir, aimLineLength));
  line(slingshotPos.x, slingshotPos.y, aimEnd.x, aimEnd.y);

  // Projectile (ellipse) when flying
  if (projectile.active) {
    fill(200, 80, 80);
    noStroke();
    ellipse(projectile.pos.x, projectile.pos.y, 24, 24);
  }
}

function drawAvatarPlatform() {
  const top = slingshotPos.y + 25; // platform top at avatar feet
  const left = slingshotPos.x - platformWidth / 2;
  noStroke();
  // Base (shadow/darker)
  fill(60, 45, 35);
  rect(left, top + 4, platformWidth, platformHeight);
  // Main platform (wood)
  fill(101, 67, 33);
  rect(left, top, platformWidth, platformHeight);
  // Top edge highlight
  fill(120, 85, 50);
  rect(left, top, platformWidth, 3);
}

function drawAvatar() {
  // Draw avatar mirrored so it faces right when on the left side
  const w = 30;
  const h = 50;
  push();
  translate(slingshotPos.x, slingshotPos.y);
  scale(-1, 1);
  image(slingShotAvatar, -w / 2, -h / 2, w, h);
  pop();
}

function mousePressed() {
  if (projectile.active) return;
  projectile.pos.set(slingshotPos);
  projectile.vel = p5.Vector.fromAngle(aimAngle).mult(launchSpeed);
  projectile.active = true;
}

// ---- Destructible stone wall ----

function initStoneWall() {
  wallBlocks = [];
  const wallW = 200;
  const wallH = 240;
  const cx = width / 2;
  const cy = height / 2;
  const baseX = cx - wallW / 2;
  const baseY = cy - wallH / 2;
  const rowHeight = 24;
  const minBlockW = 38;
  const maxBlockW = 58;
  const overlapX = 12;
  const overlapY = 8;
  const jitter = 10;
  let y = baseY;
  let row = 0;
  while (y < baseY + wallH) {
    const stagger = (row % 2) * (minBlockW + maxBlockW) / 4;
    let x = baseX - stagger;
    while (x < baseX + wallW) {
      const w = minBlockW + random(maxBlockW - minBlockW);
      const h = rowHeight + random(2, 10);
      const block = {
        x: x + random(-jitter, jitter),
        y: y + random(-jitter, jitter),
        w: w,
        h: h,
        rockImgIndex: floor(random(5)), // 0-4 => rock1.png through rock5.png
        destroyed: false,
        falling: false,
        vx: 0,
        vy: 0,
        angle: 0,
        angularVel: 0
      };
      wallBlocks.push(block);
      x += w - overlapX;
    }
    y += rowHeight - overlapY;
    row++;
  }
  wallBottomY = wallBlocks.length ? Math.max(...wallBlocks.map(b => b.y + b.h)) : 0;
}

function drawWallFloor() {
  if (!wallBlocks.length) return;
  const floorY = wallBottomY + 4;
  noStroke();
  fill(70, 55, 45);
  rect(0, floorY, width, 18);
  fill(255);
  rect(0, floorY-10, width, height-floorY);
}

function drawDestructibleWall() {
  if (rockImages.length === 0) return;

  for (let b of wallBlocks) {
    if (b.destroyed) continue;

    const img = rockImages[b.rockImgIndex];
    if (!img || !img.width) continue;

    if (b.falling) {
      push();
      translate(b.x + b.w / 2, b.y + b.h / 2);
      rotate(b.angle);
      translate(-b.w / 2, -b.h / 2);
      image(img, 0, 0, b.w, b.h);
      pop();
      continue;
    }

    image(img, b.x, b.y, b.w, b.h);
  }
}
