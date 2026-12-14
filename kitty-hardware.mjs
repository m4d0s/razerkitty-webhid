import * as UI from './kitty-ui.mjs';

const vendorId = 0x1532; // Razer
const productId = 0x0f19;  // Kraken Kitty Edition

function isKitty(device) {
  return device.vendorId === vendorId && device.productId === productId;
}

if (navigator.hid !== undefined) {
  navigator.hid.addEventListener("disconnect", event => {
    if (isKitty(event.device)) {
      UI.handleDisconnect(event.device);
    }
  });

  // headset plugged in again after it was allowed once: reconnect by itself
  navigator.hid.addEventListener("connect", event => {
    if (isKitty(event.device)) {
      UI.autoConnect(event.device);
    }
  });
}

// returns a headset the user has already allowed for this site, without a prompt
async function findPairedDevice() {
  const device_list = await navigator.hid.getDevices();
  return device_list.find(isKitty) || null;
}

async function openDevice(device) {
  if (!device) {
    device = await findPairedDevice();
  }

  if (!device) {
    let devices = await navigator.hid.requestDevice({
      filters: [{vendorId, productId}],
    });
    device = devices[0];
    if(!device) return null;
  }

  if (!device.opened) {
    await device.open();
  }
  console.log("Headset device opened:",device);

   return device;
}

// the spectrum effect can fire faster than the headset accepts reports;
// keep only the newest colour instead of queueing them all up
let sending = false;
let pending = null;

async function changeColor(device, rgba_array) {
  if (!device || !device.opened) return;
  if (sending) {
    pending = [device, rgba_array];
    return;
  }
  sending = true;
  try {
    await sendColor(device, rgba_array);
  } catch (e) {
    console.error("Failed to send colour to headset:", e);
  } finally {
    sending = false;
  }
  if (pending) {
    const [d, c] = pending;
    pending = null;
    changeColor(d, c);
  }
}

async function sendColor(device, rgba_array) {
  var left_ear = rgba_array[0];
  var right_ear = rgba_array[1];
  var left_cup = rgba_array[2];
  var right_cup = rgba_array[3];

  const reportId = 0;
  const data = Uint8Array.from([
    0x00, 0x1f, 0x00, 0x00, 0x00, 0x11, 0x0f, 0x03,
    0x00, 0x00, 0x00, 0x00, 0x03,
    left_cup[0], left_cup[1], left_cup[2],
    right_cup[0], right_cup[1], right_cup[2],
    left_ear[0], left_ear[1], left_ear[2],
    right_ear[0], right_ear[1], right_ear[2],
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff, 0x00
  ]);
  
  // calculate and fill in the checksum
  var checksum = 0;
  for(var i = 2; i < 88; i++) {
    checksum ^= data[i];
  }
  data[88] = checksum

  await device.sendFeatureReport(reportId, data);
}

export { openDevice, findPairedDevice, changeColor };