# Content Guide

The home screen opens the shot library. Choose All places, then Portland or El Paso. View map opens the corresponding scouting point. Tap a second spot to move, then Shots to see its reference sequence. Search and GPS start an ordinary nearby search. Frame shot opens the light, terrain and aerial controls.

The scene sheets are AI-generated visual studies graded once with Aesthetic. They simulate the camera look. They are not photographs of the pins. Scouting points identify a nearby starting area, especially for indoor and private settings. Confirm sightlines, access and permission locally.

Area photos link to their Wikimedia Commons file pages via the full photo view. See [location sources](guide/README.md) and [map credits](NOTICES.txt). Street View launches Google Maps at the selected coordinates where coverage exists. The 2D fallback uses [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) online only.

Install from the browser, or use Share → Add to Home Screen in iPhone Safari. Open List to check that shots are saved offline. Shot choices and lists stay on the device. The service worker stores the local application, reference frames and scouting coordinates. Maps, area photos, directions and Street View need a connection.

Run npm ci and npm run build after changing the map code or guide/spots.json. Bump CACHE in sw.js on each release. Keep the asset count there in sync with guide/assets.
