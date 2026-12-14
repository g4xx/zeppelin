# Dustfall • North Line 07

Open **[index.html](index.html)** in the cloned or extracted project.
No build or asset downloads are required. If you have the single-file
edition, open **Dustfall.html** instead. Use a hardware-accelerated browser
with WebGL 2 and EXT_color_buffer_float. If local scripts are
restricted, run this command from the project directory and open
[the local game](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The [walkthrough](walk.mp4) is a silent capture from the game loop.
Compare the [street view](preview.png), [skyline](skyline.png) and
[indirect lighting](indirect.png).

## Walk the district

Walk past the tilted railcar toward the beacon. Look right at the
tree growing through the collapsed building behind the wagon. The cinema,
clinic and station are accessible from the avenue. Walk up to the field
radio at the far end to restore power, then keep exploring.

| Input | Action |
| --- | --- |
| W / S | Walk forward or backward |
| A / D | Strafe left or right |
| Mouse drag or arrows | Look around without capturing the mouse |
| L | Opt into relative mouse capture or release it |
| Shift | Hurry |
| B | Toggle reduced GPU load |
| H | Toggle higher resolution |
| F | Show frame rate, internal resolution and active mode |
| G | Inspect indirect light on a neutral diffuse surface, then return to the normal view |
| V | Hide or restore the dust and floating particles |
| M | Toggle audio |
| P | Freeze a clean frame for a screenshot or resume play |
| Esc | Open the pause menu and release the pointer |

On touchscreens, drag the left half to move and the right half to look.
Tap with a third finger while holding both controls to pause. Mouse capture
is off on entry and resume. Leave it off if pointer lock causes trouble
on your desktop. When the game loses focus, it pauses quietly. Play resumes
when focus returns, unless you opened the menu or froze a photo.

For a screenshot, press P to hold the current frame and hide the meter and
notices. Use your usual screenshot shortcut, then press P again. The frame
stays frozen through focus changes. Press L to recapture the mouse if desired.

## Rendering

The game runs locally in JavaScript and WebGL 2. `world.js` collects
geometry measured in metres. `city.js` and `towers.js` build the street
fronts, damaged structures and high district. `train.js`, `vehicles.js`,
`street.js`, `relay.js` and `ship.js` build the landmarks. The fractured road
is in `ground.js`. `snag.js` builds the split willow and `ecology.js` grows
the rest of the vegetation.

`render.js` and `shaders.js` use two sun shadow maps, a shadow map for the
scanner and cached pendant shadows. Offline tracing samples up to three
diffuse bounces per path. Two probe volumes cover the street and skyline.
The renderer evaluates directional irradiance from colour moments and
a second-order luminance term. Two-sided vertex occlusion and a road
contact map add detail below the spacing of the probes. The searchlight
casts direct shadows and contributes diffuse bounce.
Its repeating sweep is sampled at 96 positions. Indirect lighting between
positions is interpolated from two-bounce transfer volumes. Press G to
see the sky and reflected light without direct sun, albedo or fog.

`atmosphere.js` advances velocity and dust density on a local 3D grid.
The normal mode uses 108 × 24 × 156 cells at a target 24 updates per
second. Reduced GPU mode uses 78 × 18 × 114 at 14 updates per second.
The solver advects dust, applies wind and footsteps, relaxes pressure
and redirects flow along a signed distance field. The distance samples
cover 24 × 7.2 × 108 metres at 15 cm spacing. Small details below this
scale and plant cutouts are permeable.

Dust lighting includes extinction toward the sun and diffuse probe light.
The camera integrates the near volume and procedural distant haze after
the geometry has been temporally resolved. Internal HDR is tone-mapped for
SDR displays.

The geometry is procedural. Material and plant atlases in `art/` and
`materials.png` are AI-generated. The current sky uses a procedural cloud
field. The older sky artwork is retained only as source material.

## Verification

Run the following from the project root.

- `node verify.cjs` checks packed mesh equivalence, distance and lighting
  seams, controls, collisions, all three interiors and the round trip
  to the beacon.
- `node tools/validate.cjs` writes GLSL sources into `.work/` for
  glslangValidator.
- `bash tools/preview.sh start door cinema clinic station crossing relay`
  renders poses with Mesa EGL on Linux. It requires the Node headers, g++,
  GLES 3, libpng and libjpeg. Prefix with `LOW=1` for the low-GPU path,
  or `WIDTH=1280 FRAMES=12 DELTA=.016` for accumulated frames. `GI=1`
  and `CLEAR=1` select the lighting inspection and clear-air views.
- After compiling the native binding with the preview, run
  `EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 node tools/volume-test.cjs`
  to read back the simulation. It checks both grid sizes for dust inside
  solid cells, pressure projection, light variation and footstep response.
- After running the preview and `python3 tools/checkpoint.py`, use
  `EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 node tools/walk.cjs`
  to exercise the standalone file's loader, frame loop, input and pause.
  Set `TOUR=1` to capture a walk in `.work/walk/`. These tools simulate
  browser events and do not test system mouse capture, audio or GPU speed.

## Rebuilding

`BLENDER=/path/to/blender bash tools/build.sh` regenerates the embedded
assets with Blender 5.2, Node, ImageMagick and g++ with OpenMP. It checks
airship clearance and bakes the distance, contact, height and lighting data.
It is only needed after geometry, material or light changes. The production
bake can take several minutes. Set `PROBE_RAYS`, `AO_RAYS` and
`OMP_NUM_THREADS` to choose sampling and CPU use. If interrupted after
a completed 16-layer group, resume the same geometry and samples with
`.work/bake 288 0 224` (example for 288 rays and 224 completed layers),
then run `bash tools/textures.sh`. The middle argument skips recomputing
vertex occlusion when resuming a bake that already wrote it.

Run `python3 tools/checkpoint.py` to rebuild the single HTML file and ZIP.
