set -eu
mkdir -p .work
if [ ! -e .work/native.node ] || [ tools/native.cpp -nt .work/native.node ]; then
  g++ -std=c++17 -O2 -Wall -shared -fPIC -I/usr/include/node tools/native.cpp -lEGL -lGLESv2 -lpng -ljpeg -o .work/native.node
fi
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 node tools/preview.cjs "$@"
