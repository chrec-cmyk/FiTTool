'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../../barcode.js');
const barcode = globalThis.FitBarcode;

test('EAN-13, EAN-8, UPC-A and leading zero are accepted', () => {
  assert.equal(barcode.normalizeCode('4006381333931'), '4006381333931');
  assert.equal(barcode.normalizeCode('96385074'), '96385074');
  assert.equal(barcode.normalizeCode('036000291452'), '036000291452');
  assert.equal(barcode.sameCode('036000291452', '0036000291452'), true);
});
test('incorrect check digit, nonnumeric and unsupported lengths are rejected', () => {
  for (const input of ['4006381333932', '1234567890123', '1234567', 'foo', '0000000000']) {
    assert.throws(() => barcode.normalizeCode(input));
  }
});
test('Open Food Facts sample maps missing values to unknown rather than zero', () => {
  const product = barcode.parseProduct({
    status: 1,
    product: {
      code: '4006381333931', product_name: 'Beispielprodukt', brands: 'Test',
      nutrition_data_per: '100g',
      nutriments: {'energy-kcal_100g':250, proteins_100g:10,
        fat_100g:12, carbohydrates_100g:20, sugars_100g:0}
    }
  }, '4006381333931');
  assert.equal(product.unit, 'g');
  assert.equal(product.nutrients.kcal, 250);
  assert.equal(product.nutrients.protein, 10);
  assert.equal(product.nutrients.sugar, 0);
  assert.equal(product.nutrients.fiber, null);
  assert.equal(product.nutrients.kcal * 80 / 100, 200);
});
test('no product, wrong barcode and kJ conversion', () => {
  assert.equal(barcode.parseProduct({status:0}, '4006381333931'), null);
  assert.throws(() => barcode.parseProduct({status:1,product:{code:'96385074'}},'4006381333931'));
  const product=barcode.parseProduct({status:1,product:{code:'4006381333931',product_name:'Getränk',product_quantity_unit:'ml',nutriments:{'energy-kj_100g':418.4}}},'4006381333931');
  assert.equal(product.unit,'ml');
  assert.ok(Math.abs(product.nutrients.kcal-100)<1e-8);
});
