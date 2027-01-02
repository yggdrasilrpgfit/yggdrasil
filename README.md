GitHub Pages Setup
Free GitHub Pages requires a public repository. Do not store passwords or player data in it.
Sign in to GitHub using the project's account and open (or create) the yggdrasil repository.
Go to Add file → Upload files, drag and drop the contents of this folder (including docs and src), and confirm by clicking Commit changes.
Navigate to Settings → Pages → Deploy from a branch, select the main branch and the /docs folder, then click Save.
After a few minutes, the game's URL should appear on the same page.
Playing
Open the game's URL in your browser and create your character.
In Hevy, go to Profile → Settings → Export Data.
In the game, select the exported CSV file on the workouts screen.
Your progress is stored only on the device and browser you use.
Create a backup through the game's settings. To switch devices, restore the backup on the new device.
Development
Edit the files in src/, then run:
python3 build.py
This generates docs/index.html.
Tests
Run the following commands:
node tests/test.js
python3 tests/csv.py
python3 tests/smoke.py

Features Still Pending
- Testing with a real Hevy CSV export.
- Google Sheets + Apps Script integration.
- Host/Join multiplayer functionality.
- Raids.
- Sound effects and music.
- Complete user manual.
