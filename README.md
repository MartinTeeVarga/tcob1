# TCOB1

This game was made for [GameDev.StackExchange Game Jam.](http://meta.gamedev.stackexchange.com/questions/1356/the-first-gdse-gamejam) The theme was "There can only be one" (sic). The game genre is "endless" space racing where players are eliminated by asteroids. The last player in the game wins.

The game can be played in both single player and multiplayer. Up to 4 players can compete at one computer. Player controls a ship with 4 directional keys. The movement consumes energy. Energy bar in player's color is displayed at the bottom. Energy recharges over time. Flying without energy is much slower. Ships can push each other but cannot overlap. Only head-on asteroid collisions are fatal. Use your wings to push asteroids sideways. Watch for multiple asteroids as the time between spawns shrinks.

## Keyboard controls

*   Red: W, S, A, D
*   Green: I, J, K, L
*   Blue: Arrows
*   Yellow: Numpad keys 5, 1, 2, 3

Press any of the keys to gain control of the ship at any time.

## Run locally

From the repository root, with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/) and click **new game**. Use HTTP because the browser loads JavaScript modules. Press Ctrl+C in the terminal to stop the server.

The game uses Canvas 2D, browser audio and keyboard events. No package installation or build is required. The simulation in `race.js` runs at 60 steps per second at the original 450 × 720 reference size. Collision boxes are still rectangular. Run the regression tests with `node --test` on a current Node.js release.

## GitHub Pages

In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. Push to `master`, or run **Publish game** manually from the Actions tab. The workflow tests the game and publishes only the static files and assets. The deployment summary links to the site.

## Credits

*   [Phaser - original jam engine](https://phaser.io/)
*   [AbikK - background image "Outsider"](http://abikk.deviantart.com/art/Outsider-191631196)
*   [Torque2D tutorial - the asteroid image](https://github.com/GarageGames/Torque2D/wiki/Getting-Started-Guide)
*   [Kenney Vleugels (www.kenney.nl) - spaceship parts](http://www.kenney.nl)
*   [NOSOAPRADIO.US - music](http://www.nosoapradio.us/)
*   [bfxr - sound generator](http://www.bfxr.net/)
*   [and me, sm4 - everything else](http://android.kul.is/)

Thank you for playing! 

## License

MIT
