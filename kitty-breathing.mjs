import * as Hardware from './kitty-hardware.mjs';
import * as Profiles from './kitty-profiles.mjs';
import * as Static from './kitty-static.mjs';
import * as Util from './kitty-util.mjs';

// Breathing: fades the colours chosen on the Static tab in and out.
// Done in software (like Synapse does), the headset only gets plain colour reports.

const stepTime = 40;

var interval = null;
var myHeadset;
var startTime;
var periodMs = 4000;
var minLevel = 0;

function startBreathing(headset) {
  if(interval) { return; }

  myHeadset = headset;
  recalculateSliders();
  startTime = Date.now();
  interval = setInterval(stepBreathing, stepTime);
}

function stepBreathing() {
  const phase = ((Date.now() - startTime) % periodMs) / periodMs;
  const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const level = minLevel + (1 - minLevel) * wave;

  const colors = Static.getColors().map(c => [c[0] * level, c[1] * level, c[2] * level]);
  Hardware.changeColor(myHeadset, colors);
}

function stopBreathing() {
  clearInterval(interval);
  interval = null;
}

function recalculateSliders() {
  const speedSlider = $('#breathSpeed').slider("option", "value");
  const minSlider = $('#breathMin').slider("option", "value");

  periodMs = Util.scale(speedSlider, 0, 100, 8000, 1000);
  minLevel = minSlider / 100;
}

function saveSettings() {
  Profiles.setValue('breathSpeed', $('#breathSpeed').slider("option", "value"));
  Profiles.setValue('breathMin', $('#breathMin').slider("option", "value"));
}

function loadSettings() {
  if(Profiles.getValue('breathSpeed') !== "") {
    $('#breathSpeed').slider("value", Profiles.getValue('breathSpeed'));
  }
  if(Profiles.getValue('breathMin') !== "") {
    $('#breathMin').slider("value", Profiles.getValue('breathMin'));
  }
  recalculateSliders();
}

// slider values are only updated after the slide event, so recalc on the next tick
function recalcSoon() {
  setTimeout(recalculateSliders, 0);
}

$( function() {
  $("#breathSpeed").slider({ value: 50, slide: recalcSoon, change: recalcSoon });
  $("#breathMin").slider({ value: 0, max: 90, slide: recalcSoon, change: recalcSoon });
} );

export { startBreathing, stopBreathing, saveSettings, loadSettings };
