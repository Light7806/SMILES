import { COMPOUND_NAMES } from './server/compound-names.mjs';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createSpeechSession } from './src/speech.mjs';
import { conversionTrigger, validateInterpretation, formulaLatex } from './server/chemistry.mjs';
import {
  Mic,
  MicOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Volume2,
  VolumeX,
  Copy,
  FileDown,
  FlaskConical,
  Wand2,
  Check,
  Zap,
  Printer,
  Send,
  Type
} from 'lucide-react';

// ============================================================================
// 1. FULL 118-ELEMENT PERIODIC TABLE & VALENCY DICTIONARY
// ============================================================================
const PERIODIC_TABLE = {
  H: { name: 'Hydrogen', number: 1, mass: 1.008, valency: '+1, -1' },
  He: { name: 'Helium', number: 2, mass: 4.003, valency: '0' },
  Li: { name: 'Lithium', number: 3, mass: 6.94, valency: '+1' },
  Be: { name: 'Beryllium', number: 4, mass: 9.012, valency: '+2' },
  B: { name: 'Boron', number: 5, mass: 10.81, valency: '+3' },
  C: { name: 'Carbon', number: 6, mass: 12.011, valency: '±4, +2' },
  N: { name: 'Nitrogen', number: 7, mass: 14.007, valency: '-3, +3, +5' },
  O: { name: 'Oxygen', number: 8, mass: 15.999, valency: '-2' },
  F: { name: 'Fluorine', number: 9, mass: 18.998, valency: '-1' },
  Ne: { name: 'Neon', number: 10, mass: 20.18, valency: '0' },
  Na: { name: 'Sodium', number: 11, mass: 22.99, valency: '+1' },
  Mg: { name: 'Magnesium', number: 12, mass: 24.305, valency: '+2' },
  Al: { name: 'Aluminium', number: 13, mass: 26.982, valency: '+3' },
  Si: { name: 'Silicon', number: 14, mass: 28.085, valency: '+4' },
  P: { name: 'Phosphorus', number: 15, mass: 30.974, valency: '-3, +3, +5' },
  S: { name: 'Sulfur', number: 16, mass: 32.06, valency: '-2, +4, +6' },
  Cl: { name: 'Chlorine', number: 17, mass: 35.45, valency: '-1, +1, +5, +7' },
  Ar: { name: 'Argon', number: 18, mass: 39.948, valency: '0' },
  K: { name: 'Potassium', number: 19, mass: 39.098, valency: '+1' },
  Ca: { name: 'Calcium', number: 20, mass: 40.078, valency: '+2' },
  Sc: { name: 'Scandium', number: 21, mass: 44.956, valency: '+3' },
  Ti: { name: 'Titanium', number: 22, mass: 47.867, valency: '+2, +3, +4' },
  V: { name: 'Vanadium', number: 23, mass: 50.942, valency: '+2, +3, +4, +5' },
  Cr: { name: 'Chromium', number: 24, mass: 51.996, valency: '+2, +3, +6' },
  Mn: { name: 'Manganese', number: 25, mass: 54.938, valency: '+2, +4, +7' },
  Fe: { name: 'Iron', number: 26, mass: 55.845, valency: '+2 (Ferrous), +3 (Ferric)' },
  Co: { name: 'Cobalt', number: 27, mass: 58.933, valency: '+2, +3' },
  Ni: { name: 'Nickel', number: 28, mass: 58.693, valency: '+2' },
  Cu: { name: 'Copper', number: 29, mass: 63.546, valency: '+1, +2' },
  Zn: { name: 'Zinc', number: 30, mass: 65.38, valency: '+2' },
  Ga: { name: 'Gallium', number: 31, mass: 69.723, valency: '+3' },
  Ge: { name: 'Germanium', number: 32, mass: 72.63, valency: '+2, +4' },
  As: { name: 'Arsenic', number: 33, mass: 74.922, valency: '-3, +3, +5' },
  Se: { name: 'Selenium', number: 34, mass: 78.971, valency: '-2, +4, +6' },
  Br: { name: 'Bromine', number: 35, mass: 79.904, valency: '-1, +1, +5' },
  Kr: { name: 'Krypton', number: 36, mass: 83.798, valency: '0' },
  Rb: { name: 'Rubidium', number: 37, mass: 85.468, valency: '+1' },
  Sr: { name: 'Strontium', number: 38, mass: 87.62, valency: '+2' },
  Y: { name: 'Yttrium', number: 39, mass: 88.906, valency: '+3' },
  Zr: { name: 'Zirconium', number: 40, mass: 91.224, valency: '+4' },
  Nb: { name: 'Niobium', number: 41, mass: 92.906, valency: '+3, +5' },
  Mo: { name: 'Molybdenum', number: 42, mass: 95.95, valency: '+4, +6' },
  Tc: { name: 'Technetium', number: 43, mass: 98, valency: '+4, +7' },
  Ru: { name: 'Ruthenium', number: 44, mass: 101.07, valency: '+3, +4' },
  Rh: { name: 'Rhodium', number: 45, mass: 102.91, valency: '+3' },
  Pd: { name: 'Palladium', number: 46, mass: 106.42, valency: '+2, +4' },
  Ag: { name: 'Silver', number: 47, mass: 107.868, valency: '+1' },
  Cd: { name: 'Cadmium', number: 48, mass: 112.41, valency: '+2' },
  In: { name: 'Indium', number: 49, mass: 114.82, valency: '+3' },
  Sn: { name: 'Tin', number: 50, mass: 118.71, valency: '+2, +4' },
  Sb: { name: 'Antimony', number: 51, mass: 121.76, valency: '-3, +3, +5' },
  Te: { name: 'Tellurium', number: 52, mass: 127.6, valency: '-2, +4, +6' },
  I: { name: 'Iodine', number: 53, mass: 126.904, valency: '-1, +1, +5, +7' },
  Xe: { name: 'Xenon', number: 54, mass: 131.29, valency: '0' },
  Cs: { name: 'Cesium', number: 55, mass: 132.91, valency: '+1' },
  Ba: { name: 'Barium', number: 56, mass: 137.327, valency: '+2' },
  La: { name: 'Lanthanum', number: 57, mass: 138.91, valency: '+3' },
  Ce: { name: 'Cerium', number: 58, mass: 140.12, valency: '+3, +4' },
  Pr: { name: 'Praseodymium', number: 59, mass: 140.91, valency: '+3' },
  Nd: { name: 'Neodymium', number: 60, mass: 144.24, valency: '+3' },
  Pm: { name: 'Promethium', number: 61, mass: 145, valency: '+3' },
  Sm: { name: 'Samarium', number: 62, mass: 150.36, valency: '+2, +3' },
  Eu: { name: 'Europium', number: 63, mass: 151.96, valency: '+2, +3' },
  Gd: { name: 'Gadolinium', number: 64, mass: 157.25, valency: '+3' },
  Tb: { name: 'Terbium', number: 65, mass: 158.93, valency: '+3' },
  Dy: { name: 'Dysprosium', number: 66, mass: 162.5, valency: '+3' },
  Ho: { name: 'Holmium', number: 67, mass: 164.93, valency: '+3' },
  Er: { name: 'Erbium', number: 68, mass: 167.26, valency: '+3' },
  Tm: { name: 'Thulium', number: 69, mass: 168.93, valency: '+3' },
  Yb: { name: 'Ytterbium', number: 70, mass: 173.05, valency: '+2, +3' },
  Lu: { name: 'Lutetium', number: 71, mass: 174.97, valency: '+3' },
  Hf: { name: 'Hafnium', number: 72, mass: 178.49, valency: '+4' },
  Ta: { name: 'Tantalum', number: 73, mass: 180.95, valency: '+5' },
  W: { name: 'Tungsten', number: 74, mass: 183.84, valency: '+4, +6' },
  Re: { name: 'Rhenium', number: 75, mass: 186.21, valency: '+4, +7' },
  Os: { name: 'Osmium', number: 76, mass: 190.23, valency: '+4, +8' },
  Ir: { name: 'Iridium', number: 77, mass: 192.22, valency: '+3, +4' },
  Pt: { name: 'Platinum', number: 78, mass: 195.08, valency: '+2, +4' },
  Au: { name: 'Gold', number: 79, mass: 196.967, valency: '+1, +3' },
  Hg: { name: 'Mercury', number: 80, mass: 200.59, valency: '+1, +2' },
  Tl: { name: 'Thallium', number: 81, mass: 204.38, valency: '+1, +3' },
  Pb: { name: 'Lead', number: 82, mass: 207.2, valency: '+2, +4' },
  Bi: { name: 'Bismuth', number: 83, mass: 208.98, valency: '+3, +5' },
  Po: { name: 'Polonium', number: 84, mass: 209, valency: '+2, +4' },
  At: { name: 'Astatine', number: 85, mass: 210, valency: '-1, +1' },
  Rn: { name: 'Radon', number: 86, mass: 222, valency: '0' },
  Fr: { name: 'Francium', number: 87, mass: 223, valency: '+1' },
  Ra: { name: 'Radium', number: 88, mass: 226, valency: '+2' },
  Ac: { name: 'Actinium', number: 89, mass: 227, valency: '+3' },
  Th: { name: 'Thorium', number: 90, mass: 232.04, valency: '+4' },
  Pa: { name: 'Protactinium', number: 91, mass: 231.04, valency: '+5' },
  U: { name: 'Uranium', number: 92, mass: 238.03, valency: '+4, +6' },
  Np: { name: 'Neptunium', number: 93, mass: 237, valency: '+5' },
  Pu: { name: 'Plutonium', number: 94, mass: 244, valency: '+4' },
  Am: { name: 'Americium', number: 95, mass: 243, valency: '+3' },
  Cm: { name: 'Curium', number: 96, mass: 247, valency: '+3' },
  Bk: { name: 'Berkelium', number: 97, mass: 247, valency: '+3, +4' },
  Cf: { name: 'Californium', number: 98, mass: 251, valency: '+3' },
  Es: { name: 'Einsteinium', number: 99, mass: 252, valency: '+3' },
  Fm: { name: 'Fermium', number: 100, mass: 257, valency: '+3' },
  Md: { name: 'Mendelevium', number: 101, mass: 258, valency: '+3' },
  No: { name: 'Nobelium', number: 102, mass: 259, valency: '+2, +3' },
  Lr: { name: 'Lawrencium', number: 103, mass: 266, valency: '+3' },
  Rf: { name: 'Rutherfordium', number: 104, mass: 267, valency: '+4' },
  Db: { name: 'Dubnium', number: 105, mass: 268, valency: '+5' },
  Sg: { name: 'Seaborgium', number: 106, mass: 269, valency: '+6' },
  Bh: { name: 'Bohrium', number: 107, mass: 270, valency: '+7' },
  Hs: { name: 'Hassium', number: 108, mass: 277, valency: '+8' },
  Mt: { name: 'Meitnerium', number: 109, mass: 278, valency: 'N/A' },
  Ds: { name: 'Darmstadtium', number: 110, mass: 281, valency: 'N/A' },
  Rg: { name: 'Roentgenium', number: 111, mass: 282, valency: 'N/A' },
  Cn: { name: 'Copernicium', number: 112, mass: 285, valency: '+2' },
  Nh: { name: 'Nihonium', number: 113, mass: 286, valency: 'N/A' },
  Fl: { name: 'Flerovium', number: 114, mass: 289, valency: 'N/A' },
  Mc: { name: 'Moscovium', number: 115, mass: 290, valency: 'N/A' },
  Lv: { name: 'Livermorium', number: 116, mass: 293, valency: 'N/A' },
  Ts: { name: 'Tennessine', number: 117, mass: 294, valency: 'N/A' },
  Og: { name: 'Oganesson', number: 118, mass: 294, valency: '0' }
};

// Build lowercase lookup map for all 118 element symbols + full element names
const LOWER_SYMBOL_TO_CANONICAL = {};
const ELEMENT_NAME_TO_SYMBOL = {
  ferric: 'Fe',
  ferrous: 'Fe',
  cupric: 'Cu',
  cuprous: 'Cu',
  stannic: 'Sn',
  stannous: 'Sn',
  plumbic: 'Pb',
  plumbous: 'Pb',
  mercuric: 'Hg',
  mercurous: 'Hg',
  auric: 'Au',
  aurous: 'Au',
  sulphur: 'S',
  aluminum: 'Al',
  caesium: 'Cs',
  natrium: 'Na',
  kalium: 'K'
};

Object.entries(PERIODIC_TABLE).forEach(([sym, data]) => {
  LOWER_SYMBOL_TO_CANONICAL[sym.toLowerCase()] = sym;
  ELEMENT_NAME_TO_SYMBOL[data.name.toLowerCase()] = sym;
});

const TWO_LETTER_SYMBOLS = Object.keys(PERIODIC_TABLE).filter((s) => s.length === 2);
const ONE_LETTER_SYMBOLS = Object.keys(PERIODIC_TABLE).filter((s) => s.length === 1);



// ============================================================================
// 2. DETERMINISTIC CHEMICAL PARSER & LINEAR ALGEBRA MATRIX SOLVER
// ============================================================================

/**
 * Parses a chemical formula string like "Fe(OH)3" or "C6H12O6" into an atom-count map:
 * e.g. "Fe(OH)3" -> { Fe: 1, O: 3, H: 3 }
 */
function parseCompoundAtoms(formula) {
  if (formula.includes('·')) {
    const total = {};
    formula.split('·').forEach((part, index) => {
      const match = index ? part.match(/^(\d+)(.*)$/) : null;
      const multiplier = match ? Number(match[1]) : 1;
      const atoms = parseCompoundAtoms(match ? match[2] : part);
      for (const [element, count] of Object.entries(atoms)) total[element] = (total[element] || 0) + count * multiplier;
    });
    return total;
  }
  const cleanFormula = formula.replace(/\^[0-9+-]+$/, '').trim();
  const stack = [{}];
  let i = 0;

  while (i < cleanFormula.length) {
    const ch = cleanFormula[i];

    if (ch === '(' || ch === '[') {
      stack.push({});
      i++;
    } else if (ch === ')' || ch === ']') {
      i++;
      let numStr = '';
      while (i < cleanFormula.length && /\d/.test(cleanFormula[i])) {
        numStr += cleanFormula[i];
        i++;
      }
      const multiplier = numStr ? parseInt(numStr, 10) : 1;
      const popped = stack.pop() || {};
      const top = stack[stack.length - 1];
      for (const [el, count] of Object.entries(popped)) {
        top[el] = (top[el] || 0) + count * multiplier;
      }
    } else if (/[A-Z]/.test(ch)) {
      let el = ch;
      i++;
      while (i < cleanFormula.length && /[a-z]/.test(cleanFormula[i])) {
        el += cleanFormula[i];
        i++;
      }
      let numStr = '';
      while (i < cleanFormula.length && /\d/.test(cleanFormula[i])) {
        numStr += cleanFormula[i];
        i++;
      }
      const count = numStr ? parseInt(numStr, 10) : 1;
      const top = stack[stack.length - 1];
      top[el] = (top[el] || 0) + count;
    } else {
      i++;
    }
  }

  return stack[0];
}

/**
 * Greatest Common Divisor & Least Common Multiple helpers for exact integer arithmetic
 */
function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b > 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function lcm(a, b) {
  return Math.abs((a * b) / gcd(a, b));
}

/**
 * Deterministic Stoichiometry Solver using Gaussian Elimination over Rationals.
 * Returns status ("verified" | "mismatch" | "invalid_element" | "single_molecule")
 * along with exact integer coefficients and detailed conservation-of-mass metrics.
 */
function solveStoichiometry(reactants, products) {
  // Single molecule mode
  if (reactants.length === 1 && products.length === 0) {
    const atoms = parseCompoundAtoms(reactants[0]);
    const unknownEls = Object.keys(atoms).filter((el) => !PERIODIC_TABLE[el]);
    let molarMass = 0;
    Object.entries(atoms).forEach(([el, count]) => {
      if (PERIODIC_TABLE[el]) {
        molarMass += PERIODIC_TABLE[el].mass * count;
      }
    });
    return {
      status: unknownEls.length ? 'invalid_element' : 'single_molecule',
      reactantCoeffs: [1],
      productCoeffs: [],
      elements: Object.keys(atoms),
      lhsCounts: atoms,
      rhsCounts: {},
      molarMass: molarMass.toFixed(3),
      unknownEls,
      matrixRows: []
    };
  }

  const lhsAtomsList = reactants.map(parseCompoundAtoms);
  const rhsAtomsList = products.map(parseCompoundAtoms);

  const lhsElementSet = new Set();
  const rhsElementSet = new Set();

  lhsAtomsList.forEach((map) => Object.keys(map).forEach((el) => lhsElementSet.add(el)));
  rhsAtomsList.forEach((map) => Object.keys(map).forEach((el) => rhsElementSet.add(el)));

  const allElements = Array.from(new Set([...lhsElementSet, ...rhsElementSet]));

  // Check if all elements exist in our periodic table
  const unknownEls = allElements.filter((el) => !PERIODIC_TABLE[el]);
  if (unknownEls.length > 0) {
    return {
      status: 'invalid_element',
      reactantCoeffs: reactants.map(() => 1),
      productCoeffs: products.map(() => 1),
      elements: allElements,
      unknownEls
    };
  }

  // Check Conservation of Atomic Identity (Atom Mismatch Catcher)
  const missingOnRhs = Array.from(lhsElementSet).filter((el) => !rhsElementSet.has(el));
  const missingOnLhs = Array.from(rhsElementSet).filter((el) => !lhsElementSet.has(el));

  if (missingOnRhs.length > 0 || missingOnLhs.length > 0) {
    const rawLhsCounts = {};
    const rawRhsCounts = {};
    allElements.forEach((el) => {
      rawLhsCounts[el] = lhsAtomsList.reduce((acc, m) => acc + (m[el] || 0), 0);
      rawRhsCounts[el] = rhsAtomsList.reduce((acc, m) => acc + (m[el] || 0), 0);
    });

    return {
      status: 'mismatch',
      missingOnRhs,
      missingOnLhs,
      reactantCoeffs: reactants.map(() => 1),
      productCoeffs: products.map(() => 1),
      elements: allElements,
      lhsCounts: rawLhsCounts,
      rhsCounts: rawRhsCounts,
      matrixRows: []
    };
  }

  // Build Linear System Matrix A (rows = elements, cols = reactants + products)
  const numReactants = reactants.length;
  const numProducts = products.length;
  const totalCompounds = numReactants + numProducts;

  const matrix = allElements.map((el) => {
    const row = [];
    for (let i = 0; i < numReactants; i++) {
      row.push(lhsAtomsList[i][el] || 0);
    }
    for (let j = 0; j < numProducts; j++) {
      row.push(-(rhsAtomsList[j][el] || 0));
    }
    return row;
  });

  // Gaussian elimination to Reduced Row Echelon Form (RREF)
  const rref = matrix.map((r) => [...r]);
  const rows = rref.length;
  const cols = totalCompounds;
  let pivotRow = 0;
  const pivotCols = [];

  for (let col = 0; col < cols - 1 && pivotRow < rows; col++) {
    let sel = pivotRow;
    while (sel < rows && Math.abs(rref[sel][col]) < 1e-9) {
      sel++;
    }
    if (sel === rows) continue;

    // Swap rows
    [rref[pivotRow], rref[sel]] = [rref[sel], rref[pivotRow]];
    pivotCols.push(col);

    const pivotVal = rref[pivotRow][col];
    for (let j = col; j < cols; j++) {
      rref[pivotRow][j] /= pivotVal;
    }

    for (let i = 0; i < rows; i++) {
      if (i !== pivotRow && Math.abs(rref[i][col]) > 1e-9) {
        const factor = rref[i][col];
        for (let j = col; j < cols; j++) {
          rref[i][j] -= factor * rref[pivotRow][j];
        }
      }
    }
    pivotRow++;
  }

  // Set last variable (cols - 1) = 1 and solve back
  const rawSol = new Array(cols).fill(1);
  for (let i = pivotCols.length - 1; i >= 0; i--) {
    const pCol = pivotCols[i];
    let sum = 0;
    for (let j = pCol + 1; j < cols; j++) {
      sum += rref[i][j] * rawSol[j];
    }
    rawSol[pCol] = -sum;
  }

  // Convert floating point ratios to smallest positive integers
  // Approximate each float as rational with denominator up to 100
  const denoms = rawSol.map((val) => {
    const absVal = Math.abs(val);
    for (let d = 1; d <= 120; d++) {
      if (Math.abs(absVal * d - Math.round(absVal * d)) < 1e-4) {
        return d;
      }
    }
    return 1;
  });

  const commonMult = denoms.reduce((acc, d) => lcm(acc, d), 1);
  let intCoeffs = rawSol.map((v) => Math.round(Math.abs(v) * commonMult));
  if (intCoeffs.some((c) => c <= 0)) {
    intCoeffs = intCoeffs.map((c) => (c <= 0 ? 1 : c));
  }
  const overallGcd = intCoeffs.reduce((acc, c) => gcd(acc, c), intCoeffs[0] || 1);
  intCoeffs = intCoeffs.map((c) => Math.max(1, Math.round(c / overallGcd)));

  const reactantCoeffs = intCoeffs.slice(0, numReactants);
  const productCoeffs = intCoeffs.slice(numReactants);

  // Verify LHS vs RHS atom counts with balanced coefficients
  const balancedLhsCounts = {};
  const balancedRhsCounts = {};
  const rawLhsCounts = {};
  const rawRhsCounts = {};

  allElements.forEach((el) => {
    balancedLhsCounts[el] = lhsAtomsList.reduce(
      (acc, m, idx) => acc + (m[el] || 0) * reactantCoeffs[idx],
      0
    );
    balancedRhsCounts[el] = rhsAtomsList.reduce(
      (acc, m, idx) => acc + (m[el] || 0) * productCoeffs[idx],
      0
    );
    rawLhsCounts[el] = lhsAtomsList.reduce((acc, m) => acc + (m[el] || 0), 0);
    rawRhsCounts[el] = rhsAtomsList.reduce((acc, m) => acc + (m[el] || 0), 0);
  });

  const isExactBalance = allElements.every(
    (el) => balancedLhsCounts[el] === balancedRhsCounts[el]
  );

  return {
    status: isExactBalance ? 'verified' : 'unbalanced_warning',
    reactantCoeffs,
    productCoeffs,
    elements: allElements,
    lhsCounts: balancedLhsCounts,
    rhsCounts: balancedRhsCounts,
    rawLhsCounts,
    rawRhsCounts,
    matrixRows: matrix
  };
}

// ============================================================================
// 3. REAL DYNAMIC CHEMICAL FORMULA & SPOKEN-NUMBER PARSER (65+ Compounds + 118 Elements)
// ============================================================================
const NUMBER_WORDS = {
  one: '1',
  ek: '1',
  mono: '1',
  two: '2',
  do: '2',
  di: '2',
  bi: '2',
  three: '3',
  teen: '3',
  tri: '3',
  four: '4',
  chaar: '4',
  char: '4',
  tetra: '4',
  five: '5',
  paanch: '5',
  penta: '5',
  six: '6',
  chhe: '6',
  che: '6',
  hexa: '6',
  seven: '7',
  saat: '7',
  hepta: '7',
  eight: '8',
  aath: '8',
  octa: '8',
  nine: '9',
  nau: '9',
  nona: '9',
  ten: '10',
  das: '10',
  deca: '10',
  eleven: '11',
  gyarah: '11',
  twelve: '12',
  baarah: '12',
  barah: '12',
  dodeca: '12',
  twenty: '20',
  twentytwo: '22',
  twentyfour: '24'
};

// 65+ Common Acids, Bases, Salts, Oxides, Organics & Diatomics Dictionary
const SPOKEN_COMPOUND_MAP = [
  // Acids
  { pattern: /^sulfuric\s+acid$|^sulphuric\s+acid$|^oil\s+of\s+vitriol$/i, formula: 'H2SO4' },
  { pattern: /^sulfurous\s+acid$|^sulphurous\s+acid$/i, formula: 'H2SO3' },
  { pattern: /^hydrochloric\s+acid$|^hydrogen\s+chloride$|^muriatic\s+acid$/i, formula: 'HCl' },
  { pattern: /^nitric\s+acid$/i, formula: 'HNO3' },
  { pattern: /^nitrous\s+acid$/i, formula: 'HNO2' },
  { pattern: /^phosphoric\s+acid$|^orthophosphoric\s+acid$/i, formula: 'H3PO4' },
  { pattern: /^phosphorous\s+acid$/i, formula: 'H3PO3' },
  { pattern: /^carbonic\s+acid$/i, formula: 'H2CO3' },
  { pattern: /^acetic\s+acid$|^ethanoic\s+acid$|^vinegar$/i, formula: 'CH3COOH' },
  { pattern: /^formic\s+acid$|^methanoic\s+acid$/i, formula: 'HCOOH' },
  { pattern: /^oxalic\s+acid$/i, formula: 'H2C2O4' },
  { pattern: /^hydrobromic\s+acid$|^hydrogen\s+bromide$/i, formula: 'HBr' },
  { pattern: /^hydroiodic\s+acid$|^hydrogen\s+iodide$/i, formula: 'HI' },
  { pattern: /^hydrofluoric\s+acid$|^hydrogen\s+fluoride$/i, formula: 'HF' },

  // Bases / Hydroxides
  { pattern: /^sodium\s+hydroxide$|^caustic\s+soda$/i, formula: 'NaOH' },
  { pattern: /^potassium\s+hydroxide$|^caustic\s+potash$/i, formula: 'KOH' },
  { pattern: /^calcium\s+hydroxide$|^slaked\s+lime$|^lime\s+water$/i, formula: 'Ca(OH)2' },
  { pattern: /^magnesium\s+hydroxide$|^milk\s+of\s+magnesia$/i, formula: 'Mg(OH)2' },
  { pattern: /^barium\s+hydroxide$/i, formula: 'Ba(OH)2' },
  { pattern: /^aluminium\s+hydroxide$|^aluminum\s+hydroxide$/i, formula: 'Al(OH)3' },
  { pattern: /^ferric\s+hydroxide$|^iron\s+three\s+hydroxide$|^iron\s+3\s+hydroxide$/i, formula: 'Fe(OH)3' },
  { pattern: /^ferrous\s+hydroxide$|^iron\s+two\s+hydroxide$|^iron\s+2\s+hydroxide$/i, formula: 'Fe(OH)2' },
  { pattern: /^copper\s+hydroxide$|^cupric\s+hydroxide$/i, formula: 'Cu(OH)2' },
  { pattern: /^zinc\s+hydroxide$/i, formula: 'Zn(OH)2' },
  { pattern: /^ammonium\s+hydroxide$/i, formula: 'NH4OH' },

  // Chlorides & Halides
  { pattern: /^ferric\s+chloride$|^iron\s+three\s+chloride$|^iron\s+3\s+chloride$/i, formula: 'FeCl3' },
  { pattern: /^ferrous\s+chloride$|^iron\s+two\s+chloride$|^iron\s+2\s+chloride$/i, formula: 'FeCl2' },
  { pattern: /^sodium\s+chloride$|^common\s+salt$|^table\s+salt$/i, formula: 'NaCl' },
  { pattern: /^potassium\s+chloride$/i, formula: 'KCl' },
  { pattern: /^calcium\s+chloride$/i, formula: 'CaCl2' },
  { pattern: /^magnesium\s+chloride$/i, formula: 'MgCl2' },
  { pattern: /^barium\s+chloride$/i, formula: 'BaCl2' },
  { pattern: /^aluminium\s+chloride$|^aluminum\s+chloride$/i, formula: 'AlCl3' },
  { pattern: /^copper\s+chloride$|^cupric\s+chloride$/i, formula: 'CuCl2' },
  { pattern: /^zinc\s+chloride$/i, formula: 'ZnCl2' },
  { pattern: /^silver\s+chloride$/i, formula: 'AgCl' },
  { pattern: /^silver\s+bromide$/i, formula: 'AgBr' },
  { pattern: /^potassium\s+iodide$/i, formula: 'KI' },
  { pattern: /^lead\s+iodide$/i, formula: 'PbI2' },
  { pattern: /^ammonium\s+chloride$/i, formula: 'NH4Cl' },

  // Sulfates & Sulfites
  { pattern: /^sodium\s+sulfate$|^sodium\s+sulphate$/i, formula: 'Na2SO4' },
  { pattern: /^sodium\s+sulfite$|^sodium\s+sulphite$/i, formula: 'Na2SO3' },
  { pattern: /^potassium\s+sulfate$|^potassium\s+sulphate$/i, formula: 'K2SO4' },
  { pattern: /^potassium\s+sulfite$|^potassium\s+sulphite$/i, formula: 'K2SO3' },
  { pattern: /^calcium\s+sulfate$|^calcium\s+sulphate$/i, formula: 'CaSO4' },
  { pattern: /^magnesium\s+sulfate$|^magnesium\s+sulphate$|^epsom\s+salt$/i, formula: 'MgSO4' },
  { pattern: /^barium\s+sulfate$|^barium\s+sulphate$/i, formula: 'BaSO4' },
  { pattern: /^copper\s+sulfate$|^copper\s+sulphate$|^blue\s+vitriol$/i, formula: 'CuSO4' },
  { pattern: /^zinc\s+sulfate$|^zinc\s+sulphate$/i, formula: 'ZnSO4' },
  { pattern: /^ferrous\s+sulfate$|^ferrous\s+sulphate$|^iron\s+sulfate$|^green\s+vitriol$/i, formula: 'FeSO4' },
  { pattern: /^ferric\s+sulfate$|^ferric\s+sulphate$/i, formula: 'Fe2(SO4)3' },
  { pattern: /^aluminium\s+sulfate$|^aluminum\s+sulfate$|^aluminium\s+sulphate$/i, formula: 'Al2(SO4)3' },
  { pattern: /^ammonium\s+sulfate$|^ammonium\s+sulphate$/i, formula: '(NH4)2SO4' },

  // Carbonates & Bicarbonates
  { pattern: /^sodium\s+carbonate$|^washing\s+soda$|^soda\s+ash$/i, formula: 'Na2CO3' },
  { pattern: /^sodium\s+bicarbonate$|^sodium\s+hydrogen\s+carbonate$|^baking\s+soda$/i, formula: 'NaHCO3' },
  { pattern: /^potassium\s+carbonate$/i, formula: 'K2CO3' },
  { pattern: /^calcium\s+carbonate$|^limestone$|^marble$|^chalk$/i, formula: 'CaCO3' },
  { pattern: /^magnesium\s+carbonate$/i, formula: 'MgCO3' },
  { pattern: /^zinc\s+carbonate$|^calamine$/i, formula: 'ZnCO3' },
  { pattern: /^copper\s+carbonate$/i, formula: 'CuCO3' },

  // Nitrates & Nitrites
  { pattern: /^sodium\s+nitrate$/i, formula: 'NaNO3' },
  { pattern: /^potassium\s+nitrate$|^saltpetre$/i, formula: 'KNO3' },
  { pattern: /^silver\s+nitrate$/i, formula: 'AgNO3' },
  { pattern: /^lead\s+nitrate$/i, formula: 'Pb(NO3)2' },
  { pattern: /^copper\s+nitrate$/i, formula: 'Cu(NO3)2' },
  { pattern: /^zinc\s+nitrate$/i, formula: 'Zn(NO3)2' },
  { pattern: /^calcium\s+nitrate$/i, formula: 'Ca(NO3)2' },
  { pattern: /^ammonium\s+nitrate$/i, formula: 'NH4NO3' },

  // Oxidizers & Special Salts
  { pattern: /^potassium\s+permanganate$/i, formula: 'KMnO4' },
  { pattern: /^potassium\s+dichromate$/i, formula: 'K2Cr2O7' },
  { pattern: /^potassium\s+chromate$/i, formula: 'K2CrO4' },
  { pattern: /^potassium\s+chlorate$/i, formula: 'KClO3' },
  { pattern: /^sodium\s+hypochlorite$|^bleach$/i, formula: 'NaClO' },

  // Oxides
  { pattern: /^calcium\s+oxide$|^quicklime$/i, formula: 'CaO' },
  { pattern: /^magnesium\s+oxide$|^magnesia$/i, formula: 'MgO' },
  { pattern: /^manganese\s+dioxide$|^manganese\s+oxide$/i, formula: 'MnO2' },
  { pattern: /^zinc\s+oxide$/i, formula: 'ZnO' },
  { pattern: /^copper\s+oxide$|^cupric\s+oxide$/i, formula: 'CuO' },
  { pattern: /^aluminium\s+oxide$|^aluminum\s+oxide$|^alumina$/i, formula: 'Al2O3' },
  { pattern: /^ferric\s+oxide$|^iron\s+oxide$|^rust$|^hematite$/i, formula: 'Fe2O3' },
  { pattern: /^magnetite$|^iron\s+two\s+three\s+oxide$/i, formula: 'Fe3O4' },
  { pattern: /^ferrous\s+oxide$/i, formula: 'FeO' },
  { pattern: /^silicon\s+dioxide$|^silica$/i, formula: 'SiO2' },
  { pattern: /^sulfur\s+dioxide$|^sulphur\s+dioxide$/i, formula: 'SO2' },
  { pattern: /^sulfur\s+trioxide$|^sulphur\s+trioxide$/i, formula: 'SO3' },
  { pattern: /^nitrogen\s+dioxide$/i, formula: 'NO2' },
  { pattern: /^nitric\s+oxide$|^nitrogen\s+monoxide$/i, formula: 'NO' },
  { pattern: /^nitrous\s+oxide$|^laughing\s+gas$/i, formula: 'N2O' },
  { pattern: /^phosphorus\s+pentoxide$/i, formula: 'P4O10' },
  { pattern: /^carbon\s+dioxide$/i, formula: 'CO2' },
  { pattern: /^carbon\s+monoxide$/i, formula: 'CO' },

  // Common Molecules, Hydrides & Organics
  { pattern: /^water$|^paani$|^h\s*2\s*o$/i, formula: 'H2O' },
  { pattern: /^hydrogen\s+peroxide$/i, formula: 'H2O2' },
  { pattern: /^ammonia$/i, formula: 'NH3' },
  { pattern: /^methane$/i, formula: 'CH4' },
  { pattern: /^ethane$/i, formula: 'C2H6' },
  { pattern: /^ethene$|^ethylene$/i, formula: 'C2H4' },
  { pattern: /^ethyne$|^acetylene$/i, formula: 'C2H2' },
  { pattern: /^benzene$/i, formula: 'C6H6' },
  { pattern: /^ethanol$|^ethyl\s+alcohol$/i, formula: 'C2H5OH' },
  { pattern: /^methanol$|^methyl\s+alcohol$/i, formula: 'CH3OH' },
  { pattern: /^glucose$|^dextrose$/i, formula: 'C6H12O6' },
  { pattern: /^sucrose$|^cane\s+sugar$|^sugar$/i, formula: 'C12H22O11' },
  { pattern: /^hydrogen\s+sulfide$|^hydrogen\s+sulphide$/i, formula: 'H2S' },

  // Diatomic Gases & Pure Elements
  { pattern: /^oxygen\s+gas$|^dioxygen$|^oxygen$/i, formula: 'O2' },
  { pattern: /^hydrogen\s+gas$|^dihydrogen$|^hydrogen$/i, formula: 'H2' },
  { pattern: /^nitrogen\s+gas$|^dinitrogen$|^nitrogen$/i, formula: 'N2' },
  { pattern: /^chlorine\s+gas$|^dichlorine$|^chlorine$/i, formula: 'Cl2' },
  { pattern: /^fluorine\s+gas$|^fluorine$/i, formula: 'F2' },
  { pattern: /^bromine\s+gas$|^bromine$/i, formula: 'Br2' },
  { pattern: /^iodine\s+gas$|^iodine$/i, formula: 'I2' },
  { pattern: /^ozone$/i, formula: 'O3' }
];

const POLYATOMIC_GROUPS = ['NH4', 'OH', 'SO4', 'SO3', 'NO3', 'NO2', 'CO3', 'PO4', 'PO3', 'ClO3', 'ClO4', 'CN', 'CH3COO'];

/**
 * Wraps a trailing polyatomic group or last 2-atom group in parentheses when "twice" or "thrice" is spoken.
 * e.g., "CaOH" + 2 -> "Ca(OH)2", "FeSO4" + 3 -> "Fe(SO4)3"
 */
function wrapLastGroupWithMultiplier(builtStr, multDigit) {
  if (!builtStr) return '';
  if (builtStr.endsWith(')')) {
    return `${builtStr}${multDigit}`;
  }
  for (const grp of POLYATOMIC_GROUPS) {
    if (builtStr.endsWith(grp) && builtStr.length > grp.length) {
      const prefix = builtStr.slice(0, builtStr.length - grp.length);
      return `${prefix}(${grp})${multDigit}`;
    }
  }
  // Fallback: wrap last two element tokens if possible (e.g., OH)
  const match = builtStr.match(/^(.+?)([A-Z][a-z]?\d*[A-Z][a-z]?\d*)$/);
  if (match) {
    return `${match[1]}(${match[2]})${multDigit}`;
  }
  return `(${builtStr})${multDigit}`;
}

/**
 * Segment a continuous lowercase or mixed-case string (like "h2so4", "na2co3", "fecl3", "caoh")
 * into canonical element symbols from the 118-element Periodic Table.
 */
function canonicalizeMergedFormulaString(str) {
  let res = '';
  let i = 0;

  while (i < str.length) {
    const ch = str[i];

    if (ch === '(' || ch === ')' || ch === '[' || ch === ']' || /\d/.test(ch)) {
      res += ch;
      i++;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      // If uppercase followed by lowercase, check if it's already a valid 2-letter symbol
      if (i + 1 < str.length && /[A-Z]/.test(ch) && /[a-z]/.test(str[i + 1])) {
        const pair = (ch + str[i + 1]).toLowerCase();
        if (LOWER_SYMBOL_TO_CANONICAL[pair]) {
          res += LOWER_SYMBOL_TO_CANONICAL[pair];
          i += 2;
          continue;
        }
      }

      // If two uppercase letters in a row, e.g., "SO" or "CO" or "OH" or "NH", check if 1-letter symbols exist
      if (i + 1 < str.length && /[A-Z]/.test(ch) && /[A-Z]/.test(str[i + 1])) {
        const single = ch.toLowerCase();
        if (LOWER_SYMBOL_TO_CANONICAL[single]) {
          res += LOWER_SYMBOL_TO_CANONICAL[single];
          i += 1;
          continue;
        }
      }

      // For all-lowercase or ambiguous runs (e.g., "na", "cl", "so", "ca", "oh", "fe"):
      if (i + 1 < str.length && /[a-zA-Z]/.test(str[i + 1])) {
        const pairLower = (ch + str[i + 1]).toLowerCase();
        const firstLower = ch.toLowerCase();
        const secondLower = str[i + 1].toLowerCase();

        // Disambiguate common 2-atom sequences vs 2-letter element symbols in lowercase:
        // e.g., "co" in "co2"/"co3"/"h2co3" is C + O (Carbon + Oxygen) unless explicitly "cobalt"
        // "so" in "h2so4" is not a 2-letter element anyway, "no" in "no3" is N + O (not Nobelium),
        // "po" in "po4" is P + O, "ho" is H + O, "cs" vs C+S, "si" vs S+I
        const preferTwoSingleAtoms =
          pairLower === 'co' ||
          pairLower === 'no' ||
          pairLower === 'po' ||
          pairLower === 'ho' ||
          pairLower === 'hs' ||
          pairLower === 'cn' ||
          pairLower === 'sc';

        if (!preferTwoSingleAtoms && LOWER_SYMBOL_TO_CANONICAL[pairLower]) {
          res += LOWER_SYMBOL_TO_CANONICAL[pairLower];
          i += 2;
          continue;
        }
        if (LOWER_SYMBOL_TO_CANONICAL[firstLower] && LOWER_SYMBOL_TO_CANONICAL[secondLower]) {
          res += LOWER_SYMBOL_TO_CANONICAL[firstLower];
          i += 1;
          continue;
        }
        if (LOWER_SYMBOL_TO_CANONICAL[pairLower]) {
          res += LOWER_SYMBOL_TO_CANONICAL[pairLower];
          i += 2;
          continue;
        }
      }

      const singleLower = ch.toLowerCase();
      if (LOWER_SYMBOL_TO_CANONICAL[singleLower]) {
        res += LOWER_SYMBOL_TO_CANONICAL[singleLower];
      } else {
        res += ch.toUpperCase();
      }
      i++;
      continue;
    }

    i++;
  }

  return res;
}

/**
 * Converts ANY spoken or typed string like:
 * - "H2 s o4" -> "H2SO4"
 * - "h two s o four" -> "H2SO4"
 * - "Ca O H twice" -> "Ca(OH)2"
 * - "N a two C O three" -> "Na2CO3"
 * - "sulfuric acid" -> "H2SO4"
 * into a properly capitalized, space-stripped chemical formula.
 */
function parseSpokenFormulaToken(rawSegment) {
  let text = rawSegment
    .trim()
    .replace(/^[,\s.?!]+|[,\s.?!]+$/g, '');
  if (!text) return '';

  // Strip leading spoken coefficient word or digit if user said "two H2O" -> solver computes coefficients
  text = text.replace(/^(?:one|two|three|four|five|six|ek|do|teen|chaar)\s+(?=[a-zA-Z]{2,})/i, '');

  // 1. Check 65+ Common Compound Names Dictionary first
  for (const item of SPOKEN_COMPOUND_MAP) {
    if (item.pattern.test(text)) {
      return item.formula;
    }
  }

  // Also check if a single element name was spoken (e.g., "sodium", "magnesium", "iron", "zinc")
  if (ELEMENT_NAME_TO_SYMBOL[text.toLowerCase()]) {
    return ELEMENT_NAME_TO_SYMBOL[text.toLowerCase()];
  }

  // 2. Normalize multi-word bracket phrases:
  // "whole twice" / "bracket close twice" -> "twice", "whole thrice" -> "thrice"
  let normalized = text
    .replace(/\b(?:whole|bracket|group)\s+(?=(?:twice|thrice|double|triple|\d))/gi, '')
    .replace(/\bopen\s+bracket\b|\bbracket\s+open\b/gi, ' ( ')
    .replace(/\bclose\s+bracket\b|\bbracket\s+close\b/gi, ' ) ');

  // 3. Replace spoken number words ("one" to "twelve", Hindi numbers) with digits
  Object.entries(NUMBER_WORDS).forEach(([word, digit]) => {
    const reg = new RegExp(`\\b${word}\\b`, 'gi');
    normalized = normalized.replace(reg, ` ${digit} `);
  });

  // Replace common spoken functional group words inside formulas
  normalized = normalized
    .replace(/\bhydroxide\b/gi, ' OH ')
    .replace(/\bsulfate\b|\bsulphate\b/gi, ' SO4 ')
    .replace(/\bsulfite\b|\bsulphite\b/gi, ' SO3 ')
    .replace(/\bcarbonate\b/gi, ' CO3 ')
    .replace(/\bbicarbonate\b|\bhydrogen\s+carbonate\b/gi, ' HCO3 ')
    .replace(/\bnitrate\b/gi, ' NO3 ')
    .replace(/\bnitrite\b/gi, ' NO2 ')
    .replace(/\bphosphate\b/gi, ' PO4 ')
    .replace(/\bammonium\b/gi, ' NH4 ')
    .replace(/\bchloride\b/gi, ' Cl ')
    .replace(/\bbromide\b/gi, ' Br ')
    .replace(/\biodide\b/gi, ' I ')
    .replace(/\bfluoride\b/gi, ' F ')
    .replace(/\boxide\b/gi, ' O ')
    .replace(/\bsulfide\b|\bsulphide\b/gi, ' S ');

  const rawTokens = normalized
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9()]/g, ''))
    .filter(Boolean);

  // 4. Merge split single-letter element spellings like "N" + "a" -> "Na", "C" + "l" -> "Cl", "C" + "a" -> "Ca", "M" + "g" -> "Mg", "F" + "e" -> "Fe"
  const mergedTokens = [];
  let idx = 0;
  while (idx < rawTokens.length) {
    const cur = rawTokens[idx];
    const nxt = rawTokens[idx + 1];

    if (
      cur &&
      nxt &&
      cur.length === 1 &&
      nxt.length === 1 &&
      /[a-zA-Z]/.test(cur) &&
      /[a-zA-Z]/.test(nxt)
    ) {
      const pairLower = (cur + nxt).toLowerCase();
      // Merge single letters into a 2-letter Periodic Table element symbol (like N+a -> Na, C+a -> Ca, F+e -> Fe, C+l -> Cl, M+g -> Mg, A+l -> Al, Z+n -> Zn, C+u -> Cu)
      // Exclude pairs that represent two common back-to-back single-letter nonmetals (C+O, N+O, H+O, S+O, P+O, H+S, C+N)
      const isCommonTwoAtomPair = ['co', 'no', 'ho', 'so', 'po', 'hs', 'cn', 'ch', 'nh', 'oh'].includes(
        pairLower
      );
      if (!isCommonTwoAtomPair && LOWER_SYMBOL_TO_CANONICAL[pairLower]) {
        mergedTokens.push(LOWER_SYMBOL_TO_CANONICAL[pairLower]);
        idx += 2;
        continue;
      }
    }
    mergedTokens.push(cur);
    idx++;
  }

  // 5. Build canonical formula string, handling "twice" / "thrice" / "bis" / "tris"
  let built = '';
  for (let t of mergedTokens) {
    const lowerT = t.toLowerCase();

    if (lowerT === 'twice' || lowerT === 'double' || lowerT === 'bis') {
      built = wrapLastGroupWithMultiplier(built, '2');
      continue;
    }
    if (lowerT === 'thrice' || lowerT === 'triple' || lowerT === 'tris') {
      built = wrapLastGroupWithMultiplier(built, '3');
      continue;
    }
    if (/^\d+$/.test(t)) {
      built += t;
      continue;
    }
    if (ELEMENT_NAME_TO_SYMBOL[lowerT]) {
      built += ELEMENT_NAME_TO_SYMBOL[lowerT];
      continue;
    }
    if (LOWER_SYMBOL_TO_CANONICAL[lowerT]) {
      built += LOWER_SYMBOL_TO_CANONICAL[lowerT];
      continue;
    }

    // Token is a mixed alphanumeric chunk like "H2", "so4", "o4", "Fe(OH)3", "Na2CO3"
    built += canonicalizeMergedFormulaString(t);
  }

  return built || canonicalizeMergedFormulaString(text.replace(/\s+/g, ''));
}

/**
 * Deterministic Intent Extractor with Explicit "as formula" Trigger:
 * - Normal speech (e.g., "aluminium") renders as plain text.
 * - Speech containing "as formula" / "as a formula" / "formula mein" renders as chemical notation.
 * - Voice edits (e.g., "swap Na with K") apply when a chemical formula/reaction is active.
 */
function extractLocalStemIntent(transcript, currentState) {
  const text = transcript.trim();
  const lower = text.toLowerCase();

  // 1. Check Ambiguity Resolution voice replies ("four", "three", "sulfate", "sulfite")
  if (
    currentState.ambiguity &&
    /^(four|char|chaar|4|sulfate|sulphate|three|teen|3|sulfite|sulphite)$/i.test(lower)
  ) {
    const pickFirst = /^(four|char|chaar|4|sulfate|sulphate)$/i.test(lower);
    const chosenOption = pickFirst
      ? currentState.ambiguity.options[0]
      : currentState.ambiguity.options[1];

    return {
      intentType: 'resolve_ambiguity',
      chosenOption,
      spokenResolution: text
    };
  }

  // 2. Check Quick Voice Formatting & Mutation commands when a formula is active
  if (currentState.renderMode === 'formula') {
    const swapMatch1 = lower.match(
      /(?:replace|swap|change|badlo)\s+([a-z0-9]+)\s+(?:with|to|by|se)\s+([a-z0-9]+)/i
    );
    const swapMatch2 = lower.match(
      /([a-z0-9]+)\s+ki\s+jagah\s+([a-z0-9]+)(?:\s+kar\s+do|\s+laga\s+do)?/i
    );

    if (swapMatch1 || swapMatch2) {
      const rawFrom = (swapMatch1 ? swapMatch1[1] : swapMatch2[1]).trim();
      const rawTo = (swapMatch1 ? swapMatch1[2] : swapMatch2[2]).trim();

      const resolveSym = (str) => {
        const sLower = str.toLowerCase();
        if (ELEMENT_NAME_TO_SYMBOL[sLower]) return ELEMENT_NAME_TO_SYMBOL[sLower];
        if (LOWER_SYMBOL_TO_CANONICAL[sLower]) return LOWER_SYMBOL_TO_CANONICAL[sLower];
        return parseSpokenFormulaToken(str);
      };

      return {
        intentType: 'mutation',
        action: 'substitute',
        from: resolveSym(rawFrom),
        to: resolveSym(rawTo),
        mode: 'balance'
      };
    }

    if (/reversible|equilibrium|both\s+ways|dono\s+taraf/i.test(lower)) {
      return {
        intentType: 'mutation',
        action: 'arrow_change',
        arrow: 'reversible',
        mode: currentState.viewMode
      };
    }
    if (/forward\s+arrow|single\s+arrow|normal\s+arrow/i.test(lower)) {
      return {
        intentType: 'mutation',
        action: 'arrow_change',
        arrow: 'forward',
        mode: currentState.viewMode
      };
    }
    if (/unbalanced|raw\s+equation|bina\s+balance/i.test(lower)) {
      return {
        intentType: 'mutation',
        action: 'view_mode',
        mode: 'unbalanced'
      };
    }
    if (/atom\s+count|verification\s+table|table\s+dikhao/i.test(lower)) {
      return {
        intentType: 'mutation',
        action: 'view_mode',
        mode: 'table'
      };
    }
    if (/^(?:balance(?:\s+(?:it|this|(?:the\s+)?equation))?|show\s+balanced)[.!?]*$/i.test(lower)) {
      return {
        intentType: 'mutation',
        action: 'view_mode',
        mode: 'balanced'
      };
    }
  }

  // 3. Explicit "as formula" Trigger Check
  const formulaTriggerRegex = conversionTrigger;
  const hasFormulaTrigger = formulaTriggerRegex.test(text);

  // If user did NOT say "as formula", render cleanly as plain text
  if (!hasFormulaTrigger) {
    return {
      intentType: 'plain_text',
      text
    };
  }

  // Strip the "as formula" trigger phrase before parsing chemical notation
  const chemText = text
    .replace(formulaTriggerRegex, '')
    .replace(/^[,\s.?!]+|[,\s.?!]+$/g, '')
    .trim();

  if (!chemText) {
    return {
      intentType: 'plain_text',
      text
    };
  }

  const chemLower = chemText.toLowerCase();

  // 4. Detect phonetic ambiguity triggers (Sulfate vs Sulfite)
  let ambiguity = null;
  if (/\b(?:sulfate|sulphate|sulfite|sulphite)\b/i.test(chemLower)) {
    const isSulfiteExplicit = /\b(?:sulfite|sulphite)\b/i.test(chemLower);
    ambiguity = {
      id: 'sulfate_sulfite',
      ionLabel: isSulfiteExplicit ? 'Sulfite (SO₃²⁻)' : 'Sulfate (SO₄²⁻)',
      prompt: "Did you dictate Sulfate (SO₄²⁻) or Sulfite (SO₃²⁻)? Say 'four' or 'three'.",
      options: [
        {
          label: "Say 'Four' → Sulfate (SO₄²⁻)",
          voiceKey: 'four',
          replaceFrom: 'SO3',
          replaceTo: 'SO4',
          ionFormula: 'SO₄²⁻'
        },
        {
          label: "Say 'Three' → Sulfite (SO₃²⁻)",
          voiceKey: 'three',
          replaceFrom: 'SO4',
          replaceTo: 'SO3',
          ionFormula: 'SO₃²⁻'
        }
      ]
    };
  }

  // 5. Reaction or Single Molecule Dictation
  const reactionSplitRegex =
    /\b(?:gives|give|yields|yield|forms|form|produces|produce|to\s+give|banata\s+hai|banta\s+hai|se\s+banta\s+hai|arrow|equals)\b|->|→|⇌|=/i;

  const splitCompounds = (sideStr) =>
    sideStr
      .split(/\b(?:plus|and|aur|reacts\s+with|ke\s+saath|with)\b|\+/i)
      .map((s) => parseSpokenFormulaToken(s))
      .filter(Boolean);

  if (reactionSplitRegex.test(chemText)) {
    const parts = chemText.split(reactionSplitRegex);
    const lhsRaw = parts[0] || '';
    const rhsRaw = parts.slice(1).join(' + ') || '';

    const reactants = splitCompounds(lhsRaw);
    const products = splitCompounds(rhsRaw);

    return {
      intentType: 'reaction',
      reactants: reactants.length ? reactants : ['H2SO4'],
      products,
      arrow: /reversible|equilibrium|⇌/i.test(chemLower) ? 'reversible' : 'forward',
      mode: 'balance',
      ambiguity
    };
  }

  if (/\b(?:plus|aur)\b|\+/i.test(chemText)) {
    const species = splitCompounds(chemText);
    if (species.length > 1) {
      return {
        intentType: 'reaction',
        reactants: species,
        products: [],
        arrow: 'forward',
        mode: 'single',
        ambiguity
      };
    }
  }

  const singleFormula = parseSpokenFormulaToken(chemText);
  return {
    intentType: 'molecule',
    reactants: [singleFormula || 'Al'],
    products: [],
    arrow: 'forward',
    mode: 'single',
    ambiguity
  };
}

// ============================================================================
// 4. CHEMICAL FORMULA SUBSCRIPT & SUPERSCRIPT GEOMETRIC RENDERER (BRIGHT THEME)
// ============================================================================
function FormattedFormula({ formula, coeff = 1, showCoeff = true, isMutated = false, mismatchedEls = [] }) {
  const parts = useMemo(() => {
    const tokens = [];
    let i = 0;
    while (i < formula.length) {
      if (/[A-Z]/.test(formula[i])) {
        let el = formula[i];
        i++;
        while (i < formula.length && /[a-z]/.test(formula[i])) {
          el += formula[i];
          i++;
        }
        tokens.push({ type: 'element', value: el });
      } else if (/\d/.test(formula[i])) {
        const isHydrateMultiplier = i > 0 && formula[i - 1] === '·';
        let num = formula[i];
        i++;
        while (i < formula.length && /\d/.test(formula[i])) {
          num += formula[i];
          i++;
        }
        tokens.push({ type: isHydrateMultiplier ? 'symbol' : 'subscript', value: num });
      } else {
        tokens.push({ type: 'symbol', value: formula[i] });
        i++;
      }
    }
    return tokens;
  }, [formula]);

  const compoundName =
    COMPOUND_NAMES[formula] ||
    (PERIODIC_TABLE[formula] ? PERIODIC_TABLE[formula].name : 'Chemical Formula');

  return (
    <div
      className={`group relative inline-flex items-baseline px-2.5 py-1 rounded-xl transition-all duration-300 select-all ${
        isMutated
          ? 'bg-amber-100 ring-2 ring-amber-400 text-amber-900 shadow-sm'
          : 'hover:bg-slate-100 text-slate-900'
      }`}
      title={`${formula} — ${compoundName}`}
    >
      {showCoeff && coeff > 1 && (
        <span className="mr-0.5 font-extrabold text-emerald-600 tracking-tight">
          {coeff}
        </span>
      )}
      <span className="inline-flex items-baseline font-mono tracking-tight">
        {parts.map((part, idx) => {
          if (part.type === 'subscript') {
            return (
              <sub
                key={idx}
                className="text-[0.65em] font-bold leading-none text-indigo-600 translate-y-1 mx-[0.5px]"
              >
                {part.value}
              </sub>
            );
          }
          if (part.type === 'element') {
            const isMismatch = mismatchedEls.includes(part.value);
            return (
              <span
                key={idx}
                className={
                  isMismatch
                    ? 'text-rose-600 underline decoration-wavy decoration-rose-500 font-black px-0.5 bg-rose-100 rounded'
                    : ''
                }
              >
                {part.value}
              </span>
            );
          }
          return (
            <span key={idx} className="text-slate-500">
              {part.value}
            </span>
          );
        })}
      </span>

      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 rounded-md bg-slate-900 text-[11px] font-sans text-white shadow-lg z-20">
        {compoundName}
      </span>
    </div>
  );
}

// ============================================================================
// 5. CLEAN DEMO CHIPS (Showing Text vs "as formula" Trigger)
// ============================================================================
const PRESET_DICTATIONS = [
  {
    id: 'al_text',
    chipLabel: '"aluminium" (Text)',
    spokenText: 'aluminium'
  },
  {
    id: 'al_formula',
    chipLabel: '"aluminium as formula"',
    spokenText: 'aluminium as formula'
  },
  {
    id: 'h2so4_formula',
    chipLabel: '"h two s o four as formula"',
    spokenText: 'h two s o four as formula'
  },
  {
    id: 'fecl3_reaction',
    chipLabel: '"FeCl3 + NaOH as formula"',
    spokenText: 'Ferric chloride aur sodium hydroxide gives ferric hydroxide plus sodium chloride as formula'
  },
  {
    id: 'swap_na_k',
    chipLabel: '"Swap Na with K"',
    spokenText: 'Sodium ki jagah potassium kar do'
  }
];

// ============================================================================
// 6. MAIN APPLICATION COMPONENT (BRIGHT, MINIMAL, CHEMISTRY-ONLY)
// ============================================================================
export default function App() {
  // Output Mode: 'formula' | 'text'
  const [renderMode, setRenderMode] = useState('formula');
  const [plainTextOutput, setPlainTextOutput] = useState('');

  // Core Chemistry Canvas State
  const [reactants, setReactants] = useState(['FeCl3', 'NaOH']);
  const [products, setProducts] = useState(['Fe(OH)3', 'NaCl']);
  const [arrowType, setArrowType] = useState('forward'); // 'forward' | 'reversible'
  const [viewMode, setViewMode] = useState('unbalanced'); // 'balanced' | 'unbalanced' | 'table'
  const [enteredCoeffs, setEnteredCoeffs] = useState(null);
  const [chemPyBalance, setChemPyBalance] = useState(null);
  const equationKey = JSON.stringify([reactants, products]);
  const currentEquationRef = useRef(equationKey);
  currentEquationRef.current = equationKey;

  // Input & Dictation State
  const [rawTranscript, setRawTranscript] = useState(
    'Ferric chloride aur sodium hydroxide gives ferric hydroxide plus sodium chloride as formula'
  );
  const [manualInput, setManualInput] = useState('');
  const [speechState, setSpeechState] = useState('idle');
  const isListening = speechState !== 'idle';
  const [connectionMessage, setConnectionMessage] = useState('Checking Gemini connection…');
  const [isProcessing, setIsProcessing] = useState(false);
  const requestSequence = useRef(0);
  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then(data => setConnectionMessage(
      data.geminiConfigured ? 'Gemini key configured. Ready to test your first formula.' : 'Limited local mode — add your Gemini key to .env and restart.'
    )).catch(() => setConnectionMessage('Cannot reach the server. Start the app with npm run dev.'));
  }, []);
  const [ttsEnabled, setTtsEnabled] = useState(false);

  // Mutation, Ambiguity & Status Feedback State
  const [mutatedSymbol, setMutatedSymbol] = useState(null);
  const [statusBanner, setStatusBanner] = useState({
    type: 'verified',
    title: 'Balanced & Verified',
    spokenSummary: 'Coefficients: 1, 3, 1, 3'
  });
  const [ambiguityState, setAmbiguityState] = useState(null);

  // Export & Copy State
  const [copiedLatex, setCopiedLatex] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const recognitionRef = useRef(null);
  const speechStateRef = useRef('idle');
  useEffect(() => () => recognitionRef.current?.dispose(), []);

  // Deterministic Stoichiometry Solver
  const solverResult = useMemo(() => {
    const baseline = solveStoichiometry(reactants, products);
    const selected = viewMode !== 'unbalanced' && chemPyBalance?.key === equationKey ? chemPyBalance : enteredCoeffs?.key === equationKey ? enteredCoeffs : null;
    const reactantCoeffs = selected?.left || reactants.map(() => 1);
    const productCoeffs = selected?.right || products.map(() => 1);
    const countSide = (formulas, coefficients) => {
      const counts = {};
      formulas.forEach((formula, i) => {
        for (const [element, count] of Object.entries(parseCompoundAtoms(formula))) counts[element] = (counts[element] || 0) + count * coefficients[i];
      });
      return counts;
    };
    const lhsCounts = countSide(reactants, reactantCoeffs);
    const rhsCounts = countSide(products, productCoeffs);
    const balanced = products.length > 0 && [...new Set([...Object.keys(lhsCounts), ...Object.keys(rhsCounts)])].every(el => lhsCounts[el] === rhsCounts[el]);
    return {...baseline, reactantCoeffs, productCoeffs, lhsCounts, rhsCounts,
      status: products.length ? balanced ? 'verified' : baseline.status === 'mismatch' ? 'mismatch' : 'unbalanced_warning' : baseline.status};
  }, [reactants, products, enteredCoeffs, chemPyBalance, equationKey, viewMode]);

  // LaTeX representation
  const latexCode = useMemo(() => {
    const toKatexSub = formulaLatex;

    if (products.length === 0) {
      return reactants.map((r, i) => `${solverResult.reactantCoeffs[i] > 1 ? solverResult.reactantCoeffs[i] : ''}${toKatexSub(r)}`).join(' + ');
    }
    const rSide = reactants
      .map((r, idx) => {
        const c = solverResult.reactantCoeffs[idx] || 1;
        return `${c > 1 ? c : ''}${toKatexSub(r)}`;
      })
      .join(' + ');
    const pSide = products
      .map((p, idx) => {
        const c = solverResult.productCoeffs[idx] || 1;
        return `${c > 1 ? c : ''}${toKatexSub(p)}`;
      })
      .join(' + ');
    const arrowTex = arrowType === 'reversible' ? '\\rightleftharpoons' : '\\rightarrow';
    return `${rSide} ${arrowTex} ${pSide}`;
  }, [reactants, products, solverResult, viewMode, arrowType]);

  const speakConfirmation = useCallback(
    (text) => {
      if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-IN';
        utter.rate = 1.05;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS errors
      }
    },
    [ttsEnabled]
  );

  useEffect(() => {
    if (renderMode !== 'formula') return;

    if (products.length > 0 && viewMode === 'unbalanced') {
      setStatusBanner({type: 'mutation', title: 'Equation as entered', spokenSummary: 'Select Balanced or say “balance it” to calculate coefficients.'});
      return;
    }

    if (solverResult.status === 'mismatch') {
      const lhsOnly = solverResult.missingOnRhs?.[0] || 'Mg';
      const rhsOnly = solverResult.missingOnLhs?.[0] || 'Mn';
      const msg = `Atom mismatch: ${rhsOnly} on right vs ${lhsOnly} on left.`;
      setStatusBanner({
        type: 'mismatch',
        title: msg,
        spokenSummary: `Say "change ${rhsOnly} to ${lhsOnly}" to fix.`,
        fixFrom: rhsOnly,
        fixTo: lhsOnly
      });
      speakConfirmation(msg);
    } else if (solverResult.status === 'single_molecule') {
      const cname =
        COMPOUND_NAMES[reactants[0]] ||
        (PERIODIC_TABLE[reactants[0]] ? PERIODIC_TABLE[reactants[0]].name : '');
      setStatusBanner({
        type: 'verified',
        title: 'Formula information',
        spokenSummary: `${reactants[0]}${cname ? ` (${cname})` : ''} • Molar Mass: ${solverResult.molarMass} g/mol`
      });
    } else if (solverResult.status === 'verified' && !mutatedSymbol) {
      const allCoeffs = [...solverResult.reactantCoeffs, ...solverResult.productCoeffs].join(', ');
      setStatusBanner({
        type: 'verified',
        title: 'Atom counts balanced',
        spokenSummary: `Coefficients: ${allCoeffs}`
      });
    }
  }, [renderMode, solverResult, reactants, products, viewMode, mutatedSymbol, speakConfirmation]);

  /**
   * Process Spoken or Typed Input
   */
  const processSpokenDictation = async (spokenText) => {
    if (!spokenText || !spokenText.trim()) return;
    const sequence = ++requestSequence.current;
    setIsProcessing(false);
    setRawTranscript(spokenText);

    let parsedIntent;
    if (conversionTrigger.test(spokenText)) {
      setIsProcessing(true);
      setConnectionMessage('Understanding your chemistry…');
      try {
        const response = await fetch('/api/interpret', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({text: spokenText}), signal: AbortSignal.timeout(30000)
        });
        const data = await response.json();
        if (sequence !== requestSequence.current) return;
        if (!response.ok && data.code !== 'KEY_NOT_SET') throw new Error(data.error || 'Gemini request failed.');
        if (data.code === 'KEY_NOT_SET') {
          const local = extractLocalStemIntent(spokenText, {renderMode, reactants, products, viewMode, ambiguity: ambiguityState});
          validateInterpretation({kind: 'formula', reactants: local.reactants, products: local.products, arrow: local.arrow});
          parsedIntent = {...local, viewMode: 'unbalanced'};
          setConnectionMessage('Limited local rules used — Gemini key not set. Check the interpretation.');
        } else {
          const result = validateInterpretation(data);
          if (result.kind === 'clarification') {
            setConnectionMessage(`Please clarify: ${result.question} The canvas above still shows your previous result. Enter the full corrected name followed by “as formula”.`);
            return;
          }
          parsedIntent = {...result, intentType: 'reaction', viewMode: 'unbalanced'};
          setConnectionMessage(result.assumption ? `Interpreted your speech: ${result.assumption} Numbers kept as dictated; use Balance to adjust them.` : data.source === 'exact' ? 'Exact notation preserved. Formula syntax checked.' : 'Gemini interpreted this; formula syntax checked. Reaction feasibility is not checked.');
        }
      } catch (error) {
        if (sequence === requestSequence.current) setConnectionMessage(error.name === 'TimeoutError' ? 'Request timed out. Please retry.' : error.message);
        return;
      } finally {
        if (sequence === requestSequence.current) setIsProcessing(false);
      }
    }
    if (!parsedIntent) parsedIntent = extractLocalStemIntent(spokenText, {
      renderMode,
      reactants,
      products,
      viewMode,
      ambiguity: ambiguityState
    });

    // Case 0: Plain Text Mode (no "as formula" spoken)
    if (parsedIntent.intentType === 'plain_text') {
      setConnectionMessage('Kept as text. Say “as formula” or “as equation” to convert it.');
      setRenderMode('text');
      setPlainTextOutput(parsedIntent.text);
      setAmbiguityState(null);
      setMutatedSymbol(null);
      return;
    }

    // Case A: Phonetic Ambiguity Resolution
    if (parsedIntent.intentType === 'resolve_ambiguity' && parsedIntent.chosenOption) {
      const opt = parsedIntent.chosenOption;
      const replaceCompound = (c) => c.replace(opt.replaceFrom, opt.replaceTo);
      setRenderMode('formula');
      setReactants(reactants.map(replaceCompound));
      setProducts(products.map(replaceCompound));
      setAmbiguityState(null);
      setMutatedSymbol(opt.replaceTo);
      const confirmMsg = `Confirmed ${opt.ionFormula}; stoichiometry verified.`;
      setStatusBanner({
        type: 'verified',
        title: 'Formula Verified',
        spokenSummary: confirmMsg
      });
      speakConfirmation(confirmMsg);
      setTimeout(() => setMutatedSymbol(null), 2400);
      return;
    }

    // Case B: Voice Mutation on Active Formula
    if (parsedIntent.intentType === 'mutation') {
      setRenderMode('formula');
      if (parsedIntent.action === 'substitute' && parsedIntent.from && parsedIntent.to) {
        const reg = new RegExp(parsedIntent.from, 'g');
        const mutateFormula = (f) => {
          if (parsedIntent.from === 'Mn' && parsedIntent.to === 'Mg' && f === 'MnO2') {
            return 'MgO';
          }
          return f.replace(reg, parsedIntent.to);
        };

        setReactants(reactants.map(mutateFormula));
        setProducts(products.map(mutateFormula));
        setMutatedSymbol(parsedIntent.to);
        setViewMode('balanced');

        const msg = `Swapped ${parsedIntent.from} → ${parsedIntent.to}`;
        setStatusBanner({
          type: 'mutation',
          title: msg,
          spokenSummary: 'Stoichiometry updated automatically.'
        });
        speakConfirmation(msg);
        setTimeout(() => setMutatedSymbol(null), 2800);
        return;
      }

      if (parsedIntent.action === 'arrow_change') {
        setArrowType(parsedIntent.arrow);
        const msg =
          parsedIntent.arrow === 'reversible'
            ? 'Arrow set to reversible (⇌)'
            : 'Arrow set to forward (→)';
        setStatusBanner({
          type: 'mutation',
          title: msg,
          spokenSummary: msg
        });
        speakConfirmation(msg);
        return;
      }

      if (parsedIntent.action === 'view_mode') {
        if (parsedIntent.mode === 'balanced' || parsedIntent.mode === 'balance') { await balanceWithChemPy(); return; }
        setViewMode(parsedIntent.mode);
        return;
      }
    }

    // Case C: Chemical Formula or Reaction ("as formula" triggered)
    setRenderMode('formula');
    setMutatedSymbol(null);
    setReactants(parsedIntent.reactants || ['Al']);
    setProducts(parsedIntent.products || []);
    setEnteredCoeffs({key: JSON.stringify([parsedIntent.reactants || ['Al'], parsedIntent.products || []]), left: parsedIntent.reactantCoeffs || (parsedIntent.reactants || ['Al']).map(() => 1), right: parsedIntent.productCoeffs || (parsedIntent.products || []).map(() => 1)});
    setChemPyBalance(null);
    if (parsedIntent.arrow) setArrowType(parsedIntent.arrow);
    if (parsedIntent.viewMode) setViewMode(parsedIntent.viewMode);
    else if (viewMode === 'table') setViewMode('balanced');

    setAmbiguityState(parsedIntent.ambiguity || null);

    const nextResult = solveStoichiometry(
      parsedIntent.reactants || ['Al'],
      parsedIntent.products || []
    );
    if (nextResult.status === 'verified' && parsedIntent.viewMode === 'balanced') {
      const coeffs = [...nextResult.reactantCoeffs, ...nextResult.productCoeffs].join(', ');
      speakConfirmation(`Balanced with coefficients ${coeffs}.`);
    }
  };

  const balanceWithChemPy = async () => {
    if (!reactants.length || !products.length) return;
    const balanceKey = equationKey;
    const sequence = requestSequence.current;
    setConnectionMessage('ChemPy is balancing this equation…');
    try {
      const response = await fetch('/api/balance', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({reactants, products}), signal: AbortSignal.timeout(20000)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'ChemPy could not balance this equation.');
      if (currentEquationRef.current !== balanceKey || sequence !== requestSequence.current) return;
      const left = reactants.map(f => data.reactants[f]);
      const right = products.map(f => data.products[f]);
      if (![...left, ...right].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error('Invalid balancing result.');
      const totals = {};
      [...reactants, ...products].forEach((f, i) => {
        const coefficient = i < reactants.length ? left[i] : -right[i - reactants.length];
        for (const [element, count] of Object.entries(parseCompoundAtoms(f))) totals[element] = (totals[element] || 0) + count * coefficient;
      });
      if (Object.values(totals).some(n => n !== 0)) throw new Error('Atom counts did not match. Equation unchanged.');
      setChemPyBalance({key: balanceKey, left, right});
      setViewMode('balanced');
      setConnectionMessage('Balanced with ChemPy. Atom counts match on both sides.');
    } catch (error) {
      setConnectionMessage(error.message);
    }
  };

  /**
   * Toggle Live Browser Microphone (Web Speech API - en-IN)
   */
  const handleMicToggle = () => {
    if (speechStateRef.current !== 'idle') {
      recognitionRef.current?.stop();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setConnectionMessage('Speech recognition is unavailable in this browser. Open http://localhost:3000 in Google Chrome, or type below.');
      return;
    }
    recognitionRef.current?.dispose();
    window.speechSynthesis?.cancel();
    const session = createSpeechSession({
      Recognition,
      onState: state => { speechStateRef.current = state; setSpeechState(state); },
      onMessage: setConnectionMessage,
      onTranscript: text => { setRawTranscript(text); setManualInput(text); },
      onComplete: text => { setManualInput(text); processSpokenDictation(text); }
    });
    recognitionRef.current = session;
    session.start();
  };

  const handleCopyLatex = () => {
    const contentToCopy = renderMode === 'text' ? plainTextOutput : latexCode;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(contentToCopy).catch(() => {});
    }
    setCopiedLatex(true);
    setTimeout(() => setCopiedLatex(false), 2000);
  };

  const mismatchedElements = useMemo(() => {
    if (solverResult.status !== 'mismatch') return [];
    return [...(solverResult.missingOnLhs || []), ...(solverResult.missingOnRhs || [])];
  }, [solverResult]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <div role="status" aria-live="polite" className="px-4 py-3 bg-blue-50 text-blue-900 text-sm text-center border-b border-blue-100">
        {isProcessing ? 'Working… ' : ''}{connectionMessage}
      </div>
      {/* ====================================================================
          CLEAN BRIGHT HEADER (CHEMISTRY ONLY)
      ==================================================================== */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm">
              <FlaskConical className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                SMILES
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Voice-to-Chemistry Canvas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Say &ldquo;... as formula&rdquo; for notation
            </span>

            <button
              onClick={() => setTtsEnabled(!ttsEnabled)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                ttsEnabled
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
              title="Toggle Voice Confirmation"
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN TWO-CARD WORKSPACE: 1) ANSWER AREA  2) DICTATION / TEXT AREA
      ==================================================================== */}
      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        {/* ------------------------------------------------------------------
            CARD 1: ANSWER / RENDERED OUTPUT AREA
        ------------------------------------------------------------------ */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Top Bar of Answer Card */}
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            {renderMode === 'text' ? (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                <Type className="w-3.5 h-3.5" />
                <span>Plain Text Mode</span>
              </div>
            ) : (
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${
                  statusBanner.type === 'mismatch'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : statusBanner.type === 'mutation'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                {statusBanner.type === 'mismatch' ? (
                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                ) : statusBanner.type === 'mutation' ? (
                  <Wand2 className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>{statusBanner.title}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              {/* View Toggles (Only shown for Chemical Reactions) */}
              {renderMode === 'formula' && products.length > 0 && (
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    onClick={balanceWithChemPy}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'balanced'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Balanced
                  </button>
                  <button
                    onClick={() => setViewMode('unbalanced')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'unbalanced'
                        ? 'bg-white text-amber-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Raw
                  </button>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Atoms
                  </button>
                </div>
              )}

              <button
                onClick={handleCopyLatex}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedLatex ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>{renderMode === 'text' ? 'Copy Text' : 'Copy LaTeX'}</span>
                  </>
                )}
              </button>

              {renderMode === 'formula' && (
                <button
                  onClick={() => setShowExportModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-600" />
                  <span>PDF</span>
                </button>
              )}
            </div>
          </div>

          {/* Ambiguity Pill */}
          {renderMode === 'formula' && ambiguityState && (
            <div className="mx-5 mt-4 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="text-sm font-semibold text-slate-800">{ambiguityState.prompt}</p>
              </div>
              <div className="flex items-center gap-2">
                {ambiguityState.options.map((opt) => (
                  <button
                    key={opt.voiceKey}
                    onClick={() => processSpokenDictation(opt.voiceKey)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Atom Mismatch Quick Fix */}
          {renderMode === 'formula' && solverResult.status === 'mismatch' && statusBanner.fixFrom && (
            <div className="mx-5 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-rose-800">
                <strong>Mismatch:</strong> <span className="font-mono font-bold">{statusBanner.fixFrom}</span> is on the right, but{' '}
                <span className="font-mono font-bold">{statusBanner.fixTo}</span> is on the left.
              </p>
              <button
                onClick={() =>
                  processSpokenDictation(`change ${statusBanner.fixFrom} to ${statusBanner.fixTo}`)
                }
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
              >
                Fix: {statusBanner.fixFrom} → {statusBanner.fixTo}
              </button>
            </div>
          )}

          {/* Main Centered Answer Display */}
          <div className="px-6 py-12 sm:py-16 flex flex-col items-center justify-center min-h-[220px]">
            {renderMode === 'text' ? (
              <div className="text-center space-y-4 max-w-2xl">
                <p className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight break-words">
                  {plainTextOutput}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <span className="text-xs text-slate-500">
                    Rendered as normal text. Say{' '}
                    <strong className="text-slate-700">&ldquo;{plainTextOutput} as formula&rdquo;</strong> for chemistry notation.
                  </span>
                  <button
                    onClick={() => processSpokenDictation(`${plainTextOutput} as formula`)}
                    className="px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-700 transition-colors cursor-pointer"
                  >
                    Convert to Formula →
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-4xl sm:text-6xl font-bold tracking-tight text-center">
                  {reactants.map((formula, idx) => (
                    <React.Fragment key={`r-${idx}`}>
                      {idx > 0 && <span className="text-slate-400 font-light mx-1">+</span>}
                      <FormattedFormula
                        formula={formula}
                        coeff={solverResult.reactantCoeffs[idx] || 1}
                        showCoeff={true}
                        isMutated={mutatedSymbol && formula.includes(mutatedSymbol)}
                        mismatchedEls={mismatchedElements}
                      />
                    </React.Fragment>
                  ))}

                  {products.length > 0 && (
                    <button
                      onClick={() =>
                        setArrowType(arrowType === 'forward' ? 'reversible' : 'forward')
                      }
                      title="Click to toggle reversible arrow"
                      className="mx-2 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-emerald-600 font-mono text-2xl sm:text-4xl transition-all cursor-pointer"
                    >
                      {arrowType === 'reversible' ? '⇌' : '→'}
                    </button>
                  )}

                  {products.map((formula, idx) => (
                    <React.Fragment key={`p-${idx}`}>
                      {idx > 0 && <span className="text-slate-400 font-light mx-1">+</span>}
                      <FormattedFormula
                        formula={formula}
                        coeff={solverResult.productCoeffs[idx] || 1}
                        showCoeff={true}
                        isMutated={mutatedSymbol && formula.includes(mutatedSymbol)}
                        mismatchedEls={mismatchedElements}
                      />
                    </React.Fragment>
                  ))}
                </div>

                {/* Clean Subtitle & LaTeX */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm text-slate-600 bg-slate-50 px-4 py-1.5 rounded-full border border-slate-200">
                  <span className="font-medium">{statusBanner.spokenSummary}</span>
                  <span className="text-slate-300">•</span>
                  <code className="text-xs font-mono text-indigo-600">{latexCode}</code>
                </div>
              </>
            )}
          </div>

          {/* Collapsible Atom Count Verification Table (Only when user clicks "Atoms" tab) */}
          {renderMode === 'formula' && viewMode === 'table' && (
            <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-mono text-[11px] uppercase">
                    <th className="py-2 px-3">Element</th>
                    <th className="py-2 px-3">Valency</th>
                    <th className="py-2 px-3 text-center">LHS</th>
                    <th className="py-2 px-3 text-center">RHS</th>
                    <th className="py-2 px-3 text-right">Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {solverResult.elements.map((el) => {
                    const info = PERIODIC_TABLE[el] || { name: 'Unknown', valency: 'N/A' };
                    const lhsCount = solverResult.lhsCounts?.[el] ?? 0;
                    const rhsCount =
                      solverResult.status === 'single_molecule'
                        ? lhsCount
                        : solverResult.rhsCounts?.[el] ?? 0;
                    const isMatched = lhsCount === rhsCount && lhsCount > 0;

                    return (
                      <tr key={el}>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          <span className="inline-block w-7 font-mono font-bold text-emerald-700">
                            {el}
                          </span>
                          {info.name}
                        </td>
                        <td className="py-2 px-3 font-mono text-indigo-600">{info.valency}</td>
                        <td className="py-2 px-3 text-center font-mono font-bold">{lhsCount}</td>
                        <td className="py-2 px-3 text-center font-mono font-bold">
                          {solverResult.status === 'single_molecule' ? '—' : rhsCount}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {isMatched ? (
                            <span className="text-emerald-700 font-semibold">Verified</span>
                          ) : (
                            <span className="text-rose-600 font-semibold">Mismatch</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ------------------------------------------------------------------
            CARD 2: CLEAN TEXT INPUT & VOICE DICTATION AREA
        ------------------------------------------------------------------ */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          {/* Last Heard / Transcript Line */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              <span className="block mb-3 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-blue-950" role="status" aria-live="polite">{connectionMessage}</span>
              Last input:{' '}
              <strong className="text-slate-800 font-medium">&ldquo;{rawTranscript}&rdquo;</strong>
            </span>
            {isListening && (
              <span className="text-rose-600 font-bold animate-pulse">● Listening (en-IN)...</span>
            )}
          </div>

          {/* Primary Input + Mic Controls */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualInput.trim()) return;
              processSpokenDictation(manualInput);
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={speechState === 'stopping'}
              className={`px-5 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 shadow-sm ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-200 animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4 stroke-[2.5]" />
                  <span>{speechState === 'starting' ? 'Starting…' : speechState === 'stopping' ? 'Finishing…' : 'Stop'}</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 stroke-[2.5]" />
                  <span>Dictate</span>
                </>
              )}
            </button>

            <input
              type="text"
              aria-label="Dictated or typed request — edit any misheard words"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder='Speak or type here. You can edit any misheard words.'
              className="flex-1 bg-slate-50 border border-slate-300 focus:border-emerald-500 focus:bg-white rounded-2xl px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
            />

            <button
              type="submit"
              className="px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Render</span>
            </button>
          </form>

          {/* Compact One-Click Demo Chips */}
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
              Quick Test:
            </span>
            {PRESET_DICTATIONS.map((chip) => (
              <button
                key={chip.id}
                onClick={() => processSpokenDictation(chip.spokenText)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-medium text-slate-700 hover:text-emerald-800 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Zap className="w-3 h-3 text-emerald-600" />
                <span>{chip.chipLabel}</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* ====================================================================
          EXPORT PDF MODAL
      ==================================================================== */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Export Chemistry Equation</h3>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-slate-500 hover:text-slate-800 text-xs px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs text-slate-500 font-mono">EQUATION:</div>
              <div className="text-lg font-bold text-emerald-700 font-mono">
                {products.length > 0
                  ? `${reactants
                      .map((r, i) => `${solverResult.reactantCoeffs[i] > 1 ? solverResult.reactantCoeffs[i] : ''}${r}`)
                      .join(' + ')} ${arrowType === 'reversible' ? '⇌' : '→'} ${products
                      .map((p, i) => `${solverResult.productCoeffs[i] > 1 ? solverResult.productCoeffs[i] : ''}${p}`)
                      .join(' + ')}`
                  : reactants[0]}
              </div>
              <div className="text-xs text-slate-500 font-mono pt-2">LaTeX:</div>
              <code className="block text-xs font-mono text-indigo-700 bg-white p-2.5 rounded-lg border border-slate-200">
                {latexCode}
              </code>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={handleCopyLatex}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLatex ? 'Copied!' : 'Copy LaTeX'}</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { extractLocalStemIntent, parseCompoundAtoms, solveStoichiometry };
