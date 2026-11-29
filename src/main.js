import './app.css';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { LOGO_CAPECONS, LOGO_BANDERA } from './logos.js';
import { TIPOS, CFG0, BLOQUE, DOSIF, valores, calcEl, medidas, resumen, despacho, fmtN, losaRapida, FORMAS, parteArea, parteVol, losaReg, comparativo, dosPlanta, guiaViaje } from './calc.js';

const NATIVE = Capacitor.isNativePlatform();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : 0; };
const money = n => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m3 = n => fmtN(n) + ' m³';
const hoy = () => new Date().toISOString().slice(0, 10);
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2600); }

/* ---------- Datos guardados en el teléfono ---------- */
const LS = (k, v) => { if (v === undefined) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } } try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('No se pudo guardar'); } };
let CFG = { ...JSON.parse(JSON.stringify(CFG0)), ...(LS('hc_cfg') || {}) }; CFG.mat = { ...CFG0.mat, ...(CFG.mat || {}) };
const saveCfg = () => LS('hc_cfg', CFG);
const nueva = () => ({ id: 'q' + nid(), cliente: '', obra: '', ubic: '', tel: '', fecha: hoy(), els: [], muros: [], bomba: false, desc: 0, incB: false, num: null });
let Q = LS('hc_q') || []; if (!Q.length) Q = [nueva()];
let curId = LS('hc_cur') || Q[0].id; if (!Q.some(q => q.id === curId)) curId = Q[0].id;
const cur = () => Q.find(q => q.id === curId);
const save = () => { LS('hc_q', Q); LS('hc_cur', curId); };
let LOS = LS('hc_los') || [], losId = null, losQ = '';
let REG = LS('hc_reg') || [], regF = hoy();
const saveReg = () => LS('hc_reg', REG);
const saveLos = () => LS('hc_los', LOS), curLos = () => LOS.find(x => x.id === losId);
const upd = (fn, re = true) => { fn(cur()); save(); if (re) render(); };
let view = 'els';

/* ---------- Íconos de elementos ---------- */
const IC = {
  duc: '<rect x="2.5" y="6" width="19" height="12" rx="1"/><rect x="5.5" y="9" width="13" height="6"/><path d="M5.5 11l2-2M18.5 11l-2-2M5.5 13l2 2M18.5 13l-2 2"/>',
  losa: '<rect x="3" y="9" width="18" height="5" rx="1"/>', aliv: '<rect x="3" y="7" width="18" height="3"/><rect x="4" y="10" width="4" height="5"/><rect x="10" y="10" width="4" height="5"/><rect x="16" y="10" width="4" height="5"/>',
  cpi: '<path d="M3 13h18v3H3z"/><circle cx="6" cy="19" r="1.4"/><circle cx="11" cy="19" r="1.4"/><circle cx="16" cy="19" r="1.4"/>', zap: '<rect x="5" y="14" width="14" height="5"/><rect x="10" y="5" width="4" height="9"/>',
  zco: '<rect x="2" y="13" width="20" height="5"/><path d="M6 13V9h12v4"/>', col: '<rect x="9" y="3" width="6" height="18"/>', colc: '<ellipse cx="12" cy="5" rx="4" ry="1.6"/><path d="M8 5v14c0 1 8 1 8 0V5"/>',
  vig: '<rect x="2" y="9" width="20" height="5"/>', mur: '<rect x="5" y="4" width="5" height="16"/><path d="M10 4l9 2v14l-9 0"/>', esc: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2"/>',
  pav: '<path d="M2 18l5-12h10l5 12z"/><path d="M12 8v2M12 13v2"/>', rpl: '<rect x="3" y="15" width="18" height="3"/>', tan: '<rect x="4" y="6" width="16" height="13" rx="1"/><path d="M4 10h16"/>',
  bor: '<path d="M3 18h6v-6h12"/>', otr: '<path d="M12 3l9 5v8l-9 5-9-5V8z"/>',
};
const icon = (k, s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${IC[k] || IC.otr}</svg>`;

/* ---------- Totales arriba ---------- */
function totales(R) { $('#tot').innerHTML = `<div><span>Área</span><b>${fmtN(R.area, 1)} m²</b></div><div><span>Volumen neto</span><b>${fmtN(R.neto)} m³</b></div><div><span>A pedir</span><b>${fmtN(R.ped)} m³</b></div><div><span>Total</span><b>${money(R.total + (cur().incB ? costoB(R).reduce((s, x) => s + x[1] * x[3], 0) * (1 + num(CFG.iva) / 100) : 0)).replace(/\.\d\d$/, '')}</b></div>`; }

/* ---------- Vistas ---------- */
const tiposGrid = () => `<div class="tipos">${Object.entries(TIPOS).map(([k, t]) => `<button class="tipo" data-add="${k}">${icon(t.ic)}${esc(t.n)}</button>`).join('')}</div>`;
function vEls(R) {
  const P = cur();
  if (!P.els.length) return `<h2>¿Qué vas a fundir?</h2><p class="hint" style="margin-top:0">Elige un elemento, escribe sus medidas y la app suma áreas y volúmenes, con desperdicio y contracción, y saca el presupuesto según la resistencia.</p>${tiposGrid()}`;
  let out = `<h2>Elementos <small>${P.els.length}</small></h2>`;
  out += R.E.map(({ el, r }, i) => `<div class="el" data-ed="${el.id}" role="button" tabindex="0"><span class="ic">${icon(TIPOS[el.tipo].ic, 30)}</span><div class="d">${esc(el.nom || TIPOS[el.tipo].n)}${r.q > 1 ? ` <span class="tag">×${fmtN(r.q, 0)}</span>` : ''} <span class="tag">f'c ${+el.fc || TIPOS[el.tipo].fc}</span><small>${esc(medidas(el))}${r.area ? ' · área ' + fmtN(r.area) + ' m²' : ''}</small></div><div class="v">${fmtN(r.neto)} m³<small>con factores ${fmtN(r.total)}</small></div></div>`).join('');
  out += `<button class="btn w" id="addEl" style="margin-top:12px">+ Agregar elemento</button>
  <div class="card"><div class="g2"><div><div class="hint" style="margin:0">Volumen neto</div><div class="res">${m3(R.neto)}</div></div><div><div class="hint" style="margin:0">Con desperdicio y contracción</div><div class="res">${m3(R.ped)}</div></div></div>
  <p class="hint">${R.grupos.map(g => `f'c ${g.fc}: ${m3(g.ped)} en ${g.viajes} viaje${g.viajes === 1 ? '' : 's'}`).join(' · ')}${cur().bomba ? ' · incluye pérdida por bomba' : ''}</p>
  <button class="btn te w" data-v="res">Ver presupuesto →</button></div>`;
  return out;
}
const lrHtml = lr => `<div><div class="hint" style="margin:0">Hormigón</div><div class="res">${m3(lr.m3)}</div><div class="hint">área × ${fmtN(lr.e)} × ${fmtN(lr.coef, 3)}</div></div><div><div class="hint" style="margin:0">Bloques de alivianamiento</div><div class="res">${fmtN(lr.bloques, 0)}</div><div class="hint">${fmtN(lr.bpm, 1)} por m² + ${CFG.despB}%</div></div>`;
function vBlq(R) {
  const P = cur(), M = CFG.mat;
  const mur = R.muros.map(({ m, an, t, bl }) => `<div class="el" data-mur="${m.id}" role="button" tabindex="0"><span class="ic">${icon('mur', 30)}</span><div class="d">${esc(m.nom || 'Pared')}<small>${fmtN(num(m.L))} × ${fmtN(num(m.H))} m${num(m.vanos) ? ' − vanos ' + fmtN(num(m.vanos)) + ' m²' : ''}${num(m.q) > 1 ? ' × ' + num(m.q) : ''} · ${BLOQUE[t].n}</small></div><div class="v">${fmtN(Math.ceil(bl), 0)}<small>bloques · ${fmtN(an)} m²</small></div></div>`).join('');
  const byT = {}; R.muros.forEach(x => { byT[x.t] = (byT[x.t] || 0) + x.bl; });
  const costo = R.bal * num(M.bal) + Object.entries(byT).reduce((s, [t, n]) => s + Math.ceil(n) * num(M['b' + t]), 0) + R.pie * num(M.pie) + R.mortCem * num(M.cem) + R.mortAre * num(M.are);
  const LR = window.__lr || (window.__lr = { a: '', t: '15' }), lr = losaRapida(num(LR.a), LR.t, CFG);
  return `<h2>Calculadora rápida de losa</h2>
  <div class="card"><div class="g2"><label class="f">Área de la losa (m²)<input id="lrA" inputmode="decimal" value="${LR.a}" placeholder="100"></label>
  <label class="f">Tipo de losa<select id="lrT">${[['10', 'Bloque 10 cm → losa 15 cm'], ['15', 'Bloque 15 cm → losa 20 cm'], ['20', 'Bloque 20 cm → losa 25 cm']].map(([k, n]) => `<option value="${k}"${LR.t === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="g2" id="lrR" style="margin-top:8px">${lrHtml(lr)}</div>
  <button class="btn w" id="lrAdd" style="margin-top:10px">Agregar esta losa a la cotización</button></div>
  <h2>Bloques y piedra</h2>
  <div class="g2"><div class="card" style="margin:0"><div class="hint" style="margin:0">Bloques de alivianamiento (losas)</div><div class="res">${fmtN(Math.ceil(R.bal), 0)}</div><div class="hint">incluye ${CFG.despB}% de desperdicio</div></div>
  <div class="card" style="margin:0"><div class="hint" style="margin:0">Piedra bola (contrapisos)</div><div class="res">${m3(R.pie)}</div><div class="hint">con factor de acomodo ${fmtN(num(CFG.piedraF))}</div></div></div>
  <h2>Paredes de bloque</h2>${mur || '<p class="hint">Agrega las paredes con su largo y alto; la app resta puertas y ventanas y calcula bloques y mortero.</p>'}
  <button class="btn w" id="addMur" style="margin-top:10px">+ Agregar pared</button>
  ${R.muros.length ? `<div class="card"><table class="tb"><tbody>${Object.entries(byT).map(([t, n]) => `<tr><td>${BLOQUE[t].n}</td><td>${fmtN(Math.ceil(n), 0)} u</td></tr>`).join('')}<tr><td>Mortero de pega 1:4</td><td>${m3(R.mort)}</td></tr><tr><td>Cemento para mortero</td><td>${fmtN(Math.ceil(R.mortCem), 0)} sacos</td></tr><tr><td>Arena para mortero</td><td>${m3(R.mortAre)}</td></tr></tbody></table></div>` : ''}
  <div class="sw"><span>Incluir bloques, piedra y mortero en la proforma (${money(costo)})</span><input type="checkbox" data-incb ${P.incB ? 'checked' : ''}></div>`;
}
const costoB = R => { const M = CFG.mat, byT = {}; R.muros.forEach(x => { byT[x.t] = (byT[x.t] || 0) + x.bl; }); const L = []; if (R.bal) L.push(['Bloque de alivianamiento', Math.ceil(R.bal), 'u', num(M.bal)]); Object.entries(byT).forEach(([t, n]) => L.push([BLOQUE[t].n, Math.ceil(n), 'u', num(M['b' + t])])); if (R.pie) L.push(['Piedra bola', Math.round(R.pie * 100) / 100, 'm³', num(M.pie)]); if (R.mort) { L.push(['Cemento para mortero (saco 50 kg)', Math.ceil(R.mortCem), 'saco', num(M.cem)]); L.push(['Arena para mortero', Math.round(R.mortAre * 100) / 100, 'm³', num(M.are)]); } return L; };
function vRes(R) {
  const P = cur(), B = P.incB ? costoB(R) : [], tb = B.reduce((s, x) => s + x[1] * x[3], 0);
  const V = despacho(R, CFG), ob = R.obra, dif = ob.costo - R.horm;
  return `<div class="card" style="margin-top:0"><div class="g2"><label class="f">Cliente<input data-q="cliente" value="${esc(P.cliente)}"></label><label class="f">Teléfono<input data-q="tel" inputmode="tel" value="${esc(P.tel)}"></label><label class="f">RUC / Cédula<input data-q="ci" inputmode="numeric" value="${esc(P.ci || '')}"></label><label class="f">Correo<input data-q="mail" inputmode="email" value="${esc(P.mail || '')}"></label><label class="f">Obra<input data-q="obra" value="${esc(P.obra)}" placeholder="Losa 2do piso"></label><label class="f">Ubicación<input data-q="ubic" value="${esc(P.ubic)}"></label></div></div>
  <div class="sw"><span>Con bomba (${CFG.bombaModo === 'm3' ? money(num(CFG.bombaP)) + ' por m³' : money(num(CFG.bombaP)) + ' fijo'})</span><input type="checkbox" data-bomba ${P.bomba ? 'checked' : ''}></div>
  <div class="row" style="padding:8px 0"><label class="f" style="flex:1">Descuento %<input data-q="desc" inputmode="decimal" value="${P.desc || ''}" placeholder="0"></label><label class="f" style="flex:1">Contracción %<input data-c="contr" inputmode="decimal" value="${CFG.contr}"></label><label class="f" style="flex:1">Redondear a (m³)<input data-c="redondeo" inputmode="decimal" value="${CFG.redondeo}"></label></div>
  <h2>Presupuesto</h2>
  ${R.grupos.length ? `<div class="scroll"><table class="tb"><thead><tr><th>Descripción</th><th>Cantidad</th><th>P. unit.</th><th>Total</th></tr></thead><tbody>
  ${R.grupos.map(g => `<tr><td>Hormigón f'c ${g.fc}<br><small style="color:var(--mut)">neto ${fmtN(g.neto)} m³ · ${g.viajes} viaje${g.viajes === 1 ? '' : 's'}</small></td><td>${fmtN(g.ped)} m³</td><td>${money(g.pu)}</td><td>${money(g.sub)}</td></tr>`).join('')}
  ${R.bomba ? `<tr><td>Servicio de bomba</td><td></td><td></td><td>${money(R.bomba)}</td></tr>` : ''}${R.transp ? `<tr><td>Transporte (${R.viajes} viajes)</td><td></td><td></td><td>${money(R.transp)}</td></tr>` : ''}
  ${B.map(x => `<tr><td>${esc(x[0])}</td><td>${fmtN(x[1])} ${x[2]}</td><td>${money(x[3])}</td><td>${money(x[1] * x[3])}</td></tr>`).join('')}
  ${R.desc ? `<tr><td>Descuento ${P.desc}%</td><td></td><td></td><td>−${money(R.desc)}</td></tr>` : ''}${R.iva ? `<tr><td>IVA ${CFG.iva}%</td><td></td><td></td><td>${money(R.iva)}</td></tr>` : ''}</tbody>
  <tfoot><tr><td>TOTAL</td><td>${fmtN(R.ped)} m³</td><td></td><td>${money(R.total + tb * (1 + num(CFG.iva) / 100))}</td></tr></tfoot></table></div>
  <p class="hint">A pedir = neto + desperdicio por elemento + ${CFG.contr}% de contracción${P.bomba ? ` + ${CFG.perdB} m³ por bomba` : ''}, redondeado a ${CFG.redondeo} m³.</p>
  <h2>Despacho <small>mixer de ${CFG.mixer} m³</small></h2><div>${V.map(v => `<span class="trip">${fmtN(v.m3)}<small>f'c ${v.fc}</small></span>`).join('')}</div>
  <h2>Guías de despacho</h2><div class="card"><div class="g2"><label class="f">Fecha de despacho<input data-q="gFecha" type="date" value="${esc(P.gFecha || hoy())}"></label><label class="f">Hora de salida del primer mixer<input data-q="gHora" type="time" value="${esc(P.gHora || '08:00')}"></label><label class="f">Placa del mixer<input data-q="gPlaca" value="${esc(P.gPlaca || '')}" placeholder="GBA-1234"></label><label class="f">Chofer<input data-q="gChofer" value="${esc(P.gChofer || '')}"></label><label class="f">Asentamiento (cm)<input data-q="gSlump" inputmode="decimal" value="${esc(P.gSlump || '10 ± 2')}"></label><label class="f">Minutos entre viajes<input data-q="gInt" inputmode="numeric" value="${esc(P.gInt || '60')}"></label></div>
  <div class="scroll"><table class="tb" style="margin-top:8px"><thead><tr><th>Viaje</th><th>m³</th><th>Cemento</th><th>Arena</th><th>Ripio</th><th>Agua</th><th>Peso</th></tr></thead><tbody>${V.map((v, i) => { const g = guiaViaje(v, CFG); return `<tr><td>${i + 1} · f'c ${v.fc}</td><td>${fmtN(v.m3)}</td><td>${fmtN(g.cem, 0)} kg<br><small style="color:var(--mut)">${fmtN(g.sacos, 1)} sacos</small></td><td>${fmtN(g.are, 0)} kg</td><td>${fmtN(g.rip, 0)} kg</td><td>${fmtN(g.agu, 0)} L</td><td>${fmtN(g.pesoH / 1000, 2)} t</td></tr>`; }).join('')}</tbody></table></div>
  ${P.verif ? `<div class="card" style="margin:10px 0 0;border-color:var(--te)"><b style="color:var(--te)">✔ Venta verificada</b> el ${esc(P.verif.fecha)} · guías ${esc((P.guias || [])[0] || '')}${(P.guias || []).length > 1 ? ' a ' + esc(P.guias[P.guias.length - 1]) : ''}<br><small style="color:var(--mut)">Guardada en el registro diario del ${esc(P.verif.fecha)}.</small></div>
  <button class="btn w" id="guias" style="margin-top:10px">Generar guías de despacho (PDF)</button><button class="btn alt w" id="anulaV" style="margin-top:6px;color:var(--bad)">Anular verificación</button>`
  : `<button class="btn te w" id="verif" style="margin-top:10px">✔ Venta verificada: pago recibido</button><p class="hint" style="margin-bottom:0">Al verificar, la venta se guarda en el registro diario del ${esc(P.gFecha || hoy())}, se asignan los números de guía (desde ${esc(CFG.pGD || 'GD-')}${String(CFG.numGD).padStart(5, '0')}) y se habilitan las guías de despacho.</p>`}</div>
  ${vComp(R, P)}
  <div class="row" style="margin:14px 0"><button class="btn" id="pdf" style="flex:1 1 100%">Proforma en PDF</button><button class="btn te" id="wa" style="flex:1">WhatsApp</button><button class="btn alt" id="csv" style="flex:1">Excel</button></div>` : '<p class="hint">Agrega elementos para calcular el presupuesto.</p>'}`;
}

const hrs = h => h < 1 ? Math.round(h * 60) + ' min' : fmtN(h, 1) + ' h';
function vComp(R, P) {
  const C = comparativo(R, P, CFG), row = (k, a, b, hl) => `<tr${hl ? ' style="font-weight:700"' : ''}><td>${k}</td><td>${a}</td><td>${b}</td></tr>`;
  return `<h2>Materiales y comparativo: en obra o premezclado</h2>
  <div class="row" style="gap:6px;margin-bottom:8px"><button class="btn sm${C.man ? '' : ' alt'}" data-modo="mano">Fundir a mano</button><button class="btn sm${C.man ? ' alt' : ''}" data-modo="conc">Con concretera</button></div>
  <div class="scroll"><table class="tb"><thead><tr><th></th><th>${C.man ? 'A mano' : 'Concretera'}</th><th>Premezclado</th></tr></thead><tbody>
  ${row('Cemento (saco 50 kg)', fmtN(Math.ceil(C.ob.cem), 0) + ' sacos', 'incluido')}
  ${row('Arena', m3(C.ob.are), 'incluido')}${row('Ripio / piedra triturada', m3(C.ob.rip), 'incluido')}${row('Agua', m3(C.ob.agu), 'incluido')}
  ${row('Pétreos en volquetas de 8 m³', fmtN(Math.ceil(C.volq * 2) / 2, 1), '—')}
  ${row('Materiales', money(C.matO), money(R.horm))}${row('Mano de obra', money(C.moO), money(C.moP))}${row(C.man ? 'Equipo' : 'Concretera', C.man ? '—' : money(C.eqO), R.bomba ? 'Bomba ' + money(R.bomba) : '—')}${R.transp ? row('Transporte', '—', money(R.transp)) : ''}
  ${row('Costo total (sin IVA)', money(C.totO), money(C.totP), 1)}
  ${row('Tiempo de fundición', hrs(C.hO) + ` · ${C.dO} día${C.dO === 1 ? '' : 's'}`, hrs(C.hP) + ` · ${C.dP} día${C.dP === 1 ? '' : 's'}`, 1)}
  ${row('Personal', C.pO + ' personas', C.pP + ' personas')}
  ${row('Resistencia garantizada', 'No (depende de la mezcla)', `Sí, f'c con dosificación de planta`)}
  ${row('Juntas frías', C.dO > 1 ? 'Sí, por fundir en varios días' : 'Posibles', 'No, fundición continua')}</tbody></table></div>
  <p class="hint">${C.ahorro > 0 ? `Con premezclado ahorra <b style="color:var(--te)">${money(C.ahorro)}</b> y ${hrs(Math.max(0, C.hO - C.hP))} de trabajo.` : `En obra cuesta ${money(-C.ahorro)} menos, pero tarda ${hrs(Math.max(0, C.hO - C.hP))} más, con más personal y sin garantía de resistencia.`} Rendimientos y mano de obra se cambian en Precios.</p>
  <div class="sw"><span>Incluir este comparativo en la proforma</span><input type="checkbox" data-comp ${P.comp ? 'checked' : ''}></div>`;
}
function vAj() {
  const M = CFG.mat, f = (k, l, ph) => `<label class="f">${l}<input data-c="${k}" value="${esc(CFG[k] ?? '')}" placeholder="${ph || ''}"></label>`, fm = (k, l) => `<div class="pr"><span>${l}</span><input data-m="${k}" inputmode="decimal" value="${M[k]}"></div>`;
  return `<h2>Precio del hormigón por m³</h2>
  ${CFG.res.map((r, i) => `<div class="pr" style="grid-template-columns:90px minmax(0,1fr) 44px"><input data-rf="${i}" inputmode="numeric" value="${r.fc}" aria-label="Resistencia"><input data-rp="${i}" inputmode="decimal" value="${r.p}" aria-label="Precio por m³"><button class="btn sm alt" data-delr="${i}" aria-label="Quitar">×</button></div>`).join('')}
  <p class="hint">Izquierda: resistencia f'c en kg/cm². Derecha: precio por m³ puesto en obra.</p><button class="btn sm alt" id="addR">+ Agregar resistencia</button>
  <h2>Mixer, bomba y transporte</h2><div class="g2">
  <label class="f">Capacidad del mixer (m³)<input data-c="mixer" inputmode="decimal" value="${CFG.mixer}"></label>
  <label class="f">Bomba cobra<select data-c="bombaModo"><option value="m3"${CFG.bombaModo === 'm3' ? ' selected' : ''}>Por m³</option><option value="fijo"${CFG.bombaModo === 'fijo' ? ' selected' : ''}>Valor fijo</option></select></label>
  <label class="f">Precio de bomba ($)<input data-c="bombaP" inputmode="decimal" value="${CFG.bombaP}"></label>
  <label class="f">Cobro mínimo de bomba ($)<input data-c="bombaMin" inputmode="decimal" value="${CFG.bombaMin}"></label>
  <label class="f">Pérdida en bomba y tubería (m³)<input data-c="perdB" inputmode="decimal" value="${CFG.perdB}"></label>
  <label class="f">Transporte adicional por viaje ($)<input data-c="transp" inputmode="decimal" value="${CFG.transp}"></label></div>
  <h2>Factores de cálculo</h2><div class="g2">
  <label class="f">Contracción del hormigón %<input data-c="contr" inputmode="decimal" value="${CFG.contr}"></label>
  <div class="g2"><label class="f">Bloques por m² de pared<input data-c="bxm2" inputmode="decimal" value="${CFG.bxm2 ?? 12.5}"></label><label class="f">Bloques por m² losa (bloque 10)<input data-bl="10" inputmode="decimal" value="${(CFG.bLosa || {})[10] ?? 8}"></label><label class="f">Bloques por m² losa (bloque 15)<input data-bl="15" inputmode="decimal" value="${(CFG.bLosa || {})[15] ?? 8}"></label><label class="f">Bloques por m² losa (bloque 20)<input data-bl="20" inputmode="decimal" value="${(CFG.bLosa || {})[20] ?? 8}"></label></div>
  <label class="f">Factor de losa alivianada 20 cm con bloque de 15 (m³ por m²)<input data-c="fLosa" inputmode="decimal" value="${CFG.fLosa ?? 0.15}"></label>
  <p class="hint" style="margin-top:0">Es lo que realmente entra en obra: el hormigón llena parte de los huecos del bloque, se maciza junto a vigas y columnas, la loseta sale más gruesa y el encofrado cede. Ya incluye esas pérdidas, por eso a la losa alivianada no se le suma desperdicio ni contracción. Para otros espesores usa la regla de las plantas: área × espesor × ${fmtN((num(CFG.fLosa) || 0.15) / 0.20, 3)} (Hormijem usa 0,725).</p>
  <label class="f">Redondear pedido a (m³)<input data-c="redondeo" inputmode="decimal" value="${CFG.redondeo}"></label>
  <label class="f">Desperdicio de bloques %<input data-c="despB" inputmode="decimal" value="${CFG.despB}"></label>
  <label class="f">Factor de acomodo de piedra<input data-c="piedraF" inputmode="decimal" value="${CFG.piedraF}"></label>
  <label class="f">IVA %<input data-c="iva" inputmode="decimal" value="${CFG.iva}"></label>
  <label class="f">Validez de la proforma (días)<input data-c="validez" inputmode="numeric" value="${CFG.validez}"></label></div>
  <p class="hint">El desperdicio de cada elemento se cambia al editarlo (vienen sugeridos: 3% columnas y vigas, 5% losas, 8% zapatas y replantillo contra el terreno).</p>
  <h2>Dosificación de planta por m³ (para guías)</h2><div class="scroll"><table class="tb"><thead><tr><th>f'c</th><th>Cemento kg</th><th>Arena kg</th><th>Ripio kg</th><th>Agua L</th><th>Aditivo L</th></tr></thead><tbody>${Object.entries(CFG.dosP || {}).map(([fc, d]) => `<tr><td>${fc}</td>${[0, 1, 2, 3, 4].map(k => `<td><input data-dp="${fc}:${k}" inputmode="decimal" value="${d[k] ?? ''}" style="width:64px"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="hint">Valores de referencia con agregados saturados superficialmente secos. Reemplácelos por el diseño de mezcla de su planta y corrija por la humedad de la arena y el ripio.</p>
  <div class="g2"><label class="f">Prefijo de guía<input data-c="pGD" value="${esc(CFG.pGD || 'GD-')}"></label><label class="f">Siguiente N° de guía<input data-c="numGD" inputmode="numeric" value="${CFG.numGD}"></label></div>
  <h2>Materiales (bloques y hecho en obra)</h2>
  ${fm('cem', 'Cemento (saco 50 kg)')}${fm('are', 'Arena (m³)')}${fm('rip', 'Ripio (m³)')}${fm('agu', 'Agua (m³)')}${fm('mo', 'Mano de obra hecho en obra (por m³)')}${fm('conc', 'Concretera (por m³)')}${fm('bal', 'Bloque de alivianamiento (u)')}${fm('b10', 'Bloque 10 cm (u)')}${fm('b12', 'Bloque 12 cm (u)')}${fm('b15', 'Bloque 15 cm (u)')}${fm('b20', 'Bloque 20 cm (u)')}${fm('pie', 'Piedra bola (m³)')}
  <h2>Rendimientos para el comparativo</h2><div class="g2"><label class="f">A mano (m³ por hora)<input data-c="rMano" inputmode="decimal" value="${CFG.rMano}"></label><label class="f">Con concretera (m³ por hora)<input data-c="rConc" inputmode="decimal" value="${CFG.rConc}"></label><label class="f">Premezclado sin bomba (m³/h)<input data-c="rPre" inputmode="decimal" value="${CFG.rPre}"></label><label class="f">Premezclado con bomba (m³/h)<input data-c="rBomba" inputmode="decimal" value="${CFG.rBomba}"></label><label class="f">Vaciado y vibrado premezclado ($/m³)<input data-c="moPre" inputmode="decimal" value="${CFG.moPre}"></label><label class="f">Horas por jornada<input data-c="jornada" inputmode="decimal" value="${CFG.jornada}"></label><label class="f">Personas a mano<input data-c="pMano" inputmode="numeric" value="${CFG.pMano}"></label><label class="f">Personas con concretera<input data-c="pConc" inputmode="numeric" value="${CFG.pConc}"></label><label class="f">Personas con premezclado<input data-c="pPre" inputmode="numeric" value="${CFG.pPre}"></label></div>
  <h2>Datos de tu empresa (para la proforma)</h2><div class="g2">${f('empresa', 'Empresa', 'Nombre comercial')}${f('ruc', 'RUC')}${f('dir', 'Dirección')}${f('tel', 'Teléfono / WhatsApp')}${f('mail', 'Correo')}${f('firma', 'Firma (nombre)')}${f('cargo', 'Cargo')}${f('ciudad', 'Ciudad')}${f('pref', 'Prefijo de proforma', 'HB-')}<label class="f">Siguiente N° de proforma<input data-c="num" inputmode="numeric" value="${CFG.num}"></label><label class="f">IVA %<input data-c="iva" inputmode="decimal" value="${CFG.iva}"></label></div>
  <label class="f" style="margin-top:8px">Qué incluye el suministro<textarea data-c="incluye" rows="2" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--card,#fff);color:inherit">${esc(CFG.incluye || '')}</textarea></label>
  <label class="f" style="margin-top:8px">Forma de pago y datos de la cuenta (una por línea)<textarea data-c="pago" rows="4" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--card,#fff);color:inherit">${esc(CFG.pago || '')}</textarea></label>
  <label class="f" style="margin-top:8px">Condiciones de la proforma (una por línea)<textarea data-c="cond" rows="4" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--card,#fff);color:inherit">${esc(CFG.cond || '')}</textarea></label>
  <div class="g2" style="margin-top:10px">${['logo', 'logo2', 'sello', 'firmaImg'].map(k => { const im = LS('hc_' + k) || { logo: LOGO_CAPECONS, logo2: LOGO_BANDERA }[k]; return `<div class="card" style="margin:0;text-align:center"><div class="hint" style="margin:0 0 6px">${{ logo: 'Logo principal', logo2: 'Logo secundario (derecha)', sello: 'Sello de la empresa', firmaImg: 'Firma escaneada' }[k]}</div>${im ? `<img src="${im}" alt="" style="max-width:100%;max-height:80px">` : '<div class="hint">Sin imagen</div>'}<label class="btn sm" style="margin-top:6px;display:inline-block">${im ? 'Cambiar' : 'Subir foto'}<input type="file" accept="image/*" data-img="${k}" hidden></label>${LS('hc_' + k) ? `<button class="btn sm alt" data-imgx="${k}">Quitar</button>` : ''}</div>`; }).join('')}</div>
  <p class="hint">Tome la foto del sello y de la firma sobre papel blanco: la app quita el fondo blanco para que se vean bien en la proforma.</p>
  <button class="btn alt w" id="rstP" style="margin:16px 0">Volver a precios y factores de referencia</button><div class="about" style="margin:22px 0 10px;padding:14px;border:1px solid var(--line);border-radius:14px;font-size:13px;line-height:1.5;color:var(--mut)"><b style="color:var(--ink);font-size:15px">HormiCalc</b><br>Aplicación creada por el <b style="color:var(--ink)">Ing. Jefferson Aldair Carvajal Pérez</b>.<br>© 2026 Todos los derechos reservados. Obra protegida por derechos de autor según el Código Orgánico de la Economía Social de los Conocimientos, Creatividad e Innovación (Ecuador). Se prohíbe su copia, clonación, modificación, ingeniería inversa, distribución o venta sin autorización escrita del autor. Solo el autor puede venderla o autorizar su venta.</div>`;
}
function render() {
  const R = resumen(cur(), CFG), a = $('#app'), f = document.activeElement, key = f && f.dataset ? Object.entries(f.dataset).map(x => x.join('=')).join('&') : '', val = f && f.value, sel = f && f.selectionStart;
  totales(R);
  { const lg = LS('hc_logo') || LOGO_CAPECONS, h = document.querySelector('header .t > svg, header .t > img'); if (h && lg && h.tagName !== 'IMG') { const i = document.createElement('img'); i.src = lg; i.alt = ''; i.style.cssText = 'width:38px;height:38px;object-fit:contain;background:#fff;border-radius:8px;padding:2px'; h.dataset.svg = h.outerHTML; h.replaceWith(i); } else if (h && h.tagName === 'IMG' && lg) h.src = lg; }
  a.innerHTML = view === 'reg' ? vReg() : view === 'los' ? vLos() : view === 'els' ? vEls(R) : view === 'blq' ? vBlq(R) : view === 'res' ? vRes(R) : vAj();
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  const P = cur(); $('#pjn').textContent = (P.cliente || 'Cotización nueva') + (P.obra ? ' · ' + P.obra : '');
  if (key && f.tagName === 'INPUT' && f.type !== 'checkbox') { const n = [...a.querySelectorAll('input')].find(x => Object.entries(x.dataset).map(y => y.join('=')).join('&') === key); if (n) { n.value = val; n.focus(); try { n.setSelectionRange(sel, sel); } catch (e) {} } }
}


/* ---------- Losas por partes y registro de clientes ---------- */
const lTxt = L => { const r = losaReg(L, CFG); return [`*Losa alivianada — ${CFG.empresa || 'HormiCalc'}*`, L.cliente ? 'Cliente: ' + L.cliente : '', L.obra ? 'Obra: ' + L.obra : '', L.ubic ? 'Ubicación: ' + L.ubic : '', '', ...(L.partes || []).map(x => (FORMAS[x.f] || {}).g === 'v' ? `• ${x.nom || FORMAS[x.f].n}: ${fmtN(parteVol(x))} m³` : `• ${x.nom || FORMAS[x.f].n}${(FORMAS[x.f] || {}).g === 'm' ? ' (sin bloque)' : ''}: ${fmtN(parteArea(x))} m²`), '', `Área de losa: ${fmtN(r.area)} m²${r.aMaz ? ` (${fmtN(r.aMaz)} m² sin bloque)` : ''}`, `Volumen total: ${fmtN(r.m3)} m³`, `Losa de ${fmtN(r.e * 100, 0)} cm (bloque ${L.t} cm)`, `Hormigón f'c ${r.fc}: ${fmtN(r.ped)} m³ (${r.viajes} viaje${r.viajes === 1 ? '' : 's'}) — ${money(r.horm)}`, `Bloques: ${r.bloques} u — ${money(r.blq)}`, r.bomba ? `Bomba: ${money(r.bomba)}` : '', num(CFG.iva) ? `IVA ${CFG.iva}%: ${money(r.iva)}` : '', `*Total: ${money(r.total)}*`].filter(x => x !== '').join('\n').replace(/\n\n\n+/g, '\n\n'); };
function vLos() {
  const L = curLos();
  if (!L) {
    const q = losQ.trim().toLowerCase(), list = LOS.filter(x => !q || [x.cliente, x.obra, x.ubic, x.tel].join(' ').toLowerCase().includes(q)).slice().reverse();
    return `<h2>Losas de clientes</h2><p class="hint" style="margin-top:0">Arma la losa por partes (como se mide en obra, con volados y huecos) y queda guardada con el cliente. Después solo la buscas y tienes el presupuesto de hormigón y bloque.</p>
    <label class="f"><input id="losQ" value="${esc(losQ)}" placeholder="Buscar cliente, obra o lugar…"></label>
    <button class="btn w" id="losN" style="margin:10px 0">+ Nueva losa</button>
    ${list.map(x => { const r = losaReg(x, CFG); return `<div class="el" data-los="${x.id}" role="button" tabindex="0" style="grid-template-columns:minmax(0,1fr) auto"><div class="d">${esc(x.cliente || 'Sin cliente')}<small>${esc([x.obra, x.ubic, x.fecha].filter(Boolean).join(' · '))}</small></div><div class="v">${fmtN(r.area)} m²<small>${m3(r.ped)} · ${r.bloques} bloques · ${money(r.total)}</small></div></div>`; }).join('') || `<p class="hint">${LOS.length ? 'No hay losas con esa búsqueda.' : 'Todavía no hay losas guardadas.'}</p>`}`;
  }
  const r = losaReg(L, CFG), fi = (k, l, ph = '', im = '') => `<label class="f">${l}<input data-lo="${k}" value="${esc(L[k] || '')}" placeholder="${ph}"${im ? ` inputmode="${im}"` : ''}></label>`;
  const partes = (L.partes || []).map((x, i) => { const F = FORMAS[x.f] || FORMAS.rect, a = F.g === 'v' ? parteVol(x) : parteArea(x), un = F.g === 'v' ? 'm³' : 'm²', tag = F.g === 'm' ? ' <span class="tag">sin bloque</span>' : F.g === 'v' ? ' <span class="tag">se funde con la losa</span>' : ''; return `<div class="card" style="padding:10px;margin:8px 0"><div class="row" style="align-items:center;flex-wrap:nowrap"><b style="flex:1;min-width:0">${i + 1}. <input data-pa="${x.id}:nom" value="${esc(x.nom || '')}" placeholder="${F.n}" style="border:0;background:none;font:inherit;font-weight:700;width:70%;padding:0"></b>${tag}<span style="font-weight:700;white-space:nowrap;color:${a < 0 ? 'var(--bad)' : 'inherit'}">${fmtN(a)} ${un}</span><button class="btn sm alt" data-pdel="${x.id}" aria-label="Quitar">×</button></div>
    <div class="g3" style="margin-top:6px">${F.f.map(([k, l]) => `<label class="f">${l}${/\(|Gradas/.test(l) ? '' : ' (m)'}<input data-pa="${x.id}:${k}" inputmode="decimal" value="${esc(x[k] ?? '')}"></label>`).join('')}<label class="f">Veces<input data-pa="${x.id}:q" inputmode="decimal" value="${esc(x.q ?? 1)}"></label></div></div>`; }).join('');
  return `<div class="row" style="align-items:center;margin-top:6px"><button class="btn sm alt" id="losB">← Losas</button><h2 style="margin:0;flex:1">${esc(L.cliente || 'Losa nueva')}</h2></div>
  <div class="g2">${fi('cliente', 'Cliente')}${fi('tel', 'Teléfono', '', 'tel')}${fi('ci', 'RUC / Cédula', '', 'numeric')}${fi('mail', 'Correo', '', 'email')}${fi('obra', 'Obra', 'Ej.: Casa 2 pisos, losa 1')}${fi('ubic', 'Ubicación')}
  <label class="f">Tipo de losa<select data-los-t>${[['10', 'Bloque 10 → losa 15 cm'], ['15', 'Bloque 15 → losa 20 cm'], ['20', 'Bloque 20 → losa 25 cm']].map(([k, n]) => `<option value="${k}"${(L.t || '15') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f">Resistencia<select data-los-fc>${CFG.res.map(x => `<option value="${x.fc}"${+x.fc === +(L.fc || 210) ? ' selected' : ''}>f'c ${x.fc} — ${money(num(x.p))}/m³</option>`).join('')}</select></label></div>
  <h2>Partes de la losa</h2>${partes || '<p class="hint">Agrega cada parte de la losa. Los volados y las áreas directas se suman; los huecos (gradas, ductos) se restan.</p>'}
  ${[['a', 'Área de la losa (lleva bloque)'], ['m', 'Partes sin bloque, solo hormigón (dentro del área medida)'], ['v', 'Se funde junto con la losa (solo suma volumen)']].map(([gk, gt]) => `<div class="hint" style="margin:10px 0 4px">${gt}</div><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(FORMAS).filter(([, F]) => (F.g || 'a') === gk).map(([k, F]) => `<button class="btn sm${k === 'hue' ? ' alt' : ''}" data-padd="${k}">${k === 'hue' ? '−' : '+'} ${F.n}</button>`).join('')}</div>`).join('')}
  <div class="card" style="margin-top:12px"><div class="g2"><div><div class="hint" style="margin:0">Área total</div><div class="res">${fmtN(r.area)} m²</div></div><div><div class="hint" style="margin:0">Hormigón a pedir</div><div class="res">${m3(r.ped)}</div><div class="hint">volumen ${m3(r.m3)} · ${r.viajes} viaje${r.viajes === 1 ? '' : 's'}</div></div>
  <div><div class="hint" style="margin:0">Bloques de alivianamiento</div><div class="res">${r.bloques}</div><div class="hint">${fmtN(r.aBlq)} m² × ${fmtN(r.bpm, 1)} + ${CFG.despB}%</div></div><div><div class="hint" style="margin:0">Total</div><div class="res">${money(r.total)}</div></div></div>
  <table class="tb" style="margin-top:8px"><thead><tr><th>Sumatoria de volumen</th><th>m³</th></tr></thead><tbody><tr><td>Losa alivianada ${fmtN(r.aBlq)} m² × ${fmtN(r.e)} × ${fmtN(r.coef, 3)}</td><td>${fmtN(r.vAli, 3)}</td></tr>${r.aMaz ? `<tr><td>Macizados sin bloque ${fmtN(r.aMaz)} m² × ${fmtN(r.e)}</td><td>${fmtN(r.vMaz, 3)}</td></tr>` : ''}${(L.partes || []).filter(x => (FORMAS[x.f] || {}).g === 'v').map(x => `<tr><td>${esc(x.nom || FORMAS[x.f].n)}</td><td>${fmtN(parteVol(x), 3)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Volumen total → a pedir ${fmtN(r.ped)} m³</td><td>${fmtN(r.m3, 3)}</td></tr></tfoot></table>
  <table class="tb" style="margin-top:8px"><tbody><tr><td>Hormigón f'c ${r.fc} (${fmtN(r.ped)} m³ × ${money(r.pu)})</td><td>${money(r.horm)}</td></tr><tr><td>Bloques (${r.bloques} × ${money(r.pb)})</td><td>${money(r.blq)}</td></tr>${r.bomba ? `<tr><td>Bomba</td><td>${money(r.bomba)}</td></tr>` : ''}${num(CFG.iva) ? `<tr><td>IVA ${CFG.iva}%</td><td>${money(r.iva)}</td></tr>` : ''}</tbody></table>
  <div class="sw"><span>Con bomba</span><input type="checkbox" data-los-b ${L.bomba ? 'checked' : ''}></div></div>
  <div class="row"><button class="btn te" id="losWa" style="flex:1">Enviar por WhatsApp</button><button class="btn" id="losP" style="flex:1">Pasar a proforma</button></div>
  <button class="btn alt w" id="losX" style="margin-top:8px;color:var(--bad)">Borrar esta losa</button>`;
}

/* ---------- Editor de elemento ---------- */
function sheet(h) { $('#sh').innerHTML = h; $('#ov').hidden = false; }
function close() { $('#ov').hidden = true; $('#sh').innerHTML = ''; $('#sh').oninput = null; }
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') close(); });
function openEl(id, tipo) {
  const P = cur(), ex = P.els.find(x => x.id === id), el = ex ? JSON.parse(JSON.stringify(ex)) : { id: 'e' + nid(), tipo, nom: '', q: 1, fc: TIPOS[tipo].fc, desp: '', v: {} }, T = TIPOS[el.tipo], v = valores(el);
  const show = () => { const r = calcEl(el, CFG); $('#eR').innerHTML = `${r.area ? `<div><div class="hint" style="margin:0">Área</div><div class="res">${fmtN(r.area)} m²</div></div>` : ''}<div><div class="hint" style="margin:0">Volumen neto</div><div class="res">${m3(r.neto)}</div></div>${el.tipo === 'aliv' ? `<div><div class="hint" style="margin:0">Factor de obra</div><div class="res">${fmtN(r.area ? r.neto / r.area : 0, 3)} m³/m²</div></div><div><div class="hint" style="margin:0">Teórico (área×espesor − bloques)</div><div class="res" style="color:var(--mut)">${m3(TIPOS.aliv.teor(r.v) * r.q)}</div></div>` : `<div><div class="hint" style="margin:0">Con ${r.desp}% desp. + ${CFG.contr}% contr.</div><div class="res">${m3(r.total)}</div></div>`}${r.bloques ? `<div><div class="hint" style="margin:0">Bloques aliv.</div><div class="res">${fmtN(Math.ceil(r.bloques), 0)}</div></div>` : ''}${r.piedra ? `<div><div class="hint" style="margin:0">Piedra (neta)</div><div class="res">${m3(r.piedra)}</div></div>` : ''}`; };
  sheet(`<div class="row"><span style="color:var(--or)">${icon(T.ic, 34)}</span><h3 style="margin:0">${esc(T.n)}</h3></div>
  <label class="f" style="margin-top:10px">Nombre (opcional)<input id="eN" value="${esc(el.nom)}" placeholder="Ej.: Losa 1er piso, Z1, Columnas planta baja"></label>
  <div class="g2" style="margin-top:8px">${T.f.map(([k, l]) => `<label class="f">${l}${k === 'ng' || k === 'V' ? '' : ' (m)'}<input data-ev="${k}" inputmode="decimal" value="${v[k]}"></label>`).join('')}
  <label class="f">Cantidad (iguales)<input id="eQ" inputmode="decimal" value="${el.q}"></label>
  <label class="f">Resistencia f'c<select id="eF">${[...new Set([...CFG.res.map(r => +r.fc), +el.fc])].sort((a, b) => a - b).map(fc => `<option value="${fc}"${+el.fc === fc ? ' selected' : ''}>f'c ${fc} kg/cm²</option>`).join('')}</select></label>
  <label class="f">Desperdicio % (sugerido ${T.desp})<input id="eD" inputmode="decimal" value="${el.desp === '' ? T.desp : el.desp}"></label></div>
  <div class="card g2" id="eR"></div>
  <div class="row"><button class="btn" id="eS" style="flex:1">${ex ? 'Guardar' : 'Agregar'}</button>${ex ? '<button class="btn alt" id="eC">Duplicar</button><button class="btn alt" id="eX" style="color:var(--bad)">Borrar</button>' : '<button class="btn alt" id="eK">Cancelar</button>'}</div>`);
  show();
  $('#sh').oninput = e => { const t = e.target; if (t.dataset.ev) el.v[t.dataset.ev] = t.value; else if (t.id === 'eQ') el.q = t.value; else if (t.id === 'eD') el.desp = t.value; else if (t.id === 'eN') el.nom = t.value; show(); };
  $('#eF').onchange = e => { el.fc = +e.target.value; };
  $('#eS').onclick = () => { el.nom = $('#eN').value.trim(); el.q = Math.max(1, num($('#eQ').value) || 1); el.desp = num($('#eD').value) === T.desp ? '' : num($('#eD').value); el.fc = +$('#eF').value; upd(p => { const i = p.els.findIndex(x => x.id === el.id); if (i >= 0) p.els[i] = el; else p.els.push(el); }); close(); toast(ex ? 'Guardado' : 'Elemento agregado'); };
  if ($('#eK')) $('#eK').onclick = close;
  if ($('#eC')) $('#eC').onclick = () => { upd(p => { const c = { ...JSON.parse(JSON.stringify(el)), id: 'e' + nid(), nom: (el.nom || T.n) + ' (copia)' }; p.els.splice(p.els.findIndex(x => x.id === el.id) + 1, 0, c); }); close(); toast('Duplicado'); };
  if ($('#eX')) $('#eX').onclick = () => { upd(p => { p.els = p.els.filter(x => x.id !== el.id); }); close(); toast('Elemento borrado'); };
}
function openMur(id) {
  const P = cur(), ex = (P.muros || []).find(x => x.id === id), m = ex ? { ...ex } : { id: 'm' + nid(), nom: '', L: '', H: '2.5', vanos: '', t: '15', q: 1 };
  sheet(`<h3>${ex ? 'Editar pared' : 'Nueva pared de bloque'}</h3><label class="f">Nombre<input id="mN" value="${esc(m.nom)}" placeholder="Ej.: Fachada, Pared posterior"></label>
  <div class="g2" style="margin-top:8px"><label class="f">Largo (m)<input id="mL" inputmode="decimal" value="${m.L}"></label><label class="f">Alto (m)<input id="mH" inputmode="decimal" value="${m.H}"></label><label class="f">Puertas y ventanas a restar (m²)<input id="mV" inputmode="decimal" value="${m.vanos}"></label><label class="f">Cantidad (iguales)<input id="mQ" inputmode="decimal" value="${m.q}"></label>
  <label class="f">Bloque<select id="mT">${Object.entries(BLOQUE).map(([k, b]) => `<option value="${k}"${m.t === k ? ' selected' : ''}>${b.n}</option>`).join('')}</select></label></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="mS" style="flex:1">${ex ? 'Guardar' : 'Agregar'}</button>${ex ? '<button class="btn alt" id="mX" style="color:var(--bad)">Borrar</button>' : '<button class="btn alt" id="mK">Cancelar</button>'}</div>`);
  $('#mS').onclick = () => { Object.assign(m, { nom: $('#mN').value.trim(), L: $('#mL').value, H: $('#mH').value, vanos: $('#mV').value, q: Math.max(1, num($('#mQ').value) || 1), t: $('#mT').value }); if (!(num(m.L) > 0 && num(m.H) > 0)) { toast('Escribe largo y alto'); return; } upd(p => { p.muros = p.muros || []; const i = p.muros.findIndex(x => x.id === m.id); if (i >= 0) p.muros[i] = m; else p.muros.push(m); }); close(); };
  if ($('#mK')) $('#mK').onclick = close; if ($('#mX')) $('#mX').onclick = () => { upd(p => { p.muros = p.muros.filter(x => x.id !== m.id); }); close(); };
}
function openQ() {
  sheet(`<h3>Cotizaciones</h3>${Q.slice().reverse().map(q => { const R = resumen(q, CFG); return `<div class="el" style="grid-template-columns:minmax(0,1fr) auto"><div class="d">${esc(q.cliente || 'Sin cliente')}${q.id === curId ? ' <span class="tag">abierta</span>' : ''}<small>${esc(q.obra || '')} ${esc(q.fecha)} · ${m3(R.ped)} · ${money(R.total)}${q.num ? ' · N° ' + q.num : ''}</small></div><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-open="${q.id}">Abrir</button><button class="btn sm alt" data-dup="${q.id}">Copiar</button>${Q.length > 1 ? `<button class="btn sm alt" data-delq="${q.id}" aria-label="Borrar">×</button>` : ''}</div></div>`; }).join('')}
  <button class="btn w" id="newQ" style="margin-top:12px">+ Nueva cotización</button>`);
}

/* ---------- Exportar ---------- */
async function shareFile(name, data, b64) {
  if (!NATIVE) { const a = document.createElement('a'); a.href = b64 ? 'data:application/octet-stream;base64,' + data : URL.createObjectURL(new Blob([data])); a.download = name; a.click(); return; }
  try { const r = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, ...(b64 ? {} : { encoding: Encoding.UTF8 }) }); await Share.share({ title: name, files: [r.uri], dialogTitle: 'Guardar o enviar' }); } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('No se pudo exportar'); }
}
const safe = s => String(s ?? '').replace(/²/g, '2').replace(/³/g, '3').replace(/×/g, 'x').replace(/[–—]/g, '-').replace(/−/g, '-');
async function pdf() {
  toast('Generando proforma…');
  const { jsPDF } = await import('jspdf'); const autoTable = (await import('jspdf-autotable')).default;
  const P = cur(), R = resumen(P, CFG), V = despacho(R, CFG), B = P.incB ? costoB(R) : [], tb = B.reduce((s, x) => s + x[1] * x[3], 0), ivaB = tb * num(CFG.iva) / 100;
  if (!P.num) { P.num = CFG.num; CFG.num = +CFG.num + 1; saveCfg(); save(); }
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, nro = (CFG.pref ?? 'HB-') + String(P.num).padStart(5, '0');
  const logo = LS('hc_logo') || LOGO_CAPECONS, logo2 = LS('hc_logo2') || LOGO_BANDERA, sello = LS('hc_sello'), firmaI = LS('hc_firmaImg'), dim = (u, mw, mh) => { const p = doc.getImageProperties(u), s = Math.min(mw / p.width, mh / p.height); return [p.width * s, p.height * s]; };
  doc.setFillColor(194, 70, 27); doc.rect(0, 0, W, 30, 'F'); let tx = 14;
  let rx = W - 14; if (logo2) { const [w, h] = dim(logo2, 34, 22); doc.setFillColor(255, 255, 255); doc.roundedRect(W - 16 - w, 4, w + 4, 22, 2, 2, 'F'); doc.addImage(logo2, 'PNG', W - 14 - w, 4 + (22 - h) / 2, w, h); rx = W - 20 - w; }
  if (logo) { const [w, h] = dim(logo, 30, 22); doc.setFillColor(255, 255, 255); doc.roundedRect(12, 4, w + 4, 22, 2, 2, 'F'); doc.addImage(logo, 'PNG', 14, 4 + (22 - h) / 2, w, h); tx = 20 + w; }
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(safe(CFG.empresa || 'Proforma de hormigón'), tx, 11, { maxWidth: rx - tx - 2 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text(safe([CFG.ruc && 'RUC ' + CFG.ruc, CFG.dir].filter(Boolean).join('  ·  ')), tx, 17); doc.text(safe([CFG.tel && 'Tel./WhatsApp ' + CFG.tel, CFG.mail].filter(Boolean).join('  ·  ')), tx, 22);
    doc.setTextColor(25, 22, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('PROFORMA ' + safe(nro), 14, 38); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(safe((CFG.ciudad ? CFG.ciudad + ', ' : '') + new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' }) + '  ·  Validez: ' + CFG.validez + ' días'), W - 14, 38, { align: 'right' });
  doc.setTextColor(25, 22, 20); doc.setFontSize(9.5); let y = 48;
  doc.setDrawColor(220); doc.setFillColor(248, 245, 241); doc.roundedRect(12, y - 5, W - 24, 24, 2, 2, 'FD');
  [[['Cliente', P.cliente], ['RUC / CI', P.ci]], [['Teléfono', P.tel], ['Correo', P.mail]], [['Obra', P.obra], ['Ubicación', P.ubic]]].forEach(row => { row.forEach(([k, v], j) => { const x = j ? 112 : 16; doc.setFont('helvetica', 'bold'); doc.text(safe(k + ':'), x, y); doc.setFont('helvetica', 'normal'); doc.text(safe(doc.splitTextToSize(String(v || '-'), 70)[0]), x + 22, y); }); y += 6.5; });
  y += 3; doc.setFontSize(9); doc.setTextColor(40);
  { const T = doc.splitTextToSize(safe(`De mi consideración: atendiendo a su petición, remito la proforma correspondiente al suministro de hormigón premezclado${P.obra ? ' para ' + P.obra : ''}${P.ubic ? ', ubicado en ' + P.ubic : ''}, de acuerdo al siguiente detalle.`), W - 28); doc.text(T, 14, y); y += T.length * 4.2; }
  if (CFG.incluye) { doc.setFont('helvetica', 'bold'); const T = doc.splitTextToSize(safe(CFG.incluye), W - 28); doc.text(T, 14, y + 1); y += T.length * 4.2 + 1; doc.setFont('helvetica', 'normal'); }
  doc.setTextColor(25, 22, 20);
  if ((P.partes || []).length) { autoTable(doc, { startY: y + 2, head: [['Detalle de la losa', 'Medidas (m)', 'Veces', 'Área m2', 'Vol. m3']], body: P.partes.map((x, i) => { const F = FORMAS[x.f] || FORMAS.rect, v = F.g === 'v'; return [safe((i + 1) + '. ' + (x.nom || F.n) + (F.g === 'm' ? ' (sin bloque)' : '')), safe(F.f.map(([k, l]) => l + ' ' + fmtN(num(x[k]))).join(' x ')), fmtN(Math.max(1, num(x.q) || 1), 0), v ? '' : fmtN(parteArea(x)), v ? fmtN(parteVol(x), 3) : '']; }), foot: [['Total', '', '', fmtN(losaReg({ partes: P.partes, t: P.losaT || '15' }, CFG).area), fmtN(losaReg({ partes: P.partes, t: P.losaT || '15' }, CFG).m3, 3)]], theme: 'grid', styles: { fontSize: 8, cellPadding: 1.4 }, headStyles: { fillColor: [107, 98, 90] }, footStyles: { fillColor: [245, 242, 238], textColor: 20, halign: 'right' }, columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right' } } }); y = doc.lastAutoTable.finalY + 2; }
  autoTable(doc, { startY: y + 2, head: [['N°', 'Elemento', 'Medidas', 'Cant.', "f'c", 'Vol. neto m3']], body: R.E.map(({ el, r }, i) => [i + 1, safe(el.nom || TIPOS[el.tipo].n), safe(medidas(el)), fmtN(r.q, 0), +el.fc || TIPOS[el.tipo].fc, fmtN(r.neto)]), theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5 }, headStyles: { fillColor: [194, 70, 27] }, columnStyles: { 0: { cellWidth: 8 }, 3: { halign: 'right' }, 4: { halign: 'center' }, 5: { halign: 'right' } },
    foot: [['', 'Total', '', '', '', fmtN(R.neto)]], footStyles: { fillColor: [245, 242, 238], textColor: 20, halign: 'right' } });
  const body = R.grupos.map(g => [safe(`Hormigón premezclado f'c ${g.fc} kg/cm2 (${g.viajes} viaje${g.viajes === 1 ? '' : 's'})`), fmtN(g.ped), 'm3', money(g.pu), money(g.sub)]);
  if (R.bomba) body.push(['Servicio de bomba', CFG.bombaModo === 'm3' ? fmtN(R.ped) : '1', CFG.bombaModo === 'm3' ? 'm3' : 'servicio', CFG.bombaModo === 'm3' ? money(num(CFG.bombaP)) : money(R.bomba), money(R.bomba)]);
  if (R.transp) body.push(['Transporte adicional', R.viajes, 'viajes', money(num(CFG.transp)), money(R.transp)]);
  B.forEach(x => body.push([safe(x[0]), fmtN(x[1]), safe(x[2]), money(x[3]), money(x[1] * x[3])]));
  const foot = [['Subtotal', '', '', '', money(R.sub + tb)]]; if (R.desc) foot.push([`Descuento ${P.desc}%`, '', '', '', '-' + money(R.desc)]); if (R.iva || ivaB) foot.push([`IVA ${CFG.iva}%`, '', '', '', money(R.iva + ivaB)]); foot.push(['TOTAL', '', '', '', money(R.total + tb + ivaB)]);
  autoTable(doc, { startY: doc.lastAutoTable.finalY + 6, head: [['Descripción', 'Cantidad', 'Unidad', 'P. unitario', 'Total']], body, foot, theme: 'grid', styles: { fontSize: 9 }, headStyles: { fillColor: [15, 94, 99] }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'center' }, 3: { halign: 'right' }, 4: { halign: 'right' } }, footStyles: { fillColor: [255, 226, 212], textColor: 20, halign: 'right' } });
  autoTable(doc, { startY: doc.lastAutoTable.finalY + 6, head: [['Despacho', 'Resistencia', 'Volumen']], body: V.map((v, i) => ['Viaje ' + (i + 1), "f'c " + v.fc + ' kg/cm2', fmtN(v.m3) + ' m3']), theme: 'grid', styles: { fontSize: 8.5 }, headStyles: { fillColor: [107, 98, 90] }, tableWidth: 110, columnStyles: { 2: { halign: 'right' } } });
  y = doc.lastAutoTable.finalY + 8; if (y > 250) { doc.addPage(); y = 20; }
  if (P.comp) { const C = comparativo(R, P, CFG), hh = h => safe(hrs(h)); autoTable(doc, { startY: y, head: [['Comparativo', C.man ? 'Fundido a mano' : 'Con concretera', 'Hormigón premezclado']], body: [['Cemento', fmtN(Math.ceil(C.ob.cem), 0) + ' sacos', 'incluido'], ['Arena / ripio / agua', `${fmtN(C.ob.are)} / ${fmtN(C.ob.rip)} / ${fmtN(C.ob.agu)} m3`, 'incluido'], ['Materiales', money(C.matO), money(R.horm)], ['Mano de obra y equipo', money(C.moO + C.eqO), money(C.moP + R.bomba)], ['Tiempo de fundición', `${hh(C.hO)} (${C.dO} día${C.dO === 1 ? '' : 's'}, ${C.pO} personas)`, `${hh(C.hP)} (${C.dP} día${C.dP === 1 ? '' : 's'}, ${C.pP} personas)`], ['Resistencia garantizada', 'No', 'Sí']], foot: [['Costo total sin IVA', money(C.totO), money(C.totP)]], theme: 'grid', styles: { fontSize: 8.5, cellPadding: 1.5 }, headStyles: { fillColor: [15, 94, 99] }, footStyles: { fillColor: [255, 226, 212], textColor: 20 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } } }); y = doc.lastAutoTable.finalY + 7; if (y > 230) { doc.addPage(); y = 20; } }
  if (y > 228) { doc.addPage(); y = 20; }
  doc.setFontSize(8.5); doc.setTextColor(60); doc.setFont('helvetica', 'bold'); doc.text('Condiciones', 14, y); doc.setFont('helvetica', 'normal'); y += 5;
  [`Volumen calculado: ${R.E.some(x => x.el.tipo === 'aliv') ? `losa alivianada con factor de obra ${fmtN((num(CFG.fLosa) || 0.15), 3)} m3/m2 (20 cm); ` : ''}otros elementos con desperdicio y ${CFG.contr}% de contracción, redondeado a ${CFG.redondeo} m3. Mixer de ${CFG.mixer} m3.`, ...String(CFG.cond || '').split('\n').filter(s => s.trim())].forEach(t => { const L = doc.splitTextToSize(safe('• ' + t), W - 28); if (y + L.length * 4.2 > 240) { doc.addPage(); y = 20; } doc.text(L, 14, y); y += L.length * 4.2 + 0.8; });
  const PG = String(CFG.pago || '').split('\n').filter(s => s.trim());
  if (PG.length) { y += 2; const lines = PG.map(t => doc.splitTextToSize(safe(t), W - 34)), hh = lines.reduce((s, l) => s + l.length * 4.2 + 1, 0) + 9; if (y + hh > 270) { doc.addPage(); y = 20; }
    doc.setDrawColor(194, 70, 27); doc.setFillColor(255, 243, 236); doc.roundedRect(12, y - 4, W - 24, hh, 2, 2, 'FD'); doc.setTextColor(150, 45, 10); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('FORMA DE PAGO' + (num(CFG.iva) ? ` (valores incluyen IVA ${CFG.iva}%)` : ''), 16, y + 1); y += 6;
    lines.forEach((l, i) => { doc.setFont('helvetica', i === 0 ? 'bold' : 'normal'); doc.setTextColor(i === 0 ? 150 : 40, i === 0 ? 45 : 40, i === 0 ? 10 : 40); doc.text(l, 16, y); y += l.length * 4.2 + 1; }); y += 4; doc.setTextColor(25); doc.setFont('helvetica', 'normal'); }
  doc.setFontSize(8.5); doc.setTextColor(60); doc.text(safe('Por la favorable acogida a la presente proforma, expreso mis sinceros agradecimientos. Atentamente,'), 14, y + 2); y += 4;
  y += 2; if (y > 246) { doc.addPage(); y = 24; }
  const fy = y + 26, cx = 60;
  if (firmaI) { const [w, h] = dim(firmaI, 50, 20); doc.addImage(firmaI, 'PNG', cx - w / 2, fy - h - 1, w, h); }
  if (sello) { const [w, h] = dim(sello, 34, 34); doc.addImage(sello, 'PNG', cx + 26, fy - h + 2, w, h); }
  doc.setDrawColor(120); doc.line(cx - 32, fy, cx + 32, fy); doc.setTextColor(25); doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.text(safe(CFG.firma || 'Firma autorizada'), cx, fy + 5, { align: 'center' }); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(safe(CFG.cargo || ''), cx, fy + 9.5, { align: 'center' }); doc.text(safe(CFG.empresa || ''), cx, fy + 14, { align: 'center' });
  doc.line(W - 80, fy, W - 20, fy); doc.text(safe('Recibí conforme: ' + (P.cliente || 'Cliente')), W - 50, fy + 5, { align: 'center' }); if (P.ci) doc.text(safe('RUC / CI ' + P.ci), W - 50, fy + 9.5, { align: 'center' });
  const np = doc.getNumberOfPages(); for (let i = 1; i <= np; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(140); doc.text(safe('Generado con HormiCalc, app del Ing. Jefferson Aldair Carvajal Pérez. Todos los derechos reservados.'), 14, 290); doc.text(i + ' / ' + np, W - 14, 290, { align: 'right' }); }
  const name = ('Proforma_' + nro + '_' + (P.cliente || 'cliente')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
  if (NATIVE) await shareFile(name, doc.output('datauristring').split(',')[1], true); else doc.save(name);
  render();
}


function verificar() {
  const P = cur(), R = resumen(P, CFG), V = despacho(R, CFG); if (!V.length) { toast('No hay hormigón para despachar'); return; }
  if (!confirmDel) { confirmDel = true; const b = $('#verif'); if (b) b.textContent = '¿Confirma que el pago está recibido? Toque otra vez'; setTimeout(() => { confirmDel = false; }, 4000); return; } confirmDel = false;
  if (!P.num) { P.num = CFG.num; CFG.num = +CFG.num + 1; }
  const fecha = P.gFecha || hoy(), [hh, mm] = String(P.gHora || '08:00').split(':').map(Number), intv = num(P.gInt) || 60, pro = (CFG.pref ?? 'HB-') + String(P.num).padStart(5, '0');
  const factor = R.ped ? (R.total + (P.incB ? 0 : 0)) / R.ped : 0;
  P.guias = V.map((v, i) => (CFG.pGD ?? 'GD-') + String(+CFG.numGD + i).padStart(5, '0')); CFG.numGD = +CFG.numGD + V.length;
  V.forEach((v, i) => { const g = guiaViaje(v, CFG), tm = hh * 60 + mm + i * intv; REG.push({ id: 'r' + nid(), q: P.id, fecha, hora: String(Math.floor(tm / 60) % 24).padStart(2, '0') + ':' + String(tm % 60).padStart(2, '0'), guia: P.guias[i], pro, cliente: P.cliente || '', ci: P.ci || '', obra: P.obra || '', ubic: P.ubic || '', fc: v.fc, m3: v.m3, cem: g.cem, are: g.are, rip: g.rip, agu: g.agu, adi: g.adi, peso: g.pesoH, valor: Math.round(v.m3 * factor * 100) / 100, placa: P.gPlaca || '', chofer: P.gChofer || '' }); });
  P.verif = { fecha, ts: Date.now() }; saveReg(); saveCfg(); save(); render(); toast('Venta verificada y guardada en el registro');
}
function anularV() {
  const P = cur(); if (!confirmDel) { confirmDel = true; const b = $('#anulaV'); if (b) b.textContent = 'Toque otra vez para anular (se quita del registro)'; setTimeout(() => { confirmDel = false; }, 4000); return; } confirmDel = false;
  REG = REG.filter(r => r.q !== P.id); delete P.verif; saveReg(); save(); render(); toast('Verificación anulada');
}
function vReg() {
  const dia = REG.filter(r => r.fecha === regF).sort((a, b) => (a.hora + a.guia).localeCompare(b.hora + b.guia)), mes = regF.slice(0, 7), M = REG.filter(r => r.fecha.slice(0, 7) === mes);
  const sum = (L, k) => L.reduce((s, r) => s + num(r[k]), 0), porFc = L => { const o = {}; L.forEach(r => { o[r.fc] = (o[r.fc] || 0) + num(r.m3); }); return Object.entries(o).map(([k, v]) => `f'c ${k}: ${fmtN(v)} m³`).join(' · ') || '—'; };
  const dias = {}; M.forEach(r => { const d = dias[r.fecha] = dias[r.fecha] || { m3: 0, val: 0, v: 0, cem: 0 }; d.m3 += num(r.m3); d.val += num(r.valor); d.v++; d.cem += num(r.cem); });
  return `<h2>Registro diario de despachos</h2><div class="row" style="align-items:end;gap:8px"><label class="f" style="flex:1">Fecha<input type="date" id="regF" value="${regF}"></label><button class="btn sm alt" data-regd="-1">◀</button><button class="btn sm alt" data-regd="1">▶</button><button class="btn sm alt" data-regd="0">Hoy</button></div>
  <div class="card"><div class="g2"><div><div class="hint" style="margin:0">Hormigón despachado</div><div class="res">${m3(sum(dia, 'm3'))}</div><div class="hint">${dia.length} viaje${dia.length === 1 ? '' : 's'} · ${porFc(dia)}</div></div><div><div class="hint" style="margin:0">Ventas del día</div><div class="res">${money(sum(dia, 'valor'))}</div></div>
  <div><div class="hint" style="margin:0">Cemento</div><div class="res">${fmtN(sum(dia, 'cem') / 50, 1)} sacos</div><div class="hint">${fmtN(sum(dia, 'cem') / 1000, 2)} t</div></div><div><div class="hint" style="margin:0">Arena · Ripio · Agua</div><div class="res" style="font-size:16px">${fmtN(sum(dia, 'are') / 1000, 2)} t · ${fmtN(sum(dia, 'rip') / 1000, 2)} t · ${fmtN(sum(dia, 'agu') / 1000, 2)} m³</div><div class="hint">aditivo ${fmtN(sum(dia, 'adi'), 1)} L</div></div></div></div>
  ${dia.length ? `<div class="scroll"><table class="tb"><thead><tr><th>Hora · Guía</th><th>Cliente / obra</th><th>Hormigón</th><th>Valor</th></tr></thead><tbody>${dia.map(r => `<tr><td>${esc(r.hora)}<br><small style="color:var(--mut)">${esc(r.guia)}</small></td><td>${esc(r.cliente || '-')}<br><small style="color:var(--mut)">${esc([r.obra, r.placa].filter(Boolean).join(' · '))}</small></td><td>${fmtN(r.m3)} m³<br><small style="color:var(--mut)">f'c ${r.fc} · ${fmtN(r.cem / 50, 1)} sacos</small></td><td>${money(r.valor)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">No hay ventas verificadas en esta fecha.</p>'}
  <h2>Resumen de ${new Date(mes + '-15').toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })}</h2>
  <div class="card"><div class="g2"><div><div class="hint" style="margin:0">Hormigón del mes</div><div class="res">${m3(sum(M, 'm3'))}</div><div class="hint">${porFc(M)}</div></div><div><div class="hint" style="margin:0">Ventas del mes</div><div class="res">${money(sum(M, 'valor'))}</div><div class="hint">${M.length} viajes · ${fmtN(sum(M, 'cem') / 50, 0)} sacos de cemento</div></div></div>
  ${Object.keys(dias).length ? `<table class="tb" style="margin-top:8px"><thead><tr><th>Día</th><th>Viajes</th><th>m³</th><th>Valor</th></tr></thead><tbody>${Object.entries(dias).sort().map(([d, x]) => `<tr data-regday="${d}" style="cursor:pointer"><td>${d.slice(8)}</td><td>${x.v}</td><td>${fmtN(x.m3)}</td><td>${money(x.val)}</td></tr>`).join('')}</tbody></table>` : ''}</div>
  <button class="btn alt w" id="regCsv">Exportar el mes a Excel</button><p class="hint">Solo entran las ventas marcadas como verificadas (pago recibido), en la fecha de despacho.</p>`;
}
function regCsv() {
  const mes = regF.slice(0, 7), L = REG.filter(r => r.fecha.slice(0, 7) === mes).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const rows = [['Fecha', 'Hora', 'Guía', 'Proforma', 'Cliente', 'RUC/CI', 'Obra', 'Ubicación', "f'c", 'm3', 'Cemento kg', 'Sacos', 'Arena kg', 'Ripio kg', 'Agua L', 'Aditivo L', 'Peso kg', 'Valor USD', 'Placa', 'Chofer']];
  L.forEach(r => rows.push([r.fecha, r.hora, r.guia, r.pro, r.cliente, r.ci, r.obra, r.ubic, r.fc, r.m3, r.cem, r.cem / 50, r.are, r.rip, r.agu, r.adi, r.peso, r.valor, r.placa, r.chofer]));
  shareFile('Registro_despachos_' + mes + '.csv', '﻿' + rows.map(r => r.map(v => typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n'));
}
async function guiasPdf() {
  toast('Generando guías…');
  const { jsPDF } = await import('jspdf'); const autoTable = (await import('jspdf-autotable')).default;
  const P = cur(), R = resumen(P, CFG), V = despacho(R, CFG); if (!V.length) { toast('No hay viajes'); return; } if (!P.verif) { toast('Primero marque la venta como verificada'); return; }
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, logo = LS('hc_logo') || LOGO_CAPECONS, logo2 = LS('hc_logo2') || LOGO_BANDERA, sello = LS('hc_sello');
  const dim = (u, mw, mh) => { const p = doc.getImageProperties(u), s = Math.min(mw / p.width, mh / p.height); return [p.width * s, p.height * s]; };
  const [hh, mm] = String(P.gHora || '08:00').split(':').map(Number), intv = num(P.gInt) || 60, fecha = (P.verif && P.verif.fecha) || P.gFecha || hoy();
  const nums = [];
  V.forEach((v, i) => {
    if (i) doc.addPage();
    const g = guiaViaje(v, CFG), nro = (P.guias || [])[i] || ((CFG.pGD ?? 'GD-') + '?'); nums.push(nro);
    const tm = hh * 60 + mm + i * intv, hs = String(Math.floor(tm / 60) % 24).padStart(2, '0') + ':' + String(tm % 60).padStart(2, '0');
    doc.setFillColor(194, 70, 27); doc.rect(0, 0, W, 26, 'F'); let tx = 14;
    if (logo) { const [w, h] = dim(logo, 28, 18); doc.setFillColor(255, 255, 255); doc.roundedRect(12, 4, w + 4, 18, 2, 2, 'F'); doc.addImage(logo, 'PNG', 14, 4 + (18 - h) / 2, w, h); tx = 20 + w; }
    if (logo2) { const [w, h] = dim(logo2, 30, 18); doc.setFillColor(255, 255, 255); doc.roundedRect(W - 16 - w, 4, w + 4, 18, 2, 2, 'F'); doc.addImage(logo2, 'PNG', W - 14 - w, 4 + (18 - h) / 2, w, h); }
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(safe(CFG.empresa || ''), tx, 11); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.text(safe([CFG.ruc && 'RUC ' + CFG.ruc, CFG.dir].filter(Boolean).join('  ·  ')), tx, 16); doc.text(safe([CFG.tel && 'Tel. ' + CFG.tel, CFG.mail].filter(Boolean).join('  ·  ')), tx, 20);
    doc.setTextColor(25); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('GUÍA DE DESPACHO ' + safe(nro), 14, 35); doc.setFontSize(10); doc.text(`Viaje ${i + 1} de ${V.length}`, W - 14, 35, { align: 'right' });
    autoTable(doc, { startY: 40, theme: 'grid', styles: { fontSize: 9, cellPadding: 1.8 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 245, 241] }, 2: { fontStyle: 'bold', cellWidth: 34, fillColor: [248, 245, 241] } },
      body: [['Cliente', safe(P.cliente || '-'), 'RUC / CI', safe(P.ci || '-')], ['Obra', safe(P.obra || '-'), 'Teléfono', safe(P.tel || '-')], ['Ubicación', safe(P.ubic || '-'), 'Fecha', safe(fecha)], ['Placa mixer', safe(P.gPlaca || '____________'), 'Chofer', safe(P.gChofer || '____________')], ['Proforma', P.num ? safe((CFG.pref ?? 'HB-') + String(P.num).padStart(5, '0')) : '-', 'Hora de salida', hs]] });
    autoTable(doc, { startY: doc.lastAutoTable.finalY + 4, theme: 'grid', head: [['Producto', 'Resistencia', 'Volumen', 'Asentamiento', 'Peso aprox. del hormigón']], body: [['Hormigón premezclado', `f'c ${v.fc} kg/cm2`, fmtN(v.m3) + ' m3', safe((P.gSlump || '10 ± 2') + ' cm'), fmtN(g.pesoH, 0) + ' kg (' + fmtN(g.pesoH / 1000, 2) + ' t)']], styles: { fontSize: 9.5, halign: 'center' }, headStyles: { fillColor: [15, 94, 99] } });
    autoTable(doc, { startY: doc.lastAutoTable.finalY + 4, theme: 'grid', head: [['Dosificación de la carga', 'Por m3', 'En este viaje (' + fmtN(v.m3) + ' m3)', 'Peso']],
      body: [['Cemento', fmtN(g.d[0], 0) + ' kg', fmtN(g.cem, 0) + ' kg = ' + fmtN(g.sacos, 1) + ' sacos de 50 kg', fmtN(g.cem, 0) + ' kg'], ['Arena', fmtN(g.d[1], 0) + ' kg', fmtN(g.are, 0) + ' kg', fmtN(g.are, 0) + ' kg'], ['Ripio / piedra triturada', fmtN(g.d[2], 0) + ' kg', fmtN(g.rip, 0) + ' kg', fmtN(g.rip, 0) + ' kg'], ['Agua', fmtN(g.d[3], 0) + ' L', fmtN(g.agu, 0) + ' L', fmtN(g.agu, 0) + ' kg'], ...(g.d[4] ? [['Aditivo plastificante', fmtN(g.d[4], 1) + ' L', fmtN(g.adi, 1) + ' L', fmtN(g.adi * 1.2, 0) + ' kg']] : [])],
      foot: [['Peso total de materiales cargados', '', '', fmtN(g.pesoMat, 0) + ' kg']], styles: { fontSize: 9.5 }, headStyles: { fillColor: [107, 98, 90] }, footStyles: { fillColor: [255, 226, 212], textColor: 20 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } });
    let y = doc.lastAutoTable.finalY + 6;
    autoTable(doc, { startY: y, theme: 'grid', body: [['Hora de llegada a obra', '', 'Inicio de descarga', ''], ['Fin de descarga', '', 'Agua añadida en obra (L)', ''], ['Observaciones', { content: '', colSpan: 3, styles: { minCellHeight: 14 } }]], styles: { fontSize: 9, cellPadding: 2.2 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 44, fillColor: [248, 245, 241] }, 2: { fontStyle: 'bold', cellWidth: 44, fillColor: [248, 245, 241] } } });
    y = doc.lastAutoTable.finalY + 4; doc.setFontSize(7.5); doc.setTextColor(90);
    doc.text(doc.splitTextToSize(safe('El agua añadida en obra a pedido del cliente reduce la resistencia del hormigón y es responsabilidad de quien la solicita. Descargar dentro de 90 minutos desde la salida de planta. El cliente recibe conforme el volumen y la resistencia indicados.'), W - 28), 14, y);
    const fy = Math.max(y + 34, 240); doc.setTextColor(25); doc.setFontSize(8.5); doc.setDrawColor(120);
    if (sello) { const [w, h] = dim(sello, 28, 28); doc.addImage(sello, 'PNG', 30, fy - h - 2, w, h); }
    [['Despachado por (planta)', 22], ['Chofer del mixer', 84], ['Recibí conforme (cliente)', 146]].forEach(([t, x]) => { doc.line(x, fy, x + 46, fy); doc.text(safe(t), x + 23, fy + 4.5, { align: 'center' }); });
    doc.text(safe('Nombre y C.I.: ____________'), 169, fy + 9, { align: 'center' });
    doc.setFontSize(7); doc.setTextColor(140); doc.text(safe('Generado con HormiCalc, app del Ing. Jefferson Aldair Carvajal Pérez. Todos los derechos reservados.'), 14, 290); doc.text(safe('Original: cliente · Copia: planta'), W - 14, 290, { align: 'right' });
  });
  const name = ('Guias_' + nums[0] + (nums.length > 1 ? '_a_' + nums[nums.length - 1] : '') + '_' + (P.cliente || 'cliente')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
  if (NATIVE) await shareFile(name, doc.output('datauristring').split(',')[1], true); else doc.save(name);
  render();
}
function waText() {
  const P = cur(), R = resumen(P, CFG), B = P.incB ? costoB(R) : [], tb = B.reduce((s, x) => s + x[1] * x[3], 0);
  return [`*${CFG.empresa || 'Cotización de hormigón'}*`, P.cliente ? 'Cliente: ' + P.cliente : '', P.obra ? 'Obra: ' + P.obra + (P.ubic ? ' — ' + P.ubic : '') : '', '',
    ...R.E.map(({ el, r }) => `• ${el.nom || TIPOS[el.tipo].n}${r.q > 1 ? ' ×' + fmtN(r.q, 0) : ''}: ${fmtN(r.neto)} m³ (f'c ${+el.fc || TIPOS[el.tipo].fc})`), '',
    ...R.grupos.map(g => `Hormigón f'c ${g.fc}: ${fmtN(g.ped)} m³ × ${money(g.pu)} = ${money(g.sub)}`), R.bomba ? `Bomba: ${money(R.bomba)}` : '', R.transp ? `Transporte: ${money(R.transp)}` : '', ...B.map(x => `${x[0]}: ${fmtN(x[1])} ${x[2]} = ${money(x[1] * x[3])}`), R.desc ? `Descuento: −${money(R.desc)}` : '', R.iva ? `IVA: ${money(R.iva)}` : '',
    `*TOTAL: ${money(R.total + tb * (1 + num(CFG.iva) / 100))}*`, `Despacho en ${R.viajes} viaje(s) de mixer de ${CFG.mixer} m³.`, CFG.tel ? 'Contacto: ' + CFG.tel : ''].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n');
}
async function wa() { const t = waText(); try { await Share.share({ title: 'Cotización', text: t, dialogTitle: 'Enviar cotización' }); } catch (e) { const a = document.createElement('a'); a.href = 'https://wa.me/?text=' + encodeURIComponent(t); a.target = '_blank'; a.click(); } }
function csv() {
  const P = cur(), R = resumen(P, CFG), rows = [['Elemento', 'Tipo', 'Medidas', 'Cantidad', "f'c", 'Desperdicio %', 'Área m2', 'Vol. neto m3', 'Vol. con factores m3']];
  R.E.forEach(({ el, r }) => rows.push([el.nom || TIPOS[el.tipo].n, TIPOS[el.tipo].n, medidas(el), r.q, +el.fc || TIPOS[el.tipo].fc, r.desp, r.area, r.neto, r.total]));
  rows.push([], ["f'c", 'Neto m3', 'A pedir m3', 'Viajes', 'P. unit.', 'Subtotal']); R.grupos.forEach(g => rows.push([g.fc, g.neto, g.ped, g.viajes, g.pu, g.sub]));
  rows.push([], ['Total', R.total]);
  shareFile('Cotizacion_' + (P.cliente || 'hormigon').replace(/[^A-Za-z0-9]+/g, '_') + '.csv', '﻿' + rows.map(r => r.map(v => typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n'));
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const rd = e.target.closest('[data-regday]'); if (rd) { regF = rd.dataset.regday; render(); scrollTo(0, 0); return; }
  const b = e.target.closest('button,[data-ed],[data-mur],[data-los]'); if (!b) return;
  if (b.dataset.v) { view = b.dataset.v; render(); scrollTo(0, 0); }
  else if (b.dataset.add) openEl(null, b.dataset.add);
  else if (b.dataset.ed) openEl(b.dataset.ed);
  else if (b.dataset.mur) openMur(b.dataset.mur);
  else if (b.dataset.los) { losId = b.dataset.los; render(); scrollTo(0, 0); }
  else if (b.id === 'losN') { const L = { id: 'l' + nid(), fecha: hoy(), cliente: '', tel: '', obra: '', ubic: '', t: '15', fc: 210, bomba: false, partes: [{ id: 'p' + nid(), f: 'rect', a: '', b: '', q: 1 }] }; LOS.push(L); saveLos(); losId = L.id; render(); }
  else if (b.id === 'losB') { losId = null; render(); }
  else if (b.dataset.padd) { const L = curLos(); L.partes.push({ id: 'p' + nid(), f: b.dataset.padd, a: '', b: '', c: '', q: 1, nom: b.dataset.padd === 'vol' ? 'Volado' : '', ...({ esc: { a: '1', b: '16', c: '0.28', d: '0.18', e: '0.15' }, mcol: { a: '0.40', b: '0.40' }, vig: { b: '0.25', c: '0.20' } }[b.dataset.padd] || {}) }); saveLos(); render(); }
  else if (b.dataset.pdel) { const L = curLos(); L.partes = L.partes.filter(x => x.id !== b.dataset.pdel); saveLos(); render(); }
  else if (b.id === 'losX') { if (!confirmDel) { confirmDel = true; b.textContent = 'Toca otra vez para borrar'; setTimeout(() => { confirmDel = false; }, 3000); return; } confirmDel = false; LOS = LOS.filter(x => x.id !== losId); losId = null; saveLos(); render(); toast('Losa borrada'); }
  else if (b.id === 'losWa') { const L = curLos(), t = String(L.tel || '').replace(/\D/g, ''), n = t ? (t.startsWith('593') ? t : '593' + t.replace(/^0/, '')) : ''; window.open(`https://wa.me/${n}?text=${encodeURIComponent(lTxt(L))}`, '_blank'); }
  else if (b.id === 'losP') { const L = curLos(), r = losaReg(L, CFG); if (!(r.area > 0)) { toast('Primero mide la losa'); return; } const q = nueva(); Object.assign(q, { cliente: L.cliente, tel: L.tel, ci: L.ci, mail: L.mail, obra: L.obra, ubic: L.ubic, losaT: L.t, partes: JSON.parse(JSON.stringify(L.partes || [])), bomba: !!L.bomba, incB: true, els: [...(r.aBlq > 0 ? [{ id: 'e' + nid(), tipo: 'aliv', fc: +L.fc || 210, q: 1, nom: `Losa alivianada ${fmtN(r.aBlq)} m² (bloque ${L.t} cm)`, v: { L: Math.round(r.aBlq * 1000) / 1000, A: 1, e: r.e } }] : []), ...(r.aMaz > 0 ? [{ id: 'e' + nid(), tipo: 'otr', fc: +L.fc || 210, q: 1, desp: 0, sinContr: true, nom: `Macizados sin bloque ${fmtN(r.aMaz)} m² × ${fmtN(r.e)} m`, v: { V: Math.round(r.vMaz * 1000) / 1000 } }] : []), ...(L.partes || []).filter(x => (FORMAS[x.f] || {}).g === 'v' && parteVol(x) > 0).map(x => ({ id: 'e' + nid(), tipo: 'otr', fc: +L.fc || 210, q: 1, desp: 0, sinContr: true, nom: x.nom || FORMAS[x.f].n, v: { V: Math.round(parteVol(x) * 1000) / 1000 } }))] }); Q.push(q); curId = q.id; save(); view = 'res'; render(); scrollTo(0, 0); toast('Proforma lista'); }
  else if (b.id === 'addEl') sheet(`<h3>¿Qué elemento?</h3>${tiposGrid()}`);
  else if (b.id === 'addMur') openMur(null);
  else if (b.id === 'lrAdd') { const LR = window.__lr, a = num(LR.a); if (!(a > 0)) { toast('Escribe el área de la losa'); return; } const e = { 10: 0.15, 15: 0.20, 20: 0.25 }[LR.t]; upd(p => { p.els.push({ id: 'e' + nid(), tipo: 'aliv', fc: 210, q: 1, nom: `Losa ${fmtN(a)} m² (bloque ${LR.t} cm)`, v: { L: a, A: 1, e } }); }); toast('Losa agregada a la cotización'); }
  else if (b.id === 'pjB') openQ();
  else if (b.dataset.open) { curId = b.dataset.open; save(); close(); render(); }
  else if (b.dataset.dup) { const s = Q.find(q => q.id === b.dataset.dup), c = { ...JSON.parse(JSON.stringify(s)), id: 'q' + nid(), fecha: hoy(), num: null, cliente: s.cliente ? s.cliente + ' (copia)' : '' }; Q.push(c); curId = c.id; save(); close(); render(); toast('Cotización copiada'); }
  else if (b.dataset.delq) { const id = b.dataset.delq; Q = Q.filter(q => q.id !== id); if (curId === id) curId = Q[Q.length - 1].id; save(); openQ(); render(); }
  else if (b.id === 'newQ') { const q = nueva(); Q.push(q); curId = q.id; save(); close(); view = 'els'; render(); }
  else if (b.dataset.delr) { CFG.res.splice(+b.dataset.delr, 1); saveCfg(); render(); }
  else if (b.id === 'addR') { CFG.res.push({ fc: 350, p: 165 }); saveCfg(); render(); }
  else if (b.id === 'rstP') { const keep = { empresa: CFG.empresa, ruc: CFG.ruc, dir: CFG.dir, tel: CFG.tel, mail: CFG.mail, num: CFG.num }; CFG = { ...JSON.parse(JSON.stringify(CFG0)), ...keep }; saveCfg(); render(); toast('Valores de referencia restaurados'); }
  else if (b.dataset.modo) { CFG.modoObra = b.dataset.modo; saveCfg(); render(); }
  else if (b.dataset.imgx) { localStorage.removeItem('hc_' + b.dataset.imgx); render(); }
  else if (b.id === 'verif') verificar();
  else if (b.id === 'anulaV') anularV();
  else if (b.dataset.regd !== undefined) { const k = +b.dataset.regd; if (!k) regF = hoy(); else { const d = new Date(regF + 'T12:00'); d.setDate(d.getDate() + k); regF = d.toISOString().slice(0, 10); } render(); }
  else if (b.id === 'regCsv') regCsv();
  else if (b.id === 'guias') guiasPdf().catch(x => { console.error(x); toast('No se pudo crear las guías'); });
  else if (b.id === 'pdf') pdf().catch(x => { console.error(x); toast('No se pudo crear la proforma'); });
  else if (b.id === 'wa') wa();
  else if (b.id === 'csv') csv();
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.los) { e.preventDefault(); losId = e.target.dataset.los; render(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && (e.target.dataset.ed || e.target.dataset.mur)) { e.preventDefault(); e.target.dataset.ed ? openEl(e.target.dataset.ed) : openMur(e.target.dataset.mur); } });
let confirmDel = false;
let tmr = null; const later = (fn, ms = 450) => { clearTimeout(tmr); tmr = setTimeout(fn, ms); };
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (t.closest('#sh')) return;
  if (d.q) { cur()[d.q] = d.q === 'desc' ? num(t.value) : t.value; save(); if (d.q === 'desc') later(render); else $('#pjn').textContent = (cur().cliente || 'Cotización nueva') + (cur().obra ? ' · ' + cur().obra : ''); }
  else if (d.c) { const TX = ['pGD', 'empresa', 'ruc', 'dir', 'tel', 'mail', 'bombaModo', 'firma', 'cargo', 'pref', 'cond', 'pago', 'incluye', 'ciudad']; CFG[d.c] = TX.includes(d.c) ? t.value : num(t.value); saveCfg(); if (t.tagName === 'SELECT') render(); else if (!TX.includes(d.c)) later(render); }
  else if (d.m) { CFG.mat[d.m] = num(t.value); saveCfg(); }
  else if (t.id === 'losQ') { losQ = t.value; later(render, 250); }
  else if (d.lo) { curLos()[d.lo] = t.value; saveLos(); }
  else if (d.pa) { const [id, k] = d.pa.split(':'), x = curLos().partes.find(p => p.id === id); if (x) { x[k] = t.value; saveLos(); if (k !== 'nom') later(render, 350); } }
  else if (t.id === 'lrA') { window.__lr.a = t.value; $('#lrR').innerHTML = lrHtml(losaRapida(num(t.value), window.__lr.t, CFG)); }
  else if (d.dp) { const [fc, k] = d.dp.split(':'); CFG.dosP = { ...(CFG.dosP || {}) }; CFG.dosP[fc] = [...(CFG.dosP[fc] || [0, 0, 0, 0, 0])]; CFG.dosP[fc][+k] = num(t.value); saveCfg(); }
  else if (d.bl) { CFG.bLosa = { ...(CFG.bLosa || {}), [d.bl]: num(t.value) }; saveCfg(); }
  else if (d.rf !== undefined) { CFG.res[+d.rf].fc = num(t.value); saveCfg(); }
  else if (d.rp !== undefined) { CFG.res[+d.rp].p = num(t.value); saveCfg(); later(() => totales(resumen(cur(), CFG)), 300); }
});
async function subirImg(k, file) {
  const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
  const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; });
  const s = Math.min(1, 700 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0, cv.width, cv.height);
  if (!k.startsWith('logo')) { const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 200) p[i + 3] = 0; else if (m > 150) p[i + 3] = Math.round(255 * (200 - m) / 50); } g.putImageData(d, 0, 0); }
  try { LS('hc_' + k, cv.toDataURL('image/png')); toast('Imagen guardada'); } catch (e) { toast('Imagen muy grande'); }
  render();
}
document.addEventListener('change', e => {
  const t = e.target; if (t.closest('#sh')) return;
  if (t.dataset.img && t.files && t.files[0]) { subirImg(t.dataset.img, t.files[0]); return; }
  if ('bomba' in t.dataset) upd(p => { p.bomba = t.checked; });
  else if ('incb' in t.dataset) upd(p => { p.incB = t.checked; });
  else if ('comp' in t.dataset) upd(p => { p.comp = t.checked; });
  else if (t.id === 'regF' && t.value) { regF = t.value; render(); }
  else if ('losT' in t.dataset) { curLos().t = t.value; saveLos(); render(); }
  else if ('losFc' in t.dataset) { curLos().fc = +t.value; saveLos(); render(); }
  else if ('losB' in t.dataset) { curLos().bomba = t.checked; saveLos(); render(); }
  else if (t.id === 'lrT') { window.__lr.t = t.value; $('#lrR').innerHTML = lrHtml(losaRapida(num(window.__lr.a), t.value, CFG)); }
  else if (t.dataset.c === 'bombaModo') { CFG.bombaModo = t.value; saveCfg(); render(); }
});
render();
if (NATIVE) App.addListener('backButton', () => { if (!$('#ov').hidden) { close(); return; } if (view !== 'els') { view = 'els'; render(); return; } App.minimizeApp(); });

/* Pantalla de autoría al abrir */
setTimeout(() => { const sp = document.getElementById('splash'); if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 600); } }, 2500);
