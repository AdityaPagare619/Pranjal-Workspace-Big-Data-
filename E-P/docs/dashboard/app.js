/* E-P Engineering Console renderer. Reads window.EP_DATA (data.js) and builds every view.
   No framework and no network access: open docs/pipeline.html straight from disk. */
(function () {
  'use strict';
  var D = window.EP_DATA;
  var STATUS = { done: 'Done', now: 'In progress', next: 'Next', todo: 'Planned', open: 'Open', block: 'Invalid' };
  var KIND = { 'anonymised': 'k-an', 'fallback copy': 'k-fb', 'not provided': 'k-np', 'optional payload': 'k-op', 'structural': 'k-st', 'parent absent?': 'k-pa', 'unexplained': 'k-ux' };
  var KIND_COLOR = { 'k-an': '#7c3aed', 'k-fb': '#d97706', 'k-np': '#2563eb', 'k-op': '#0d9488', 'k-st': '#64748b', 'k-pa': '#dc2626', 'k-ux': '#1f2937' };
  var TABS = [['overview', 'Overview'], ['pipeline', 'Pipeline'], ['data', 'Data'], ['decisions', 'Decisions & findings'], ['evidence', 'Evidence & docs']];

  /* ---------- tiny DOM helper: text is always set as text, never as HTML ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'style') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, kid) {
    if (kid === null || kid === undefined || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { add(el, k); }); return; }
    el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function badge(s) { return h('span', { class: 'badge s-' + s }, STATUS[s] || s); }
  function section(title, lead, body) { return h('section', { class: 'section' }, h('h2', null, title), lead ? h('p', { class: 'lead' }, lead) : null, body); }
  function link(t, href) { return h('a', { href: href, target: '_blank', rel: 'noopener' }, t); }
  function bar(pct, label, cls) {
    return h('div', { class: 'bar light ' + (cls || '') }, h('i', { style: { width: Math.max(pct, 0.8) + '%' } }), h('span', null, label));
  }
  function table(head, rows) {
    return h('div', { class: 'tw' }, h('table', null,
      h('thead', null, h('tr', null, head.map(function (c) { return h('th', { class: c.num ? 'num' : null, scope: 'col' }, c.t); }))),
      h('tbody', null, rows)));
  }

  /* ---------- views ---------- */
  function overview() {
    var m = D.headline;
    var mission = h('div', { class: 'card mission' },
      h('h3', null, 'Positioning'), h('p', { style: { margin: '0' } }, D.positioning),
      h('div', { class: 'headline' }, h('strong', null, 'Headline metric · ' + m.name), h('code', null, m.formula), h('div', { class: 'meta' }, m.note)));
    var objs = h('div', { class: 'grid g4' }, D.objectives.map(function (o) {
      return h('div', { class: 'card' },
        h('div', { class: 'obj-top' }, h('span', { class: 'obj-id' }, o.id + ' · layers ' + o.layers), badge(o.status)),
        h('h3', null, o.title), h('p', { class: 'q' }, o.q), h('div', { class: 'meta' }, o.evidence));
    }));
    function lane(cls, tag, title, items) { return h('div', { class: 'lane ' + cls }, h('div', { class: 'tag' }, tag), h('h3', null, title), h('ol', null, items.map(function (x) { return h('li', null, x); }))); }
    var lanes = h('div', { class: 'grid g3' },
      lane('ep', 'E-P · ours', 'Conventional reference system', D.lanes.ep),
      lane('shared', 'Shared contract', 'One source · one task · one evaluation', D.lanes.shared),
      lane('ea', 'E-A · context only', 'Relational graph engine (Aditya)', D.lanes.ea));
    var est = table([{ t: 'Already established' }, { t: 'Number' }, { t: 'How E-P uses it' }, { t: 'Class' }],
      D.established.map(function (e) { return h('tr', null, h('td', null, e.claim), h('td', null, e.value), h('td', null, e.use), h('td', null, h('span', { class: 'cls' }, e.cls))); }));
    var next = D.steps.filter(function (s) { return s.status === 'next' || s.status === 'now'; });
    var nextList = h('div', { class: 'grid g2' }, next.map(function (s) {
      return h('div', { class: 'card' }, h('div', { class: 'obj-top' }, h('span', { class: 'obj-id' }, 'Step ' + s.id), badge(s.status)), h('h3', null, s.title), h('p', { class: 'q' }, s.q));
    }));
    return h('div', null,
      section('Mission', null, mission),
      section('What E-P must prove', 'Four objectives. We do not re-prove published results; we measure what is still open.', objs),
      section('One source, two systems, one evaluation', 'E-P builds only the left lane. The right lane is shown so every E-P choice keeps the comparison valid.', lanes),
      section('Already established, so not re-proved', 'Published or vendor results we build on.', est),
      section('Up next', null, nextList));
  }

  function pipeline() {
    var state = { layer: null, status: 'all' };
    var rail = h('ol', { class: 'rail', 'aria-label': 'Layers' });
    var listBox = h('div', { 'aria-live': 'polite' });
    var counter = h('span', { class: 'count' });
    function renderRail() {
      rail.replaceChildren();
      D.layers.forEach(function (l) {
        rail.appendChild(h('li', null, h('button', {
          type: 'button', 'aria-pressed': state.layer === l.n ? 'true' : 'false',
          onclick: function () { state.layer = state.layer === l.n ? null : l.n; renderRail(); renderSteps(); }
        }, h('span', { class: 'n' }, 'Layer ' + l.n), h('span', { class: 'nm' }, l.name), badge(l.status), h('span', { class: 'nt' }, l.note))));
      });
    }
    var segDefs = [['all', 'All'], ['done', 'Done'], ['next', 'Next'], ['todo', 'Planned']];
    var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Filter by status' });
    function renderSeg() {
      seg.replaceChildren();
      segDefs.forEach(function (d) {
        seg.appendChild(h('button', { type: 'button', 'aria-pressed': state.status === d[0] ? 'true' : 'false', onclick: function () { state.status = d[0]; renderSeg(); renderSteps(); } }, d[1]));
      });
    }
    function list(title, items, cls) { return items && items.length ? h('div', null, h('h4', null, title), h('ul', { class: cls || null }, items.map(function (x) { return h('li', null, x); }))) : null; }
    function renderSteps() {
      var steps = D.steps.filter(function (s) { return (!state.layer || s.layer === state.layer) && (state.status === 'all' || s.status === state.status); });
      counter.textContent = steps.length + ' of ' + D.steps.length + ' steps';
      listBox.replaceChildren();
      if (!steps.length) { listBox.appendChild(h('div', { class: 'empty', role: 'status' }, 'No steps match this filter. Choose another layer or status.')); return; }
      steps.forEach(function (s) {
        listBox.appendChild(h('article', { class: 'step' },
          h('div', { class: 'step-h' }, h('span', { class: 'step-id' }, s.id), h('h3', null, s.title), h('span', { class: 'meta' }, 'Layer ' + s.layer), badge(s.status)),
          h('p', { class: 'q' }, s.q),
          h('details', { open: s.status === 'next' || null },
            h('summary', null, 'Reasoning, reads, checks and outputs'),
            h('div', { class: 'body' },
              h('div', null, list('Why', s.why), list('Feeds', s.feeds)),
              h('div', null, list('Reads', s.reads), list('Never reads', s.never, 'never')),
              h('div', null, list('Checks', s.checks), list('Outputs', s.outputs)))),
          s.links && s.links.length ? h('div', { class: 'links' }, s.links.map(function (l) { return link(l.t, l.h); })) : null));
      });
    }
    renderRail(); renderSeg(); renderSteps();
    return h('div', null, section('Pipeline', 'Eight layers, one at a time. Click a layer to filter its steps; expand a step for its reasoning.',
      h('div', null, rail, h('div', { class: 'toolbar' }, seg, counter), listBox)));
  }

  function data() {
    var s = D.step11, t = D.step12, figs = D.figures;
    function kpiGrid(list) { return h('div', { class: 'grid g6' }, list.map(function (k) { return h('div', { class: 'kpi' }, h('div', { class: 'k' }, k.k), h('div', { class: 'v' }, k.v)); })); }
    var kpis = kpiGrid(s.kpis);
    var figState = 0, figBox = h('div');
    var figSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Choose a figure' });
    function renderFig() {
      var f = figs[figState];
      figSeg.replaceChildren();
      figs.forEach(function (g, i) { figSeg.appendChild(h('button', { type: 'button', 'aria-pressed': i === figState ? 'true' : 'false', onclick: function () { figState = i; renderFig(); } }, g.t)); });
      figBox.replaceChildren(h('div', { class: 'fig' },
        h('div', { class: 'fig-frame', style: { aspectRatio: f.w + ' / ' + f.h } }, h('object', { data: f.src, type: 'image/svg+xml', 'aria-label': f.t }, h('a', { href: f.src }, 'Open ' + f.t))),
        h('div', { class: 'fig-cap' }, h('span', null, f.cap), link('Open full size', f.src))));
    }
    renderFig();
    /* step 1.2: one row per seed; share = positives / users, computed here so no rounded value is stored */
    var maxPop = Math.max.apply(null, t.seeds.map(function (r) { return r[2]; }));
    var maxShare = Math.max.apply(null, t.seeds.filter(function (r) { return r[4] !== null; }).map(function (r) { return 100 * r[4] / r[2]; }));
    var seedTable = table([{ t: 'Seed' }, { t: 'Split' }, { t: 'Population (users)' }, { t: 'New at seed', num: true }, { t: 'Positives', num: true }, { t: 'Positive share' }],
      t.seeds.map(function (r) {
        var share = r[4] === null ? null : 100 * r[4] / r[2];
        return h('tr', null, h('td', null, h('code', null, r[0])), h('td', null, r[1]), h('td', null, bar(100 * r[2] / maxPop, fmt(r[2]))),
          h('td', { class: 'num' }, fmt(r[3])), h('td', { class: 'num' }, r[4] === null ? 'withheld' : fmt(r[4])),
          h('td', null, share === null ? 'withheld (rule D3)' : bar(100 * share / maxShare, share.toFixed(2) + '%')));
      }));
    var maxRows = Math.max.apply(null, s.tables.map(function (t) { return t.rows; }));
    var maxMb = Math.max.apply(null, s.tables.map(function (t) { return t.mb; }));
    var sort = { key: 'rows', dir: -1 }, invBox = h('div');
    function renderInv() {
      var rows = s.tables.slice().sort(function (a, b) { return (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir; });
      function sh(t, key) {
        var aria = sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none';
        return h('th', { scope: 'col', class: 'num', 'aria-sort': aria }, h('button', { type: 'button', onclick: function () { sort = { key: key, dir: sort.key === key ? -sort.dir : -1 }; renderInv(); } }, t));
      }
      invBox.replaceChildren(h('div', { class: 'tw' }, h('table', null,
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Table'), h('th', { scope: 'col' }, 'Grain: one row is…'), sh('Rows', 'rows'), sh('Cols', 'cols'), sh('Storage', 'mb'), h('th', { scope: 'col' }, 'Foreign keys'), h('th', { scope: 'col' }, 'Time column'))),
        h('tbody', null, rows.map(function (t) {
          return h('tr', null, h('td', null, h('code', null, t.name)), h('td', null, t.grain), h('td', null, bar(100 * t.rows / maxRows, fmt(t.rows))),
            h('td', { class: 'num' }, t.cols), h('td', null, bar(100 * t.mb / maxMb, t.mb.toFixed(1) + ' MB')), h('td', null, t.fks), h('td', null, h('code', null, t.time)));
        })))));
    }
    renderInv();
    var fk = table([{ t: 'Relationship (child FK → parent)' }, { t: 'Null FKs', num: true }, { t: 'Null share' }, { t: 'Participation' }],
      s.fks.map(function (f) {
        return h('tr', null, h('td', null, h('code', null, f.rel)), h('td', { class: 'num' }, fmt(f.nulls)), h('td', null, bar(f.pct, f.pct.toFixed(3) + '%')),
          h('td', null, f.nulls === 0 ? h('span', { class: 'badge s-done' }, 'mandatory') : h('span', { class: 'badge s-todo' }, 'optional')));
      }));
    var kind = 'all', nullBox = h('div');
    var kinds = ['all'].concat(Object.keys(KIND));
    var sel = h('select', { class: 'search', 'aria-label': 'Filter by kind of null', onchange: function (e) { kind = e.target.value; renderNull(); } },
      kinds.map(function (k) { return h('option', { value: k }, k === 'all' ? 'All kinds of null' : k); }));
    function renderNull() {
      var rows = s.nullable.filter(function (n) { return kind === 'all' || n[3] === kind; });
      nullBox.replaceChildren(table([{ t: 'Column' }, { t: 'Nulls', num: true }, { t: 'Null share' }, { t: 'Kind' }],
        rows.map(function (n) {
          var c = KIND[n[3]];
          return h('tr', null, h('td', null, h('code', null, n[0])), h('td', { class: 'num' }, fmt(n[1])), h('td', null, bar(n[2], n[2].toFixed(3) + '%', c)),
            h('td', null, h('span', { class: 'dot', style: { background: KIND_COLOR[c] } }), n[3]));
        })));
    }
    renderNull();
    /* step 1.3 (run 1.3a): staging, joins, fan-out, labels */
    var u = D.step13;
    var maxRaw = Math.max.apply(null, u.staging.map(function (r) { return r.raw; }));
    var stagingTable = table([{ t: 'Table' }, { t: 'Source rows' }, { t: 'Staged (≤ 2021-01-01)', num: true }, { t: 'After the cutoff', num: true }, { t: 'Share cut', num: true }],
      u.staging.map(function (r) { return h('tr', null, h('td', null, h('code', null, r.table)), h('td', null, bar(100 * r.raw / maxRaw, fmt(r.raw))), h('td', { class: 'num' }, fmt(r.kept)), h('td', { class: 'num' }, fmt(r.after)), h('td', { class: 'num' }, r.pct.toFixed(2) + '%')); }));
    var maxFan = Math.max.apply(null, u.fanout.map(function (r) { return r.max; }));
    var fanTable = table([{ t: 'Foreign key (child → parent)' }, { t: 'p50', num: true }, { t: 'p95', num: true }, { t: 'p99', num: true }, { t: 'Most children of one parent (log scale)' }],
      u.fanout.map(function (r) { return h('tr', null, h('td', null, h('code', null, r.fk)), h('td', { class: 'num' }, fmt(r.p50)), h('td', { class: 'num' }, fmt(r.p95)), h('td', { class: 'num' }, fmt(r.p99)), h('td', null, bar(100 * Math.log10(r.max) / Math.log10(maxFan), fmt(r.max)))); }));
    var cbpTable = table([{ t: 'Foreign key' }, { t: 'Children dated before their parent', num: true }, { t: 'Rate', num: true }, { t: 'Parents affected', num: true }, { t: 'Largest gap (days)', num: true }],
      u.before_parent.map(function (r) { return h('tr', null, h('td', null, h('code', null, r.fk)), h('td', { class: 'num' }, fmt(r.n)), h('td', { class: 'num' }, r.rate.toFixed(3) + '%'), h('td', { class: 'num' }, fmt(r.parents)), h('td', { class: 'num' }, r.days === 0 ? '0 (midnight artefact)' : fmt(r.days))); }));
    var labTable = table([{ t: 'Comparison' }, { t: 'Rows', num: true }, { t: 'Positives', num: true }, { t: 'Differing rows', num: true }, { t: 'Reading' }],
      u.labels.map(function (r) { return h('tr', null, h('td', null, r.what), h('td', { class: 'num' }, fmt(r.rows)), h('td', { class: 'num' }, r.positives === null ? 'not computed' : fmt(r.positives)), h('td', { class: 'num' }, fmt(r.diffs)), h('td', null, r.note)); }));
    return h('div', null,
      section('Step 1.3 at a glance', 'Run 1.3a · 199 of 199 HARD checks · every output file equals the hash in its manifest.', kpiGrid(u.kpis)),
      section('The cutoff: what staging keeps', 'The source runs to 2023-09-03. About a fifth of every table is dated after the test seed and is not staged.', stagingTable),
      section('Labels: do we understand the target?', 'The contract SQL, run verbatim, reproduces every shipped label at 91 days and fails at 730 days.', labTable),
      section('Events dated before their parent', 'The cause of relbench#402 is posts and edits dated before their author\'s account. The votes row is a midnight artefact (largest gap 0 days).', cbpTable),
      section('Fan-out: children per parent', 'Heavy tails: a handful of users own a large share of a table. Features aggregate each child table before joining.', fanTable),
      section('Step 1.2 at a glance', 'Run 1.2a · clean audit · test labels never read.', kpiGrid(t.kpis)),
      section('Population and prevalence per seed', '48 seeds from run 1.2a. The population only grows, while positives stay near 2,400–2,700 per seed since 2017, so the share falls. Test positives are withheld by rule D3.', seedTable),
      section('Figures', 'Step 1.1 figures are hand-drawn from run 1.1b. Step 1.2 figures were drawn by the run 1.2a notebook.', h('div', null, h('div', { class: 'toolbar' }, figSeg), figBox)),
      section('Step 1.1 at a glance', 'Run 1.1b · clean audit · facts byte-identical across two runs.', kpis),
      section('Table inventory', 'Sort by rows, columns or storage. Row count and storage weight tell different stories.', invBox),
      section('Foreign-key participation', 'Mandatory = the FK column has no nulls. Orphans are checked in step 1.3.', fk),
      section('Nullable columns', '22 of 50 columns have nulls. The kinds are hypotheses until step 1.3.', h('div', null, h('div', { class: 'toolbar' }, sel), nullBox)));
  }

  function decisions() {
    var q = '', box = h('div');
    var input = h('input', { class: 'search', type: 'search', placeholder: 'Search decisions, findings, anomalies…', 'aria-label': 'Search decisions, findings and anomalies', oninput: function (e) { q = e.target.value.toLowerCase(); render(); } });
    function hit() { var t = Array.prototype.join.call(arguments, ' ').toLowerCase(); return !q || t.indexOf(q) !== -1; }
    function render() {
      var dec = D.decisions.filter(function (d) { return hit(d.id, d.text, d.note); });
      var fin = D.findings.filter(function (f) { return hit(f.id, f.text, f.tag); });
      var ano = D.anomalies.filter(function (a) { return hit(a.id, a.obs, a.hyp); });
      var counts = { done: 0, open: 0, todo: 0 };
      D.register.forEach(function (r) { counts[r[2]] = (counts[r[2]] || 0) + 1; });
      box.replaceChildren(
        section('Decisions', dec.length + ' shown', dec.length ? table([{ t: 'ID' }, { t: 'Decision' }, { t: 'Status' }, { t: 'Note' }], dec.map(function (d) { return h('tr', null, h('td', null, h('code', null, d.id)), h('td', null, d.text), h('td', null, badge(d.status)), h('td', null, d.note)); })) : h('div', { class: 'empty' }, 'No decision matches.')),
        section('Findings', fin.length + ' shown', fin.length ? table([{ t: 'ID' }, { t: 'Finding' }, { t: 'Status' }, { t: 'Closes in' }], fin.map(function (f) { return h('tr', null, h('td', null, h('code', null, f.id)), h('td', null, f.text), h('td', null, badge(f.status)), h('td', null, f.tag)); })) : h('div', { class: 'empty' }, 'No finding matches.')),
        section('Anomalies under test', 'Each has an observation, a hypothesis and the step that tests it.', ano.length ? table([{ t: 'ID' }, { t: 'Observation' }, { t: 'Hypothesis' }, { t: 'Tested in' }], ano.map(function (a) { return h('tr', null, h('td', null, h('code', null, a.id)), h('td', null, a.obs), h('td', null, a.hyp), h('td', null, a.step)); })) : h('div', { class: 'empty' }, 'No anomaly matches.')),
        section('Verification register', counts.done + ' verified · ' + (counts.open || 0) + ' partly done · ' + (counts.todo || 0) + ' still open (mirror of docs/verification_register.md)',
          h('div', { class: 'reg' }, D.register.filter(function (r) { return hit(r[0], r[1]); }).map(function (r) { return h('div', null, h('span', null, h('code', null, r[0]), ' ', r[1]), badge(r[2])); }))));
    }
    render();
    return h('div', null, h('div', { class: 'toolbar' }, input), box);
  }

  function evidence() {
    var runs = h('div', { class: 'grid g2' }, D.runs.map(function (r) {
      return h('div', { class: 'card' }, h('div', { class: 'obj-top' }, h('span', { class: 'obj-id' }, 'Run ' + r.id), badge(r.status)), h('h3', null, r.when), h('p', { class: 'q' }, r.summary), link('Open folder', r.path));
    }));
    var groups = {};
    D.docs.forEach(function (d) { (groups[d.g] = groups[d.g] || []).push(d); });
    var docs = h('div', { class: 'grid g4' }, Object.keys(groups).map(function (g) {
      return h('div', { class: 'card' }, h('h3', null, g), h('ul', { style: { margin: '0', paddingLeft: '18px', fontSize: '13.5px' } }, groups[g].map(function (d) { return h('li', null, link(d.t, d.h)); })));
    }));
    return h('div', null, section('Runs', 'Every number in this console traces to one of these runs.', runs), section('Documents', null, docs));
  }

  var VIEWS = { overview: overview, pipeline: pipeline, data: data, decisions: decisions, evidence: evidence };

  /* ---------- shell: header, tabs (WAI-ARIA tabs pattern), hash routing ---------- */
  function shell() {
    document.getElementById('app-title').textContent = D.meta.title;
    document.getElementById('app-sub').textContent = D.meta.project + ' · ' + D.meta.db + ' · ' + D.meta.task;
    var chips = document.getElementById('app-chips');
    [['Pinned', D.meta.commit], ['Owner', D.meta.owner], ['Now', D.meta.now], ['Updated', D.meta.updated]].forEach(function (c) {
      chips.appendChild(h('span', { class: 'chip' }, c[0] + ': ', h('b', null, c[1])));
    });
    var tabs = document.getElementById('tabs');
    TABS.forEach(function (t) {
      tabs.appendChild(h('button', { class: 'tab', role: 'tab', id: 'tab-' + t[0], 'aria-controls': 'panel', 'data-view': t[0], type: 'button', onclick: function () { location.hash = t[0]; } }, t[1]));
    });
    tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var list = Array.prototype.slice.call(tabs.querySelectorAll('.tab'));
      var i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var next = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
      next.focus(); location.hash = next.getAttribute('data-view');
    });
  }
  function route() {
    var id = (location.hash || '#overview').slice(1);
    var key = VIEWS[id] ? id : 'overview';
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      var on = b.getAttribute('data-view') === key;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    var panel = document.getElementById('panel');
    panel.setAttribute('aria-labelledby', 'tab-' + key);
    panel.replaceChildren(VIEWS[key]());
  }
  if (!D) { document.getElementById('panel').textContent = 'data.js did not load: check docs/dashboard/data.js.'; return; }
  shell();
  window.addEventListener('hashchange', route);
  route();
})();
