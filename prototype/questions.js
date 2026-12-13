const topics = [
  [],
  ['10以内加减法', '20以内加减法'],
  ['1～6表内乘除', '7～9表内乘除'],
  ['三位数加减法', '两位数乘一位数'],
  ['整数混合运算', '除数是两位数'],
  ['小数乘法', '小数除法'],
  ['分数乘法', '百分数求部分']
];

function makeQuestion(grade, topic) {
  const q = questQuestion(grade, topic, 0);
  q.text = q.text.replace(/ ＝ ？$/, '');
  return q;
}

function questQuestion(grade, topic, difficulty) {
  const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = items => items[int(0, items.length - 1)];
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = int(0, i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  // 小数全程用整数计算，只在显示时插入小数点。
  function decimal(n, places = 0) {
    if (!places) return String(n);
    const s = String(n).padStart(places + 1, '0');
    return (s.slice(0, -places) + '.' + s.slice(-places)).replace(/0+$/, '').replace(/\.$/, '');
  }
  function question(text, value, hint, offsets, places = 0, max = 99999, format = n => decimal(n, places)) {
    const answer = format(value);
    const options = [answer];
    for (const d of shuffle(offsets)) {
      const n = value + d;
      if (n < 0 || n > max) continue;
      const option = format(n);
      if (!options.includes(option)) options.push(option);
      if (options.length === 3) break;
    }
    if (!text.includes('□')) text += ' ＝ ？';
    return { text, answer, options: shuffle(options), hint };
  }

  const missing = difficulty === 1, challenge = difficulty === 2;
  const nearby = () => [-2, -1, 1, 2];
  function extra(expression, value, hint, max, limit, offsets, places = 0) {
    const minus = value >= max || (value > 1 && int(0, 1));
    const n = int(1, Math.min(limit, minus ? value - 1 : max - value));
    return question(expression + (minus ? ' − ' : ' + ') + decimal(n, places), value + (minus ? -n : n),
      hint, offsets, places, max);
  }

  if (grade === 1) {
    const max = topic ? 20 : 10, total = int(topic ? 11 : 2, max);
    const b = int(Math.max(1, total - 10), Math.min(10, total - 1)), a = total - b;
    const near = [-2, -1, 1, 2];
    if (missing) return int(0, 1)
      ? question('□ + ' + b + ' ＝ ' + total, a, '从总数里拿走看得见的那一部分。', near, 0, max)
      : question('□ − ' + b + ' ＝ ' + a, total, '把拿走的和剩下的重新合起来。', near, 0, max);
    if (challenge) return extra(a + ' + ' + b, total, '从左往右算，先把前两个数合起来。', max, 9, near);
    if (int(0, 1)) {
      const hint = topic && a < 10 ? '先凑成十，再加上剩下的。' : '从大的数开始，接着往后数。';
      return question(a + ' + ' + b, total, hint, near, 0, max);
    }
    return question(total + ' − ' + b, a, '画些小圆点，划掉要减去的，再数一数。', near, 0, max);
  }

  if (grade === 2) {
    const a = topic ? int(7, 9) : int(1, 6), b = int(1, a === 1 ? 6 : a);
    if (missing) return int(0, 1)
      ? question(a + ' × □ ＝ ' + a * b, b, '每组有' + a + '颗，想想一共有几组。', nearby(), 0, topic ? 9 : 6)
      : question('□ ÷ ' + a + ' ＝ ' + b, a * b, '把每堆的莲子数和堆数乘起来。', nearby(), 0, topic ? 81 : 36);
    if (challenge) return int(0, 1)
      ? extra(a + ' × ' + b, a * b, '先把每组一样多的莲子合起来，再算加减。', 100, 9, nearby())
      : extra(a * b + ' ÷ ' + a, b, '先把莲子平均分，再算加减。', 100, 9, nearby());
    if (int(0, 1)) {
      return question(a + ' × ' + b, a * b, '每片叶子有' + a + '颗莲子，数数' + b + '片有几颗。',
        [-a, a, -b, b, -1, 1, 2, -2], 0, topic ? 81 : 36);
    }
    return question(a * b + ' ÷ ' + a, b, '每' + a + '颗莲子放一堆，能放几堆？',
      [-2, -1, 1, 2], 0, topic ? 9 : 6);
  }

  if (grade === 3) {
    if (topic) {
      const a = int(11, 99), b = int(2, 9);
      if (missing) return question('□ × ' + b + ' ＝ ' + a * b, a, '用积除以已知的因数。', nearby(), 0, 99);
      if (challenge) return extra(a + ' × ' + b, a * b, '先算两位数乘一位数，再算加减。', 999, 99, [-10, 10, -1, 1]);
      return question(a + ' × ' + b, a * b, '把两位数拆成整十数和个位数，分别乘，再相加。',
        [-a, a, -b, b, -10, 10]);
    }
    const a = int(100, 899), b = int(100, 999 - a);
    const near = [-100, 100, -10, 10, -1, 1];
    if (missing) return question('□ + ' + b + ' ＝ ' + (a + b), a, '用和减去已知的加数。', near, 0, 999);
    if (challenge) return extra(a + ' + ' + b, a + b, '从左往右算，注意进位和退位。', 999, 300, near);
    if (int(0, 1)) return question(a + ' + ' + b, a + b, '数位对齐，从个位加起，满十进一。', near, 0, 999);
    return question((a + b) + ' − ' + b, a, '从个位减起，不够减就向前一位借一。', near, 0, 999);
  }

  if (grade === 4) {
    if (topic) {
      const b = int(11, 89), q = int(2, Math.min(36, Math.floor(999 / b)));
      if (missing) return question('□ ÷ ' + b + ' ＝ ' + q, b * q, '整除时，被除数是商与除数的积。', [-b, b, -10, 10, -1, 1]);
      if (challenge) return extra(b * q + ' ÷ ' + b, q, '先试商，再做加减法。', 100, 35, nearby());
      return question(b * q + ' ÷ ' + b, q, '把除数看成接近的整十数试商，再用乘法验算。', [-2, -1, 1, 2, 3]);
    }
    const a = int(12, 48), b = int(2, 9), c = int(2, 9);
    const near = [-b, b, -c, c, -10, 10, -1, 1];
    if (missing) return question('□ + ' + b + ' × ' + c + ' ＝ ' + (a + b * c), a, '先算乘法，再从和里减去这个积。', near);
    if (challenge) return question('(' + (a * c + b) + ' − ' + b + ') ÷ ' + c, a,
      '先算出括号里的差，再做除法。', near);
    switch (int(0, 3)) {
      case 0: return question(a + ' + ' + b + ' × ' + c, a + b * c, '先算乘法，再算加法。', near);
      case 1: return question((a + b * c) + ' − ' + b + ' × ' + c, a, '先算乘法，再算减法。', near);
      case 2: return question('(' + a + ' − ' + b + ') × ' + c, (a - b) * c, '先算括号里面的减法。', near);
      default: return question(a + ' + ' + b * c + ' ÷ ' + b, a + c, '先算除法，再算加法。', near);
    }
  }

  if (grade === 5) {
    const a = int(1, 7) * 10 + int(1, 9), b = int(0, 2) * 10 + int(1, 9);
    const x = decimal(a, 1), y = decimal(b, 1), product = decimal(a * b, 2);
    const near = [-10, 10, -2, 2, -1, 1];
    if (topic) {
      if (missing) return question('□ ÷ ' + y + ' ＝ ' + x, a * b, '用商乘除数，找出被除数。', near, 2);
      if (challenge) return extra(product + ' ÷ ' + y, a, '先算除法，再对齐小数点做加减。', 100, 25, near, 1);
      return question(product + ' ÷ ' + y, a, '两个数的小数点一起向右移一位，再做除法。', near, 1);
    }
    if (missing) return question('□ × ' + y + ' ＝ ' + product, a, '把候选的小数乘上已知因数，检查积。', near, 1);
    if (challenge) return extra(x + ' × ' + y, a * b, '先算乘法，再对齐小数点做加减。', 3000, 200, near, 2);
    return question(x + ' × ' + y, a * b,
      '先按整数乘，再看两个因数一共有几位小数。', [-a, a, -b, b, -10, 10, -100, 100], 2);
  }

  if (topic) {
    const base = int(1, 30) * 20, percent = int(1, 19) * 5;
    const step = base / 20;
    if (missing) return question('□ 的 ' + percent + '% ＝ ' + base * percent / 100, base,
      '把百分数化成小数，用部分量除以这个小数。', [-40, 40, -20, 20, -10, 10]);
    const part = int(1, base - 1);
    const whole = challenge ? '(' + part + ' + ' + (base - part) + ')' : base;
    return question(whole + ' 的 ' + percent + '%', base * percent / 100,
      challenge ? '先合计总数，再乘相应的百分数。' : '把百分数化成小数，再乘前面的数。',
      [-2 * step, -step, step, 2 * step, -1, 1], 0, base);
  }

  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function fraction(n, d) {
    const g = gcd(n, d);
    return d === g ? String(n / g) : (n / g) + '/' + (d / g);
  }
  const b = pick([2, 3, 4, 5, 6, 8, 9]), d = pick([2, 3, 4, 5, 6, 8, 9]);
  const a = int(1, b - 1), c = int(1, d - 1);
  if (missing) return question('□ × ' + fraction(c, d) + ' ＝ ' + fraction(a * c, b * d),
    3 * a, '把积乘上已知因数的倒数。', nearby(), 0, 3 * b - 1, n => fraction(n, 3 * b));
  const denominator = b * d * (challenge ? 2 : 1);
  return question(fraction(a, b) + ' × ' + fraction(c, d) + (challenge ? ' × 1/2' : ''), a * c,
    '先看看能不能约分，再把分子相乘、分母相乘。',
    [-a, a, -c, c, -2, -1, 1, 2], 0, denominator - 1, n => fraction(n, denominator));
}
