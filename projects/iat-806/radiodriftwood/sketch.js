let tidalStation = "5cebf1e43d0f4a073c4bc45a";

let tide;
let comp;
let mixer;
let comm;
let idle;

let values = [];

let sounds = [];
let numSounds = 3;

async function setup() {
  createCanvas(400, 400);

  tide = new Tide(tidalStation, "ONE_MINUTE", "wlo", "wlp");
  comp = new Comparator(0.5);
  mixer = new Mixer(comp);
  comm = new RPICOM(mixer);
  idle = new Idle(10000, 1000);

  values.push(
    new Value(255, -50, 550, 1, 1, "Tide", "m", 100, () =>
      mixer.controlAudio(),
    ),
  );
  values.push(
    new Value(10, 0, 100, 1, 1, "Volume", "%", 1, () => mixer.controlAudio()),
  );

  setInterval(async () => {
    await tide.getWaterLevel();
    mixer.controlAudio();
  }, 60000);

  for (let i = 0; i < numSounds; i++) {
    sounds.push(await createAudio("sounds/sound" + i + ".ogg"));
  }

  await tide.getWaterLevel();
  mixer.controlAudio();
}

function draw() {
  idle.update(60);
  background(20);
  textSize(32);
  fill(255);
  values[0].show(40, 80);
  values[1].show(40, 160);
  text(`Measured Tide: ${tide.waterLevel}`, 40, 120);
  debug();
}

function debug() {
  if (keyIsDown(LEFT_ARROW)) values[comm.state].down();
  if (keyIsDown(RIGHT_ARROW)) values[comm.state].up();
}

function keyPressed() {
  if (key === "a") {
    comm.state ^= 1;
    mixer.startAudio();
  }
}
