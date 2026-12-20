const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../intake.js');
require('../foods.js');
const foods = globalThis.FitFoods;

test('meal text splits components without splitting decimal commas and uses original catalog basis', () => {
  const out = I.parseMealText('150 g Joghurt, 40,5 g Haferflocken und eine Banane', {foods});
  assert.equal(out.items.length, 3);
  assert.equal(out.items[0].grams, 150);
  assert.equal(out.items[0].nutrients.kcal, 91.5);
  assert.equal(out.items[1].grams, 40.5);
  assert.equal(out.items[1].nutrients.kcal, 153.495);
  assert.equal(out.items[1].nutritionBasis.quantity, 100);
  assert.equal(out.items[2].grams, 118);
  assert.equal(out.items[2].review.quantityEstimated, true);
  assert.ok(out.warnings.some(w => w.includes('Portionsgewicht')));
});

test('gram/ml mismatch is not converted; unknown foods retain missing nutrients', () => {
  const out = I.parseMealText('200 ml Milch; 90 g Zauberkuchen', {foods});
  assert.equal(out.items[0].grams, null);
  assert.equal(out.items[0].nutrients.kcal, null);
  assert.equal(out.items[1].grams, 90);
  assert.equal(out.items[1].nutrients.kcal, null);
  assert.equal(out.unmatched.length, 1);
  assert.ok(out.warnings.some(w => w.includes('Milliliter')));
});

test('known own label with ml basis can be scaled without a density guess', () => {
  const out = I.parseMealText('250 ml Mein Saft', {foods, ownItems: [{name:'Mein Saft', estimated:false, nutritionBasis:{quantity:100,unit:'ml',nutrients:{kcal:40,carbs:10}}, consumedQuantity:{quantity:200,unit:'ml'}, source:{name:'Etikett'}}]});
  assert.equal(out.items[0].nutrients.kcal, 100);
  assert.equal(out.items[0].grams, null);
  assert.deepEqual(out.items[0].consumedQuantity, {quantity:250,unit:'ml'});
  assert.equal(out.items[0].estimated, false);
});

test('multiple same-name own labels stay ambiguous instead of picking an arbitrary value', () => {
  const ownItems = [10, 20].map(kcal => ({name:'Mein Produkt',nutritionBasis:{quantity:100,unit:'g',nutrients:{kcal}}}));
  const out = I.parseMealText('80 g Mein Produkt',{ownItems});
  assert.equal(out.items[0].nutrients.kcal, null);
  assert.equal(out.items[0].review.matches.length, 2);
  assert.ok(out.warnings[0].includes('Mehrere'));
});

test('cooking state and unsuitable piece-to-portion mappings are not silently substituted', () => {
  const out = I.parseMealText('100 g Reis ungekocht; eine Avocado', {foods});
  assert.equal(out.items[0].nutrients.kcal, null);
  assert.equal(out.items[1].grams, null); // catalog is half an avocado, not one whole fruit
  assert.equal(out.items[1].nutrients.kcal, null);
});

test('label parses kcal, decimal comma and every standard nutrient; percent RI is ignored', () => {
  const text = 'Durchschnittliche Nährwerte pro 100 g\nEnergie 1046 kJ / 250 kcal\nFett 10 g 14%\ndavon gesättigte Fettsäuren 3,5 g\nKohlenhydrate 20 g\ndavon Zucker 5 g\nBallaststoffe 4 g\nEiweiß 10 g\nSalz 0,25 g\n*Referenzmenge eines Erwachsenen 8400 kJ / 2000 kcal';
  const out = I.parseLabelText(text);
  assert.equal(out.ambiguous, false);
  assert.deepEqual(out.basis, {quantity:100,unit:'g'});
  assert.deepEqual(out.nutrients, {kcal:250,protein:10,fat:10,carbs:20,fiber:4,sugar:5,saturatedFat:3.5,salt:0.25});
  assert.equal(out.recognizedCount, 8);
});

test('single-line label values, ml and known manufacturer portion are parsed', () => {
  const out = I.parseLabelText('pro 100 ml Energie 42 kcal Fett 0 g Kohlenhydrate 10 g Zucker 9,5 g Eiweiß 0,2 g Salz 5 mg');
  assert.equal(out.ambiguous, false);
  assert.equal(out.unit, 'ml');
  assert.equal(out.nutrients.protein, .2);
  assert.equal(out.nutrients.salt, .005);
  const portion = I.parseLabelText('je Portion (30 g)\nEnergie 120 kcal\nFett 4 g');
  assert.deepEqual(portion.basis, {quantity:30,unit:'g'});
});

test('unknown basis is explicit and absent values stay null, not zero', () => {
  const out = I.parseLabelText('Energie 200 kcal\nFett 0 g');
  assert.equal(out.basis, null);
  assert.equal(out.nutrients.kcal, 200);
  assert.equal(out.nutrients.fat, 0);
  assert.equal(out.nutrients.fiber, null);
  assert.ok(out.warnings.some(w => w.includes('Bezugsmenge')));
});

test('two labeled columns are rejected instead of choosing one', () => {
  const out = I.parseLabelText('pro 100 g | pro Portion (30 g)\nEnergie 1000 kJ / 239 kcal | 300 kJ / 72 kcal\nFett 10 g | 3 g\nEiweiß 8 g | 2,4 g');
  assert.equal(out.ambiguous, true);
  assert.equal(out.basis, null);
  assert.equal(out.recognizedCount, 0);
  assert.equal(out.nutrients.kcal, null);
});

test('two unlabeled values in a nutrient row also reject the table', () => {
  const out = I.parseLabelText('pro 100 g\nEnergie 250 kcal\nFett 10 g 3 g');
  assert.equal(out.ambiguous, true);
  assert.equal(out.nutrients.kcal, null);
  assert.equal(out.nutrients.fat, null);
});

test('less-than values remain unknown; kJ-only conversion is labeled', () => {
  const out = I.parseLabelText('pro 100 g\nEnergie 418,4 kJ\nSalz < 0,1 g');
  assert.equal(out.nutrients.kcal, 100);
  assert.equal(out.nutrients.salt, null);
  assert.ok(out.warnings.some(w => w.includes('umgerechnet')));
  assert.ok(out.warnings.some(w => w.includes('Grenzwert')));
});

test('explicit portions without a gram basis remain portions', () => {
  const out = I.parseLabelText('pro Portion\nEnergie 75 kcal\nEiweiß 2 g');
  assert.deepEqual(out.basis,{quantity:1,unit:'portion'});
  assert.equal(out.nutrients.protein, 2);
});

test('parser enforces input bounds and does not mutate supplied catalog', () => {
  const before = JSON.stringify(foods);
  I.parseMealText('0,2 kg Haferflocken',{foods});
  assert.equal(JSON.stringify(foods),before);
  assert.throws(() => I.parseMealText('x'.repeat(12001),{foods}), /zu lang/);
  assert.throws(() => I.parseLabelText('x'.repeat(30001)), /zu lang/);
});
