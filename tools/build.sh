set -eu
mkdir -p .work
blender="${BLENDER:-blender}"
"$blender" -b --factory-startup --python-exit-code 1 -P tools/models.py
node tools/dump.cjs
g++ -std=c++17 -O3 -march=native tools/distance.cpp -o .work/distance
.work/distance
"$blender" -b --factory-startup --python-exit-code 1 -P tools/bake.py
"$blender" -b --factory-startup --python-exit-code 1 -P tools/clouds.py
g++ -std=c++17 -O3 -march=native -ffast-math -fopenmp tools/irradiance.cpp -o .work/bake
OMP_NUM_THREADS="${OMP_NUM_THREADS:-8}" .work/bake "${PROBE_RAYS:-288}" "${AO_RAYS:-36}"
bash tools/textures.sh
node verify.cjs
