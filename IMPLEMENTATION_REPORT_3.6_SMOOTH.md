# Smooth presenter patch (based on 3.5)

Production mentor renderer now uses deterministic triangular temporal filtering of all mouth controls (approximately 65 ms on either side), continuous normalized atlas blending in premultiplied alpha, softer jaw morphs, and smooth blink pulses. Original UV nose mask and mesh are preserved. Offline rasterizer mirrors the atlas blending and requires NumPy for blended frames. Gesture timing and all other video functionality are retained; no new finger rig or true 3D face is introduced.

Validation: TypeScript syntax check and Python compilation passed. Full JS suite could not run because dependencies are absent. No browser/cloud render or audio-visual review performed. Existing 3.5 evidence is historical, not validation of this patch. Preview a fresh export before deployment.
