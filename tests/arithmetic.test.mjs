import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateExpression } from '../src/utils/arithmetic.js';

test('evaluates arithmetic with operator precedence', () => {
  assert.equal(evaluateExpression('2 + 3 * 4'), 14);
});

test('supports parentheses and unary signs', () => {
  assert.equal(evaluateExpression('-(2 + 3) * 4'), -20);
});

test('supports decimal and remainder operations', () => {
  assert.equal(evaluateExpression('7.5 % 2'), 1.5);
});

test('rejects arbitrary JavaScript and malformed expressions', () => {
  assert.throws(() => evaluateExpression('alert(1)'));
  assert.throws(() => evaluateExpression('2 +'));
});

test('rejects division by zero', () => {
  assert.throws(() => evaluateExpression('10 / 0'));
});