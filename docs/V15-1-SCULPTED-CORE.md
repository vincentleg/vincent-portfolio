# V15.1: the sculpted core

Only the still part of the Odyssey changes, and the lettering on its hull is gone. The three blades are, vertex for vertex, those of V15. Text, pages, voyages, cameras and the rotation are untouched.

## The form
`scripts/forge/orion/body.py` describes one continuous skin from the bridge to the drive. Its section swells, thins and turns along the way (`wide`, `high`, `turn_`), so it is never a tube. `build.py` cuts that skin into long ribbons; where two ribbons part they leave a lens-shaped opening, either on the works inside or on a glazed gallery.
- Between the bearings: three ribbons, with three openings on the plasma artery and two galleries.
- The bow: the last ribbons part round a dark panoramic window. The upper one is its brow, itself parted by a skylight.
- The drive: the skin opens into five petals round a plasma chamber and eight nested magnetic rings. At the stern one plate rises like cloth to the lip of seven bells.

`build.py` compares every turning triangle with every still one, slice by slice along the ship, and refuses to export if they could ever touch.

## On the site
- Light in the seams, the artery, the chamber and the rings runs aft and quickens with the thrust (`conduitFragment`, `plasmaFragment`, `setPower`).
- The exhaust is a volume, followed step by step along each line of sight (`jetsFragment`): 22 steps on the cinematic level, 12 on the balanced one. The lightest level keeps the simple veil.

Rebuild: as in `V15-ORION.md`; the font is no longer needed.
