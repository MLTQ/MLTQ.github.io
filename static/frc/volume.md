# volume.js

Generated copy of FRC's WebGL2 current renderer with its factory exported as an ES
module. No shader/physics modifications. A float32 meridional texture stores Jr,
Jtheta, Jz and support. Manual bilinear interpolation requires all corners supported;
the ray marcher revolves that field without filling vacuum or inventing 3D modes.

Opacity is an illustrative transfer function, not emitted light. Shared camera,
physical bounds and units come from the saved manifest. Upload occurs only on frame
change. The viewer catches initialization failures and shows Canvas2D current samples.
