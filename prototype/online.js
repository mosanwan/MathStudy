// 只有显式进入的房间能收发数据。单机不建队列、不缓存、不补发。
const online = (() => {
  let adapter = null, room = null;
  const noop = () => {};
  const integer = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= min && n <= max;
  const validCode = code => typeof code === 'string' && /^\d{6}$/.test(code);
  async function attempt(action) {
    try { return await action(); } catch { return false; }
  }

  // 按字段重新构造消息，避免把存档、正确答案或其他附带信息交给适配器。
  function outgoing(name, data) {
    if (name === 'run:start') {
      const { grade, topic, difficulty } = data;
      if (integer(grade, 1, 6) && integer(topic, 0, 1) && integer(difficulty, 0, 2))
        return { grade, topic, difficulty };
    } else if (name === 'run:answer') {
      const { index, choice } = data;
      if (integer(index) && integer(choice, 0, 2)) return { index, choice };
    } else if (name === 'run:finish') {
      const { completed } = data;
      if (typeof completed === 'boolean') return { completed };
    }
  }

  function incoming(name, data) {
    const { index } = data;
    if (!integer(index)) return;
    if (name === 'room:question') {
      const { text, options } = data;
      if (typeof text !== 'string' || !/^[0-9 ./%+−×÷()□的＝？=-]{1,96}$/.test(text)) return;
      if (!Array.isArray(options) || options.length !== 3) return;
      const values = [options[0], options[1], options[2]];
      if (new Set(values).size === 3 && values.every(v =>
        typeof v === 'string' && /^\d{1,6}([./]\d{1,6})?$/.test(v)))
        return { index, text, options: values };
    } else if (name === 'room:result') {
      const { correct, score } = data;
      if (typeof correct === 'boolean' && integer(score)) return { index, correct, score };
    }
  }

  async function leaveRoom() {
    const previous = room;
    room = null;
    if (!previous) return false;
    for (const off of previous.subscriptions) off();
    if (!previous.link) return true;
    return (await attempt(() => previous.link.leaveRoom())) !== false;
  }

  async function enter(code) {
    if (!adapter || room) return null;
    const pending = room = { subscriptions: new Set() };
    const link = await attempt(() => code ? adapter.joinRoom(code) : adapter.openRoom());
    // 房间尚未建立时用户也能退出。迟到的连接不能接管下一局。
    if (pending !== room || !link || !validCode(link.code) || (code && link.code !== code)) {
      if (pending === room) room = null;
      if (link) void attempt(() => link.leaveRoom());
      return null;
    }
    pending.link = link;
    return link.code;
  }

  function on(name, listener) {
    if (!room?.link || !['room:question', 'room:result'].includes(name) ||
        typeof listener !== 'function') return noop;
    const current = room;
    let detach;
    const off = () => {
      if (current.subscriptions.delete(off) && detach) void attempt(detach);
    };
    current.subscriptions.add(off);
    try {
      detach = current.link.on(name, data => {
        if (room !== current || !current.subscriptions.has(off)) return;
        void attempt(() => {
          const message = incoming(name, data);
          if (message) return listener(message);
        });
      });
    } catch { off(); }
    return off;
  }

  async function send(name, data) {
    try {
      const current = room;
      if (!current?.link) return false;
      const message = outgoing(name, data);
      if (!message || current !== room) return false;
      return (await current.link.send(name, message)) !== false;
    } catch { return false; }
  }

  return Object.freeze({
    get offline() { return !room?.link; },
    use(next = null) { void leaveRoom(); adapter = next; },
    openRoom: () => enter(),
    joinRoom: code => validCode(code) ? enter(code) : Promise.resolve(null),
    leaveRoom, on, send,
    publish(name, data) { if (room?.link) void send(name, data); }
  });
})();
