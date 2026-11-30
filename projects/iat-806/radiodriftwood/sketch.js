let socket;
let idle;
let values = [];
let state = 0;

let tidalStation = "5cebf1e43d0f4a073c4bc45a";
let tide;

let comp;
let sounds = [];
let audioStart = false;
let numSounds = 3;

async function setup() {
  createCanvas(400, 400);

  tide = new Tide(tidalStation, "ONE_MINUTE", "wlo", "wlp");

  await tide.getWaterLevel();
  setInterval(() => tide.getWaterLevel(), 60000);

  socket = new WebSocket("ws://tidalradio.local:8765");
  idle = new Idle(60, 60);
  values.push(new Value(255, -50, 550, 1, 1, "Tide", "m", 100));
  values.push(new Value(10, 0, 100, 1, 1, "Volume", "%", 1));
  comp = new Comparator(0.2);

  socket.onopen = () => {
    updateLCD();
    idle.refresh(600);
  };

  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);

    idle.refresh(600);

    if (msg.event === "UP") {
      values[state].up();
      updateLCD();
    }

    if (msg.event === "DOWN") {
      values[state].down();
      updateLCD();
    }

    if (msg.event === "BUTTON") {
      state ^= 1;
      startAudio();
      updateLCD();
    }
  };

  for (let i = 0; i < numSounds; i++) {
    sounds.push(await createAudio("sounds/sound" + i + ".ogg"));
  }
}

function draw() {
  background(20);
  textSize(32);
  fill(255);
  comp.compare();
  comp.controlAudio();
  values[0].show(40, 80);
  values[1].show(40, 160);
  text(`Measured Tide: ${tide.waterLevel}`, 40, 120);
  text(
    `${nf(comp.volumeAbove, 0, 3)} ${nf(comp.volumeBetween, 0, 3)} ${nf(comp.volumeBelow, 0, 3)}`,
    40,
    200,
  );
  idle.update(60);
  debug();
}

function updateLCD() {
  let lcdText = "";

  if (idle.check()) lcdText = idle.strings[idle.state];
  else
    lcdText = `${values[state].tag}: ${values[state].value / values[state].decimal}${values[state].unit} `;

  socket.send(
    JSON.stringify({
      type: "lcd",
      text: lcdText,
    }),
  );
}

function debug() {
  if (keyIsDown(LEFT_ARROW)) values[state].down();
  if (keyIsDown(RIGHT_ARROW)) values[state].up();
}

function keyPressed() {
  if (key === "a") {
    state ^= 1;
  }
}

function startAudio() {
  if (!audioStart) {
    getAudioContext().resume();
    for (let i = 0; i < numSounds; i++) {
      sounds[i].play();
      sounds[i].loop();
    }
  }
  audioStart = true;
}
