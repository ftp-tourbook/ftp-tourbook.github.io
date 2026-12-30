(function () {
  'use strict';

  // ---------- reference data ----------
  const WI_ISO = ['388', '780', '328', '052', '028', '212', '308', '662', '670', '659'];
  const TEAMS = {
    AUS: { name: 'Australia', ll: [134, -25], iso: ['036'], ftp: true },
    BAN: { name: 'Bangladesh', ll: [90.3, 23.7], iso: ['050'], ftp: true },
    ENG: { name: 'England', ll: [-1.5, 52.6], iso: ['GB-ENG', 'GB-WLS'], ftp: true, lab: [0, 17, 'middle'] },
    IND: { name: 'India', ll: [78, 21], iso: ['356'], ftp: true },
    IRE: { name: 'Ireland', ll: [-8, 53.2], iso: ['372', 'GB-NIR'], ftp: true, lab: [-9, 4, 'end'] },
    NZ: { name: 'New Zealand', ll: [172.5, -41.5], iso: ['554'], ftp: true },
    PAK: { name: 'Pakistan', ll: [69.5, 30], iso: ['586'], ftp: true },
    SA: { name: 'South Africa', ll: [24.5, -29.5], iso: ['710'], ftp: true },
    SL: { name: 'Sri Lanka', ll: [80.7, 7.8], iso: ['144'], ftp: true },
    WI: { name: 'West Indies', ll: [-61.5, 13.5], iso: WI_ISO, ftp: true },
    ZIM: { name: 'Zimbabwe', ll: [29.8, -19], iso: ['716'], ftp: true },
    NAM: { name: 'Namibia', ll: [17.5, -22.5], iso: ['516'], lab: [-9, 4, 'end'] },
    USA: { name: 'United States', ll: [-98, 39], iso: ['840'] },
    THA: { name: 'Thailand', ll: [101, 15], iso: ['764'] },
    MAS: { name: 'Malaysia', ll: [102, 4], iso: ['458'] },
    SCO: { name: 'Scotland', ll: [-4.2, 56.9], iso: ['GB-SCT'], lab: [0, -10, 'middle'] },
    NED: { name: 'Netherlands', ll: [5.3, 52.1], iso: ['528'], lab: [8, 13, 'start'] },
    HKG: { name: 'Hong Kong', ll: [114.2, 22.3], iso: ['344'] },
    INA: { name: 'Indonesia', ll: [106.8, -6.2], iso: ['360'] },
    MGL: { name: 'Mongolia', ll: [106.9, 47.9], iso: ['496'] },
    GHA: { name: 'Ghana', ll: [-1.2, 7.9], iso: ['288'], lab: [-9, 4, 'end'] },
    NGA: { name: 'Nigeria', ll: [8, 9.5], iso: ['566'] },
    NEP: { name: 'Nepal', ll: [84, 28.3], iso: ['524'], lab: [0, -10, 'middle'] },
    KEN: { name: 'Kenya', ll: [37.9, 0.2], iso: ['404'] },
    UGA: { name: 'Uganda', ll: [32.4, 1.6], iso: ['800'], lab: [0, -10, 'middle'] },
    TAN: { name: 'Tanzania', ll: [34.9, -6.4], iso: ['834'] },
    RWA: { name: 'Rwanda', ll: [29.9, -2], iso: ['646'], lab: [-9, 4, 'end'] },
    UAE: { name: 'United Arab Emirates', ll: [55.3, 25.2], iso: ['784'], lab: [-9, 4, 'end'] },
    CHN: { name: 'China', ll: [120.2, 30.3], iso: ['156'], venue: true },
    JPN: { name: 'Japan', ll: [136.9, 35.1], iso: ['392'], venue: true }
  };
  const pickable = k => !!(TEAMS[k] && TEAMS[k].ftp);
  const LEVELS = ['Senior', 'A', 'U19'];
  const LEVEL_LABEL = { Senior: 'Senior', A: 'A or Emerging', U19: 'U19' };
  // orange, navy, teal: far apart in hue and lightness, also with colour blindness, and each at least 3:1
  // against the map. Keep in step with the --lv-* values in tours.css.
  const LEVEL_COLOR = { Senior: '#C85B2B', A: '#233D7A', U19: '#1F8A84' };
  // compare mode: dark, mid and light shades of one hue per team, each at least 3:1 against the map
  const TEAM_SHADES = {
    a: { Senior: '#63331E', A: '#A8461C', U19: '#C85B2B' },  // rust family
    b: { Senior: '#293F4A', A: '#26617E', U19: '#5B879A' }   // blue family
  };
  const BOTH_COLOR = '#53716C';
  const STATUS_LABEL = { ftp: 'In FTP', extra: 'Beyond FTP', regional: 'Regional event', cut: 'Cut', camp: 'Internal camp' };
  // when each team joined the FTP; before that its series can't be "beyond" it
  const FTP_FROM = { ZIM: '2025-05' };
  const inFtp = (code, start) => !!(TEAMS[code] && TEAMS[code].ftp) && start >= (FTP_FROM[code] || '2022-05');
  // a series' FTP label from one team's side
  const statusFor = (t, code) => t.status === 'ftp' || (t.status === 'extra' && !inFtp(code, t.start)) ? '' : STATUS_LABEL[t.status];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const isoToTeam = {};
  Object.entries(TEAMS).forEach(([k, t]) => t.iso.forEach(i => { if (!isoToTeam[i]) isoToTeam[i] = k; }));

  // ---------- state ----------
  const YEARS = [2022, 2023, 2024, 2025, 2026];  // series due to start by 31 December 2026
  const STATUSES = ['ftp', 'extra', 'regional', 'cut', 'camp'];
  const state = { levels: new Set(LEVELS), statuses: new Set(['ftp', 'extra', 'regional']), from: YEARS[0], to: YEARS[YEARS.length - 1], a: '', b: '', big3: true };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BIG3 = ['ENG', 'AUS', 'IND'];
  const bothBig3 = (x, y) => BIG3.includes(x) && BIG3.includes(y);
  // with the toggle off: a tour is hidden when every pairing in it is between two of England, Australia and India
  function onlyBig3(t) {
    const teams = t.kind === 'tournament' ? t.guests : [t.host].concat(t.guests);
    return teams.length > 1 && teams.every(m => BIG3.includes(m));
  }
  let TOURS = [];
  let transform = d3.zoomIdentity;

  // ---------- helpers ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tname = c => (TEAMS[c] ? TEAMS[c].name : c);
  const fmtDate = s => { const [y, m] = s.split('-'); return MONTHS[+m - 1] + ' ' + y; };
  const year = s => +s.slice(0, 4);
  const days = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5);

  function filtered() {
    return TOURS.filter(t => state.levels.has(t.level) && (t.status === 'regional' || t.level === 'Senior' ? state.statuses.has(t.status) : true) && year(t.start) >= state.from && year(t.start) <= state.to
      && (state.big3 || !onlyBig3(t)));
  }

  // participants who actually played each other
  function pairs(t) {
    if (t.status === 'cut' || t.kind === 'academy' || t.kind === 'camp' || t.kind === 'tournament') return [];
    const teams = [t.host].concat(t.guests);
    const out = [];
    for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) {
      if (!state.big3 && bothBig3(teams[i], teams[j])) continue;
      out.push([teams[i], teams[j]]);
    }
    return out;
  }

  function dedupe(list, keyFn) {
    const kept = [];
    list.slice().sort((x, y) => x.start.localeCompare(y.start)).forEach(t => {
      if (t.sameTrip) return;
      if (!kept.some(k => keyFn(k) === keyFn(t) && days(k.start, t.start) <= 30)) kept.push(t);
    });
    return kept;
  }

  function statsFor(code, list) {
    const played = list.filter(t => t.status !== 'cut');
    // an overseas camp has no opponent, so it isn't a tour: shown on the map, never counted
    const awayAll = dedupe(played.filter(t => t.guests.includes(code)), t => t.host + t.level);
    const away = awayAll.filter(t => t.kind !== 'camp');
    const hostedAll = dedupe(played.filter(t => t.host === code && t.kind !== 'tournament'), t => t.host + t.guests[0] + t.level);
    const hosted = hostedAll.filter(t => t.kind !== 'academy');
    const opp = {};
    played.forEach(t => pairs(t).forEach(([x, y]) => {
      if (x === code) opp[y] = (opp[y] || 0) + 1;
      if (y === code) opp[x] = (opp[x] || 0) + 1;
    }));
    const visited = new Set(away.map(t => t.host)).size;
    const byLevel = {};
    LEVELS.forEach(l => {
      byLevel[l] = { away: away.filter(t => t.level === l).length, hosted: hosted.filter(t => t.level === l).length };
    });
    const cut = list.filter(t => t.status === 'cut' && (t.host === code || t.guests.includes(code))).length;
    const camps = awayAll.filter(t => t.kind === 'camp').length;
    const academies = hostedAll.filter(t => t.kind === 'academy').length;
    return { away: away.length, hosted: hosted.length, opp, visited, byLevel, cut, camps, academies };
  }

  // ---------- map ----------
  const W = 960, H = 500;
  const svg = d3.select('#map').attr('viewBox', `0 0 ${W} ${H}`);
  // land and lines repeat the tour table below, so screen readers skip them; the team markers are buttons
  const gLand = svg.append('g').attr('aria-hidden', 'true');
  const gArcs = svg.append('g').attr('aria-hidden', 'true');
  const gNodes = svg.append('g');
  const defs = svg.append('defs');
  const projection = d3.geoNaturalEarth1();
  const path = d3.geoPath(projection);
  const tip = $('#tip');

  const MARKERS = Object.assign({}, LEVEL_COLOR, { cut: '#5E554C', camp: '#2B2420', both: BOTH_COLOR });
  ['a', 'b'].forEach(side => LEVELS.forEach(l => { MARKERS[side + '-' + l] = TEAM_SHADES[side][l]; }));
  Object.entries(MARKERS).forEach(([k, c]) => {
    const m = defs.append('marker').attr('id', 'ah-' + k).attr('viewBox', '0 0 10 10').attr('refX', k === 'cut' ? 5 : 8).attr('refY', 5)
      .attr('markerWidth', k === 'cut' ? 7 : 4).attr('markerHeight', k === 'cut' ? 7 : 4).attr('orient', 'auto');
    // a cut tour never arrived, so its line ends in a cross instead of an arrowhead
    if (k === 'cut') m.append('path').attr('d', 'M1.5,1.5 L8.5,8.5 M8.5,1.5 L1.5,8.5').attr('stroke', c).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('fill', 'none');
    else m.append('path').attr('d', 'M0,1 L9,5 L0,9 Z').attr('fill', c);
  });

  function screen(code) {
    const p = projection(TEAMS[code].ll);
    return transform.apply(p);
  }

  function arcPath(from, to, k) {
    const [x1, y1] = screen(from), [x2, y2] = screen(to);
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d;
    const bend = d * 0.16 + k * 7;
    const cx = (x1 + x2) / 2 + nx * bend, cy = (y1 + y2) / 2 + ny * bend;
    // stop short of the host node
    const ex = x2 - (x2 - cx) / Math.hypot(x2 - cx, y2 - cy) * 9, ey = y2 - (y2 - cy) / Math.hypot(x2 - cx, y2 - cy) * 9;
    return `M${x1},${y1} Q${cx},${cy} ${ex},${ey}`;
  }

  // which colour a line gets: team shades when two countries are compared, level colours otherwise
  function colorKey(d) {
    const t = d.t;
    if (t.status === 'cut') return 'cut';
    if (state.a && state.b) {
      const members = [t.host].concat(t.guests);
      const inA = members.includes(state.a), inB = members.includes(state.b);
      if (inA && inB) return 'both';
      if (inA) return 'a-' + t.level;
      if (inB) return 'b-' + t.level;
    }
    if (t.kind === 'camp') return 'camp';
    return t.level;
  }

  function drawLegend() {
    const el = document.getElementById('teamLegend');
    const on = !!(state.a && state.b);
    document.querySelectorAll('.legend .lvl').forEach(x => { x.hidden = on; });
    if (!on) { el.innerHTML = ''; el.hidden = true; return; }
    const lv = LEVELS.filter(l => state.levels.has(l));
    const row = side => `<span class="tl-team">${esc(tname(state[side]))}</span>` + lv.map(l => `<span><i aria-hidden="true" class="ln" style="--c:${TEAM_SHADES[side][l]}"></i>${LEVEL_LABEL[l]}</span>`).join('');
    el.innerHTML = `<div class="tl-row">${row('a')}</div><div class="tl-row">${row('b')}</div><div class="tl-row"><span><i aria-hidden="true" class="ln" style="--c:${BOTH_COLOR}"></i>${esc(tname(state.a))} and ${esc(tname(state.b))} on the same tour</span></div>`;
    el.hidden = false;
  }

  // does this line belong to team f's view? At a tournament a team is linked only to the venue,
  // so other teams' lines to the same tournament fade; on any other tour every member's line counts
  function lineInvolves(d, f) {
    if (d.from === f || d.to === f) return true;
    return d.t.kind !== 'tournament' && (d.t.guests.includes(f) || d.t.host === f);
  }

  function drawArcs() {
    const list = filtered();
    const segs = [];
    const count = {};
    list.forEach(t => t.guests.forEach(g => {
      if (!TEAMS[g] || !TEAMS[t.host]) return;
      const key = g + '>' + t.host;
      count[key] = (count[key] || 0);
      segs.push({ t, from: g, to: t.host, k: count[key]++ });
    }));
    const focus = [state.a, state.b].filter(Boolean);
    const sel = gArcs.selectAll('path').data(segs, d => d.t.id + d.from);
    sel.exit().remove();
    sel.enter().append('path').attr('class', 'arc')
      .on('mousemove', (ev, d) => showTip(ev, d))
      .on('mouseleave', hideTip)
      .on('click', (ev, d) => { ev.stopPropagation(); showTip(ev, d); })  // touchscreens have no hover
      .merge(sel)
      .attr('d', d => arcPath(d.from, d.to, d.k))
      .attr('stroke', d => MARKERS[colorKey(d)])
      .attr('stroke-width', d => d.t.status === 'cut' ? 1.3 : Math.max(1.2, Math.sqrt(d.t.matches || 1) * 0.9))
      .attr('stroke-dasharray', d => d.t.status === 'cut' ? null : (d.t.kind === 'academy' || d.t.kind === 'camp') ? '1 4' : (d.t.kind === 'tri' || d.t.kind === 'tournament') ? '6 4' : null)
      .attr('marker-end', d => 'url(#ah-' + colorKey(d) + ')')
      .classed('faded', d => focus.length > 0 && !focus.some(f => lineInvolves(d, f)));
    gArcs.selectAll('path.arc:not(.faded)').raise();
  }

  function drawNodes() {
    const list = filtered();
    const active = new Set();
    list.forEach(t => { active.add(t.host); t.guests.forEach(g => active.add(g)); });
    Object.entries(TEAMS).forEach(([k, t]) => { if (t.ftp) active.add(k); });
    const focus = [state.a, state.b].filter(Boolean);
    const linked = new Set(focus);
    if (focus.length) list.forEach(t => {
      const members = [t.host].concat(t.guests);
      if (!members.some(m => focus.includes(m))) return;
      if (t.kind === 'tournament') linked.add(t.host);  // only the venue, as with the lines
      else members.forEach(m => linked.add(m));
    });
    const data = [...active].filter(k => TEAMS[k]);
    const sel = gNodes.selectAll('g.node').data(data, d => d);
    sel.exit().remove();
    const en = sel.enter().append('g').attr('class', 'node')
      .attr('tabindex', 0).attr('role', d => pickable(d) ? 'button' : 'img')
      .on('click', (ev, d) => { ev.stopPropagation(); pick(d, ev.shiftKey); })
      .on('keydown', (ev, d) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(d, ev.shiftKey); } })
      .on('mousemove', (ev, d) => { nodeTip(d); place(ev); })
      .on('mouseleave', hideTip)
      .on('focus', function (ev, d) { nodeTip(d); const r = this.getBoundingClientRect(); place({ clientX: r.right, clientY: r.bottom }); })
      .on('blur', hideTip);
    en.each(function (d) {
      const g = d3.select(this);
      g.append('circle').attr('class', 'hit').attr('r', 14);  // larger invisible target for fingers
      if (TEAMS[d].venue) g.append('rect').attr('x', -6).attr('y', -6).attr('width', 12).attr('height', 12).attr('rx', 2);
      else g.append('circle').attr('r', 6);
      const lb = TEAMS[d].lab || [9, 4, 'start'];
      g.append('text').attr('x', lb[0]).attr('y', lb[1]).attr('text-anchor', lb[2]).text(d);
    });
    en.merge(sel)
      .attr('transform', d => { const [x, y] = screen(d); return `translate(${x},${y})`; })
      .attr('aria-label', d => nodeLabel(d))
      .attr('aria-pressed', d => pickable(d) ? String(d === state.a || d === state.b) : null)
      .classed('venue', d => !!TEAMS[d].venue)
      .classed('nonftp', d => !TEAMS[d].ftp && !TEAMS[d].venue)
      .classed('focus', d => d === state.a)
      .classed('compare', d => d === state.b)
      .classed('faded', d => focus.length > 0 && !linked.has(d));
  }

  function drawLand() {
    gLand.selectAll('path.country')
      .classed('focus', d => isoToTeam[d.id] && isoToTeam[d.id] === state.a)
      .classed('compare', d => isoToTeam[d.id] && isoToTeam[d.id] === state.b);
  }

  function nodeLabel(d) {
    if (!pickable(d)) return tname(d);
    if (d === state.a) return `${tname(d)}, in focus. Press to clear.`;
    if (d === state.b) return `${tname(d)}, compared. Shift and press to clear.`;
    return `${tname(d)}. Press to focus${state.a ? ', or shift and press to compare' : ''}.`;
  }
  function nodeTip(d) { tip.innerHTML = `<b>${esc(tname(d))}</b>${pickable(d) ? '<br>Click to focus · shift-click to compare' : ''}`; }
  function place(ev) {
    const box = $('.mapbox').getBoundingClientRect();
    tip.style.opacity = 1;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
    if (x + w > box.width - 4) x = Math.max(4, x - w - 28);
    if (y + h > box.height - 4) y = Math.max(4, y - h - 28);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function showTip(ev, d) {
    const t = d.t;
    const who = t.kind === 'camp' ? t.guests.map(tname).join(' + ') + ' squad in ' + tname(t.host) :
      t.guests.map(tname).join(' + ') + (t.kind === 'tournament' ? ' at a tournament in ' : ' in ') + tname(t.host);
    tip.innerHTML = `<b>${esc(t.squad || t.level)} · ${esc(fmtDate(t.start))}${t.ongoing ? ' (in progress)' : ''}</b><br>${esc(who)}<br>${esc(t.formats)}${t.level === 'Senior' ? ' · ' + esc(STATUS_LABEL[t.status]) : ''}${t.note ? '<br><span style="opacity:.8">' + esc(t.note) + '</span>' : ''}`;
    place(ev);
  }
  function hideTip() { tip.style.opacity = 0; }

  function redrawMap() { drawArcs(); drawNodes(); drawLand(); drawLegend(); }

  // on touchscreens one finger scrolls the page and two fingers move or zoom the map
  const zoom = d3.zoom().scaleExtent([1, 8]).translateExtent([[0, 0], [W, H]])
    .filter(ev => (ev.type !== 'touchstart' || ev.touches.length > 1) && (!ev.ctrlKey || ev.type === 'wheel') && !ev.button)
    .on('zoom', ev => {
    transform = ev.transform;
    gLand.attr('transform', transform);
    gLand.selectAll('path').attr('stroke-width', 0.5 / transform.k);
    drawArcs(); drawNodes();
  });
  svg.call(zoom);
  svg.on('click.tip', hideTip);  // a tap on empty map closes a tour's details
  const zt = () => svg.transition().duration(reduceMotion ? 0 : 250);
  $('#zoomIn').onclick = () => zt().call(zoom.scaleBy, 1.6);
  $('#zoomOut').onclick = () => zt().call(zoom.scaleBy, 1 / 1.6);
  $('#zoomReset').onclick = () => zt().call(zoom.transform, d3.zoomIdentity);

  // ---------- panels ----------
  // one line describing a tour from this team's side: where it went, or who came
  function describe(t, code) {
    const names = cs => cs.map(tname).join(' and ');
    const home = t.host === code;
    const others = t.guests.filter(g => g !== code);
    if (t.kind === 'camp') return `Internal camp in ${tname(t.host)}`;
    if (t.kind === 'tournament') return `Tournament in ${tname(t.host)}`;
    if (t.kind === 'academy') return home ? `${names(t.guests)} visit` : `In ${tname(t.host)}`;
    if (t.kind === 'tri') {
      const word = t.guests.length >= 3 ? 'quadrangular series' : 'tri-series';  // host plus guests
      return home ? `Home ${word} v ${names(t.guests)}` : `${word[0].toUpperCase() + word.slice(1)} in ${tname(t.host)}${others.length ? `, with ${names(others)}` : ''}`;
    }
    return home ? `Home v ${names(t.guests)}` : `In ${tname(t.host)}`;
  }

  // a selected team's box: who it played, then every tour it was part of with the current filters
  function card(code, list) {
    const s = statsFor(code, list);
    const opp = Object.entries(s.opp).sort((a, b) => b[1] - a[1]).map(([o, n]) => `${esc(tname(o))} (${n})`).join(', ') || 'None with these filters';
    const tours = list.filter(t => t.host === code || t.guests.includes(code));
    const rows = tours.map(t => `<tr${t.status === 'cut' ? ' class="cut-row"' : ''}>
      <td class="nowrap">${esc(fmtDate(t.start))}${t.ongoing ? ' <span class="now">now</span>' : ''}</td>
      <td class="nowrap"><span aria-hidden="true" class="lvmark" style="background:${LEVEL_COLOR[t.level]}"></span>${esc(t.squad || LEVEL_LABEL[t.level])}</td>
      <td>${esc(describe(t, code))}${t.note ? `<span class="tour-note">${esc(t.note)}</span>` : ''}</td>
      <td><span class="nowrap">${esc(t.formats || '')}</span>${t.level === 'Senior' && statusFor(t, code) ? `<span class="tour-note">${esc(statusFor(t, code))}${t.kind === 'camp' ? ', not counted' : ''}</span>` : ''}</td></tr>`).join('');
    return `<article class="wca-card"><h3>${esc(tname(code))}</h3>
      <p class="played"><b>Played against:</b> ${opp}</p>
      ${tours.length ? `<div class="tablebox"><table class="wca-plain-table team-tours"><thead><tr><th scope="col">Start</th><th scope="col">Level</th><th scope="col">Tour</th><th scope="col">Matches</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
    </article>`;
  }

  const SORTS = { team: r => tname(r.k), away: r => r.s.away, hosted: r => r.s.hosted, visited: r => r.s.visited, opp: r => Object.keys(r.s.opp).length };
  let sortKey = 'team', sortDir = 1;
  function overview(list) {
    const f = SORTS[sortKey];
    const rows = Object.keys(TEAMS).filter(k => TEAMS[k].ftp).map(k => ({ k, s: statsFor(k, list) }))
      .sort((x, y) => { const a = f(x), b = f(y); return (a < b ? -1 : a > b ? 1 : tname(x.k).localeCompare(tname(y.k))) * sortDir; });
    const th = (key, label, num) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${sortKey === key ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="sortbtn${sortKey === key ? ' on' : ''}" data-sort="${key}">${label}${sortKey === key ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
    return `<div class="wca-table-container tablebox"><table class="wca-plain-table"><thead><tr>${th('team', 'Team')}${th('away', 'Trips away', 1)}${th('hosted', 'Tours hosted', 1)}${th('visited', 'Countries visited', 1)}${th('opp', 'Opponents', 1)}</tr></thead>
      <tbody>${rows.map(r => `<tr><td><button type="button" class="teambtn" data-team="${r.k}">${esc(tname(r.k))}</button></td>
        <td class="num">${r.s.away}</td><td class="num">${r.s.hosted}</td><td class="num">${r.s.visited}</td><td class="num">${Object.keys(r.s.opp).length}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function renderDetail() {
    const list = filtered();
    const el = $('#detail');
    if (!state.a && !state.b) { el.innerHTML = `<h2 class="wca-h2">All FTP nations</h2><p class="wca-intro">Uses the filters above. Pick a team for details.</p>${overview(list)}`; }
    else {
      const parts = [];
      if (state.a) parts.push(card(state.a, list));
      if (state.b) parts.push(card(state.b, list));
      el.innerHTML = `<div class="cards">${parts.join('')}</div>`;
    }
    el.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { state.a = b.dataset.team; syncControls(); update(); });
    el.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = k === 'team' ? 1 : -1; } renderDetail(); });
  }

  function renderTable() {
    const focus = [state.a, state.b].filter(Boolean);
    const list = filtered().filter(t => !focus.length || focus.some(f => t.host === f || t.guests.includes(f)));
    $('#toursTitle').textContent = `Tours shown (${list.length})`;
    // with a team picked, its box lists the same tours, so the full list steps aside
    $('#toursSection').hidden = focus.length > 0;
    $('#tourTable tbody').innerHTML = list.map(t => `<tr>
      <td class="nowrap">${esc(fmtDate(t.start))}${t.ongoing ? ' <span class="now">now</span>' : ''}</td>
      <td class="nowrap"><span aria-hidden="true" class="lvmark" style="background:${LEVEL_COLOR[t.level]}"></span>${esc(t.squad || t.level)}</td>
      <td>${esc(tname(t.host))}</td>
      <td>${esc(t.guests.map(tname).join(' + '))}${t.kind === 'tri' ? (t.guests.length >= 3 ? ' (quadrangular)' : ' (tri)') : t.kind === 'tournament' ? ' (tournament)' : ''}</td>
      <td>${esc(t.formats)}</td>
      <td>${t.level === 'Senior' ? esc(STATUS_LABEL[t.status]) : ''}</td>
      <td class="note">${esc(t.note || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="dim">No tours match these filters.</td></tr>';
  }

  // ---------- extra and cut series tab ----------
  // uses every tour, not the map's filters
  const openTeams = new Set();
  let view = 'map';
  const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  const matchCount = n => n + (n === 1 ? ' match' : ' matches');

  function seriesRows() {
    const series = TOURS.filter(t => t.level === 'Senior' && (t.status === 'extra' || t.status === 'cut') && (t.kind === 'bilateral' || t.kind === 'tri'))
      .sort((x, y) => x.start.localeCompare(y.start));
    const sum = l => l.reduce((n, t) => n + (t.matches || 0), 0);
    return Object.keys(TEAMS).filter(k => TEAMS[k].ftp).map(k => {
      const mine = series.filter(t => (t.host === k || t.guests.includes(k)) && inFtp(k, t.start));
      const extra = mine.filter(t => t.status === 'extra'), cut = mine.filter(t => t.status === 'cut');
      return { k, mine, extra: extra.length, em: sum(extra), cut: cut.length, cm: sum(cut), net: sum(extra) - sum(cut) };
    }).filter(r => r.mine.length).sort((x, y) => y.net - x.net || tname(x.k).localeCompare(tname(y.k)));
  }

  function renderSeries() {
    const cell = (n, m) => `<td class="num">${n ? `<b>${n} series</b><span class="tour-note">${matchCount(m)}</span>` : '–'}</td>`;
    $('#seriesBody').innerHTML = seriesRows().map(r => {
      const open = openTeams.has(r.k);
      const head = `<tr><th scope="row"><button type="button" class="teambtn" data-open="${r.k}" aria-expanded="${open}"><span aria-hidden="true">${open ? '▾' : '▸'}</span> ${esc(tname(r.k))}</button></th>
        ${cell(r.extra, r.em)}${cell(r.cut, r.cm)}<td class="num net${r.net < 0 ? ' neg' : ''}">${signed(r.net)}</td></tr>`;
      if (!open) return head;
      return head + r.mine.map(t => {
        const cut = t.status === 'cut';
        return `<tr class="series-row"><td>${esc(fmtDate(t.start))} · <b>${esc(describe(t, r.k))}</b> · ${esc(t.formats)} <span class="tag${cut ? ' neg' : ''}">${cut ? 'Cut' : 'Extra'}</span>${t.note ? `<span class="tour-note">${esc(t.note)}</span>` : ''}</td>
          <td class="num">${cut ? '' : '+' + matchCount(t.matches)}</td><td class="num">${cut ? '−' + matchCount(t.matches) : ''}</td><td></td></tr>`;
      }).join('');
    }).join('');
  }

  function showView(v) {
    view = v;
    ['map', 'series'].forEach(n => {
      const tab = $('#tab-' + n), on = n === v;
      tab.classList.toggle('active', on); tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1;
      $('#panel-' + n).hidden = !on;
    });
  }

  function initTabs() {
    ['map', 'series'].forEach(n => {
      $('#tab-' + n).onclick = () => { showView(n); writeHash(); };
      $('#tab-' + n).onkeydown = e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const other = $('#tab-' + (n === 'map' ? 'series' : 'map'));
        e.preventDefault(); other.focus(); other.click();
      };
    });
    $('#seriesBody').onclick = e => {
      const b = e.target.closest('[data-open]');
      if (!b) return;
      const k = b.dataset.open;
      openTeams.has(k) ? openTeams.delete(k) : openTeams.add(k);
      renderSeries();
      $(`[data-open="${k}"]`).focus();
    };
    $('#showSeries').onclick = () => { seriesRows().forEach(r => openTeams.add(r.k)); renderSeries(); };
    $('#hideSeries').onclick = () => { openTeams.clear(); renderSeries(); };
    renderSeries();
    showView(view);
  }

  // ---------- shareable frame ----------
  function viewSubtitle() {
    const lv = LEVELS.filter(l => state.levels.has(l));
    const parts = [lv.length === LEVELS.length ? 'All levels' : lv.map(l => LEVEL_LABEL[l]).join(' and ') || 'No levels'];
    if (state.levels.has('Senior')) {
      const st = STATUSES.filter(k => k !== 'regional' && state.statuses.has(k));
      const names = { ftp: 'in the FTP', extra: 'beyond the FTP', cut: 'cut', camp: 'overseas camp' };
      if (st.join() !== 'ftp,extra') parts.push('Senior: ' + (st.map(k => names[k]).join(', ') || 'none'));
    }
    if (!state.statuses.has('regional')) parts.push('Regional events and games left out');
    parts.push(state.from === state.to ? String(state.from) : state.from + '–' + state.to);
    if (!state.big3) parts.push('Tours only between England, Australia and India left out');
    return parts.join(' · ');
  }
  // the selected teams' numbers as one small table: a row per team, trips away split by level
  function statTable(list) {
    const teams = [['a', state.a], ['b', state.b]].filter(([, c]) => c);
    const lv = LEVELS.filter(l => state.levels.has(l));
    const notes = [];
    const rows = teams.map(([side, code]) => {
      const st = statsFor(code, list);
      const color = side === 'b' ? 'var(--team-b)' : 'var(--team-a)';
      if (st.camps) notes.push(`${esc(tname(code))} also travelled to ${st.camps > 1 ? st.camps + ' overseas camps' : 'an overseas camp'} to play against itself, not counted as ${st.camps > 1 ? 'trips' : 'a trip'}.`);
      if (st.academies) notes.push(`${esc(tname(code))} hosted ${st.academies} tour${st.academies > 1 ? 's' : ''} where the visitors played academies or pathway sides, not ${esc(tname(code))}.`);
      return `<tr><th scope="row"><span aria-hidden="true" class="dotc" style="background:${color}"></span>${esc(tname(code))}</th>
        <td class="num strong">${st.away}</td>${lv.length > 1 ? lv.map(l => `<td class="num">${st.byLevel[l].away}</td>`).join('') : ''}
        <td class="num strong gstart">${st.hosted}</td>${lv.length > 1 ? lv.map(l => `<td class="num">${st.byLevel[l].hosted}</td>`).join('') : ''}
        <td class="num gstart">${st.visited}</td><td class="num">${Object.keys(st.opp).length}</td></tr>`;
    });
    const split = lv.length > 1;
    const head = split
      ? `<tr><th scope="col" rowspan="2"><span class="visually-hidden">Team</span></th><th scope="colgroup" colspan="${lv.length + 1}" class="grp">Trips away</th><th scope="colgroup" colspan="${lv.length + 1}" class="grp gstart">Tours hosted</th><th scope="col" rowspan="2" class="num gstart">Countries visited</th><th scope="col" rowspan="2" class="num">Opponents</th></tr>
         <tr>${['', ' gstart'].map(g => `<th scope="col" class="num${g}">All</th>` + lv.map(l => `<th scope="col" class="num sub">${LEVEL_LABEL[l]}</th>`).join('')).join('')}</tr>`
      : `<tr><th scope="col"><span class="visually-hidden">Team</span></th><th scope="col" class="num">Trips away</th><th scope="col" class="num">Tours hosted</th><th scope="col" class="num">Countries visited</th><th scope="col" class="num">Opponents</th></tr>`;
    return `<div class="stat-scroll"><table class="stat-table"><thead>${head}</thead><tbody>${rows.join('')}</tbody></table></div>`
      + (notes.length ? `<p class="stat-notes">${notes.join(' ')}</p>` : '');
  }
  function renderShare() {
    const list = filtered();
    $('#viewTitle').textContent = state.a && state.b ? `${tname(state.a)} and ${tname(state.b)}` : state.a ? tname(state.a) : 'All teams';
    $('#viewSub').textContent = viewSubtitle();
    $('#statStrip').innerHTML = state.a || state.b ? statTable(list) : `<p class="empty">${list.length} tours. Pick a country to see its numbers.</p>`;
  }

  // ---------- link state ----------
  function writeHash() {
    const p = new URLSearchParams();
    p.set('l', [...state.levels].join(','));
    p.set('s', [...state.statuses].join(','));
    p.set('y', state.from + '-' + state.to);
    if (state.a) p.set('a', state.a);
    if (state.b) p.set('b', state.b);
    if (!state.big3) p.set('x', '1');
    if (view === 'series') p.set('v', view);
    history.replaceState(null, '', '#' + p.toString());
  }
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.get('v') === 'series') view = 'series';
    if (!p.has('l')) return;
    state.levels = new Set(p.get('l').split(',').filter(l => LEVELS.includes(l)));
    state.statuses = new Set((p.get('s') || '').split(',').filter(s => STATUSES.includes(s)));
    const [f, t] = (p.get('y') || '').split('-').map(Number);
    if (YEARS.includes(f) && YEARS.includes(t) && f <= t) { state.from = f; state.to = t; }
    state.a = pickable(p.get('a')) ? p.get('a') : '';
    state.b = pickable(p.get('b')) && p.get('b') !== state.a ? p.get('b') : '';
    state.big3 = p.get('x') !== '1';
  }
  function flash(msg) { const m = $('#actionMsg'); m.textContent = msg; clearTimeout(flash.t); flash.t = setTimeout(() => { m.textContent = ''; }, 3000); }
  function initActions() {
    $('#copyLink').onclick = () => {
      const url = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => flash('Link copied'), () => flash('Copy the address bar to share this view'));
    };
    $('#saveImg').onclick = () => {
      flash('Saving…');
      loadImageLib().then(saveImage, () => flash('Image saving could not load'));
    };
    function saveImage() {
      const node = $('#share');
      // the image library ignores CSS classes inside the SVG, so copy computed styles inline for the export
      const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'font-family', 'font-size', 'font-weight', 'paint-order', 'stroke-linecap'];
      const saved = [];
      document.querySelectorAll('#map *').forEach(el => {
        const cs = getComputedStyle(el);
        saved.push([el, el.getAttribute('style')]);
        el.setAttribute('style', (el.getAttribute('style') || '') + ';' + PROPS.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';'));
      });
      const restore = () => saved.forEach(([el, st]) => st === null ? el.removeAttribute('style') : el.setAttribute('style', st));
      const opts = { pixelRatio: 2, backgroundColor: '#FBF8F0', filter: n => !(n.classList && (n.classList.contains('zoombtns') || n.classList.contains('tip'))) };
      htmlToImage.toPng(node, opts).catch(() => htmlToImage.toPng(node, Object.assign({ skipFonts: true }, opts))).then(url => {
        const a = document.createElement('a');
        a.href = url; a.download = ($('#viewTitle').textContent.replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/ +/g, '-') || 'tours') + '.png';
        document.body.appendChild(a); a.click(); a.remove(); flash('Image saved');
      }).catch(() => flash('Could not save the image')).finally(restore);
    }
  }
  // the image library is only needed for Save image, so it loads on the first click
  let imageLib = null;
  function loadImageLib() {
    if (window.htmlToImage) return Promise.resolve();
    if (!imageLib) imageLib = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js';
      s.integrity = 'sha384-Tha/42qsYmpYmQ07pX+nJzkKumO0BzKJxK/uzVc7xyBQxVCUgQBhQIG8L7vXK+9C';
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = () => { imageLib = null; s.remove(); reject(); };
      document.head.appendChild(s);
    });
    return imageLib;
  }

  // one short spoken summary per change, instead of re-reading the panels
  function announce() {
    clearTimeout(announce.t);
    announce.t = setTimeout(() => { $('#liveMsg').textContent = `${$('#viewTitle').textContent}: ${$('#toursTitle').textContent.replace('Tours shown (', '').replace(')', '')} tours shown.`; }, 400);
  }
  // the "?" buttons beside the filters: one explanation open at a time, Escape closes it
  function initHelp() {
    const btns = [...document.querySelectorAll('.help-btn')];
    const close = () => btns.forEach(b => { b.setAttribute('aria-expanded', 'false'); $('#' + b.getAttribute('aria-controls')).hidden = true; });
    btns.forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') === 'true';
      close();
      if (open) return;
      const panel = $('#' + b.getAttribute('aria-controls'));
      // on phones the explanation opens right under its filter; on wider screens under the whole filter row
      if (window.matchMedia('(max-width: 767px)').matches) b.closest('.wca-filter-item').after(panel);
      else $('.filter-help').appendChild(panel);
      b.setAttribute('aria-expanded', 'true'); panel.hidden = false;
    }));
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const b = btns.find(x => x.getAttribute('aria-expanded') === 'true');
      if (b) { close(); b.focus(); }
    });
    document.querySelectorAll('.help-close').forEach(c => c.addEventListener('click', () => {
      const b = btns.find(x => x.getAttribute('aria-controls') === c.closest('.help-text').id);
      close(); if (b) b.focus();
    }));
  }

  function update() { redrawMap(); renderShare(); renderDetail(); renderTable(); writeHash(); announce(); }

  // ---------- controls ----------
  function syncControls() {
    const setOn = (group, test) => document.querySelectorAll(`[data-group="${group}"] .wca-seg-btn`).forEach(b => { const on = test(b.dataset.val); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    setOn('level', v => state.levels.has(v));
    setOn('status', v => state.statuses.has(v));
    setOn('big3', v => (v === '1') === state.big3);
    $('#yearFrom').value = state.from; $('#yearTo').value = state.to;
    $('#teamA').value = state.a; $('#teamB').value = state.b;
  }
  function pick(code, compare) {
    if (!pickable(code)) return;
    if (compare && state.a && code !== state.a) state.b = state.b === code ? '' : code;
    else if (state.a === code) { state.a = state.b; state.b = ''; }
    else state.a = code;
    syncControls(); update();
  }

  function initControls() {
    ['#yearFrom', '#yearTo'].forEach(id => { $(id).innerHTML = YEARS.map(y => `<option value="${y}">${y}</option>`).join(''); });
    const codes = Object.keys(TEAMS).filter(pickable).sort((a, b) => tname(a).localeCompare(tname(b)));
    const opts = '<option value="">None</option>' + codes.map(k => `<option value="${k}">${esc(tname(k))}</option>`).join('');
    $('#teamA').innerHTML = opts; $('#teamB').innerHTML = opts;
    const toggle = (set, v) => { set.has(v) ? set.delete(v) : set.add(v); syncControls(); update(); };
    document.querySelectorAll('[data-group="level"] .wca-seg-btn').forEach(b => b.onclick = () => toggle(state.levels, b.dataset.val));
    document.querySelectorAll('[data-group="status"] .wca-seg-btn').forEach(b => b.onclick = () => toggle(state.statuses, b.dataset.val));
    document.querySelectorAll('[data-group="big3"] .wca-seg-btn').forEach(b => b.onclick = () => { state.big3 = !state.big3; syncControls(); update(); });
    $('#yearFrom').onchange = e => { state.from = +e.target.value; if (state.to < state.from) state.to = state.from; syncControls(); update(); };
    $('#yearTo').onchange = e => { state.to = +e.target.value; if (state.from > state.to) state.from = state.to; syncControls(); update(); };
    $('#teamA').onchange = e => { state.a = e.target.value; if (state.b === state.a) state.b = ''; syncControls(); update(); };
    $('#teamB').onchange = e => { state.b = e.target.value === state.a ? '' : e.target.value; syncControls(); update(); };
  }

  // ---------- load ----------
  // data/countries.json: world-atlas 50m countries with the UK split into GB-ENG, GB-WLS, GB-SCT and GB-NIR
  // from Natural Earth's map units, Antarctica removed, simplified. See README to rebuild it.
  Promise.all([
    d3.json('data/countries.json'),
    d3.json('data/tours.json')
  ]).then(([world, tours]) => {
    TOURS = tours;
    const land = topojson.feature(world, world.objects.countries).features;
    projection.rotate([-25, 0]).fitExtent([[10, 10], [W - 10, H - 10]], { type: 'MultiPoint', coordinates: [[-122, -48], [-178, -48], [-122, 66], [-178, 66], [30, -48], [30, 66]] });
    // one step further out than the tight fit, so the land around the edges shows
    { const k = 0.8, [tx, ty] = projection.translate(); projection.scale(projection.scale() * k).translate([W / 2 + (tx - W / 2) * k, H / 2 + (ty - H / 2) * k]); }
    gLand.selectAll('path').data(land).join('path')
      .attr('class', d => 'country' + (pickable(isoToTeam[d.id]) ? ' team clickable' : ''))
      .attr('d', path)
      .on('click', (ev, d) => { const k = isoToTeam[d.id]; if (k) pick(k, ev.shiftKey); });
    readHash();
    initControls();
    initActions();
    initHelp();
    initTabs();
    syncControls();
    update();
  }).catch(err => {
    $('#detail').innerHTML = `<p class="empty">The map could not load (${esc(err.message)}). If you opened this file directly, serve it from GitHub Pages or a local web server instead.</p>`;
  });
})();
