class Value {
  constructor(startVolume, minV, maxV, inc, dec, tag, unit, decimal) {
    this.value = startVolume;
    this.maxValue = maxV;
    this.minValue = minV;
    this.inc = inc;
    this.dec = dec;
    this.tag = tag;
    this.unit = unit;
    this.decimal = decimal;
  }

  up() {
    this.value = constrain(this.value + this.inc, this.minValue, this.maxValue);
  }

  down() {
    this.value = constrain(this.value - this.inc, this.minValue, this.maxValue);
  }

  calculate() {
    return this.value / this.decimal;
  }

  show(x, y) {
    text(`${this.tag}: ${this.calculate()}${this.unit}`, x, y);
  }
}

class Idle {
  constructor(delay) {
    this.delay = delay;
    this.maxTime = frameCount + delay;
    this.stateTime = 0;
    this.state = 0;
    this.strings = ["--__--__--__--__", "__--__--__--__--"];
  }

  refresh(delay) {
    this.maxTime = frameCount + delay;
  }

  check() {
    return this.maxTime <= frameCount;
  }

  stateTimer() {
    return this.stateTime <= frameCount;
  }

  update(delay) {
    if (this.stateTimer() && this.check()) {
      this.state = (this.state + 1) % this.strings.length;
      this.stateTime = frameCount + delay;
      updateLCD();
    }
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
    this.state;

    this.volumeAbove;
    this.volumeBetween;
    this.volumeBelow;
  }

  getLevels() {
    if (tide.waterLevel) this.stationLevel = tide.waterLevel;
    if (values[0].calculate()) this.userLevel = values[0].calculate();
  }

  volumeReset() {
    this.volumeBelow = 0;
    this.volumeBetween = 0;
    this.volumeAbove = 0;
  }

  crossFade(t) {
    return {
      a: cos((t * PI) / 2),
      b: sin((t * PI) / 2),
    };
  }

  compare() {
    this.getLevels(0);
    let distance = this.stationLevel - this.userLevel;
    let margin = this.surfaceMargin;

    this.volumeReset();

    if (distance < -margin) {
      this.volumeBelow = 1;
    } else if (distance < 0) {
      let t = (distance + margin) / margin;
      this.volumeBelow = this.crossFade(t).a;
      this.volumeBetween = this.crossFade(t).b;
    } else if (distance < margin) {
      let t = distance / margin;
      this.volumeBetween = this.crossFade(t).a;
      this.volumeAbove = this.crossFade(t).b;
    } else {
      this.volumeAbove = 1;
    }
  }

  controlAudio() {
    sounds[0].volume(this.volumeAbove * (values[1].value / 100));
    sounds[1].volume((this.volumeBetween * values[1].value) / 100);
    sounds[2].volume(this.volumeBelow * (values[1].value / 100));
  }
}
