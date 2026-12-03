# Sentinel hand art: anchors (H04 delivery, revision 3)

Generated 2 Dec 2026 by Grok Bot, style-matched to the RA-11 concept hands and the painted scene, then chroma-keyed, despilled and defringed onto a transparent canvas. Pending Brighton's visual sign-off.

Revision 3: at Brighton's request, `hand-right-grip` and `hand-right-release` are horizontal mirrors of the corresponding left-hand art (WebP and PNG, 1x and 2x). This overrides the "paint left and right separately, do not flip" rule for those two poses only. `hand-right-reach` and `hand-right-pinch` are unchanged painted originals. Pinch is still byte-identical to revision 1.

Canvas 160 x 256 px at 1x, 320 x 512 px at 2x. Anchor = the pixel that sits on the target point (1x; double, with the 1-pixel even-canvas offset, for 2x). Mirrored anchors use `x' = W - 1 - x` (160 at 1x, 320 at 2x); y is unchanged.

| Pose | Left anchor (1x) | Right anchor (1x) |
|---|---|---|
| grip | (91, 179) | (68, 179) (mirrored from left) |
| reach | (103, 209) | (56, 205) |
| pinch | (107, 183) | (71, 196) |
| release | (69, 206) | (90, 206) (mirrored from left) |

What each anchor is:
- grip: centre of the clasp (the empty piece-shaped hollow). This replaces the spec's fingertip-hook anchor (80, 254).
- reach: the grab point, about 35% across from the thumb side and 80% down the hand.
- pinch: centre of the gap between thumb and fingers.
- release: where the fingertips open, 80% down the hand at the mean x of the fingertips.

Deviations: knuckle span is about 55-72 px at 1x, not 133 (the fingers are longer than the concept sprites and the splayed poses are wider than the canvas allows). The runtime scales each hand to the Requirement 13 widths. Right-grip and right-release are mirrored, so their lighting is flipped relative to the skull raster (the light now comes from the opposite side on those two poses).
