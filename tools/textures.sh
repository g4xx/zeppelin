set -eu
mkdir -p .work
magick materials.png -quality 94 .work/albedo.jpg
for k in earth ruin print detail asphalt relay; do
  magick "art/$k.png" -quality 95 ".work/$k.jpg"
done
node tools/pack.cjs
