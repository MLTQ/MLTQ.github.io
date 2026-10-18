---
media_after_body: true
media:
  frc/field-viewer.jpg | The FRC viewer: current density above, magnetic field lines below, with a shared camera and physical scales.
links:
  Open the simulation viewer | ../frc/index.html
---

You don't need millions of dollars and a dozen PhDs to make an FRC plasma torus.
You need some lengths of copper wire, a glass tube, and some trickery with pulsed
power systems. Plasma is cheap, it's just kinda inconvenient.

I'm working on a way to make an FRC at home; check back in later as I make progress
on this, but this project is my sim and plan for a desktop FRC chamber.

**[Open the simulation viewer](../frc/index.html)** to rotate the current-density
volume and magnetic field together, step through the saved states, or play the pulse.
Switch between radial, azimuthal and axial current, reveal the tube and coils, and
compare each moment against a shared color scale.

This playback follows an exploratory pre-ionized argon model through a 20 mT coil
pulse. The web edition includes 36 actual saved states across 3.5 microseconds,
loaded as needed. The original field values and timestamps are preserved.

The rendering is three-dimensional; the underlying simulation is axisymmetric.
FRC formation, stability and confinement are still open questions. The viewer's
source details describe the model and its current limits.
