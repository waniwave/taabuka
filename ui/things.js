// 持ち物（札・常連客・置物・お品書き・お土産）の小さな札と説明。宿の画面で使う
import { h, tip, esc, sheet, toast } from './dom.js';
import { souvenirsOf } from '../engine/meta.js';
import { premium } from './premium.js';
import { grows, growShort, growLine, RAR_RANK, kataLines } from './labels.js';
import { GRADE_COLOR, catGlyph, catColor, kwLines, ORIGIN_MARK, ORIGIN_JA, RAR_VAR, RAR_SHORT, rarOfCard, rarStars, rarHead, fxText, rarNote, affixLines, attrText, comboLines } from './labels.js';
import { nameOf, sellValue } from '../engine/dive.js';

export function defOf(content, x) {
  return x.type === 'card' ? content.cards[x.id] : x.type === 'regular' ? content.regulars[x.id] : x.type === 'relic' ? content.relics[x.id]
    : x.type === 'item' ? content.items[x.id] : content.souvenirs[x.id];
}

/** 説明（押すと出る） */
export function thingTip(base, x) {
  const def = defOf(base.content, x);
  const isCard = x.type === 'card';
  const r = isCard ? rarOfCard(base.balance, x, def) : null;
  const lines = [`<b>${esc(nameOf(base, x))}</b>${isCard ? `　${rarHead(r)}` : def?.grade ? `　<span class="q">${esc(def.grade)}</span>` : ''}`];
  if (x.type === 'souvenir') {
    const where = ['honko', ...Object.keys(base.content.dungeons || {})].filter((dg) => souvenirsOf(base, dg).some((v) => v.id === x.id))
      .map((dg) => (dg === 'honko' ? '本坑' : base.content.dungeons[dg].name));
    if (where.length) lines.push(`<span class="q">出る所：${where.map(esc).join('・')}</span>`);
  }
  if (isCard) {
    const cats = [...(x.mod?.cat ?? def?.cat ?? []), ...(x.ins || []).map((i) => String(i).split(':')[1]).filter(Boolean)];
    lines.push(`<span class="q">${[...new Set(cats)].map(esc).join('・')}</span>`);
    lines.push(...kwLines(def, def?.text ? fxText(def.text, base.balance, r) : '効果なし').filter(Boolean));
    const note = rarNote({ balance: base.balance }, x, def);
    if (note) lines.push(`<span class="q">${esc(note)}</span>`);
    lines.push(...kataLines(base.content, x));
    lines.push(...comboLines(base.content, x.id));
    for (const a of affixLines(base.content, x.ins)) lines.push(`<span class="ins${a.mythic ? ' m' : ''}">◆${esc(a.name)}：${esc(a.text)}</span>`);
  } else lines.push(...(def?.kwList?.length ? kwLines(def) : [esc(def?.text ?? (def?.use ? `使い道：${def.use}` : ''))]).filter(Boolean));
  if (grows(def)) lines.push(growLine(def, x));
  const attrs = [...attrText(base.balance, x)].filter(Boolean);
  for (const a of attrs) lines.push(`<span class="attr">${esc(a)}</span>`);
  lines.push(`<span class="q">売値 ${sellValue(base, x)}${x.type === 'souvenir' ? `・重さ ${def?.weight ?? 1}` : ''}</span>`);
  if (def?.flavor) lines.push(`<span class="fl">${esc(def.flavor)}</span>`);
  return lines.join('<br>');
}

const strip = (t) => String(t ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** 効果の短い文（一覧にそのまま出す） */
export function thingFx(base, x) {
  const def = defOf(base.content, x);
  if (!def) return '';
  if (x.type === 'card') {
    const r = rarOfCard(base.balance, x, def);
    const kw = (def.kwList || []).map((k) => k.label).join('・');
    const body = def.text ? fxText(def.text, base.balance, r) : (kw ? '' : '効果なし');
    return [kw && `【${kw}】`, body].filter(Boolean).join(' ');
  }
  if (def.kwList?.length) return strip(kwLines(def)[0] ?? '');
  return def.text ?? (def.use ? `使い道：${def.use}` : '');
}

/** 格子に並べる四角い札（蔵など。説明は別の欄に出す）。opt: on（選んだ）・focus・count（×数）・price・onclick */
export function tileEl(base, x, opt = {}) {
  const def = defOf(base.content, x);
  const isCard = x.type === 'card';
  const r = isCard ? rarOfCard(base.balance, x, def) : null;
  const cats = isCard ? (x.mod?.cat ?? def?.cat ?? []) : [];
  const kids = [
    cats.length ? h('span.tcats', {}, cats.slice(0, 3).map((c) => h('i', { style: { background: catColor(c) } }, [catGlyph(c)]))) : h('span.ttype', { text: { regular: '客', relic: '置', item: '品', souvenir: '土' }[x.type] ?? '' }),
    h('b.tname', { text: nameOf(base, x) }),
    isCard ? h('span.tstar', { text: rarStars(r), style: { color: RAR_VAR[r] } }) : null,
    opt.count > 1 ? h('span.tcount', { text: `×${opt.count}` }) : null,
    grows(def) ? h('span.tgrow', { text: String(Math.round((x.grow || 0) * 100) / 100) }) : null,
    opt.price != null ? h('span.tprice', { text: String(opt.price) }) : null,
    def?.joke || base.content.sets?.[def?.set]?.joke ? h('span.tjoke', { text: '笑' }) : null,
  ];
  const el = h(`button.tile.t-${x.type}${opt.on ? '.took' : ''}${opt.focus ? '.focus' : ''}`, { type: 'button', style: { '--g': GRADE_COLOR[def?.grade] ?? 'var(--line)' }, onclick: opt.onclick }, kids);
  if (isCard) { el.classList.add(`r-${r}`); premium(el, r, x.ins, base.content); }
  if (x.kata?.length) { el.classList.add('haskata'); el.append(h('span.kataseal', { text: x.kata.length > 1 ? `型${x.kata.length}` : '型' })); }
  return el;
}

/** 小さな札 */
export function thingEl(base, x, opt = {}) {
  const def = defOf(base.content, x);
  const kids = [h('b', { text: nameOf(base, x) })];
  if (x.type === 'card') {
    const cats = [...new Set([...(x.mod?.cat ?? def?.cat ?? []), ...(x.ins || []).map((i) => String(i).split(':')[1]).filter(Boolean)])];
    kids.push(h('span.sub', {}, [...cats.map((c) => h('span.glyph', { style: { background: catColor(c) } }, [catGlyph(c)])),
      h('span.rr', { text: rarStars(rarOfCard(base.balance, x, def)), title: rarOfCard(base.balance, x, def) }),
      ...(x.ins?.length ? [h('span.ed', { text: ` ◆${x.ins.length}` })] : []),
      ...(x.kata?.length ? [h('span.kataseal.inline', { text: `型${x.kata.length}` })] : []),
      ...[x.enh, x.ed, x.seal].filter(Boolean).map((t) => h('span.ed', { text: ` ${t}` }))]));
  } else kids.push(h('span.sub', { text: { regular: '常連客', relic: '置物', item: 'お品書き', souvenir: `お土産・重さ${def?.weight ?? 1}` }[x.type] ?? '' }));
  if (grows(def)) kids[kids.length - 1].append(h('span.growb', { text: growShort(def, x) }));
  if (opt.fx !== false) { const t = thingFx(base, x); if (t) kids.push(h('span.fx', { text: t })); }
  if (opt.price != null) kids.push(h('span.pr', { text: opt.price }));
  if (ORIGIN_MARK[x.origin]) kids.push(h('span.mark', { text: ORIGIN_MARK[x.origin] }));
  const color = x.type === 'card' ? RAR_VAR[rarOfCard(base.balance, x, def)] : GRADE_COLOR[def?.grade] ?? 'var(--line)';
  const el = h(`div.thing${opt.on ? '.took' : ''}${x.type === 'card' ? `.r-${rarOfCard(base.balance, x, def)}` : ''}`, { style: { '--g': color }, dataset: { uid: x.uid } }, kids);
  if (x.type === 'card' && base.content.sets[def?.set]?.joke) { el.classList.add('joke'); el.append(h('span.jokemk', { text: 'おふざけ' })); }
  if (opt.action) {
    const b = h(`button.tact.${opt.action.cls ?? ''}`, { type: 'button', onclick: (e) => { e.stopPropagation(); opt.action.onclick(); } }, [opt.action.label]);
    el.classList.add('hasact');
    el.append(b);
  }
  if (x.type === 'card') premium(el, rarOfCard(base.balance, x, def), x.ins, base.content);
  if (opt.onclick) { el.classList.add('tap'); el.addEventListener('click', opt.onclick); }
  if (opt.tip !== false) tip(el, () => thingTip(base, x));
  return el;
}

/**
 * 持ち物から1つ選ぶ窓（一覧に効果も出る）。押すと選んで説明、「決める」で確定。閉じたら null
 * @param {HTMLElement} root @param {string} title @param {object[]} list @param {{note?: string, yes?: string, price?: (x) => string}} [o]
 */
export function pickThing(base, root, title, list, o = {}) {
  return new Promise((resolve) => {
    let cur = null; let done = false;
    const s = sheet(root, [], { onClose: () => { if (!done) resolve(null); } });
    const info = h('div.infobox', { html: '<span class="q">押すと詳しい説明がここに出ます</span>' });
    const draw = () => s.el.replaceChildren(
      h('h2', { text: title }),
      o.note ? h('p.q', { text: o.note }) : null,
      info,
      list.length ? h('div.things.half.list', {}, list.map((x) => thingEl(base, x, { on: cur === x.uid, price: o.price?.(x), onclick: () => { cur = x.uid; draw(); info.innerHTML = thingTip(base, x); } }))) : h('p.q', { text: '選べるものが無い' }),
      h('div.row', {}, [
        h('button.btn', { type: 'button', onclick: () => s.close() }, ['やめる']),
        h('button.btn.main', { type: 'button', disabled: !cur, onclick: () => { done = true; s.close(); resolve(cur); } }, [o.yes ?? '決める']),
      ]),
    );
    draw();
  });
}

/**
 * 札を格子で選ぶ（5列。並べ替え・カテゴリで絞り込み）。押すと下に説明、もう一度押すか「決める」で決定。
 * o: { note, yes, price(x), badge(x) → 角の小さな印, good(x) → 目立たせる（同じカテゴリなど）, goodLabel }
 */
export function pickCardGrid(base, root, title, list, o = {}) {
  return new Promise((resolve) => {
    let cur = null; let done = false;
    let sort = 'good'; let cat = null;
    const order = new Map(list.map((x, i) => [x.uid, i]));
    const catsOf = (x) => x.mod?.cat ?? defOf(base.content, x)?.cat ?? [];
    const allCats = [...new Set(list.flatMap(catsOf))];
    const rank = (x) => RAR_RANK[rarOfCard(base.balance, x, defOf(base.content, x))] ?? 0;
    const SORT = [['good', o.goodLabel ?? 'おすすめ'], ['new', '新しい順'], ['rar', 'レアリティ'], ['name', '名前'], ['cat', 'カテゴリ']];
    const s = sheet(root, [], { onClose: () => { if (!done) resolve(null); } });
    s.el.classList.add('pickgrid');
    const pick = (u) => { done = true; s.close(); resolve(u); };
    const draw = () => {
      let xs = list.filter((x) => !cat || catsOf(x).includes(cat));
      const by = {
        good: (a, b) => (o.good ? (o.good(b) ? 1 : 0) - (o.good(a) ? 1 : 0) : 0) || rank(b) - rank(a) || order.get(b.uid) - order.get(a.uid),
        new: (a, b) => order.get(b.uid) - order.get(a.uid),
        rar: (a, b) => rank(b) - rank(a) || nameOf(base, a).localeCompare(nameOf(base, b), 'ja'),
        name: (a, b) => nameOf(base, a).localeCompare(nameOf(base, b), 'ja'),
        cat: (a, b) => (catsOf(a)[0] ?? '').localeCompare(catsOf(b)[0] ?? '', 'ja') || rank(b) - rank(a),
      }[sort];
      xs = xs.slice().sort(by);
      const focus = list.find((x) => x.uid === cur);
      s.el.replaceChildren(
        h('h2', { text: title }),
        o.note ? h('p.q', { text: o.note }) : null,
        h('div.pgsort', {}, [
          h('div.seg', {}, SORT.map(([k, l]) => h(`button.chip${sort === k ? '.on' : ''}`, { type: 'button', onclick: () => { sort = k; draw(); } }, [l]))),
          h('div.seg.cats', {}, [
            h(`button.chip${!cat ? '.on' : ''}`, { type: 'button', onclick: () => { cat = null; draw(); } }, ['全部']),
            ...allCats.map((c) => h(`button.chip.catchip${cat === c ? '.on' : ''}`, { type: 'button', style: { '--cc': catColor(c) }, onclick: () => { cat = cat === c ? null : c; draw(); } }, [catGlyph(c)])),
          ]),
        ]),
        xs.length ? h('div.tgrid.pggrid', {}, xs.map((x) => {
          const el = tileEl(base, x, {
            focus: cur === x.uid, price: o.price?.(x),
            onclick: () => { if (cur === x.uid) { pick(x.uid); return; } cur = x.uid; draw(); },
          });
          if (o.good?.(x)) el.classList.add('good');
          const b = o.badge?.(x);
          if (b) el.append(h('span.pgbadge', { text: b }));
          return el;
        })) : h('p.q', { text: '選べる札が無い' }),
        h('div.detail.pgdetail', { html: focus ? thingTip(base, focus) : '<span class="q">押すと説明が出る。もう一度押すと決まる</span>' }),
        h('div.row', {}, [
          h('button.btn', { type: 'button', onclick: () => s.close() }, ['やめる']),
          h('button.btn.main', { type: 'button', disabled: !cur, onclick: () => pick(cur) }, [cur && o.price ? `${o.yes ?? '決める'}（${o.price(focus)}）` : (o.yes ?? '決める')]),
        ]),
      );
    };
    draw();
  });
}
