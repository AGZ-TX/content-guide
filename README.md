# [Content Guide](https://agz-tx.github.io/content-guide/)

Search for a city, enter latitude and longitude, or use your location on the 3D map. Pick a result to see nearby filming missions. City names go to Open-Meteo. Place coverage depends on the map data. If a town has no listed venues, start with the map pin and a street sequence. The shot prompts adapt to the place type. Reference images illustrate composition and may show a different city.

Use **In progress** in the places menu to resume unfinished shoots in any city. Open the city menu for Portland or El Paso, then expand Featured missions to search 188 stops by name, area or shot idea. Choose a pin and tap a thumbnail for a composition reference. Capture the wide, action, detail and voice shots in any order. Checkmarks sync with the shot guide on this device. Open `#shots` for the library or use `?city=1` for El Paso and `?city=16` for Portland. Search and GPS also find nearby locations. Portland trips (`?city=300`) and El Paso trips (`?city=400`) each add 24 regional stops outside the city lists. Verify seasonal access and venue rules before leaving. Frame shot opens the light, terrain and aerial controls.

Stars estimate foot traffic by time and place type. Hearts rate how scenic the setting looks in a wide shot. One is an everyday location, two has local detail, three has a distinctive setting, four is a standout view or architecture, and five is a destination backdrop. The Scenic spots only filter shows four or five hearts. Each mission has an editorial rating. Nearby category estimates are capped at three hearts. Additional location coordinates use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [OpenFreeMap](https://openfreemap.org/), under ODbL.

Ref opens real Daniel Dalen frames selected for composition. Use the timestamp to see the source on YouTube. Shot ideas shows illustrated alternatives graded with Aesthetic. More shots shows other real examples. The reference locations can differ from the pins. Scouting points identify a nearby starting area, especially for indoor and private settings. Confirm sightlines, access and permission locally.

Area photos link to their Wikimedia Commons file pages via the full photo view. See [location sources](guide/README.md) and [map credits](NOTICES.txt). Street View launches Google Maps at the selected coordinates where coverage exists. The map requires WebGL 2 and uses MapLibre in 3D.

Install from the browser, or use Share → Add to Home Screen in iPhone Safari. Open List to check that shots are saved offline. Shot choices and lists stay on the device. The service worker stores the local application, reference frames and scouting coordinates. Maps, area photos, directions and Street View need a connection.

Run npm ci and npm run build after changing the map code or guide/spots.json. Bump CACHE in sw.js on each release. Keep the asset count there in sync with guide/assets.

## Finding a frame

Tap A, B, C or Wide on a place card to preview a speaking shot, action, detail or establishing shot. Swipe the image for other compositions. Wide shows the establishing frame. Open shot guide keeps the selected location while you check off the chosen example. Similar shots are ideas from another setting.

Choose Montage for a suggested sequence. Tap its name to see all 45 sets. Numbers identify setups that can be reused during a shoot. Play cut previews suggested pacing. List tracks what you have filmed. Expand Compare shots and select a technique to see the pair.

The orange needle shows the suggested camera direction relative to the map. Tap to put that direction at the top, then tap again for north. The small sun sits at its local azimuth. A gray needle labeled North appears when no sun-based direction is available. The dial does not use phone orientation.

Tap the time to choose morning or evening light, change the local date, or switch between people and scenery. Now follows the selected place's clock. Camera bearings use the sun, subject type and sampled terrain. Open shade is a suggestion for high sun. Weather, shade from buildings and trees, and measured exposure are unknown. Crowd stars are estimates by place type, weekday and hour.

Run `node --test sunlight.test.mjs guide/library.test.mjs` to check compass alignment and lighting rules.

## Using the controls

An orange outline marks the selected frame. A corner check marks each captured shot. Tap the check beside the instructions to change its status, or use List. Swipe across the large photo or focus it and use the left and right arrow keys to change angles. Tap the photo to enlarge it.

Run `node --test guide/interaction.test.mjs` with Chromium installed for Playwright or `CHROMIUM_PATH` set to its executable. The browser test serves files from the checkout through intercepted requests. It checks mobile and desktop layouts, dialog interruption, reduced motion, checklist feedback and all 12 comparisons.

Pan or zoom to refresh the visible area. A **+** opens local missions for that city or neighborhood. Numbered pins are individual shoots. The map samples visible OpenFreeMap features and the [GeoNames city index](TOWNS.md) at wide zooms. Pins are spaced to keep the map readable. Zoom in for more places. [Open Hayden Island](?area=hayden) or search for Hayden Island or Jantzen Beach.

The first overview, city shortcuts and subsequent gestures all use the visible map. The map distributes pins across open space before filling dense clusters. Once a regional view settles, it checks up to five additional detailed map tiles on phones or nine on larger screens for venues in separated neighborhoods. Unmapped areas can still have gaps.
