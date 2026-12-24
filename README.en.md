# The Night of a Single Snowflake

[日本語](README.md) | **English**

A Christmas short film made with Three.js, 2 minutes 38 seconds long. It uses no image, 3D model or audio files: Santa, the reindeer, the snowy village and the music are all generated from code. Its Japanese title is *Hitohira no Seiya* (ひとひらの聖夜).

[![Santa writing Merry Christmas in the night sky above the village](docs/cover.jpg)](https://kumi0708.github.io/hitohira-no-seiya/)

## Watch

- **[Play it in your browser](https://kumi0708.github.io/hitohira-no-seiya/)** and look around from any angle. Chrome on a computer works best (WebGL2 required). The player's controls are in Japanese.
- **[Download the MP4](https://github.com/kumi0708/hitohira-no-seiya/releases/latest)**: 1920×1080, 30 fps, with sound. The camera is fixed.

The browser version takes about 10 seconds to prepare the scenes and about 30 seconds to synthesize the music. If you start before the music is ready, it joins in partway through.

## Scenes

<table>
<tr>
<td width="50%"><img src="docs/01-snowflake.jpg" alt="It all begins with a single snowflake"><br>It all begins with a single snowflake</td>
<td width="50%"><img src="docs/02-descent.jpg" alt="Drifting down with the snow to a village in the valley"><br>Drifting down with the snow to a village in the valley</td>
</tr>
<tr>
<td width="50%"><img src="docs/03-square.jpg" alt="A quiet square where snowmen wait"><br>A quiet square where snowmen wait</td>
<td width="50%"><img src="docs/04-midnight.jpg" alt="The clock tower strikes midnight"><br>The clock tower strikes midnight</td>
</tr>
<tr>
<td width="50%"><img src="docs/05-santa.jpg" alt="Santa appears on the snowy ridge"><br>Santa appears on the snowy ridge</td>
<td width="50%"><img src="docs/06-rednose.jpg" alt="The lead reindeer’s nose glows red"><br>The lead reindeer’s nose glows red</td>
</tr>
<tr>
<td width="50%"><img src="docs/07-ridge.jpg" alt="Off toward the lights of the village"><br>Off toward the lights of the village</td>
<td width="50%"><img src="docs/08-village.jpg" alt="Trailing light above the rooftops"><br>Trailing light above the rooftops</td>
</tr>
<tr>
<td width="50%"><img src="docs/09-moon.jpg" alt="A silhouette across the full moon"><br>A silhouette across the full moon</td>
<td width="50%"><img src="docs/10-clouds.jpg" alt="Racing over a sea of clouds beneath the aurora"><br>Racing over a sea of clouds beneath the aurora</td>
</tr>
<tr>
<td width="50%"><img src="docs/11-chimney.jpg" alt="Presents go down the chimney"><br>Presents go down the chimney</td>
<td width="50%"><img src="docs/12-lighting.jpg" alt="Sparks of light wrap around the tree"><br>Sparks of light wrap around the tree</td>
</tr>
<tr>
<td width="50%"><img src="docs/13-fireworks.jpg" alt="The whole village lights up, and fireworks follow"><br>The whole village lights up, and fireworks follow</td>
<td width="50%"><img src="docs/14-writing.jpg" alt="Santa writes across the night sky"><br>Santa writes across the night sky</td>
</tr>
</table>

<details>
<summary><b>Spoilers ahead: watch the film before opening this</b></summary>

<table>
<tr>
<td width="50%"><img src="docs/15-giant.jpg" alt="A giant face beyond the sky"><br>A giant face beyond the sky</td>
<td width="50%"><img src="docs/16-wink.jpg" alt="The village was inside Santa’s snow globe"><br>The village was inside Santa’s snow globe</td>
</tr>
<tr>
<td width="50%"><img src="docs/17-wave.jpg" alt="A wave to you"><br>A wave to you</td>
<td width="50%"><img src="docs/18-room.jpg" alt="A lodge with a fireplace and a tree"><br>A lodge with a fireplace and a tree</td>
</tr>
<tr>
<td width="50%"><img src="docs/19-zoom.jpg" alt="The lodge is in the village too: an endless zoom"><br>The lodge is in the village too: an endless zoom</td>
<td width="50%"><img src="docs/20-ending.jpg" alt="Merry Christmas"><br>Merry Christmas</td>
</tr>
<tr>
<td width="50%"><img src="docs/free-room.jpg" alt="Looking around the lodge in free view"><br>Looking around the lodge in free view</td>
<td width="50%"></td>
</tr>
</table>

</details>

## Free view

Drag the picture at any time, playing or paused, to move the camera.

<table>
<tr>
<td width="50%"><img src="docs/free-ridge.jpg" alt="Up close to Santa’s profile"><br>Up close to Santa’s profile</td>
<td width="50%"><img src="docs/free-village.jpg" alt="The village from another angle"><br>The village from another angle</td>
</tr>
</table>

| Control | Action |
| --- | --- |
| Drag | Rotate |
| Wheel, two-finger pinch | Zoom |
| Right-drag, Shift+drag | Pan |
| W A S D, Q E | Move forward, left, back and right; down and up |
| R | Reset the view |
| F | Turn free view on or off |
| Space | Play or pause |
| ← → | Back or forward 5 seconds |

If playback is slow, set the quality menu at the bottom right to 軽い (light). The default, 自動 (auto), adjusts quality to suit your computer.

## How it works

- **Characters**: Santa and the reindeer start as mathematical shapes (signed distance fields), which are turned into meshes and given skeletons. Beards and fur are stacks of thin layers.
- **Image**: each frame is drawn many times with small shifts in lens position and time, then averaged. This produces the depth of field, motion blur and soft shadows.
- **Sky**: the clouds, aurora, moon and stars are all drawn in shaders.
- **Music**: arrangements of "Shchedryk" (Carol of the Bells), "Jingle Bells", "Joy to the World" and "Silent Night", synthesized in JavaScript along with bells, wind and other effects.

| File | Contents |
| --- | --- |
| `src/film.js` | Shots, camera and staging |
| `src/santa.js`, `src/reindeer.js`, `src/sleigh.js` | Characters and sleigh |
| `src/village.js`, `src/room.js`, `src/tree.js`, `src/sky.js` | Village, lodge, tree and sky |
| `src/audio.js` | Music and sound synthesis |
| `src/player.js` | Player and free view |

## Build it yourself

You need Node.js. Rendering the MP4 also uses Google Chrome.

```bash
npm install
npm run build    # creates index.html
npm run render   # renders the MP4 (about an hour on an Apple M2)
```

## License

[MIT License](LICENSE). `index.html` includes [Three.js](https://github.com/mrdoob/three.js), also under the MIT License.
