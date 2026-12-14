import * as Static from './kitty-static.mjs';
import * as Spectrum from './kitty-spectrum.mjs';
import * as Breathing from './kitty-breathing.mjs';
import * as UI from './kitty-ui.mjs';
import * as Util from './kitty-util.mjs';

var currentProfile;

function profilePrefix() {
  if(currentProfile == "Default") {
    // the Default profile saves its items with no prefix
    // (somewhat for backwards-compatibility from before profiles existed)
    return "";
  } else {
    return currentProfile + "-";
  }
}

function profileSave() {
  Static.saveSettings();
  Spectrum.saveSettings();
  Breathing.saveSettings();
  UI.saveCurrentTab();
}

function profileSaveAs(profileName) {
  currentProfile = profileName;
  profileSave();
}

function changeCurrentProfile(profileName) {
  currentProfile = profileName;
}

function profileInit() {
  $('#profileSelect').empty();
  currentProfile = 'Default';

  var profileList = getProfileList();
  profileList.forEach(function(item, index) {
    $('#profileSelect').append(new Option(item, item));
  });
}

function profileLoad() {
  Static.loadSettings();
  Spectrum.loadSettings();
  Breathing.loadSettings();
  UI.loadCurrentTab();
}

function profileDelete(profileName) {
  const decodedCookies = decodeURIComponent(document.cookie);
  const cookieArray = decodedCookies.split(';');
  cookieArray.forEach(function(item, index) {
    const thisCookie = item.trim().split("=");
    const profileSplit = thisCookie[0].split("-");
    if(profileSplit.length == 2 && profileSplit[0] == profileName) {
      Util.deleteCookie(thisCookie[0]);
    }
  });
}

function getProfileList() {
  var profileList = ['Default'];

  const decodedCookies = decodeURIComponent(document.cookie);
  const cookieArray = decodedCookies.split(';');
  cookieArray.forEach(function(item, index) {
    const thisCookie = item.trim().split("=");
    const profileSplit = thisCookie[0].split("-");
    if(profileSplit.length == 2 && profileSplit[1] == "currentEffect") {
      profileList.push(profileSplit[0]);
    }
  });

  return profileList;
}

// all saved settings of all profiles, as a plain object for a JSON backup
function exportProfiles() {
  const data = {};
  decodeURIComponent(document.cookie).split(';').forEach(function(item) {
    const i = item.indexOf('=');
    if(i < 0) { return; }
    const key = item.slice(0, i).trim();
    if(key) { data[key] = item.slice(i + 1); }
  });
  return data;
}

// restores a backup made by exportProfiles; returns how many settings were restored
function importProfiles(data) {
  let count = 0;
  Object.keys(data).forEach(function(key) {
    const value = String(data[key]);
    if(/^[A-Za-z0-9_-]+$/.test(key) && !/[;\r\n]/.test(value)) {
      Util.setCookie(key, value);
      count++;
    }
  });
  return count;
}

function setValue(key, value) {
  const fullKey = profilePrefix() + key;
  Util.setCookie(fullKey, value);
}

function getValue(key) {
  const fullKey = profilePrefix() + key;
  return Util.getCookie(fullKey);
}

export { profileSave, profileSaveAs, profileLoad, profileInit, profileDelete, exportProfiles, importProfiles, setValue, getValue, changeCurrentProfile, currentProfile };