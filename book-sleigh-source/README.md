# Book Sleigh Flight: animation source

Pipeline that turns the original illustration (src.png) into a looping 4 s animation
(72 frames at 18 fps, 1440x810) and exports a GIF and MP4.

## Files
- src.png: original illustration (1554x969).
- cut.png: sleigh + character cut out of src.png (crop box 400,250,1140,830) with rembg (isnet-general-use).
- layers.py: hand-drawn polygon masks (cut.png coordinates) for the waving arm, the head/hat, and the top blue book. Writes *_mask.npy.
- prep.py: splits cut.png into layers: base.png (body/sleigh/books with arm area removed), armL.png, headL.png, bookL.png.
  Also cleans stray book-page pixels off the arm and the hat edge.
- render.py: draws each frame. Night sky gradient, moon, twinkling stars, drifting clouds, two snow layers,
  two reindeer drawn with cairo, reins, and the sleigh group composited from the layers.
  Run `python3 render.py` for all frames or `python3 render.py 0 18` for specific frames -> frames/fNNN.png.

## Layer order (back to front)
sky + moon + stars + clouds -> back snow -> front snow -> reins + reindeer -> sleigh group (base, book, arm, head)

## Key parameters in render.py
- W,H = 1440,810; N = 72 frames; FPS = 18 (loop = 4 s, every motion uses whole cycles so it loops seamlessly)
- Sleigh placement/scale: `GX,GY=672,155; S=0.773` (top-left of the sleigh layer on canvas, scale).
  Hero v3 layout: whole scene 0.84x smaller and lowered so the top ~30% and bottom ~15% stay clear for page text
  (original: `650,150; 0.92`)
- Sleigh bob: `bob=11*sin(2*pi*ph)` px, tilt `1.3*sin(...)` degrees
- Wave: `ang=5+9*math.sin(2*math.pi*ph)` degrees, pivot (305,225) in cut.png coordinates, 1 wave per loop
- Reindeer positions/scales: `deer=[(336,411,0.773,0.5),(597,482,0.798,0.0)]` (x, y, scale; original `(250,455,0.92),(560,540,0.95)`)
- Reindeer gallop: `ph*3` cycles per loop, leg amplitude `g=0.3*sin(...)` (minimal leg movement)
- Moon: `moon=(215,125)` (original `(250,150)`); clouds move right one full width per loop
- Snow: `back=make_flakes(220,...)`, `front=make_flakes(55,...)`
- Colours: sky `top`/`bot` arrays; reindeer BODY/DARK/LIGHT/ANT/RED/GOLD

## Build
pip install --break-system-packages rembg cairocffi opencv-python pillow numpy
python3 layers.py && python3 prep.py && python3 render.py
ffmpeg -framerate 18 -i frames/f%03d.png -vf "scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 "Book Sleigh Flight.gif"
ffmpeg -stream_loop 2 -framerate 18 -i frames/f%03d.png -c:v libx264 -pix_fmt yuv420p -crf 18 "Book Sleigh Flight.mp4"

(cut.png is included, so rembg is only needed to re-cut from src.png.)

## Web hero export (25thsale3/assets/hero-sleigh.mp4)
One 12 s loop (216 frames; the page's <video loop> repeats it), about 3 MB. Snow falls at one third speed
(`SNOW_SLOW=3` in render.py); sleigh, reindeer, arm and clouds still repeat every 4 s inside it.
All snow is drawn behind the reindeer and sleigh, and prep.py removes the snow specks painted on the sleigh body:
ffmpeg -framerate 18 -i frames/f%03d.png -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -an hero-sleigh.mp4

## Phone hero export (25thsale3/assets/hero-sleigh-mobile.mp4)
`python3 render.py --mobile` renders the 1080x1920 portrait cut into frames_mobile/ (layout matched to the
mobile_animation.mp4 that was supplied; same slow snow, snow behind the characters, no painted specks).
The snow field repeats in 3 stacked bands (SNOW_BANDS) so it can fall at the desktop speed and still loop in 12 s.
ffmpeg -framerate 18 -i frames_mobile/f%03d.png -vf scale=810:1440:flags=lanczos -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an hero-sleigh-mobile.mp4
