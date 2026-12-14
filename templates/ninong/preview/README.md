# Character preview (no Remotion needed)

Renders the 3D characters from `../character.ts` in a plain three.js test scene, using headless Chromium.

```
cd templates/ninong/preview
npm init -y && npm i three@0.169 esbuild playwright
npx esbuild preview.ts --bundle --outfile=preview.js
echo '<html><body style="margin:0;background:#000"><script src="preview.js"></script></body></html>' > index.html
node shoot.js lineup:540:960 turn:1200:500 faces:1400:1000 walk:1400:420 mcu:540:960   # -> out_<mode>.png
mkdir -p fr && node anim.js && ffmpeg -framerate 30 -i fr/%03d.png -pix_fmt yuv420p anim.mp4  # 2.2 s motion test
```

Modes: `lineup` (the five example characters), `turn` (front → back in 6 steps), `faces` (10 expressions),
`walk` (8 phases of the walk cycle), `mcu` (a close-up; add `&e=smug` etc.), `anim&t=<s>` (one frame of the motion test).
Compare the stills with `references/ninong/img/` using `scripts/sbs_sheet.py`.
