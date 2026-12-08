// IAT 806 · In-class · 00 STARTER
// ------------------------------------------------------------
// Creatures that wander around, chase the mouse when it comes
// close, and run away when you click near them.
//
// This sketch WORKS. That is not the question today.
// The question is: what happens when we have to change it?
// ------------------------------------------------------------

let creatures = [];
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  sleeping: "sleeping",
};

let target = { x: 0, y: 0 };

async function setup() {
  createCanvas(600, 400);

  let brave = {
    r: 100,
    c: color(255, 200, 0),
    fc: color(255, 90, 90),
    cs: 0.05,
    fs: 2,
  };

  let timid = {
    r: 100,
    c: color(140, 190, 255),
    fc: color(255, 90, 90),
    cs: 0.015,
    fs: 5,
  };

  let rusher = {
    r: 200,
    c: color(255, 0, 255),
    fc: color(255, 90, 90),
    cs: 0.1,
    fs: 5,
    a: -1,
  };

  let focus = {
    r: 200,
    c: color(255, 255, 0),
    fc: color(255, 90, 90),
    cs: 0.005,
    fs: 10,
    a: 1,
  };

  for (let i = 0; i < 20; i++) {
    let type;
    if (random() < 0.5) {
      type = brave;
    } else {
      type = timid;
    }
    creatures.push(new Creature(random(width), random(height), type));
  }
  for (let i = 0; i < 5; i++) {
    let type;
    if (random() < 0.5) {
      type = focus;
    } else {
      type = rusher;
    }
    creatures.push(new Ancticipation(random(width), random(height), type));
  }
}

function draw() {
  background(240);

  target = { x: mouseX, y: mouseY };

  for (let c of creatures) {
    c.update(target);
    c.show(target);
  }

  noStroke();
  fill(0);
  textSize(12);
  text("move the mouse near them · click to scare them", 10, 20);
}

function mousePressed() {
  for (let c of creatures) {
    if (dist(c.x, c.y, target.x, target.y) < 150) {
      c.state = STATES.fleeing;
    }
  }
}

class Creature {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.vx;
    this.vy;
    this.range = type.r;
    this.colour = type.c;
    this.fleeingcolour = type.fc;
    this.chasespeed = type.cs;
    this.fleespeed = type.fs;
    this.state = STATES.wandering;
    this.sleepTimer = frameCount + 300;
    this.sleepAngle;
  }

  jitter() {
    let s = this.sleepTimer - frameCount;
    let j = constrain(map(s, 0, 300, 0, 2), 0, 2);

    this.x += random(-j, j);
    this.y += random(-j, j);
  }

  wandering(d) {
    if (d < this.range) {
      this.state = STATES.chasing;
    }
    if (frameCount > this.sleepTimer) {
      this.state = STATES.sleeping;
    }
    this.jitter();
  }

  chasing(d) {
    this.x = lerp(this.x, target.x, this.chasespeed);
    this.y = lerp(this.y, target.y, this.chasespeed);

    if (d > this.range) {
      this.sleepTimer = frameCount + 300;
      this.state = STATES.wandering;
    }
    this.jitter();
  }

  fleeing(d) {
    let angle = atan2(this.y - target.y, this.x - target.x);
    this.x += cos(angle) * this.fleespeed;
    this.y += sin(angle) * this.fleespeed;

    if (d > this.range * 2) {
      this.state = STATES.wandering;
      this.sleepTimer = frameCount + 300;
    }
    this.jitter();
  }

  sleeping(d) {
    if (d < this.range / 2) this.state = STATES.chasing;
  }

  update(target) {
    let d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      //wandering
      case STATES.wandering:
        this.wandering(d);
        break;
      //chasing
      case STATES.chasing:
        this.chasing(d);
        break;
      //fleeing
      case STATES.fleeing:
        this.fleeing(d);
        break;
      //sleeping
      case STATES.sleeping:
        this.sleeping(d);
        break;
    }

    this.x = constrain(this.x, 15, width - 15);
    this.y = constrain(this.y, 15, height - 15);
  }

  show(target) {
    stroke(0);
    strokeWeight(1);
    if (this.state === STATES.fleeing) {
      fill(this.fleeingcolour);
    } else {
      fill(this.colour);
    }

    circle(this.x, this.y, 30);

    // the eye looks at the mouse

    if (this.state === STATES.sleeping) {
      fill(this.colour);
      circle(
        this.x + cos(this.sleepAngle) * 6,
        this.y + sin(this.sleepAngle) * 6,
        12,
      );
    } else {
      let angle = atan2(target.y - this.y, target.x - this.x);
      fill(255);
      circle(this.x + cos(angle) * 6, this.y + sin(angle) * 6, 12);
      fill(0);
      circle(this.x + cos(angle) * 8, this.y + sin(angle) * 8, 5);
      this.sleepAngle = angle;
    }
  }
}

class Ancticipation extends Creature {
  constructor(x, y, type) {
    super(x, y, type);
    this.attitude = type.a;
  }

  jitter() {
    let s = this.sleepTimer - frameCount;
    let j = constrain(map(s, 0, 300, 0, 2), 0, 2);

    this.x += random(-j, j);
    this.y += random(-j, j);

    let d = dist(this.x, this.y, target.x, target.y);
    let a = this.attitude;

    if (d < 50 && a < 0) j = -d / 10 + 5;
    else if (d < 100 && a > 0) j = d / 10;

    this.x += random(-j, j);
    this.y += random(-j, j);
  }
}
