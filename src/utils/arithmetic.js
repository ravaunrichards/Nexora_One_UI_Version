export function evaluateExpression(source) {
  const tokens = source.match(/\\d+(?:\\.\\d+)?|[()+*/%\\-]/g) ?? [];
  if (tokens.join('') !== source.replace(/\\s+/g, '')) throw new Error('Invalid expression');
  let position = 0;
  const expression = () => {
    let value = term();
    while (tokens[position] === '+' || tokens[position] === '-') {
      const operator = tokens[position++];
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const factor = () => {
    const token = tokens[position++];
    if (token === '+') return factor();
    if (token === '-') return -factor();
    if (token === '(') {
      const value = expression();
      if (tokens[position++] !== ')') throw new Error('Missing closing parenthesis');
      return value;
    }
    const value = Number(token);
    if (!token || !Number.isFinite(value)) throw new Error('Invalid number');
    return value;
  };
  const term = () => {
    let value = factor();
    while (['*', '/', '%'].includes(tokens[position] ?? '')) {
      const operator = tokens[position++];
      const right = factor();
      if ((operator === '/' || operator === '%') && right === 0) throw new Error('Division by zero');
      value = operator === '*' ? value * right : operator === '/' ? value / right : value % right;
    }
    return value;
  };
  const result = expression();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error('Invalid result');
  return result;
}