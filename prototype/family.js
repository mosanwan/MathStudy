// 使用设备本地日历，跨月、跨年和夏令时都按日期回退。
function familyWeek(now = new Date()) {
  const history = Array.isArray(progress.stats) ? progress.stats : [];
  return Array.from({length: 7}, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
    const day = localDay(date);
    const row = history.find(item => item?.day === day);
    const valid = row && [row.answered, row.correct, row.reviews].every(n => Number.isSafeInteger(n) && n >= 0)
      && row.correct <= row.answered && row.misses && typeof row.misses === 'object';
    return {day, label: (date.getMonth() + 1) + '/' + date.getDate(), row: valid ? row : null};
  });
}

function familyToday() {
  const week = familyWeek();
  if (!week[0].row) week[0].row = {day: week[0].day, answered: 0, correct: 0, reviews: 0, misses: {}};
  progress.stats = week.map(d => d.row).filter(Boolean);
  return week[0].row;
}

// 由判题和重练流程在更新进度后统一存档。只记录汇总数，不保存题面。
globalThis.recordAttempt = function(r, right) {
  if (r.wrong.length) return;
  const row = familyToday();
  row.answered++;
  if (right) row.correct++;
  else {
    const key = r.grade + '-' + r.topic;
    row.misses[key] = (row.misses[key] || 0) + 1;
  }
};
globalThis.recordReview = function() { familyToday().reviews++; };

function familySummary(week) {
  const sums = {answered: 0, correct: 0, reviews: 0};
  const misses = new Map();
  for (const {row} of week) {
    if (!row) continue;
    for (const key of Object.keys(sums)) sums[key] += row[key];
    for (const [key, count] of Object.entries(row.misses)) {
      if (!Number.isSafeInteger(count) || count < 1 || count > row.answered - row.correct) continue;
      misses.set(key, (misses.get(key) || 0) + count);
    }
  }
  // 以首次答错的题数排序。相同题数时优先显示最近练过的主题。
  let focus = null;
  for (const [key, count] of misses) {
    if (focus && count <= focus.count) continue;
    const [grade, topic] = key.split('-').map(Number);
    if (topics[grade]?.[topic]) focus = {grade, topic, count};
  }
  return {sums, focus};
}

function familyAdvice({sums, focus}) {
  if (!sums.answered) return '<strong>还没有副本答题记录</strong><p>玩过小猫钓鱼后，看看哪个主题值得再练一练。</p>';
  if (!focus) return '<strong>每题第一次就答对了</strong><p>请孩子选一道喜欢的题，讲一讲自己是怎么算的。</p>';
  const {grade, topic, count} = focus;
  const ideas = [
    [],
    ['用十颗豆子摆一摆。', '先找出能凑成十的两个数。'],
    ['用小物件摆出几组，再说口诀。', '先说乘法口诀，再列除法算式。'],
    ['把相同数位对齐，再检查进退位。', '把两位数拆成整十和个位来乘。'],
    ['先圈出第一步要算的部分。', '用商乘除数，看看能否还原被除数。'],
    ['先估一估积有多大。', '把除数变成整数时，被除数也一起变。'],
    ['画个长方形，涂出“几分之几”。', '先找一找，哪个数表示全部。']
  ];
  return '<strong>' + yearNames[grade] + ' · ' + topics[grade][topic] +
    '</strong><p>有 ' + count + ' 题首次答错。' + ideas[grade][topic] + '</p>';
}

function family() {
  if(typeof parentGate!=='undefined'&&!parentGate.go('family'))return;
  const week = familyWeek(), summary = familySummary(week);
  const cells = row => ['answered','correct','reviews'].map(k => '<td>' +
    (Number.isSafeInteger(row?.[k]) ? row[k] : '—') + '</td>').join('');
  const rows = week.map(({label, row}, i) => `<tr><th scope="row">${i ? label : '今天 ' + label}</th>${cells(row)}</tr>`).join('');
  const numbers = [1,2,3,4,5].map(n => `<button type="button" data-family-limit="${n}"
    aria-label="每天 ${n} 次" aria-pressed="${progress.limit === n}" aria-describedby="family-tip">${n}</button>`).join('');
  swap('family', goHome() + `<h1 class="board-title">家长页</h1>${typeof factLog!=='undefined'?button('facts','口诀记录','white fl-open'):''}
    <div class="family-book arrive">
      <section class="family-week">
        <h2 id="family-title">近 7 天 · 小猫钓鱼 <small>本机记录</small></h2>
        <table aria-labelledby="family-title">
          <thead><tr><th>日期</th><th>作答题数</th><th>首次答对</th><th>重练完成</th></tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr><th scope="row">合计</th>${cells(summary.sums)}</tr></tfoot>
        </table>
        <p>每题只记首次作答。错题重练按整套计次。<br>从本版开始统计，横线表示当天没有记录。</p>
      </section>
      <section class="family-right">
        <div class="family-pet"><h2>复习建议</h2><span>${companion()}${catName()} Lv.${petLevel()}</span></div>
        <div class="family-advice">${familyAdvice(summary)}</div>
        <h2 id="family-count">每日副本次数 <small></small></h2>
        <p>常用次数快捷调整，更多次数见家长设置。</p>
        <div class="family-limits" role="group" aria-labelledby="family-count">${numbers}</div>
        <progress max="1500" value="0" aria-hidden="true"></progress>
        <p id="family-tip" role="status">长按数字 1.5 秒修改，中途松开取消。</p>
      </section>
    </div>`);
  bindFamilyLimits(scene.querySelector('.family-right'));
}

function familyAction(action) {
  if (action !== 'family') return false;
  family();
  return true;
}

function bindFamilyLimits(box) {
  const buttons = box.querySelectorAll('[data-family-limit]');
  const hint = box.querySelector('#family-tip'), meter = box.querySelector('progress');
  let hold;
  function refresh() {
    const spent = progress.day === localDay() ? progress.spent : 0;
    box.querySelector('#family-count small').textContent = '已用 ' + spent + ' / ' + progress.limit + ' 次';
    for (const b of buttons) b.setAttribute('aria-pressed', String(+b.dataset.familyLimit === progress.limit));
  }
  function cancel() {
    if (!hold) return;
    cancelAnimationFrame(hold.frame);
    hold.button.classList.remove('holding');
    hold = null;
    meter.value = 0;
    hint.textContent = '未修改。长按数字 1.5 秒即可设置。';
    window.removeEventListener('blur', cancel);
    document.removeEventListener('visibilitychange', cancel);
  }
  function tick() {
    if (!hold) return;
    if (!box.isConnected || document.hidden || mode !== 'family' || (typeof parentGate!=='undefined'&&!parentGate.isParent())) return cancel();
    meter.value = performance.now() - hold.start;
    if (meter.value < 1500) {
      hold.frame = requestAnimationFrame(tick);
      return;
    }
    const n = Number(hold.button.dataset.familyLimit);
    cancel();
    if (![1,2,3,4,5].includes(n)) return;
    const before = progress.limit;
    progress.limit = n;
    if (save() === false) {
      progress.limit = before;
      refresh();
      hint.textContent = '未能保存，请检查本机存储。';
      return;
    }
    refresh();
    hint.textContent = '已设为每天 ' + n + ' 次。长按可再次修改。';
    sound.play('bloom');
  }
  function start(button, id) {
    if (hold) return;
    if (+button.dataset.familyLimit === progress.limit) {
      hint.textContent = '当前每天 ' + progress.limit + ' 次。长按其他数字修改。';
      return;
    }
    hold = {button, id, start: performance.now()};
    button.classList.add('holding');
    hint.textContent = '继续按住，进度条满后生效。';
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
    tick();
  }
  refresh();
  for (const b of buttons) {
    b.oncontextmenu = e => e.preventDefault();
    b.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || hold) return;
      b.setPointerCapture(e.pointerId);
      start(b, e.pointerId);
    };
    b.onpointermove = e => {
      if (hold?.id !== e.pointerId) return;
      const rect = b.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom) cancel();
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => {
      if (hold?.id === e.pointerId) cancel();
    };
    b.onkeydown = e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) start(b, e.key);
    };
    b.onkeyup = e => { if (hold?.id === e.key) cancel(); };
    b.onblur = () => { if (hold?.button === b) cancel(); };
  }
}
