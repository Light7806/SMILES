"""Small JSON-line bridge from SMILES' Node server to ChemPy.

Usage: the Node server starts this once and sends one JSON request per line.
"""
import json
import sys
from chempy import Substance, balance_stoichiometry
from chempy.util.periodic import symbols
from functools import lru_cache
import re


@lru_cache(maxsize=512)
def atoms(formula):
    counts = {}
    for part in formula.split('·'):
        multiplier, group = re.fullmatch(r'(\d*)(.+)', part).groups()
        composition = Substance.from_formula(group).composition
        for number, count in composition.items():
            symbol = symbols[number - 1]
            counts[symbol] = counts.get(symbol, 0) + count * int(multiplier or 1)
    return counts


def review(reactants, products):
    composition = {formula: atoms(formula) for formula in reactants + products}
    report = {'ok': True, 'composition': composition}
    if not products:
        return report
    left = {element for formula in reactants for element in composition[formula]}
    right = {element for formula in products for element in composition[formula]}
    missing, extra = sorted(left - right), sorted(right - left)
    if not missing and not extra:
        return report
    notes = []
    if missing:
        notes.append(', '.join(missing) + ' appears only on the left.')
    if extra:
        notes.append(', '.join(extra) + ' appears only on the right.')
    report['message'] = ' '.join(notes)
    # Narrow metal chloride + sodium hydroxide pattern. Suggest one product edit only.
    for chloride, hydroxide in [('AlCl3', 'Al(OH)3'), ('FeCl3', 'Fe(OH)3')]:
        other = 'Fe(OH)3' if chloride == 'AlCl3' else 'Al(OH)3'
        if sorted(reactants) == sorted([chloride, 'NaOH']) and sorted(products) == sorted([other, 'NaCl']):
            report['suggestion'] = {'index': products.index(other), 'from': other, 'to': hydroxide}
    return report


def main():
    for line in sys.stdin:
        try:
            request = json.loads(line)
            if request.get('operation') == 'review':
                print(json.dumps(review(request['reactants'], request['products'])), flush=True)
                continue
            reactants = set(request.get("reactants", []))
            products = set(request.get("products", []))
            if not reactants or not products or len(reactants) > 20 or len(products) > 20:
                raise ValueError("Provide reactants and products.")
            left, right = balance_stoichiometry(reactants, products, underdetermined=None)
            # ChemPy may return sympy Integer objects; convert them for JSON.
            left_json = {key: int(value) for key, value in left.items()}
            right_json = {key: int(value) for key, value in right.items()}
            if any(value <= 0 or value != int(value) for value in list(left.values()) + list(right.values())):
                raise ValueError("No unique positive integer balance found.")
            print(json.dumps({"ok": True, "reactants": left_json, "products": right_json}), flush=True)
        except Exception as error:
            print(json.dumps({"ok": False, "error": str(error)[:300]}), flush=True)


if __name__ == "__main__":
    main()
