# North Line 07 • The upper city

Open `index.html` in a hardware-accelerated browser. Click **Enter the
city**, hold the left mouse button to look around and walk with WASD. Press
B for reduced GPU load and F for the performance meter. Mouse capture is
optional and starts off.

## What to look for

- At the railcar, look across the ruptured road toward the wagon. Watch the
  dust divide around wheel arches and lift at the edges of the rubble.
  Walk through a pocket and look down to see the disturbance.
- Turn toward the tree behind the wagon. Look for its split trunk, exposed
  roots, curved leaves and tiers of shelf fungi.
- Beyond the cinema, look up at the fractured façades and the airship. Its
  searchlight tracks across the road. Follow the street to the field radio.

For a closer look, press G to isolate diffuse sky and reflected light on
neutral surfaces. Press G again to return. Press V to toggle the dust.

## Rendering

The near simulation evolves a 3D velocity and density grid around the
player, using a 15 cm signed distance field. The distant sky and haze use
procedural volumes. The light bake samples 983,040 probes across the street
and the higher district, with 288 directions per probe and up to three
diffuse bounces. Direct sunlight and the scanner use shadow maps. The scanner
also has 96 baked positions for its indirect light.

Mesh detail, lighting and plant materials are authored procedurally or
from texture atlases. There are no photogrammetry scans. The internal HDR
image is tone-mapped for SDR. The native tests run the game shaders with
Mesa. They cannot establish frame rate or desktop input behavior in
Firefox on Hyprland.
