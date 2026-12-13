// 动画挂在当前场景内。切页、撤回或重新绘制谜题时，它们和旧画面一起移除。
(() => {
  const at = (x,y) => 'left:' + x + 'px;top:' + y + 'px;';

  function butterfly() {
    const wing = svg('0 0 28 36', `
      <path d="M27 20C19 4 1 -3 2 9Q2 21 12 21C2 27 12 39 21 31Q26 27 27 20"
        fill="#ff9e52" stroke="#a44c46" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M22 20Q5 19 6 7Q16 10 22 20M21 23Q15 32 12 27Q11 23 21 23" fill="#fff3a9"/>
      <circle cx="7" cy="7" r="2.4" fill="#fffcee"/>`);
    return `<div class="lake-butterfly"><span><i>${wing}</i><i>${wing}</i></span></div>`;
  }

  function sunlight(map) {
    const pools = map
      ? [[86,359,103],[358,682,132],[756,553,110],[979,621,134],[451,402,86]]
      : [[86,601,143],[554,575,127],[580,354,90],[292,723,145]];
    return butterfly() + pools.map(([x,y,w],i) =>
      `<i class="lake-circle" style="${at(x,y)}width:${w}px;height:${Math.round(w*.22)}px;animation-delay:-${i*1.13}s"></i>`).join('');
  }

  function moonlight(playing) {
    // 答题时，萤火只留在两侧的湖面上。
    const lights = [[79,366],[139,289],[1136,407],[1068,547],[1160,655]];
    if (!playing) lights.push([217,617],[339,574],[781,589],[951,649],[615,362]);
    return lights.map(([x,y],i) =>
      `<i class="lake-firefly" style="${at(x,y)}--flight:${i%2 ? -38 : 29}px;animation-duration:${6+i%4}s;animation-delay:-${i*2.23}s"></i>`
    ).join('') + (playing ? '' : '<i class="lake-comet"></i>');
  }

  globalThis.sceneMotion = function(state) {
    if (reduce) return;
    const night = scene.querySelector('.night-scene');
    const host = night || scene.querySelector('.map-art');
    if (!host || state === 'festWin') return;
    const details = night ? moonlight(state === 'festPlay') : sunlight(state === 'map');
    host.insertAdjacentHTML('beforeend', '<div class="lake-air" aria-hidden="true">'+details+'</div>');
  };

  globalThis.dropMotion = function(k) {
    if (reduce) return;
    const leaf = $('pads')?.children[k];
    if (!leaf) return;
    leaf.style.setProperty('--lake-tilt', k%2 ? '-3deg' : '3deg');
    leaf.classList.add('lake-splash');
  };

  globalThis.lampMotion = function(from, to, beforeCounts) {
    if (reduce || !beforeCounts?.[from] || from === to) return;
    const board = scene.querySelector('.strings');
    const rows = board?.querySelectorAll('.string-line > svg');
    const source = rows?.[from], target = rows?.[to];
    const landing = target?.querySelector('g:last-child');
    if (!source || !landing?.animate) return;

    // 灯串以中点对齐。取走旧串最右侧的灯，落到新串最右侧。
    // 两个 SVG 的坐标矩阵已包含画面缩放和 viewBox 上下留白。
    const src = source.getScreenCTM(), dest = landing.getScreenCTM();
    const bounds = board.getBoundingClientRect(), unit = bounds.width / board.offsetWidth;
    if (!src || !dest || !unit) return;
    const offset = (beforeCounts[from] - 1) * 67 / 2;
    const x = (src.e + src.a * (357 + offset) - bounds.left) / unit;
    const y = (src.f + src.d * (60 - 14*(offset/325)**2) - bounds.top) / unit;
    const dx = (dest.e - bounds.left) / unit - x, dy = (dest.f - bounds.top) / unit - y;
    const r = 58 * dest.a / unit;
    const light = document.createElement('div');
    light.className = 'lake-flying-lamp';
    light.setAttribute('aria-hidden','true');
    light.style.cssText = at(x-r,y-r) + 'width:' + 2*r + 'px;height:' + 2*r + 'px';
    light.innerHTML = svg('-58 -58 116 116',lantern(0,0,1,true,beforeCounts[from] === 7 ? 3 : from));
    board.append(light);
    source.classList.add('lake-release');
    target.classList.add('lake-receive');

    const side = dx < -1 ? -1 : 1;
    const bend = side * Math.max(0, 52 - Math.abs(dx)*.35);
    const frames = Array.from({length: 17}, (_, i) => {
      const t = i/16, arc = 4*t*(1-t);
      const tx = dx*t + arc*bend, ty = dy*t - 59*arc;
      return {transform: `translate(${tx.toFixed(3)}px,${ty.toFixed(3)}px) rotate(${-side*arc*14}deg) scale(${1+arc*.16})`};
    });
    const flight = light.animate(frames, {
      duration: 340 + Math.min(175, Math.hypot(dx,dy)*.5), easing:'cubic-bezier(.3,.03,.5,1)'
    });
    landing.style.visibility = 'hidden';
    flight.onfinish = flight.oncancel = () => {
      light.remove();
      if (!landing.isConnected) return;
      landing.style.visibility = '';
      landing.classList.add('lake-hung');
      const frame = scene.getBoundingClientRect();
      burst((dest.e-frame.left)/unit, (dest.f-frame.top)/unit, 6, 46);
    };
  };
})();
