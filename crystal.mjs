// crystal.mjs

export class crystal {
  constructor() {
    this.formula = null;

    this.cell = {
      a: null,
      b: null,
      c: null,
      alpha: null,
      beta: null,
      gamma: null,
      volume: null,
      Z: null
    };

    this.spacegroup = {
      name: null,
      number: null
    };

    this.atoms = []; // [{label, type, x, y, z, occupancy}]
  }

  // ---------- PUBLIC API ----------
  loadFromString(text) {
    text = this._preprocess(text);

    const lines = this._tokenizeLines(text);

    this._parseKeyValue(lines);
    this._parseLoops(lines);
  }

  // ---------- PREPROCESS ----------
  _preprocess(text) {
    // Normalize unicode (important for CIF 1.1 + unicode cases)
    return text.normalize('NFC');
  }

  _tokenizeLines(text) {
    return text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  }

  // ---------- BASIC PARSING ----------
  _parseKeyValue(lines) {
    for (let line of lines) {
      if (!line.startsWith('_')) continue;

      const [key, ...rest] = line.split(/\s+/);
      let value = rest.join(' ');

      value = this._cleanValue(value);

      switch (key) {
        case '_chemical_formula_structural':
          this.formula = this._stripQuotes(value);
          break;

        case '_cell_length_a':
          this.cell.a = this._parseNumber(value);
          break;
        case '_cell_length_b':
          this.cell.b = this._parseNumber(value);
          break;
        case '_cell_length_c':
          this.cell.c = this._parseNumber(value);
          break;

        case '_cell_angle_alpha':
          this.cell.alpha = this._parseNumber(value);
          break;
        case '_cell_angle_beta':
          this.cell.beta = this._parseNumber(value);
          break;
        case '_cell_angle_gamma':
          this.cell.gamma = this._parseNumber(value);
          break;

        case '_cell_volume':
          this.cell.volume = this._parseNumber(value);
          break;

        case '_cell_formula_units_Z':
          this.cell.Z = this._parseNumber(value);
          break;

        case '_space_group_name_H-M_alt':
          this.spacegroup.name = this._stripQuotes(value);
          break;

        case '_space_group_IT_number':
          this.spacegroup.number = this._parseNumber(value);
          break;
      }
    }
  }

  // ---------- LOOP PARSING ----------
  _parseLoops(lines) {
    let i = 0;

    while (i < lines.length) {
      if (lines[i].toLowerCase() !== 'loop_') {
        i++;
        continue;
      }

      i++;

      // Collect headers
      const headers = [];
      while (i < lines.length && lines[i].startsWith('_')) {
        headers.push(lines[i]);
        i++;
      }

      // Collect data rows
      const rows = [];
      while (i < lines.length && !lines[i].startsWith('loop_') && !lines[i].startsWith('_')) {
        rows.push(lines[i]);
        i++;
      }

      // Process atom loop
      if (headers.some(h => h.startsWith('_atom_site'))) {
        this._parseAtomLoop(headers, rows);
      }
    }
  }

  _parseAtomLoop(headers, rows) {
    const index = {};
    headers.forEach((h, i) => index[h] = i);

    for (let row of rows) {
      const tokens = this._splitRow(row, headers.length);

      if (tokens.length < headers.length) continue;

      const atom = {
        label: tokens[index['_atom_site_label']] || null,
        type: tokens[index['_atom_site_type_symbol']] || null,
        x: this._parseNumber(tokens[index['_atom_site_fract_x']]),
        y: this._parseNumber(tokens[index['_atom_site_fract_y']]),
        z: this._parseNumber(tokens[index['_atom_site_fract_z']]),
        occupancy: this._parseNumber(tokens[index['_atom_site_occupancy']])
      };

      // Fallback: if type_symbol not present, infer from label
      if (!atom.type && atom.label) {
        atom.type = atom.label.replace(/[0-9]/g, '');
      }

      this.atoms.push(atom);
    }
  }

  // ---------- UTILITIES ----------
  _cleanValue(val) {
    return val.trim();
  }

  _stripQuotes(val) {
    return val.replace(/^['"]|['"]$/g, '');
  }

  _parseNumber(val) {
    if (!val) return null;

    // remove uncertainty: 8.08528(49) → 8.08528
    val = val.replace(/\(.*?\)/, '');

    const num = parseFloat(val);
    return isNaN(num) ? null : num;
  }

  _splitRow(row, expectedCols) {
    // Handles quoted values and normal whitespace
    const regex = /'[^']*'|"[^"]*"|\S+/g;
    const tokens = row.match(regex) || [];

    return tokens.map(t => this._stripQuotes(t));
  }
}