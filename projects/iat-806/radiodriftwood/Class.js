class Value {
  constructor(startVolume, minV, maxV, inc, dec, tag, unit, decimal, onChange) {
    this.value = startVolume;
    this.maxValue = maxV;
    this.minValue = minV;
    this.inc = inc;
    this.dec = dec;
    this.tag = tag;
    this.unit = unit;
    this.decimal = decimal;
    this.onChange = onChange || (() => {});
  }

  up() {
    let before = this.value;
    this.value = constrain(this.value + this.inc, this.minValue, this.maxValue);
    if (this.value !== before) this.onChange(this);
  }

  down() {
    let before = this.value;
    this.value = constrain(this.value - this.dec, this.minValue, this.maxValue);
    if (this.value !== before) this.onChange(this);
  }

  calculate() {
    return this.value / this.decimal;
  }

  show(x, y) {
    text(`${this.tag}: ${this.calculate()}${this.unit}`, x, y);
  }
}

class Tide {
  constructor(station, resolution, mode, altMode) {
    this.station = station;
    this.resolution = resolution;
    this.mode = mode;
    this.altMode = altMode;
    this.from;
    this.to;
    this.waterLevel;
  }

  dateTime() {
    this.to = new Date();
    this.from = new Date(this.to.getTime() - 600000);
  }

  constructUrl(mode) {
    this.dateTime();
    return `https://api-iwls.dfo-mpo.gc.ca/api/v1/stations/${this.station}/data?time-series-code=${mode}&from=${this.from.toISOString()}&to=${this.to.toISOString()}&resolution=${this.resolution}`;
  }

  async fetchData(mode) {
    return new Promise((resolve, reject) => {
      httpGet(this.constructUrl(mode), "json", resolve, reject);
    });
  }

  async unpackData(mode, altMode) {
    let data = await this.fetchData(mode);
    if (data && data.length > 0) {
      return data[data.length - 1].value;
    } else {
      data = await this.fetchData(altMode);
      if (data && data.length > 0) return data[data.length - 1].value;
    }
  }

  async getWaterLevel() {
    this.waterLevel = await this.unpackData(this.mode, this.altMode);
  }
}

class Comparator {
  constructor(surfaceMargin) {
    this.stationLevel;
    this.userLevel;
    this.surfaceMargin = surfaceMargin;

    this.STATES = {
      above: "above",
      aboveSurface: "aboveSurface",
      belowSurface: "belowSurface",
      below: "below",
    };
    this.state = this.STATES.above;
  }

  getLevels() {
    if (tide.waterLevel) this.stationLevel = tide.waterLevel;
    if (values[0].calculate()) this.userLevel = values[0].calculate();
  }

  distance() {
    return this.stationLevel - this.userLevel;
  }

  compare() {
    this.getLevels();

    let distance = this.distance();
    let margin = this.surfaceMargin;

    if (distance < -margin) {
      this.state = this.STATES.below;
    } else if (distance < 0) {
      this.state = this.STATES.belowSurface;
    } else if (distance < margin) {
      this.state = this.STATES.aboveSurface;
    } else {
      this.state = this.STATES.above;
    }
  }
}

class Mixer {
  constructor(source) {
    this.audioStart = false;
    this.source = source;
    this.volume = [];
    for (let i = 0; i < numSounds; i++) {
      this.volume.push(0);
    }
  }

  volumeReset() {
    for (let i = 0; i < this.volume.length; i++) {
      this.volume[i] = 0;
    }
  }

  crossFade(source) {
    this.volumeReset();
    let distance = source.distance();
    let margin = source.surfaceMargin;

    switch (source.state) {
      case source.STATES.below:
        this.volume[2] = 1;
        break;

      case source.STATES.belowSurface:
        let at = (distance + margin) / margin;
        this.volume[2] = this.ePC(at).a;
        this.volume[1] = this.ePC(at).b;
        break;

      case source.STATES.aboveSurface:
        let bt = distance / margin;
        this.volume[1] = this.ePC(bt).a;
        this.volume[0] = this.ePC(bt).b;
        break;

      case source.STATES.above:
        this.volume[0] = 1;
        break;
    }
  }

  ePC(t) {
    return {
      a: cos((t * PI) / 2),
      b: sin((t * PI) / 2),
    };
  }

  controlAudio() {
    comp.compare();
    this.crossFade(this.source);

    for (let i = 0; i < this.volume.length; i++) {
      sounds[i].volume(this.volume[i] * (values[1].value / 100));
    }
  }

  startAudio() {
    if (!this.audioStart) {
      for (let i = 0; i < numSounds; i++) {
        sounds[i].play();
        sounds[i].loop();
      }
    }
    this.audioStart = true;
  }
}

class RPICOM {
  constructor(mixer) {
    this.socket = new WebSocket("ws://tidalradio.local:8765");
    this.state = 0;
    this.lastLcdText;
    this.socket.onopen = () => {
      idle.refresh();
      this.updateLCD();
    };

    this.socket.onmessage = (event) => {
      const msg = JSON.parse(event.data);

      idle.refresh();

      if (msg.event === "UP") {
        values[this.state].up();
        this.updateLCD();
      }

      if (msg.event === "DOWN") {
        values[this.state].down();
        this.updateLCD();
      }

      if (msg.event === "BUTTON") {
        this.state ^= 1;
        mixer.startAudio();
        this.updateLCD();
      }
    };
  }

  updateLCD() {
    let lcdText;
    if (idle.check()) lcdText = idle.strings[idle.state];
    else {
      let v = values[this.state];
      lcdText = `${v.tag}: ${v.calculate()}${v.unit}`;
    }

    if (lcdText === this.lastLcdText) return;
    this.lastLcdText = lcdText;

    if (this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "lcd",
          text: lcdText,
        }),
      );
    }
  }
}

class Idle {
  constructor(timeoutMs, flipMs) {
    this.timeout = timeoutMs;
    this.flip = flipMs;
    this.lastActivity = millis();
    this.nextFlip = 0;
    this.state = 0;
    this.strings = ["--__--__--__--__", "__--__--__--__--"];
  }

  refresh() {
    this.lastActivity = millis();
  }

  check() {
    return millis() - this.lastActivity >= this.timeout;
  }

  update() {
    if (this.check() && millis() >= this.nextFlip) {
      this.state = (this.state + 1) % this.strings.length;
      this.nextFlip = millis() + this.flip;
      comm.updateLCD();
    }
  }
}
