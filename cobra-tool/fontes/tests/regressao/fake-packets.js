// Hotel simulado para os testes: monta pacotes no mesmo formato que o Arcturus envia para o Nitro
// e responde aos pedidos do script (inventário, catálogo, compra, colocar/mover, :up, :floor, planta).
(function (g) {
  class Writer {
    constructor() { this.parts = []; }
    int(v) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v); this.parts.push(b); return this; }
    short(v) { const b = new Uint8Array(2); new DataView(b.buffer).setInt16(0, v); this.parts.push(b); return this; }
    bool(v) { this.parts.push(Uint8Array.of(v ? 1 : 0)); return this; }
    str(s) { const e = new TextEncoder().encode(s); this.short(e.length); this.parts.push(e); return this; }
    bytes() {
      const n = this.parts.reduce((a, p) => a + p.length, 0);
      const out = new Uint8Array(n);
      let o = 0;
      for (const p of this.parts) { out.set(p, o); o += p.length; }
      return out;
    }
  }

  function packet(header, fn) {
    const w = new Writer();
    if (fn) fn(w);
    const body = w.bytes();
    const out = new Uint8Array(6 + body.length);
    const dv = new DataView(out.buffer);
    dv.setInt32(0, body.length + 2);
    dv.setInt16(4, header);
    out.set(body, 6);
    return out;
  }

  const cat = (...arr) => {
    const n = arr.reduce((a, b) => a + b.length, 0);
    const o = new Uint8Array(n);
    let i = 0;
    for (const a of arr) { o.set(a, i); i += a.length; }
    return o;
  };

  function stuff(w, it) {
    if (it.map) {
      w.int(1).int(Object.keys(it.map).length);
      for (const [k, v] of Object.entries(it.map)) w.str(k).str(v);
    } else {
      w.int(it.ltd ? 256 : 0).str(it.state || '');
    }
    if (it.ltd) w.int(it.ltd[0]).int(it.ltd[1]);
  }

  // altura de empilhar de cada mobi (como o hotel manda no pacote)
  const HEIGHTS = { 20: 0.75, 13: 1.0, 31: 1.2, 55: 0.1, 44: 1 };

  function floorItem(w, it) {
    w.int(it.id).int(it.sprite).int(it.x).int(it.y).int(it.rot).str(it.zStr || String(it.z))
      .str(String(it.height ?? HEIGHTS[it.sprite] ?? 1)).int(1);
    stuff(w, it);
    w.int(-1).int(0).int(it.owner);
  }

  function wallItem(w, it) {
    w.str(String(it.id)).int(it.sprite).str(it.loc).str(it.state || '').int(-1).int(0).int(it.owner);
  }

  // quarto de exemplo
  const floor = [
    { id: 101, sprite: 13, x: 3, y: 4, z: 0, rot: 2, owner: 7, state: '0' },
    { id: 102, sprite: 13, x: 4, y: 4, z: 0, rot: 2, owner: 7, state: '0' },
    { id: 103, sprite: 20, x: 3, y: 5, z: 0, rot: 0, owner: 7, state: '' },
    { id: 104, sprite: 20, x: 3, y: 5, z: 0.75, zStr: '0,75', rot: 0, owner: 7, state: '' }, // empilhado, vírgula decimal
    { id: 105, sprite: 31, x: 6, y: 2, z: 1.5, rot: 4, owner: 7, state: '1' },
    { id: 106, sprite: 44, x: 8, y: 8, z: 0, rot: 6, owner: 9, ltd: [3, 100], state: '0' },    // LTD
    { id: 107, sprite: 55, x: 1, y: 1, z: 0, rot: 0, owner: 7, map: { state: '1', color: '#ff0000' } },
  ];
  const wall = [
    { id: 201, sprite: 4001, loc: ':w=0,3 l=12,30 r', owner: 7, state: '1001' },
    { id: 202, sprite: 4002, loc: ':w=2,0 l=5,40 l', owner: 7, state: '2' },
  ];
  const HEIGHTMAP = 'xxxxxxxxxx\rx000000000\rx000000000\rx000000000\rx000000000\rx000000000\rx000000000\rx000000000\rx000000000\r';

  const room = {
    ready: packet(2031, (w) => w.str('model_custom').int(123456)),
    paintFloor: packet(2454, (w) => w.str('floor').str('110')),
    paintWall: packet(2454, (w) => w.str('wallpaper').str('2203')),
    paintLandscape: packet(2454, (w) => w.str('landscape').str('1.1')),
    heightmap: packet(1301, (w) => w.bool(true).int(-1).str(HEIGHTMAP)),
    floorList: (header = 1778) => packet(header, (w) => {
      w.int(2).int(7).str('dono_do_quarto').int(9).str('amigo');
      w.int(floor.length);
      floor.forEach((it) => floorItem(w, it));
    }),
    wallList: (header = 1369) => packet(header, (w) => {
      w.int(1).int(7).str('dono_do_quarto');
      w.int(wall.length);
      wall.forEach((it) => wallItem(w, it));
    }),
    floorAdd: packet(1534, (w) => { floorItem(w, { id: 108, sprite: 13, x: 5, y: 4, z: 0, rot: 2, owner: 7, state: '0' }); w.str('dono_do_quarto'); }),
    floorUpdate: packet(3776, (w) => floorItem(w, { id: 101, sprite: 13, x: 3, y: 6, z: 0, rot: 4, owner: 7, state: '0' })),
    floorRemove: packet(2703, (w) => w.str('102').bool(false).int(7).int(0)),
    itemData: packet(2547, (w) => { w.str('105'); stuff(w, { state: '0' }); }),
    wallRemove: packet(3208, (w) => w.str('202').int(7)),
    noise: packet(4000, (w) => w.int(1).str('qualquer coisa').int(99).int(42).str('outro pacote qualquer, nada a ver')),
  };

  const furnidata = {
    roomitemtypes: { furnitype: [
      { id: 13, classname: 'chair_plasto', name: 'Cadeira de Plástico', xdim: 1, ydim: 1 },
      { id: 20, classname: 'table_plasto_square', name: 'Mesa Quadrada', xdim: 1, ydim: 1 },
      { id: 31, classname: 'lamp_basic', name: 'Luminária', xdim: 1, ydim: 1 },
      { id: 44, classname: 'rare_dragonlamp', name: 'Lâmpada Dragão', xdim: 1, ydim: 1 },
      { id: 55, classname: 'room_dimmer_x', name: 'Regulador de Luz', xdim: 1, ydim: 1, offerid: 55 },
    ] },
    wallitemtypes: { furnitype: [
      { id: 4001, classname: 'poster', name: 'Pôster' },
      { id: 4002, classname: 'window_basic', name: 'Janela' },
      { id: 3001, classname: 'wallpaper', name: 'Papel de parede' },
      { id: 3002, classname: 'floor', name: 'Piso' },
      { id: 3003, classname: 'landscape', name: 'Paisagem' },
    ] },
  };

  // ---------------- servidor falso
  function invItem(w, it) {
    w.int(it.id).str(it.type).int(it.id).int(it.sprite).int(it.category || 1);
    w.int(0).str(it.state || '');
    w.bool(true).bool(true).bool(true).bool(true);
    w.int(-1).bool(true).int(-1);
    if (it.type === 'S') w.str('').int(1);
  }

  const CATALOG = {
    10: [
      { offerId: 1, sprite: 13, type: 's', credits: 3, bundle: true },
      { offerId: 2, sprite: 20, type: 's', credits: 5, bundle: true },
      { offerId: 3, sprite: 31, type: 's', credits: 4, bundle: false },
    ],
    11: [],
    12: [
      { offerId: 4, sprite: 55, type: 's', credits: 10, bundle: false },
      { offerId: 5, sprite: 4001, type: 'i', extra: '1001', credits: 2, bundle: true },
      { offerId: 6, sprite: 4001, type: 'i', extra: '1002', credits: 2, bundle: true },
      { offerId: 7, sprite: 4002, type: 'i', credits: 3, bundle: true },
      { offerId: 8, sprite: 44, type: 's', credits: 50, limited: true },
      { offerId: 9, deal: true, credits: 7 },
      { offerId: 20, sprite: 3001, type: 'i', extra: '2203', credits: 3, bundle: false }, // papel de parede
      { offerId: 21, sprite: 3002, type: 'i', extra: '110', credits: 3, bundle: false },  // piso (paisagem 1.1 não é vendida)
    ],
  };

  function offer(w, o) {
    w.int(o.offerId).str('item_' + o.offerId).bool(false).int(o.credits || 0).int(0).int(-1).bool(true);
    if (o.deal) { w.int(2); for (const s of [13, 20]) w.str('s').int(s).str('').int(1).bool(false); }
    else { w.int(1).str(o.type).int(o.sprite).str(o.extra || '').int(1).bool(!!o.limited); if (o.limited) w.int(o.total || 100).int(o.stock || 0); }
    w.int(0).bool(!!o.bundle).bool(false).str('item.png');
  }
  const catalogPage = (pageId) => packet(804, (w) => {
    w.int(pageId).str('NORMAL').str('default_3x3');
    w.int(1).str('header.gif');
    w.int(1).str('texto');
    const offers = CATALOG[pageId] || [];
    w.int(offers.length);
    offers.forEach((o) => offer(w, o));
    w.int(-1).bool(false);
  });
  function node(w, n) {
    // como no Habblet: o índice lista as ofertas de cada página pelo offerid da furnidata (= o id do mobi)
    const ids = (CATALOG[n.id] || []).filter((o) => o.sprite && o.type === 's').map((o) => o.sprite);
    w.bool(true).int(1).int(n.id).str(n.name || 'p' + n.id).str(n.caption || 'Página ' + n.id).int(ids.length);
    ids.forEach((x) => w.int(x));
    w.int(n.children.length);
    n.children.forEach((c) => node(w, c));
  }
  // a árvore de páginas (os testes da compra rápida põem abas novas aqui)
  const TREE = { id: -1, children: [{ id: 10, children: [] }, { id: 11, children: [{ id: 12, children: [] }] }] };
  const catalogIndex = () => packet(1032, (w) => {
    node(w, TREE);
    w.bool(false).str('NORMAL');
  });

  class R {
    constructor(u8) { this.u8 = u8; this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); this.p = 0; }
    int() { const v = this.dv.getInt32(this.p); this.p += 4; return v; }
    str() { const n = this.dv.getUint16(this.p); this.p += 2; const s = new TextDecoder().decode(this.u8.subarray(this.p, this.p + n)); this.p += n; return s; }
  }

  function fakeServer(ws, opts = {}) {
    const st = {
      nextId: 5000,
      inventory: [{ id: 900, type: 'S', sprite: 13, state: '0' }, { id: 901, type: 'I', sprite: 4002, state: '0' }],
      roomItems: [],
      purchases: [],
      sent: [],
      packets: [],
      commands: [],
      floorCommands: [],
      floorMode: 'tile',   // :floor muda o quadrado onde você está ('room' = quarto inteiro)
      floorRel: false,
      avatar: null,
      heightmap: null,
      planSaves: [],
      roomId: 999,
      owner: true,
      door: null,
      paint: {},
      moves: [],
      walks: [],
      mute: false,
      selected: null,
      clicks: 0,
      floodNext: false,
      stickyMode: null,    // 'place': o próximo mobi colocado vai para a altura do último :up; 'click': o próximo clicado
      buildZ: null,
      upMode: 'off',       // Habblet: 'off' | 'on' | 'test' (":up" sozinho alterna)
      heights: { ...HEIGHTS },
      nonStackable: [],    // sprites que não aceitam mobi em cima
      dropInventory: 0,
      states: { 31: 4 },   // sprite → quantos estados ao usar (a luminária tem 4)
      uses: [],
      habbletState: false, // Habblet: ":state N" liga o estado dos próximos mobis colocados; ":state" sozinho desliga
      buildState: null,
      stateCommands: [],
      slowNext: 0,         // as próximas N colocações respondem atrasadas (lag do hotel)
      silentAt: [],        // quadrados onde o hotel não coloca e nem responde (ex.: a porta)
      slowMs: 0,
      throwOn: null,
    };
    const reply = (...pkts) => setTimeout(() => ws.dispatchEvent(new MessageEvent('message', { data: cat(...pkts).buffer })), opts.latency ?? 3);
    const h = (o) => st.heights[o.sprite] ?? 1;
    const up = (o, z) => {
      o.z = z;
      reply(packet(3776, (w) => floorItem(w, { id: o.id, sprite: o.sprite, x: o.x, y: o.y, z: o.z, rot: o.rot, owner: 1, state: o.state })));
    };
    // o quarto recarrega (como depois de salvar a planta): manda tudo de novo
    function reloadRoom(wallHeight) {
      const floorItems = st.roomItems.filter((o) => o.x != null);
      reply(packet(2031, (w) => w.str('model_custom').int(st.roomId)),
        packet(1301, (w) => w.bool(true).int(wallHeight).str(st.heightmap + '\r')),
        packet(1778, (w) => { w.int(1).int(1).str('eu').int(floorItems.length); floorItems.forEach((o) => floorItem(w, { ...o, owner: o.owner || 1 })); }),
        packet(1369, (w) => w.int(0).int(0)));
    }
    ws.readyState = 1;
    ws.onServer = (buf) => {
      const u8 = new Uint8Array(buf);
      const dv = new DataView(u8.buffer, u8.byteOffset);
      const header = dv.getInt16(4);
      const r = new R(u8.subarray(6, 4 + dv.getInt32(0)));
      st.sent.push(header);
      st.packets.push({ header, body: u8.slice(6, 4 + dv.getInt32(0)) });

      if (header === 4100) {          // cliente deste hotel avisa qual mobi foi clicado
        st.selected = r.int();
        st.clicks++;
        const o = st.roomItems.find((i) => i.id === st.selected && i.x != null);
        if (o && st.stickyMode === 'click' && st.buildZ != null) up(o, st.buildZ);
      } else if (header === 4200) {   // cliente deste hotel avisa qual quadrado foi clicado
        st.avatar = [r.int(), r.int()];
      } else if (header === 1314) {   // chat
        const text = r.str();
        const fl = /^:floor (-?\d+)$/.exec(text);
        if (fl) {                     // :floor N → nível do quadrado onde você está (ou do quarto inteiro)
          st.floorCommands.push(text);
          if (!st.heightmap) return;
          const rows = st.heightmap.split('\r').filter(Boolean).map((row) => row.split(''));
          const n = +fl[1];
          const set = (x, y) => {
            if (!rows[y] || !rows[y][x] || rows[y][x] === 'x') return;
            rows[y][x] = Math.max(0, st.floorRel ? parseInt(rows[y][x], 36) + n : n).toString(36);
          };
          if (st.floorMode === 'room') rows.forEach((row, y) => row.forEach((c, x) => set(x, y)));
          else if (st.avatar) set(st.avatar[0], st.avatar[1]);
          st.heightmap = rows.map((row) => row.join('')).join('\r');
          reloadRoom(-1);
          return;
        }
        // Habblet responde o :up por sussurro do próprio boneco
        const whisper = (msg) => reply(packet(2704, (w) => w.int(1).str(msg).int(0).int(2).int(0).int(msg.length)));
        const sm = /^:state(?: (\d{1,2}))?$/.exec(text);
        if (sm) {
          st.stateCommands.push(text);
          if (!st.habbletState) return; // hotel sem :state: nem responde
          st.buildState = sm[1] ?? null;
          whisper(sm[1] != null ? `O estado de construção foi alterado para: ${sm[1]}!` : 'O estado de construção personalizado foi desativado!');
          return;
        }
        if (text === ':up') {         // Habblet: ":up" sozinho desliga a altura (ou, se já estava desligada, liga o modo de teste)
          st.commands.push(text);
          st.buildZ = null;
          if (st.habbletUp) {
            st.upMode = st.upMode === 'off' ? 'test' : 'off';
            whisper(st.upMode === 'test'
              ? 'O modo de teste está ativado! Clique duas vezes em um mobi para obter o número da altura. Após isso, use :up %número%.'
              : 'A altura de construção personalizada foi desativada!');
          }
          return;
        }
        const m = /^:up (-?[\d.,]+)$/.exec(text);
        if (!m) return;
        st.commands.push(text);
        if (st.mute) return;
        if (st.floodNext) { st.floodNext = false; reply(packet(566, (w) => w.int(1))); return; }
        const value = parseFloat(m[1].replace(',', '.'));
        if (st.habbletUp && (value < -25 || value > 63)) { // fora do que o :up do Habblet aceita
          whisper('Escolha um número entre: 0 e 63!');
          return;
        }
        if (st.stickyMode) st.buildZ = value;
        if (st.habbletUp) {           // Habblet: só liga a altura dos próximos mobis colocados
          st.upMode = 'on';
          whisper(`A altura de foi alterada para: ${m[1]}! Use :up para desativar.`);
          return;
        }
        const o = st.roomItems.find((i) => i.id === st.selected && i.x != null);
        if (o) up(o, value);
      } else if (header === 3150) {   // inventário em 2 fragmentos, no mesmo frame
        if (st.dropInventory > 0) { st.dropInventory--; return; } // simula inventário lento
        const half = Math.ceil(st.inventory.length / 2);
        const frags = [st.inventory.slice(0, half), st.inventory.slice(half)];
        reply(...frags.map((items, i) => packet(994, (w) => { w.int(2).int(i).int(items.length); items.forEach((it) => invItem(w, it)); })));
      } else if (header === 1195) {
        reply(catalogIndex());
      } else if (header === 412) {
        reply(catalogPage(r.int()));
      } else if (header === 3492) {   // compra
        const pageId = r.int(), offerId = r.int(); r.str(); const amount = r.int();
        const o = (CATALOG[pageId] || []).find((x) => x.offerId === offerId);
        if (o && o.limited && o.stock != null) { // edição limitada com estoque: 1 por compra, até acabar
          if (o.stock <= 0) { reply(packet(377, () => {})); return; }
          o.stock--;
          st.inventory.push({ id: st.nextId++, type: 'S', sprite: o.sprite, state: '', category: 1 });
          st.purchases.push({ sprite: o.sprite, extra: '', amount: 1, offerId, pageId });
          reply(packet(869, (w) => w.int(offerId).str('item_' + offerId)));
          return;
        }
        if (!o || o.deal || o.limited) { reply(packet(1404, (w) => w.int(0))); return; }
        const category = { 3001: 2, 3002: 3, 3003: 4 }[o.sprite] || 1;
        for (let i = 0; i < amount; i++) st.inventory.push({ id: st.nextId++, type: o.type.toUpperCase(), sprite: o.sprite, state: o.extra || '', category });
        st.purchases.push({ sprite: o.sprite, extra: o.extra || '', amount, offerId, pageId });
        reply(packet(869, (w) => w.int(offerId).str('item_' + offerId)), packet(2103, (w) => w.int(0)));
      } else if (header === 711) {    // aplicar piso / papel de parede / paisagem
        const id = r.int();
        const idx = st.inventory.findIndex((i) => i.id === id);
        const key = idx >= 0 && { 3001: 'wallpaper', 3002: 'floor', 3003: 'landscape' }[st.inventory[idx].sprite];
        if (!key) return;
        const [it] = st.inventory.splice(idx, 1);
        st.paint[key] = it.state;
        reply(packet(2454, (w) => w.str(key).str(it.state)));
      } else if (header === 3559) {   // porta do quarto
        const d = st.door || { x: 1, y: 1, dir: 2 };
        reply(packet(1664, (w) => w.int(d.x).int(d.y).int(d.dir)));
      } else if (header === 875) {    // salvar planta (editor de planta)
        const save = { map: r.str(), door: [r.int(), r.int(), r.int()], wall: r.int(), floor: r.int(), wallHeight: r.int() };
        st.planSaves.push(save);
        if (st.owner === false) return;                       // não é o dono: o hotel ignora
        // como no Habblet: o nível do piso mudou num quadrado → os mobis dele sobem/descem junto
        const lvAt = (map, x, y) => { const c = ((map || '').split('\r')[y] || '')[x]; return c == null || c === 'x' ? null : parseInt(c, 36); };
        for (const o of st.roomItems) {
          if (o.x == null) continue;
          const a = lvAt(st.heightmap, o.x, o.y), b = lvAt(save.map, o.x, o.y);
          if (a != null && b != null && a !== b) o.z = Math.round((o.z + b - a) * 1000) / 1000;
        }
        st.heightmap = save.map;
        reloadRoom(save.wallHeight);
      } else if (header === 99) {     // usar mobi de chão: próximo estado (dá a volta)
        const id = r.int();
        const o = st.roomItems.find((i) => i.id === id && i.x != null);
        st.uses.push(id);
        if (!o) return;
        const n = st.states[o.sprite] || 0;
        if (!n) return; // não muda ao usar
        o.state = String(((parseInt(o.state, 10) || 0) + 1) % n);
        reply(packet(2547, (w) => { w.str(String(id)); stuff(w, { state: o.state }); }));
      } else if (header === 3320) {   // andar
        st.walks.push([r.int(), r.int()]);
        st.avatar = st.walks[st.walks.length - 1];
      } else if (header === 248) {    // mover / girar mobi de chão
        const id = r.int(), x = r.int(), y = r.int(), rot = r.int();
        const o = st.roomItems.find((i) => i.id === id && i.x != null);
        if (!o) return;
        st.moves.push({ id, x, y, rot });
        o.z = st.roomItems.filter((q) => q !== o && q.x === x && q.y === y).reduce((a, q) => Math.max(a, q.z + h(q)), 0);
        Object.assign(o, { x, y, rot });
        if (st.upMove === 'dois') reply(packet(3776, (w) => floorItem(w, { id: o.id, sprite: o.sprite, x, y, z: o.z, rot, owner: 1, state: o.state }))); // o hotel avisa antes com a altura normal
        if (st.upMove && st.stickyMode === 'place' && st.buildZ != null) o.z = st.buildZ; // o :up também vale ao mover
        Object.assign(o, { x, y, rot });
        reply(packet(3776, (w) => floorItem(w, { id: o.id, sprite: o.sprite, x, y, z: o.z, rot, owner: 1, state: o.state })));
      } else if (header === 168) {    // mover mobi de parede
        const id = r.int(), loc = r.str();
        const o = st.roomItems.find((i) => i.id === id && i.loc);
        if (!o) return;
        st.moves.push({ id, loc });
        o.loc = loc;
        reply(packet(2009, (w) => { wallItem(w, { id: o.id, sprite: o.sprite, loc, state: o.state, owner: 1 }); w.str('eu'); }));
      } else if (header === 1258) {   // colocar do inventário
        const parts = r.str().split(' ');
        const id = +parts[0];
        if (st.throwOn === id) { st.throwOn = null; throw new Error('falha simulada'); }
        const idx = st.inventory.findIndex((i) => i.id === id);
        const err = (msg = '${room.error.cant_set_item}') => reply(packet(1992, (w) => w.str('furni_placement_error').int(1).str('message').str(msg)));
        if (idx < 0) return err();
        const it = st.inventory[idx];
        if (it.type === 'S') {
          const x = +parts[1], y = +parts[2], rot = +parts[3];
          if ((opts.blocked || []).some(([bx, by]) => bx === x && by === y)) return err();
          if (st.silentAt.some(([bx, by]) => bx === x && by === y)) return; // nem responde
          if (it.sprite === 55 && st.roomItems.some((o) => o.sprite === 55)) return err('${room.error.max_dimmers}');
          const here = st.roomItems.filter((o) => o.x === x && o.y === y);
          const topItem = [...here].sort((a, b) => (b.z + h(b)) - (a.z + h(a)))[0];
          const sticky = st.stickyMode === 'place' && st.buildZ != null;
          if (topItem && st.nonStackable.includes(topItem.sprite) && !sticky) return err();
          const fc = st.heightmap ? ((st.heightmap.split('\r')[y] || '')[x]) : null; // nível do piso no quadrado
          const floorZ = fc && fc !== 'x' ? parseInt(fc, 36) : 0;
          let z = here.reduce((a, o) => Math.max(a, o.z + h(o)), floorZ);
          if (sticky) z = st.buildZ;
          st.inventory.splice(idx, 1);
          const state = st.buildState ?? it.state;
          st.roomItems.push({ id, sprite: it.sprite, x, y, z, rot, state });
          const added = [packet(1534, (w) => { floorItem(w, { id, sprite: it.sprite, x, y, z, rot, owner: 1, state }); w.str('eu'); }), packet(159, (w) => w.int(id))];
          if (st.slowNext > 0) { st.slowNext--; setTimeout(() => ws.dispatchEvent(new MessageEvent('message', { data: cat(...added).buffer })), st.slowMs); return; }
          reply(...added);
        } else {
          const loc = parts.slice(1).join(' ');
          st.inventory.splice(idx, 1);
          st.roomItems.push({ id, sprite: it.sprite, loc, state: it.state });
          reply(packet(2187, (w) => { wallItem(w, { id, sprite: it.sprite, loc, state: it.state, owner: 1 }); w.str('eu'); }), packet(159, (w) => w.int(id)));
        }
      }
    };
    return st;
  }

  const api = { packet, room, furnidata, Writer, fakeServer, floorItem, wallItem, cat, HEIGHTS, CATALOG, TREE };
  if (typeof module !== 'undefined') module.exports = api; else g.FakePackets = api;
})(typeof window !== 'undefined' ? window : globalThis);
