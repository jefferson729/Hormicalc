// Fórmulas de HormiCalc: elementos, áreas, volúmenes, factores, bloques, piedra y presupuesto.
// Medidas en metros. Volúmenes en m³.
const sq = x => x * x;
export const TIPOS = {
  losa: { n: 'Losa maciza', ic: 'losa', fc: 210, desp: 5, f: [['L', 'Largo', 5], ['A', 'Ancho', 4], ['e', 'Espesor', 0.15]], area: v => v.L * v.A, vol: v => v.L * v.A * v.e },
  aliv: { n: 'Losa alivianada', ic: 'aliv', fc: 210, desp: 0, sinContr: true, f: [['L', 'Largo', 10], ['A', 'Ancho', 8], ['e', 'Espesor total', 0.20], ['lo', 'Loseta (capa de compresión)', 0.05], ['nv', 'Ancho de nervio', 0.10], ['sp', 'Separación entre ejes de nervios', 0.50]],
    // Regla de planta: m³ = área × espesor × coeficiente. Con 0,15 m³/m² en 20 cm el coeficiente es 0,75 (Hormijem usa 0,725).
    area: v => v.L * v.A, vol: (v, cfg) => v.L * v.A * v.e * ((num((cfg || {}).fLosa) || 0.15) / 0.20),
    teor: v => { const fr = sq(Math.max(0, v.sp - v.nv) / v.sp); return v.L * v.A * (v.lo + Math.max(0, v.e - v.lo) * (1 - fr)); },
    bloques: v => v.L * v.A / sq(v.sp) * Math.max(0, v.sp - v.nv) / 0.20 },
  cpi: { n: 'Contrapiso', ic: 'cpi', fc: 180, desp: 5, f: [['L', 'Largo', 10], ['A', 'Ancho', 8], ['e', 'Espesor de hormigón', 0.08], ['ep', 'Espesor de empedrado (0 = sin piedra)', 0.15]], area: v => v.L * v.A, vol: v => v.L * v.A * v.e, piedra: v => v.L * v.A * (v.ep || 0) },
  zap: { n: 'Zapata aislada', ic: 'zap', fc: 210, desp: 8, f: [['L', 'Largo', 1.2], ['B', 'Ancho', 1.2], ['h', 'Altura', 0.30]], vol: v => v.L * v.B * v.h },
  zco: { n: 'Zapata corrida / cimiento', ic: 'zco', fc: 180, desp: 8, f: [['Lg', 'Longitud', 10], ['B', 'Ancho', 0.60], ['h', 'Altura', 0.30]], vol: v => v.Lg * v.B * v.h },
  col: { n: 'Columna rectangular', ic: 'col', fc: 210, desp: 3, f: [['b', 'Lado b', 0.30], ['t', 'Lado t', 0.30], ['H', 'Altura', 2.70]], vol: v => v.b * v.t * v.H },
  colc: { n: 'Columna circular', ic: 'colc', fc: 210, desp: 3, f: [['D', 'Diámetro', 0.30], ['H', 'Altura', 2.70]], vol: v => Math.PI * sq(v.D) / 4 * v.H },
  vig: { n: 'Viga / cadena', ic: 'vig', fc: 210, desp: 3, f: [['b', 'Base', 0.25], ['h', 'Altura', 0.30], ['Lg', 'Longitud', 10]], vol: v => v.b * v.h * v.Lg },
  mur: { n: 'Muro de hormigón', ic: 'mur', fc: 210, desp: 4, f: [['Lg', 'Longitud', 5], ['H', 'Altura', 2.5], ['e', 'Espesor', 0.20]], area: v => v.Lg * v.H, vol: v => v.Lg * v.H * v.e },
  esc: { n: 'Escalera', ic: 'esc', fc: 210, desp: 5, f: [['an', 'Ancho', 1.0], ['ng', 'Número de gradas', 16], ['hu', 'Huella', 0.28], ['ch', 'Contrahuella', 0.18], ['e', 'Espesor de la losa (garganta)', 0.15]],
    area: v => v.an * Math.hypot(v.ng * v.hu, v.ng * v.ch), vol: v => v.ng * v.hu * v.ch / 2 * v.an + v.an * Math.hypot(v.ng * v.hu, v.ng * v.ch) * v.e },
  pav: { n: 'Pavimento / vereda / patio', ic: 'pav', fc: 210, desp: 4, f: [['L', 'Largo', 20], ['A', 'Ancho', 3], ['e', 'Espesor', 0.15]], area: v => v.L * v.A, vol: v => v.L * v.A * v.e },
  rpl: { n: 'Replantillo', ic: 'rpl', fc: 140, desp: 8, f: [['L', 'Largo', 10], ['A', 'Ancho', 1], ['e', 'Espesor', 0.05]], area: v => v.L * v.A, vol: v => v.L * v.A * v.e },
  duc: { n: 'Ducto cajón / embaulado', ic: 'duc', fc: 280, desp: 5, f: [['Lg', 'Longitud del ducto', 10], ['b', 'Ancho interior (luz) por celda', 1.50], ['h', 'Alto interior', 1.50], ['ns', 'Espesor losa superior', 0.20], ['ni', 'Espesor losa inferior', 0.20], ['ep', 'Espesor de paredes', 0.20], ['nc', 'Número de celdas', 1], ['ch', 'Chaflán interior (0 = sin chaflán)', 0.15]],
    area: v => v.Lg * ((Math.max(1, Math.round(v.nc)) * v.b) + (Math.max(1, Math.round(v.nc)) + 1) * v.ep),
    vol: v => { const n = Math.max(1, Math.round(v.nc)), B = n * v.b + (n + 1) * v.ep, H = v.h + v.ns + v.ni; return v.Lg * (B * H - n * v.b * v.h + n * 4 * v.ch * v.ch / 2); } },
  tan: { n: 'Cisterna / tanque', ic: 'tan', fc: 240, desp: 5, f: [['L', 'Largo interior', 3], ['A', 'Ancho interior', 2], ['H', 'Alto interior', 2], ['ep', 'Espesor de paredes', 0.20], ['ef', 'Espesor del fondo', 0.20], ['et', 'Espesor de tapa (0 = sin tapa)', 0.15]],
    vol: v => { const Le = v.L + 2 * v.ep, Ae = v.A + 2 * v.ep; return (Le * Ae - v.L * v.A) * v.H + Le * Ae * v.ef + Le * Ae * (v.et || 0); } },
  bor: { n: 'Bordillo', ic: 'bor', fc: 180, desp: 5, f: [['Lg', 'Longitud', 20], ['b', 'Ancho', 0.15], ['h', 'Alto', 0.40]], vol: v => v.Lg * v.b * v.h },
  otr: { n: 'Otro (volumen directo)', ic: 'otr', fc: 210, desp: 3, f: [['V', 'Volumen m³', 1]], vol: v => v.V },
};
export const DOSIF = { // por m³ de hormigón hecho en obra: sacos de 50 kg, arena m³, ripio m³, agua m³
  140: [6.0, 0.60, 0.85, 0.22], 180: [6.8, 0.58, 0.84, 0.22], 210: [7.5, 0.55, 0.82, 0.22], 240: [8.2, 0.52, 0.80, 0.21], 280: [9.2, 0.50, 0.77, 0.21], 300: [9.7, 0.48, 0.75, 0.21], 350: [10.8, 0.45, 0.72, 0.21],
};
export const CFG0 = {
  empresa: 'Hormigones y Prefabricados Bolívar S.A.', ruc: '0291526802001', dir: 'Vía Guaranda–Chimbo km 6, sector La Batea, Bolívar', tel: '098 391 9810', mail: 'capecons@hotmail.com', firma: 'Ing. Jefferson Aldair Carvajal Pérez', cargo: 'Gerente Hormigones y Prefabricados Bolívar S.A.', ciudad: 'Guaranda', pref: 'HB-', num: 1596, validez: 15, iva: 5,
  incluye: 'Incluye cemento, pétreos, aditivo, transporte en mixer, bomba de hormigón con tubería, operador de bomba y chofer de mixer; hormigón puesto en obra.',
  cond: 'El costo por m³ incluye el servicio de bombeo si el volumen por fundición es mayor a 15 m³.\nSi el volumen es menor a 15 m³ se cobrará un recargo de $80 por movilización y servicio de bomba.\nSi la tubería sobrepasa 40 metros se cobrará un valor adicional de $50; si supera 80 metros, un adicional de $80.\nSe deberá reservar la fecha y hora de entrega del hormigón con 3 días de anticipación y notificar cualquier cambio en la programación con 24 horas.\nSi la fundición es en el centro de la ciudad, el cliente debe obtener el permiso de uso de la vía pública.\nLa cantidad de m³ está sujeta a confirmación en obra.\nEl cliente debe tener listo el encofrado, acceso para el mixer y personal para el vaciado.',
  pago: 'ANTICIPO DEL 100%: EL HORMIGÓN DEBE ESTAR CANCELADO EN SU TOTALIDAD ANTES DE SALIR DE PLANTA.\nPago en efectivo o transferencia a la cuenta BANCO PACÍFICO N.º 1070667780 a nombre de la compañía CAPECONS-EC, RUC 0291526802001, correo capecons@hotmail.com.\nO a la cuenta BANCO PICHINCHA N.º 2203614163 a nombre de Ing. Jefferson Carvajal.\nEnviar el comprobante de pago por WhatsApp al 098 391 9810 para programar el despacho.',
  res: [{ fc: 140, p: 95 }, { fc: 180, p: 105 }, { fc: 210, p: 115 }, { fc: 240, p: 125 }, { fc: 280, p: 140 }, { fc: 300, p: 150 }],
  mixer: 8, contr: 2, perdB: 0.3, redondeo: 0.5, bombaModo: 'm3', bombaP: 12, bombaMin: 0, transp: 0,
  mat: { cem: 10.30, are: 18, rip: 16, agu: 0.5, mo: 28, conc: 6, b10: 0.45, b12: 0.50, b15: 0.55, b20: 0.70, bal: 0.60, pie: 14 },
  piedraF: 1.20, despB: 5, pGD: 'GD-', numGD: 1, densH: 2400, dosP: { 140: [250, 880, 1000, 190, 0], 180: [290, 860, 1000, 190, 1.5], 210: [320, 830, 1000, 190, 2.0], 240: [350, 800, 995, 190, 2.3], 280: [390, 770, 985, 190, 2.7], 300: [410, 750, 980, 188, 3.0], 350: [460, 720, 960, 185, 3.5] }, modoObra: 'conc', rMano: 0.6, rConc: 1.5, rPre: 12, rBomba: 25, moPre: 6, jornada: 8, pMano: 8, pConc: 6, pPre: 4, fLosa: 0.15, bxm2: 12.5, bLosa: { 10: 8, 15: 8, 20: 8 },
};
export const BLOQUE = { 10: { n: 'Bloque 10×20×40', mort: 0.008 }, 12: { n: 'Bloque 12×20×40', mort: 0.010 }, 15: { n: 'Bloque 15×20×40', mort: 0.012 }, 20: { n: 'Bloque 20×20×40', mort: 0.016 } };

const num = x => { const v = parseFloat(String(x ?? '').replace(',', '.')); return isFinite(v) ? v : 0; };
export function valores(el) { const T = TIPOS[el.tipo], v = {}; T.f.forEach(([k, , d]) => { v[k] = el.v && el.v[k] !== undefined && el.v[k] !== '' ? num(el.v[k]) : d; }); return v; }
export function calcEl(el, cfg) {
  const T = TIPOS[el.tipo], v = valores(el), q = Math.max(0, num(el.q) || 1), desp = el.desp !== undefined && el.desp !== '' ? num(el.desp) : T.desp;
  const neto = Math.max(0, T.vol(v, cfg)) * q, area = T.area ? Math.max(0, T.area(v)) * q : 0;
  const total = neto * (1 + desp / 100) * (1 + (T.sinContr || el.sinContr ? 0 : num(cfg.contr)) / 100);
  return { v, q, desp, neto, area, total, bloques: T.bloques ? T.bloques(v) * q : 0, piedra: T.piedra ? T.piedra(v) * q : 0 };
}
export const medidas = el => { const T = TIPOS[el.tipo], v = valores(el); if (el.tipo === 'otr') return `${fmtN(v.V, 3)} m³`; if (el.tipo === 'aliv' && v.A === 1) return `área ${fmtN(v.L)} m² · espesor ${fmtN(v.e)} m`; return T.f.filter(([k]) => !(k === 'ep' && !v.ep) && !(k === 'et' && !v.et) && !(k === 'ch' && !v.ch)).map(([k, l]) => `${l.split(' (')[0].toLowerCase()} ${['ng', 'nc'].includes(k) ? v[k] : fmtN(v[k])}${['ng', 'nc'].includes(k) ? '' : ' m'}`).join(' · '); };
export const fmtN = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('es-EC', { maximumFractionDigits: d });

export function resumen(P, cfg) {
  const E = (P.els || []).map(el => ({ el, r: calcEl(el, cfg) }));
  const fcs = [...new Set(E.map(x => +x.el.fc || TIPOS[x.el.tipo].fc))].sort((a, b) => a - b);
  const red = num(cfg.redondeo), cap = Math.max(1, num(cfg.mixer) || 8);
  const grupos = fcs.map(fc => {
    const G = E.filter(x => (+x.el.fc || TIPOS[x.el.tipo].fc) === fc), neto = G.reduce((s, x) => s + x.r.neto, 0);
    let ped = G.reduce((s, x) => s + x.r.total, 0) + (P.bomba ? num(cfg.perdB) : 0);
    ped = Math.round(ped * 1e6) / 1e6; if (red > 0) ped = Math.round(Math.ceil(ped / red - 1e-6) * red * 1000) / 1000;
    const pr = (cfg.res.find(r => +r.fc === fc) || {}).p || 0;
    return { fc, G, neto, ped, viajes: Math.ceil(ped / cap - 1e-6), pu: num(pr), sub: ped * num(pr) };
  });
  const area = E.reduce((s, x) => s + x.r.area, 0), neto = grupos.reduce((s, g) => s + g.neto, 0), ped = grupos.reduce((s, g) => s + g.ped, 0), viajes = grupos.reduce((s, g) => s + g.viajes, 0);
  const horm = grupos.reduce((s, g) => s + g.sub, 0);
  const bomba = P.bomba ? Math.max(cfg.bombaModo === 'm3' ? ped * num(cfg.bombaP) : num(cfg.bombaP), num(cfg.bombaMin)) : 0;
  const transp = viajes * num(cfg.transp), sub = horm + bomba + transp, desc = sub * num(P.desc) / 100, base = sub - desc, iva = base * num(cfg.iva) / 100;
  // hecho en obra
  const M = cfg.mat; let obra = { cem: 0, are: 0, rip: 0, agu: 0, costo: 0 };
  grupos.forEach(g => { const d = DOSIF[g.fc] || DOSIF[210]; const m3 = g.ped; obra.cem += d[0] * m3; obra.are += d[1] * m3; obra.rip += d[2] * m3; obra.agu += d[3] * m3; });
  obra.costo = obra.cem * num(M.cem) + obra.are * num(M.are) + obra.rip * num(M.rip) + obra.agu * num(M.agu) + ped * (num(M.mo) + num(M.conc));
  // bloques y piedra
  const bal = E.reduce((s, x) => s + x.r.bloques, 0) * (1 + num(cfg.despB) / 100), pie = E.reduce((s, x) => s + x.r.piedra, 0) * num(cfg.piedraF);
  const muros = (P.muros || []).map(m => { const L = num(m.L), H = num(m.H), q = Math.max(1, num(m.q) || 1), an = Math.max(0, L * H - num(m.vanos)) * q, t = BLOQUE[m.t] ? m.t : '15'; return { m, an, t, bl: an * (num(cfg.bxm2) || 12.5) * (1 + num(cfg.despB) / 100), mort: an * BLOQUE[t].mort * (1 + num(cfg.despB) / 100) }; });
  const mort = muros.reduce((s, x) => s + x.mort, 0);
  return { E, grupos, area, neto, ped, viajes, horm, bomba, transp, sub, desc, iva, total: base + iva, obra, bal, pie, muros, mort, mortCem: mort * 7.4, mortAre: mort * 1.1 };
}
// Reparte el volumen de cada resistencia en viajes de mixer.
export function despacho(R, cfg) {
  const cap = Math.max(1, num(cfg.mixer) || 8), V = [];
  R.grupos.forEach(g => { let rest = g.ped, i = 0; while (rest > 1e-6) { const m = Math.min(cap, rest); V.push({ fc: g.fc, m3: Math.round(m * 100) / 100, k: ++i, de: g.viajes }); rest -= m; } });
  return V;
}

// Losa rápida: m² y tipo de bloque -> espesor, bloques y hormigón (regla de planta).
export const LOSA_R = { 10: 0.15, 15: 0.20, 20: 0.25 };
export function losaRapida(area, t, cfg) {
  const e = LOSA_R[t] || 0.20, coef = (num(cfg.fLosa) || 0.15) / 0.20, bpm = num((cfg.bLosa || {})[t]) || 8;
  return { e, coef, m3: area * e * coef, bloques: Math.ceil(area * bpm * (1 + num(cfg.despB) / 100)), bpm };
}

// Losa por partes: cada forma suma (o resta si es hueco) su área.
export const FORMAS = {
  rect: { n: 'Rectángulo', f: [['a', 'Largo'], ['b', 'Ancho']], area: v => v.a * v.b },
  vol: { n: 'Volado', f: [['a', 'Largo'], ['b', 'Salida']], area: v => v.a * v.b },
  tri: { n: 'Triángulo', f: [['a', 'Base'], ['b', 'Altura']], area: v => v.a * v.b / 2 },
  trap: { n: 'Trapecio', f: [['a', 'Lado mayor'], ['b', 'Lado menor'], ['c', 'Altura']], area: v => (v.a + v.b) / 2 * v.c },
  circ: { n: 'Medio círculo', f: [['a', 'Diámetro']], area: v => Math.PI * v.a * v.a / 8 },
  dir: { n: 'Área directa', f: [['a', 'Área (m²)']], area: v => v.a },
  hue: { n: 'Hueco a restar', f: [['a', 'Largo'], ['b', 'Ancho']], area: v => -v.a * v.b },
  // Partes macizas (sin bloque, solo hormigón): suman área de losa pero van con el espesor completo
  maz: { n: 'Macizado sin bloque', g: 'm', f: [['a', 'Largo'], ['b', 'Ancho']], area: v => v.a * v.b },
  mcol: { n: 'Macizado junto a columnas', g: 'm', f: [['a', 'Lado 1'], ['b', 'Lado 2']], area: v => v.a * v.b },
  // Elementos que se funden junto con la losa: solo suman volumen
  vig: { n: 'Viga descolgada', g: 'v', f: [['a', 'Largo'], ['b', 'Base'], ['c', 'Alto bajo la losa']], vol: v => v.a * v.b * v.c },
  esc: { n: 'Escalera', g: 'v', f: [['a', 'Ancho'], ['b', 'Gradas'], ['c', 'Huella'], ['d', 'Contrahuella'], ['e', 'Espesor garganta']], vol: v => v.a * (v.b * Math.hypot(v.c, v.d) * v.e + v.b * v.c * v.d / 2) },
  vdir: { n: 'Volumen directo', g: 'v', f: [['a', 'Volumen (m³)']], vol: v => v.a },
};
export const parteVals = x => { const F = FORMAS[x.f] || FORMAS.rect, v = {}; F.f.forEach(([k]) => { v[k] = num(x[k]); }); return v; };
export const parteVol = x => { const F = FORMAS[x.f]; return F && F.vol ? F.vol(parteVals(x)) * Math.max(1, num(x.q) || 1) : 0; };
export const parteArea = x => { const F = FORMAS[x.f] || FORMAS.rect; return F.area ? F.area(parteVals(x)) * Math.max(1, num(x.q) || 1) : 0; };
export function losaReg(L, cfg) {
  const P = L.partes || [], g = x => (FORMAS[x.f] || {}).g || 'a';
  const aAli = Math.max(0, P.filter(x => g(x) === 'a').reduce((s, x) => s + parteArea(x), 0)), aMaz = Math.min(aAli, P.filter(x => g(x) === 'm').reduce((s, x) => s + parteArea(x), 0));
  const area = aAli, aBlq = aAli - aMaz, r0 = losaRapida(aBlq, L.t || '15', cfg), vAli = r0.m3, vMaz = aMaz * r0.e, vEle = P.filter(x => g(x) === 'v').reduce((s, x) => s + parteVol(x), 0);
  const r = { ...r0, m3: vAli + vMaz + vEle, vAli, vMaz, vEle, aBlq, aMaz };
  const red = num(cfg.redondeo) || 0.5, ped = Math.ceil(Math.round(r.m3 * 1e6) / 1e6 / red - 1e-6) * red, viajes = Math.ceil(ped / (num(cfg.mixer) || 8) - 1e-6);
  const fc = +L.fc || 210, pu = num(((cfg.res || []).find(x => +x.fc === fc) || {}).p), pb = num((cfg.mat || {}).bal);
  const horm = ped * pu, blq = r.bloques * pb, bomba = L.bomba ? Math.max(cfg.bombaModo === 'm3' ? ped * num(cfg.bombaP) : num(cfg.bombaP), num(cfg.bombaMin)) : 0;
  const sub = horm + blq + bomba, iva = sub * num(cfg.iva) / 100;
  return { area, ...r, ped, viajes, fc, pu, pb, horm, blq, bomba, sub, iva, total: sub + iva };
}

// Comparativo: fundir en obra (a mano o con concretera) frente a hormigón premezclado.
export function comparativo(R, P, cfg) {
  const M = cfg.mat, ob = R.obra, man = cfg.modoObra === 'mano', rO = num(man ? cfg.rMano : cfg.rConc) || 1, rP = num(P.bomba ? cfg.rBomba : cfg.rPre) || 1, j = num(cfg.jornada) || 8;
  const matO = ob.cem * num(M.cem) + ob.are * num(M.are) + ob.rip * num(M.rip) + ob.agu * num(M.agu);
  const moO = R.ped * num(M.mo), eqO = man ? 0 : R.ped * num(M.conc), totO = matO + moO + eqO;
  const hO = R.ped / rO, hP = R.ped / rP + 0.5, moP = R.ped * num(cfg.moPre), totP = R.horm + R.bomba + R.transp + moP;
  return { man, ob, matO, moO, eqO, totO, hO, dO: Math.ceil(hO / j - 1e-6), pO: num(man ? cfg.pMano : cfg.pConc), moP, totP, hP, dP: Math.ceil(hP / j - 1e-6), pP: num(cfg.pPre), ahorro: totO - totP, volq: (ob.are + ob.rip) / 8 };
}

// Dosificación de planta por m³ (kg de cemento, arena, ripio; litros de agua y aditivo). Si la resistencia no está, toma la más cercana.
export function dosPlanta(fc, cfg) {
  const T = cfg.dosP || {}, ks = Object.keys(T).map(Number).sort((a, b) => a - b); if (!ks.length) return [0, 0, 0, 0, 0];
  const k = ks.reduce((b, x) => Math.abs(x - fc) < Math.abs(b - fc) ? x : b, ks[0]); return (T[k] || []).map(num).concat([0, 0, 0, 0, 0]).slice(0, 5);
}
// Guía de un viaje: cantidades y pesos de materiales para el volumen cargado.
export function guiaViaje(v, cfg) {
  const d = dosPlanta(v.fc, cfg), m = v.m3, cem = d[0] * m, are = d[1] * m, rip = d[2] * m, agu = d[3] * m, adi = d[4] * m;
  const pesoMat = cem + are + rip + agu + adi * 1.2; return { d, cem, sacos: cem / 50, are, rip, agu, adi, pesoMat, pesoH: pesoMat };
}
