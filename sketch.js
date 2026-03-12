const { Engine, Bodies, Body, Composite, Composites, MouseConstraint, Mouse } = Matter;

new p5(function(p) {
  const W = 800, H = 600;
  let engine;

  p.setup = function() {
    p.createCanvas(W, H);

    engine = Engine.create();

    // static boundaries
    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, H + 25, W, 50, { isStatic: true }),  // ground
      Bodies.rectangle(-25,   H / 2, 50, H,  { isStatic: true }),  // left wall
      Bodies.rectangle(W + 25, H / 2, 50, H, { isStatic: true }),  // right wall
    ]);

    buildWall();

    // mouse drag
    const mc = MouseConstraint.create(engine, {
      mouse: Mouse.create(p.canvas.elt),
      constraint: { stiffness: 0.2 }
    });
    Composite.add(engine.world, mc);
  };

  function buildWall() {
    const cols = 10, rows = 8;
    const bw = 48, bh = 24;
    const originX = W / 2 - (cols * bw) / 2;
    const originY = H - rows * bh - 30;

    // Composites.stack mirrors the mixed.js approach
    const stack = Composites.stack(originX, originY, cols, rows, 0, 0, function(x, y) {
      return Bodies.rectangle(x, y, bw - 1, bh - 1, {
        friction:       0.3,
        frictionStatic: 0.5,
        restitution:    0.1,
        density:        0.002,
      });
    });
    Composite.add(engine.world, stack);
  }

  p.draw = function() {
    Engine.update(engine, 1000 / 60);
    p.background(255);

    p.fill(200);
    p.stroke(0);
    p.strokeWeight(1);

    for (const body of Composite.allBodies(engine.world)) {
      if (body.isStatic) continue;
      drawBody(body);
    }
  };

  // click = throw a rectangle from the nearest edge toward the cursor
  p.mousePressed = function() {
    if (p.mouseX < 0 || p.mouseX > W || p.mouseY < 0 || p.mouseY > H) return;

    const fromLeft = p.mouseX < W / 2;
    const sx = fromLeft ? 30 : W - 30;
    const sy = p.mouseY;
    const dx = p.mouseX - sx;
    const dy = p.mouseY - sy;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 22;

    const b = Bodies.rectangle(sx, sy, 36, 36, {
      friction:    0.1,
      restitution: 0.3,
      density:     0.008,
      frictionAir: 0.004,
    });
    Body.setVelocity(b, { x: (dx / len) * speed, y: (dy / len) * speed });
    Composite.add(engine.world, b);
  };

  function drawBody(body) {
    p.beginShape();
    for (const v of body.vertices) p.vertex(v.x, v.y);
    p.endShape(p.CLOSE);
  }
});