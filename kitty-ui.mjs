import * as Hardware from './kitty-hardware.mjs';
import * as Static from './kitty-static.mjs';
import * as Spectrum from './kitty-spectrum.mjs';
import * as Breathing from './kitty-breathing.mjs';
import * as Profiles from './kitty-profiles.mjs';

const TAB_STATIC = 0;
const TAB_SPECTRUM = 1;
const TAB_BREATHING = 2;

var headset;
var connected = false;
var currentTab = TAB_STATIC;

$( function() {
  $("#controlTabs").tabs({
    activate: function(event, ui) {
      // only trigger if the user clicked a new tab,
      // not a programmatic change
      if(connected && event['button'] !== undefined) {
        stopEffect(ui['oldTab'].index());
        startEffect(ui['newTab'].index());
      }
      currentTab = ui['newTab'].index();
    }
  })
});

// called when a new tab is selected or headset is connected,
// to start the effect
function startEffect(tab) {
  switch(parseInt(tab)) {
    case TAB_STATIC:
      Static.updateColor();
      break;
    case TAB_SPECTRUM:
      Spectrum.startSpectrum(headset);
      break;
    case TAB_BREATHING:
      Breathing.startBreathing(headset);
      break;
    default:
      console.log("startEffect called with unknown effect '" + tab + "'.");
  }
}

// called when a new tab is selected, to deactivate the previous effect
function stopEffect(tab) {
  switch(parseInt(tab)) {
    case TAB_SPECTRUM:
      Spectrum.stopSpectrum();
      break;
    case TAB_BREATHING:
      Breathing.stopBreathing();
      break;
  }
}

async function handleConnectClick() {
  await connect(null);
}

// called on page load and when an already-allowed headset is plugged in
async function autoConnect(device) {
  if (connected) return;
  await connect(device);
}

async function connect(device) {
  try {
    headset = await Hardware.openDevice(device);
  } catch (e) {
    console.error(e);
    displayWarning("Could not open the headset (" + e.message + "). Close Razer Synapse if it is running and try again");
    headset = null;
  }
  if(!headset) {
    return;
  }
  hideWarning();
  if(headset.collections.length > 1) {
    displayWarning("More than one HID Usage Page found");
  } else if(headset.collections[0].featureReports.length == 0) {
    displayWarning("No supported HID feature reports available");
  }
  Static.enableControls();
  
  Profiles.profileInit();
  Profiles.profileLoad();

  connectButton.disabled = true;
  saveButton.disabled = false;
  saveAsButton.disabled = false;
  revertButton.disabled = false;
  deleteButton.disabled = Profiles.currentProfile == "Default";
  profileSelect.disabled = false;
  connected = true;

  startEffect(currentTab);
}

function handleSaveClick() {
  Profiles.profileSave();
}

function handleSaveAsClick() {
  const newProfileName = prompt("Name of new profile (only letters, numbers, and underscore allowed):");
  if(newProfileName === null) {
    return; // user pressed Cancel
  }
  if(newProfileName == "" || newProfileName == "Default" || /[^A-Za-z0-9_]/.exec(newProfileName)) {
    alert("Profile name has bad characters or zero length, aborting save.");
    return;
  }
  Profiles.profileSaveAs(newProfileName);
  Profiles.profileInit();
  $('#profileSelect').val(newProfileName).change();
  handleProfileChange();
}

function handleRevertClick() {
  handleProfileChange();
}

function handleDeleteClick() {
  Profiles.profileDelete(Profiles.currentProfile);
  Profiles.profileInit();
  $('#profileSelect').val("Default").change();
  handleProfileChange();
}

function handleExportClick() {
  const json = JSON.stringify(Profiles.exportProfiles(), null, 2);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  link.download = 'kitty-profiles.json';
  link.click();
  URL.revokeObjectURL(link.href);
}

function handleImportClick() {
  importFile.value = '';
  importFile.click();
}

async function handleImportFile() {
  const file = importFile.files[0];
  if(!file) { return; }

  let data;
  try {
    data = JSON.parse(await file.text());
  } catch (e) {
    alert("This file is not a profile backup: " + e.message);
    return;
  }
  if(typeof data !== 'object' || data === null || Array.isArray(data)) {
    alert("This file is not a profile backup.");
    return;
  }

  const count = Profiles.importProfiles(data);
  Profiles.profileInit();
  if(connected) {
    $('#profileSelect').val("Default");
    handleProfileChange();
  }
  alert("Restored " + count + " settings.");
}

function handleProfileChange() {
  stopEffect(currentTab);
  Profiles.changeCurrentProfile($('#profileSelect').val());
  deleteButton.disabled = Profiles.currentProfile == "Default";
  Profiles.profileLoad();
  startEffect(currentTab);
}

function handleDisconnect(device) {
  if (headset && device && device !== headset) return;
  headset = null;
  stopEffect(currentTab);
  Static.disableControls();
  connectButton.disabled = false;
  saveButton.disabled = true;
  saveAsButton.disabled = true;
  deleteButton.disabled = true;
  revertButton.disabled = true;
  profileSelect.disabled = true;
  connected = false;
}

function saveCurrentTab() {
  Profiles.setValue('currentEffect', $("#controlTabs").tabs('option', 'active'));
}

function loadCurrentTab() {
  if(!Profiles.getValue('currentEffect')) { return; }
  
  stopEffect(currentTab);

  currentTab = parseInt(Profiles.getValue('currentEffect'));
  $("#controlTabs").tabs("option", "active", currentTab);

  startEffect(currentTab);
}

function displayWarning(warning) {
  document.getElementById('warnings').innerHTML = warning + ", you may experience problems with this tool. Please report your OS and browser versions in a GitHub issue to assist with troubleshooting this issue.";
  document.getElementById('warnings').style = 'display: block; background-color: yellow;';
}

function hideWarning() {
  document.getElementById('warnings').style.display = 'none';
}

if(navigator.hid === undefined) {
  document.getElementById('instructions').style.display = 'block';
  document.getElementById('controls').style.display = 'none';
}

document.getElementById('connect-button').addEventListener('click', handleConnectClick);
document.getElementById('save-button').addEventListener('click', handleSaveClick);
document.getElementById('saveas-button').addEventListener('click', handleSaveAsClick);
document.getElementById('revert-button').addEventListener('click', handleRevertClick);
document.getElementById('delete-button').addEventListener('click', handleDeleteClick);
document.getElementById('profileSelect').addEventListener('change', handleProfileChange);
document.getElementById('export-button').addEventListener('click', handleExportClick);
document.getElementById('import-button').addEventListener('click', handleImportClick);
document.getElementById('import-file').addEventListener('change', handleImportFile);
var importFile = document.getElementById('import-file');
var connectButton = document.getElementById('connect-button');
var saveButton = document.getElementById('save-button');
var saveAsButton = document.getElementById('saveas-button');
var revertButton = document.getElementById('revert-button');
var deleteButton = document.getElementById('delete-button');
var profileSelect = document.getElementById('profileSelect');

// connect straight away if this site was already allowed to use the headset
if(navigator.hid !== undefined) {
  $(async function() {
    const device = await Hardware.findPairedDevice();
    if(device) {
      autoConnect(device);
    }
  });
}

export { handleDisconnect, autoConnect, saveCurrentTab, loadCurrentTab, headset };