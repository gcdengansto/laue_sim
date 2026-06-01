# LAUE · SIM — Single Crystal Laue Diffraction Simulator

A self-contained, browser-based simulator for white-beam Laue diffraction patterns from single crystals. No installation, no server — open the HTML file in any modern browser and start simulating.

---

## Features

- **Two simulation modes** — Monte Carlo mosaicity simulation and ideal single-crystal spot calculation
- **Two detector geometries** — flat backscattering detector and full-cylinder detector
- **Two radiation sources** — X-ray (XRD) and neutron, with coherent scattering lengths loaded from `scattering_length.json`
- **CIF file import** — load crystal structure directly from standard Crystallographic Information Files
- **Orientation matching tab** — load an experimental Laue image (PNG / JPG / 8-bit or 16-bit TIFF) and overlay a calculated pattern for manual orientation refinement
- **Interactive 3D crystal viewer** — orthographic view of the crystal orientation relative to the beam
- **16-bit TIFF export** of the simulated intensity map
- **HKL labels** and hover tooltips on all calculated spots

---

## Files

```
laue_V4e.html            Main application (single self-contained file)
scattering_length.json   Neutron coherent scattering lengths for all elements
README.md                This file
```

`scattering_length.json` must be placed in the **same directory** as the HTML file. It is only required when the **Neutron** source mode is selected.

---

## Quick Start

1. Place `laue_V4e.html` and `scattering_length.json` in the same folder.
2. Open `laue_V4e.html` in a modern browser (Chrome, Firefox, Edge, Safari).
3. Select a crystal preset or enter lattice parameters and atoms manually.
4. Set the beam wavelength range, detector geometry, and sample orientation.
5. Click **▶ Simulate**.

---

## User Interface

### Sidebar — Crystal

| Control | Description |
|---|---|
| **Preset** | Load a predefined structure: Si (diamond cubic), Fe (BCC), NaCl (rock salt), BaTiO₃ (cubic perovskite) |
| **a, b, c** | Lattice parameters in Ångströms |
| **α, β, γ** | Lattice angles in degrees |
| **Atom table** | Fractional coordinates (x, y, z) and atomic number Z for each atom in the asymmetric unit |
| **+ Add Atom** | Append a new atom row to the table |
| **+ Load CIF** | Import lattice parameters and atomic positions from a `.cif` file |
| **Mosaicity** | Crystal mosaicity (FWHM) in degrees, used by the Monte Carlo simulation mode |

### Sidebar — Orientation

Rotations are applied as extrinsic lab-frame rotations in the order Rx → Ry → Rz, with a fixed 90° base orientation so that the crystal c-axis points along the beam at Rx = Ry = Rz = 0.

| Control | Physical effect on pattern |
|---|---|
| **Rx** | Rotates pattern clockwise / anticlockwise around the screen centre (rotation about beam axis) |
| **Ry** | Shifts pattern up / down (tilt toward / away from beam) |
| **Rz** | Shifts pattern left / right (lateral tilt) |

### Sidebar — Instrument

| Control | Description |
|---|---|
| **Source** | XRD (form factor ∝ Z) or Neutron (coherent scattering length b from `scattering_length.json`) |
| **Distance** | Sample-to-detector distance in centimetres |
| **λ min / λ max** | Incident beam wavelength bandpass in Ångströms |
| **hkl max** | Maximum Miller index searched when generating reflections |
| **Detector** | Flat (backscattering) or Cylinder (full 360°) |
| **W, H** | Detector width and height in centimetres |

### Simulation Tab Toolbar

| Control | Description |
|---|---|
| **▶ Simulate** | Run the calculation and render the pattern |
| **Resolution** | Pixel resolution of the output map (200 / 400 / 600) |
| **Scale** | Intensity mapping: log (default), linear, or sqrt |
| **Colormap** | Viridis, hot, gray, plasma |
| **HKL labels** | Toggle Miller index labels on principal spots |
| **↓ Export TIFF** | Save the intensity map as a 16-bit grayscale TIFF |

### Orientation Matching Tab

1. Load an experimental Laue image via the drop zone or file picker (PNG, JPG, 8-bit TIFF, 16-bit TIFF).
2. Set the beam centre in pixel coordinates, or click **🎯 Click to Pick** then click on the image.
3. Adjust crystal orientation in the sidebar until the overlay matches experimental spots.
4. Click **▶ Calculate Overlay** to recompute the overlay after any parameter change.
5. Scroll to zoom, drag to pan the image. Hover over overlay circles for (hkl) information.

---

## Physics

### Coordinate System

```
  X  →  beam direction (kin = [1, 0, 0])
  Y  →  horizontal across the detector
  Z  →  vertical (up)
```

The detector sits at x = −distance (backscattering geometry) for the flat detector, or wraps around the sample for the cylinder detector.

### Bragg Condition

For each reciprocal lattice vector **G** and incident wavevector **k**_in:

```
λ = −2 (k̂_in · G) / |G|²
k_out = k_in + λ G
```

A reflection is active when λ falls within [λ_min, λ_max].

### Structure Factor

```
F(hkl) = Σ_j  f_j · exp(2πi (h x_j + k y_j + l z_j))
```

where f_j is the atomic number Z (XRD approximation) or the coherent neutron scattering length b_j (neutron mode). Intensity is proportional to |F|².

### Mosaicity — Monte Carlo Mode

When mosaicity σ > 0, each reflection is computed by:

1. Drawing N crystal orientations from a 2D Gaussian distribution on the unit sphere, centred on the nominal **G** direction, with standard deviation σ (converted from the FWHM mosaicity angle).
2. For each perturbed crystal, recomputing the exact Bragg wavelength λ_each and the corresponding k_out.
3. Accumulating intensity onto the detector pixel map with a Gaussian splat of radius proportional to σ.

This produces physically realistic spot broadening and shape that varies with mosaicity.

### Detector Projection

**Flat detector** — gnomonic projection onto the plane at x = −distance:

```
y_det = −(distance / k_out[0]) · k_out[1]
z_det = −(distance / k_out[0]) · k_out[2]
```

**Cylinder detector** — the exit direction is projected onto the cylinder surface:

```
φ = atan2(k_out[1], k_out[0])      (azimuthal angle, maps to horizontal axis)
z_det = distance · k_out[2]        (vertical, maps to vertical axis)
```

---

## CIF Import

The CIF parser (`crystal` class) supports:

- Standard cell parameter tags (`_cell_length_*`, `_cell_angle_*`)
- Atom site loops with fractional coordinates (`_atom_site_fract_x/y/z`)
- Element symbol (`_atom_site_type_symbol`) with automatic fallback to stripping digits from `_atom_site_label`
- Semicolon-delimited multi-line text blocks (ignored cleanly)
- CIF null markers `.` and `?` (atoms with missing coordinates are skipped)
- Anisotropic displacement parameter loops (`_atom_site_aniso_*`) are correctly ignored — only loops containing fractional coordinate keys are parsed as atom positions

---

## Neutron Mode

Neutron scattering lengths are read from `scattering_length.json` at startup. The file must follow this format:

```json
{
  "Al": {
    "Coh b": 3.449,
    "Abs xs": 0.231,
    "Coh xs": 1.495,
    "Inc b": 0.256,
    "Inc xs": 0.0082,
    "Scatt xs": 1.503,
    "conc": 100
  }
}
```

Only the `"Coh b"` field (coherent scattering length in fm) is used in the structure factor calculation. Scattering lengths can be negative (e.g. Ti, Mn), which correctly produces destructive interference in the structure factor.

If the JSON file is not found, the application falls back silently and neutron mode will produce zero intensity.

---

## Browser Requirements

- WebGL (for the Three.js crystal orientation viewer)
- ES2020 JavaScript (class fields, optional chaining, `ResizeObserver`)
- Tested in Chrome 120+, Firefox 121+, Edge 120+

No build step, no npm, no server required.

---

## Known Limitations

- Structure factors use f ≈ Z (XRD) with no Q-dependent form factor correction
- Structure factors are calculated without considering the occupancy and Debye-Waller factor
- No polarisation, absorption, or Lorentz factor corrections
- The cylinder detector geometry assumes the cylinder axis is vertical (along Z)
