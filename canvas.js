/* AutomataLab — canvas.js
   Native SVG automaton renderer: draggable states, zoom & pan, self-loops,
   curved edges, simulation highlighting and animated transition tokens. */
(function () {
  'use strict';
  const AL = (window.AL = window.AL || {});
  const NS = 'http://www.w3.org/2000/svg';
  const R = 28;
  let CID = 0;

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  class AutomatonCanvas {
    constructor(host, opts) {
      opts = opts || {};
      this.host = host;
      this.getAuto = opts.getAuto;
      this.interactive = opts.interactive !== false;
      this.onChange = opts.onChange || function () {};
      this.onBackgroundDblClick = opts.onBackgroundDblClick || null;
      this.id = ++CID;
      this.view = { k: 1, tx: 0, ty: 0 };
      this.userMoved = false;
      this.hl = { current: null, status: null, edge: null };
      this.nodeEls = {};
      this.edgeEls = {};
      this.drag = null;
      this.animId = 0;
      this.rafPending = false;
      this.build();
      this.render();
    }

    /* ---------- construction ---------- */
    build() {
      const host = this.host;
      host.classList.add('canvas-host');
      host.classList.toggle('static', !this.interactive);
      host.innerHTML = '';

      const svg = el('svg', { role: 'img', 'aria-label': 'Automaton diagram' });
      const defs = el('defs', null, svg);
      const marker = (id, cls) => {
        const m = el('marker', {
          id: id + this.id, viewBox: '0 0 10 10', refX: 9.5, refY: 5,
          markerWidth: 11, markerHeight: 11, markerUnits: 'userSpaceOnUse', orient: 'auto'
        }, defs);
        el('path', { d: 'M0 0.5 L10 5 L0 9.5 z', class: cls }, m);
      };
      marker('ah', 'arrow-head');
      marker('aha', 'arrow-head-active');
      marker('ahi', 'arrow-head-init');

      this.viewport = el('g', { class: 'viewport' }, svg);
      this.svg = svg;
      host.appendChild(svg);

      this.badge = document.createElement('div');
      this.badge.className = 'reading-badge';
      this.badge.hidden = true;
      host.appendChild(this.badge);

      if (this.interactive) {
        const tools = document.createElement('div');
        tools.className = 'canvas-tools';
        tools.innerHTML =
          '<button type="button" data-z="in" title="Zoom in" aria-label="Zoom in">+</button>' +
          '<button type="button" data-z="out" title="Zoom out" aria-label="Zoom out">−</button>' +
          '<button type="button" data-z="fit" title="Fit to view" aria-label="Fit to view">⤢</button>';
        tools.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.z === 'fit') { this.userMoved = false; this.fit(); }
          else this.zoomBy(b.dataset.z === 'in' ? 1.25 : 0.8);
        });
        host.appendChild(tools);

        const hint = document.createElement('div');
        hint.className = 'canvas-hint';
        hint.textContent = 'Drag states · Scroll to zoom · Drag background to pan';
        host.appendChild(hint);

        this.bindEvents();
      }

      this.ro = new ResizeObserver(() => { if (!this.userMoved) this.fit(); });
      this.ro.observe(host);
    }

    destroy() {
      this.animId++;
      if (this.ro) this.ro.disconnect();
    }

    /* ---------- view transform ---------- */
    applyView() {
      const v = this.view;
      this.viewport.setAttribute('transform', `translate(${v.tx} ${v.ty}) scale(${v.k})`);
      this.host.style.backgroundPosition = `${v.tx}px ${v.ty}px`;
      this.host.style.backgroundSize = `${24 * v.k}px ${24 * v.k}px`;
    }

    toModel(cx, cy) {
      const r = this.svg.getBoundingClientRect();
      return { x: (cx - r.left - this.view.tx) / this.view.k, y: (cy - r.top - this.view.ty) / this.view.k };
    }

    zoomAt(cx, cy, factor) {
      const r = this.svg.getBoundingClientRect();
      const px = cx - r.left, py = cy - r.top;
      const k = Math.min(3, Math.max(0.25, this.view.k * factor));
      const f = k / this.view.k;
      this.view.tx = px - (px - this.view.tx) * f;
      this.view.ty = py - (py - this.view.ty) * f;
      this.view.k = k;
      this.userMoved = true;
      this.applyView();
    }

    zoomBy(f) {
      const r = this.svg.getBoundingClientRect();
      this.zoomAt(r.left + r.width / 2, r.top + r.height / 2, f);
    }

    fit() {
      const r = this.svg.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const a = this.getAuto();
      if (!a.states.length) {
        this.view = { k: 1, tx: r.width / 2 - 300, ty: r.height / 2 - 230 };
        this.applyView();
        return;
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      a.states.forEach(s => {
        x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x);
        y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y);
      });
      const hasLoop = a.transitions.some(t => t.from === t.to);
      x0 -= R + 74; x1 += R + 36;
      y0 -= R + (hasLoop ? 84 : 40); y1 += R + 40;
      const w = x1 - x0, h = y1 - y0;
      const k = Math.max(0.2, Math.min(r.width / w, r.height / h, this.interactive ? 1.4 : 1.15));
      this.view = { k, tx: (r.width - w * k) / 2 - x0 * k, ty: (r.height - h * k) / 2 - y0 * k };
      this.applyView();
    }

    fitIfPristine() { if (!this.userMoved) this.fit(); }

    /* ---------- interaction ---------- */
    bindEvents() {
      const svg = this.svg;
      svg.addEventListener('wheel', e => {
        e.preventDefault();
        this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
      }, { passive: false });

      svg.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const node = e.target.closest('[data-state]');
        try { svg.setPointerCapture(e.pointerId); } catch (_) {}
        if (node) {
          const a = this.getAuto();
          const s = a.states.find(x => x.id === node.dataset.state);
          if (!s) return;
          const pt = this.toModel(e.clientX, e.clientY);
          this.drag = { type: 'node', id: s.id, ox: pt.x - s.x, oy: pt.y - s.y, moved: false };
        } else {
          this.drag = { type: 'pan', sx: e.clientX, sy: e.clientY, tx: this.view.tx, ty: this.view.ty };
          svg.classList.add('panning');
        }
      });

      svg.addEventListener('pointermove', e => {
        const d = this.drag;
        if (!d) return;
        if (d.type === 'node') {
          const s = this.getAuto().states.find(x => x.id === d.id);
          if (!s) return;
          const pt = this.toModel(e.clientX, e.clientY);
          s.x = Math.round(pt.x - d.ox);
          s.y = Math.round(pt.y - d.oy);
          d.moved = true;
          this.scheduleRender();
        } else {
          this.view.tx = d.tx + (e.clientX - d.sx);
          this.view.ty = d.ty + (e.clientY - d.sy);
          this.userMoved = true;
          this.applyView();
        }
      });

      const end = e => {
        const d = this.drag;
        if (!d) return;
        this.drag = null;
        svg.classList.remove('panning');
        try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
        if (d.type === 'node') {
          this.render();
          if (d.moved) this.onChange('move');
        }
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);

      svg.addEventListener('dblclick', e => {
        if (e.target.closest('[data-state]') || !this.onBackgroundDblClick) return;
        this.onBackgroundDblClick(this.toModel(e.clientX, e.clientY));
      });
    }

    scheduleRender() {
      if (this.rafPending) return;
      this.rafPending = true;
      requestAnimationFrame(() => { this.rafPending = false; this.render(); });
    }

    /* ---------- rendering ---------- */
    render() {
      const a = this.getAuto();
      const g = this.viewport;
      while (g.firstChild) g.removeChild(g.firstChild);
      const edgeLayer = el('g', null, g);
      const nodeLayer = el('g', null, g);
      this.tokenLayer = el('g', null, g);
      this.nodeEls = {};
      this.edgeEls = {};

      const byId = {};
      a.states.forEach(s => { byId[s.id] = s; });

      const groups = new Map();
      a.transitions.forEach(t => {
        if (!byId[t.from] || !byId[t.to]) return;
        const key = t.from + '|' + t.to;
        if (!groups.has(key)) groups.set(key, { from: t.from, to: t.to, syms: [] });
        const gr = groups.get(key);
        if (!gr.syms.includes(t.symbol)) gr.syms.push(t.symbol);
      });
      groups.forEach((gr, key) => {
        gr.syms.sort((x, y) => a.alphabet.indexOf(x) - a.alphabet.indexOf(y));
        const curved = gr.from !== gr.to && groups.has(gr.to + '|' + gr.from);
        this.drawEdge(edgeLayer, byId[gr.from], byId[gr.to], gr.syms, curved, key);
      });

      a.states.forEach(s => {
        if (a.initial === s.id) {
          el('path', {
            d: `M ${s.x - R - 46} ${s.y} L ${s.x - R - 1} ${s.y}`,
            class: 'initial-arrow', 'marker-end': `url(#ahi${this.id})`
          }, edgeLayer);
        }
        this.drawNode(nodeLayer, s, a);
      });
      this.applyHL();
    }

    drawEdge(layer, A, B, syms, curved, key) {
      let d, lx, ly;
      if (A === B) {
        const x = A.x, y = A.y;
        d = `M ${x - R * 0.5} ${y - R * 0.866} C ${x - 44} ${y - R - 60} ${x + 44} ${y - R - 60} ${x + R * 0.5} ${y - R * 0.866}`;
        lx = x; ly = y - R - 54;
      } else {
        const dx = B.x - A.x, dy = B.y - A.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        let nx = -uy, ny = ux;
        const k = curved ? 36 : 0;
        const cx = (A.x + B.x) / 2 + nx * k * 2, cy = (A.y + B.y) / 2 + ny * k * 2;
        const d1x = cx - A.x, d1y = cy - A.y, l1 = Math.hypot(d1x, d1y) || 1;
        const d2x = B.x - cx, d2y = B.y - cy, l2 = Math.hypot(d2x, d2y) || 1;
        const sx = A.x + (d1x / l1) * R, sy = A.y + (d1y / l1) * R;
        const ex = B.x - (d2x / l2) * R, ey = B.y - (d2y / l2) * R;
        d = `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
        const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex, my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
        if (!curved && (ny > 0 || (ny === 0 && nx > 0))) { nx = -nx; ny = -ny; }
        const off = curved ? 12 : 14;
        lx = mx + nx * off; ly = my + ny * off;
      }
      const path = el('path', { d, class: 'edge', 'marker-end': `url(#ah${this.id})` }, layer);
      const label = el('text', { x: lx, y: ly, class: 'edge-label' }, layer);
      label.textContent = syms.join(', ');
      this.edgeEls[key] = { path, label };
    }

    drawNode(layer, s, a) {
      let cls = 'state';
      if (this.drag && this.drag.type === 'node' && this.drag.id === s.id) cls += ' dragging';
      const g = el('g', { class: cls, 'data-state': s.id, transform: `translate(${s.x} ${s.y})` }, layer);
      el('circle', { class: 'state-halo', r: R + 10 }, g);
      el('circle', { class: 'state-body', r: R }, g);
      if (a.accepting.includes(s.id)) el('circle', { class: 'state-inner', r: R - 5 }, g);
      const t = el('text', { class: 'state-label' }, g);
      t.textContent = s.name || '∅';
      this.nodeEls[s.id] = g;
    }

    /* ---------- simulation highlighting ---------- */
    applyHL() {
      const { current, status, edge } = this.hl;
      for (const id in this.nodeEls) {
        const n = this.nodeEls[id];
        n.classList.toggle('is-current', id === current);
        n.classList.toggle('is-accept', id === current && status === 'accept');
        n.classList.toggle('is-reject', id === current && status === 'reject');
      }
      for (const key in this.edgeEls) {
        const e = this.edgeEls[key];
        const on = key === edge;
        e.path.classList.toggle('active', on);
        e.label.classList.toggle('active', on);
        e.path.setAttribute('marker-end', `url(#${on ? 'aha' : 'ah'}${this.id})`);
      }
    }

    setHL(p) { Object.assign(this.hl, p); this.applyHL(); }

    clearHL() {
      this.cancelAnim();
      this.hl = { current: null, status: null, edge: null };
      this.applyHL();
      this.setReading(null);
    }

    setReading(sym) {
      if (sym == null) { this.badge.hidden = true; return; }
      const b = document.createElement('b');
      b.textContent = sym === ' ' ? '␣' : sym;
      this.badge.replaceChildren(document.createTextNode('Reading '), b);
      this.badge.hidden = false;
    }

    cancelAnim() {
      this.animId++;
      if (this.tokenLayer) while (this.tokenLayer.firstChild) this.tokenLayer.removeChild(this.tokenLayer.firstChild);
    }

    flashState(id, cls) {
      const n = this.nodeEls[id];
      if (!n) return;
      n.classList.add(cls);
      setTimeout(() => n.classList.remove(cls), 600);
    }

    /* Slide a token along the edge from -> to. Resolves when finished. */
    animateTransition(from, to, dur) {
      return new Promise(resolve => {
        const key = from + '|' + to;
        if (!this.edgeEls[key]) { resolve(); return; }
        const myId = ++this.animId;
        this.setHL({ edge: key });
        const token = el('circle', { class: 'token', r: 7 }, this.tokenLayer);
        const t0 = performance.now();
        const step = now => {
          const cur = this.edgeEls[key];
          if (myId !== this.animId || !cur) { token.remove(); resolve(); return; }
          const p = Math.min(1, (now - t0) / dur);
          const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const len = cur.path.getTotalLength();
          const pt = cur.path.getPointAtLength(len * ease);
          if (!token.isConnected && this.tokenLayer) this.tokenLayer.appendChild(token);
          token.setAttribute('cx', pt.x);
          token.setAttribute('cy', pt.y);
          if (p < 1) requestAnimationFrame(step);
          else { token.remove(); resolve(); }
        };
        requestAnimationFrame(step);
      });
    }
  }

  AL.AutomatonCanvas = AutomatonCanvas;
})();
