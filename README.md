# razerkitty-webhid

A WebHID tool to control the lighting on the Razer Kraken Kitty Edition headset without Razer Synapse.

## Running

ES modules don't load from a local file, so the page has to be served over HTTP:

- On Windows, double-click `start-server.bat`. It starts a local server with Python and opens http://localhost:8000.
- Anywhere else, run `python -m http.server 8000` in this folder and open http://localhost:8000.

The first time, click **Connect** and pick the headset. After that the page connects by itself on load and when the headset is plugged back in.

## Browser support

Requires WebHID: Chrome, Edge, Opera, Yandex Browser or another Chromium-based browser, version 89 or newer. Firefox and Safari don't support WebHID, so the tool can't work there.

## Features

- Static colours: all LEDs together, or each zone (left cat ear, right cat ear, left cup, right cup) separately.
- Spectrum cycling with controllable speed, saturation and brightness, with all 4 zones matching or offset in hue from one another.
- Breathing: fades the Static colours in and out, with adjustable speed and minimum brightness.
- Lighting profiles you can switch between. They are kept in the browser.
- Export all profiles to a JSON file for backup, and import them back.

## Known limitations

- Profiles are stored per browser and per address (for example `http://localhost:8000`). Use Export/Import to move them.
- Effects other than static colour are done in software, like in Synapse, so the page has to stay open for them to run.
- The button on the headset can't cycle through profiles: it doesn't appear to be exposed through the same HID endpoint (probably an Audio Control endpoint).

## Future plans

- More of the software modes Synapse offers (for example audio-reactive lighting).
