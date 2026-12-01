# room

The front page's picture: the family's games shelves by lamplight.

- `shelves.jpg`: the picture as it was made, 2752 x 1536. Made by the owner
  with Gemini on 2026-12-01, to `design/front-picture-brief.md`, and chosen
  by him from five tries.
- `shelves-1920.webp`, `shelves-960.webp`: the same picture made smaller for
  the page, which serves whichever fits the screen.

To make the smaller two again from a new `shelves.jpg`, with Pillow:

    python - <<'PY'
    from PIL import Image
    im = Image.open("ui/room/shelves.jpg").convert("RGB"); W, H = im.size
    for w, q in ((1920, 82), (960, 80)):
        im.resize((w, round(H * w / W)), Image.LANCZOS).save(f"ui/room/shelves-{w}.webp", quality=q, method=6)
    PY

The page's colours (wall, table, lamp) are taken from this picture; a new
one means looking at `:root` in `ui/index.src.html` again.
