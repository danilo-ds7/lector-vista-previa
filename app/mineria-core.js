// GENERADO por scripts/mineria_web.mjs desde movil/src/data/mineria-core.ts. No editar a mano.
(function (g) {
// Motor de minería de texto de Conociendo. Funciones puras, sin dependencias: lo usan la app móvil y,
// transpilado a app/mineria-core.js (scripts/mineria_web.mjs), la app web del sitio.
// Marco: «Arquitecturas de atención y Transformers» (D. Gómez, 2026). Visualizaciones: nube de palabras, frecuencia y TF-IDF,
// n-gramas, red de co-ocurrencia, temas con LDA, mapa de embeddings (t-SNE), clusters semánticos (estilo BERTopic) y mapa de atención.
// Cada análisis existe en español (RV1909) y en el idioma original (hebreo o griego, por lema y número Strong).
// ---------- Preprocesamiento (español) ----------
const STOP_ES = new Set(('a al ante bajo con contra de del desde durante e el en entre hacia hasta mediante para por segun sin so sobre tras y o u ni que ' +
    'la las lo los le les un una unos unas su sus mi mis tu tus nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras ' +
    'yo tu el ella ello ellos ellas nos os me te se si ti mi conmigo contigo consigo nosotros vosotros usted ustedes vos ' +
    'este esta esto estos estas ese esa eso esos esas aquel aquella aquello aquellos aquellas cual cuales quien quienes cuyo cuya ' +
    'como cuando donde mas pero porque pues sino aun ya muy tan tanto tambien asi no si ' +
    'es son era eran fue fueron sea sean sera seran ser sido siendo soy eres somos sois estaba estaban esta estan estar ' +
    'ha han he has hemos habeis habia habian hay hubo haber habra habran tiene tienen tenia tener ' +
    'todo toda todos todas otro otra otros otras mismo misma mismos mismas cada algo nada').split(/\s+/));
/** Palabras que aparecen en casi todo el texto bíblico (como «servicio» en las licitaciones). */
const STOP_DOMINIO_ES = new Set(('dijo dice dijeron diciendo decir dicho dijole dicele diciendole dijeronle diceles dijoles respondio respondieron respondiendo ' +
    'entonces aqui alli ahi ahora hizo hace hacer cosa cosas vino ver vio dio dar diese').split(' '));
function normalizar(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Forma visible de cada término español normalizado: la más frecuente en el texto (con tildes y mayúsculas). */
function formasEs(docs) {
    const c = new Map();
    docs.forEach((d) => d.es.split(/\s+/).forEach((p) => {
        var _a, _b;
        const f = p.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
        if (!f)
            return;
        const k = normalizar(f);
        const m = (_a = c.get(k)) !== null && _a !== void 0 ? _a : new Map();
        const v = /^\p{Lu}\p{Ll}/u.test(f) && f.toUpperCase() !== f ? f : f.toLowerCase();
        m.set(v, ((_b = m.get(v)) !== null && _b !== void 0 ? _b : 0) + 1);
        c.set(k, m);
    }));
    const out = new Map();
    c.forEach((m, k) => {
        const l = [...m.entries()].sort((a, b) => b[1] - a[1]);
        const min = l.find(([f]) => f === f.toLowerCase());
        // Nombre propio solo si casi siempre va con mayúscula (no por empezar oración)
        out.set(k, min && min[1] * 3 >= l[0][1] ? min[0] : l[0][0]);
    });
    return out;
}
const quedaEs = (t, o) => t.length > 1 && !(o.stop && STOP_ES.has(t)) && !(o.dominio && STOP_DOMINIO_ES.has(t));
/** Términos de cada documento en el idioma pedido. En el original, el término es el número Strong (lema). */
function terminos(docs, idioma, o) {
    if (idioma === 'es')
        return docs.map((d) => normalizar(d.es).split(' ').filter((t) => t && quedaEs(t, o)));
    return docs.map((d) => d.or.filter((t) => t.s && (!o.stop || t.c)).map((t) => t.s));
}
// ---------- Frecuencias, TF-IDF y n-gramas (exploración clásica, G1–G3) ----------
function frecuencias(T) {
    const m = new Map();
    T.forEach((d) => d.forEach((t) => { var _a; return m.set(t, ((_a = m.get(t)) !== null && _a !== void 0 ? _a : 0) + 1); }));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
/** Matriz documento-término ponderada con TF-IDF (tf normalizado, idf suavizado), vectores normalizados. */
function matrizTfidf(T) {
    const N = T.length;
    const df = new Map();
    T.forEach((d) => new Set(d).forEach((t) => { var _a; return df.set(t, ((_a = df.get(t)) !== null && _a !== void 0 ? _a : 0) + 1); }));
    const idf = new Map();
    df.forEach((n, t) => idf.set(t, Math.log((1 + N) / (1 + n)) + 1));
    const docs = T.map((d) => {
        const tf = new Map();
        d.forEach((t) => { var _a; return tf.set(t, ((_a = tf.get(t)) !== null && _a !== void 0 ? _a : 0) + 1); });
        const v = new Map();
        tf.forEach((n, t) => { var _a; return v.set(t, (n / d.length) * ((_a = idf.get(t)) !== null && _a !== void 0 ? _a : 1)); });
        const norma = Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0)) || 1;
        v.forEach((x, t) => v.set(t, x / norma));
        return v;
    });
    return { vocab: [...df.keys()], idf, docs };
}
/** Palabras que más distinguen a unos documentos de otros (suma de TF-IDF). */
function rankingTfidf(m) {
    const s = new Map();
    m.docs.forEach((v) => v.forEach((x, t) => { var _a; return s.set(t, ((_a = s.get(t)) !== null && _a !== void 0 ? _a : 0) + x); }));
    return [...s.entries()].sort((a, b) => b[1] - a[1]);
}
/** N-gramas que se repiten (frases de n términos seguidos, tras limpiar). */
function ngramas(T, n, minimo = 2) {
    const m = new Map();
    T.forEach((d) => { var _a; for (let i = 0; i + n <= d.length; i++) {
        const k = d.slice(i, i + n).join('|');
        m.set(k, ((_a = m.get(k)) !== null && _a !== void 0 ? _a : 0) + 1);
    } });
    return [...m.entries()].filter(([, c]) => c >= minimo).sort((a, b) => b[1] - a[1]).map(([k, c]) => [k.split('|'), c]);
}
function redCoocurrencia(T, maxNodos = 14) {
    const top = frecuencias(T).slice(0, maxNodos);
    const idx = new Map(top.map(([t], i) => [t, i]));
    const w = new Map();
    T.forEach((d) => {
        var _a;
        const u = [...new Set(d)].filter((t) => idx.has(t)).map((t) => idx.get(t)).sort((x, y) => x - y);
        for (let i = 0; i < u.length; i++)
            for (let j = i + 1; j < u.length; j++) {
                const k = `${u[i]}-${u[j]}`;
                w.set(k, ((_a = w.get(k)) !== null && _a !== void 0 ? _a : 0) + 1);
            }
    });
    const aristas = [...w.entries()].map(([k, n]) => { const [a, b] = k.split('-').map(Number); return { a, b, w: n }; }).filter((e) => e.w >= 2).sort((x, y) => y.w - x.w).slice(0, 40);
    return { nodos: top.map(([t, n]) => ({ t, n })), aristas };
}
// ---------- Temas con LDA (G5): muestreo de Gibbs colapsado ----------
function aleatorio(semilla) {
    let s = semilla >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function lda(T, k = 4, iter = 200, alfa = 0.1, beta = 0.01, semilla = 7) {
    const vocab = [...new Set(T.flat())];
    const V = vocab.length;
    if (!V)
        return [];
    const id = new Map(vocab.map((t, i) => [t, i]));
    const rnd = aleatorio(semilla);
    const nkw = Array.from({ length: k }, () => new Float64Array(V));
    const nk = new Float64Array(k);
    const ndk = T.map(() => new Float64Array(k));
    const z = T.map((d, di) => d.map((t) => { const zz = Math.floor(rnd() * k); nkw[zz][id.get(t)]++; nk[zz]++; ndk[di][zz]++; return zz; }));
    const p = new Float64Array(k);
    for (let it = 0; it < iter; it++) {
        T.forEach((d, di) => d.forEach((t, i) => {
            const w = id.get(t);
            const old = z[di][i];
            nkw[old][w]--;
            nk[old]--;
            ndk[di][old]--;
            let s = 0;
            for (let j = 0; j < k; j++) {
                p[j] = ((nkw[j][w] + beta) / (nk[j] + V * beta)) * (ndk[di][j] + alfa);
                s += p[j];
            }
            let u = rnd() * s, nz = 0;
            while (nz < k - 1 && (u -= p[nz]) > 0)
                nz++;
            z[di][i] = nz;
            nkw[nz][w]++;
            nk[nz]++;
            ndk[di][nz]++;
        }));
    }
    const total = nk.reduce((a, b) => a + b, 0) || 1;
    return Array.from({ length: k }, (_, j) => ({
        palabras: vocab.map((t, i) => [t, (nkw[j][i] + beta) / (nk[j] + V * beta)]).sort((a, b) => b[1] - a[1]).slice(0, 8),
        peso: nk[j] / total,
        docs: ndk.map((d, di) => [di, d[j] / (d.reduce((a, b) => a + b, 0) || 1)]).filter(([, x]) => x >= 0.5).map(([di]) => di),
    })).sort((a, b) => b.peso - a.peso);
}
function coseno(a, b) {
    let s = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
        s += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    return s / (Math.sqrt(na * nb) || 1);
}
// ---------- Mapa 2D de embeddings (t-SNE) y clusters semánticos (k-medias + c-TF-IDF, estilo BERTopic) ----------
/** t-SNE exacto (van der Maaten y Hinton, 2008) sobre distancia coseno; adecuado para unos cientos de documentos. */
function tsne2(X, perplejidad = 15, iter = 600, semilla = 5) {
    const n = X.length;
    if (n < 3)
        return X.map((_, i) => [i, 0]);
    const perp = Math.min(perplejidad, (n - 1) / 3);
    const D = X.map((a) => X.map((b) => 1 - coseno(a, b)));
    const P = Array.from({ length: n }, () => new Float64Array(n));
    const H = Math.log(perp);
    for (let i = 0; i < n; i++) { // búsqueda binaria de beta para la perplejidad pedida
        let beta = 1, lo = -Infinity, hi = Infinity;
        for (let t = 0; t < 60; t++) {
            let suma = 0, sd = 0;
            for (let j = 0; j < n; j++)
                if (j !== i) {
                    const p = Math.exp(-D[i][j] * beta);
                    P[i][j] = p;
                    suma += p;
                    sd += D[i][j] * p;
                }
            const h = Math.log(suma || 1e-12) + (beta * sd) / (suma || 1e-12);
            for (let j = 0; j < n; j++)
                P[i][j] /= suma || 1e-12;
            if (Math.abs(h - H) < 1e-5)
                break;
            if (h > H) {
                lo = beta;
                beta = hi === Infinity ? beta * 2 : (beta + hi) / 2;
            }
            else {
                hi = beta;
                beta = lo === -Infinity ? beta / 2 : (beta + lo) / 2;
            }
        }
    }
    const Q = Array.from({ length: n }, (_, i) => Float64Array.from({ length: n }, (_, j) => Math.max((P[i][j] + P[j][i]) / (2 * n), 1e-12)));
    const rnd = aleatorio(semilla);
    const Y = Array.from({ length: n }, () => [(rnd() - 0.5) * 1e-2, (rnd() - 0.5) * 1e-2]);
    const vel = Array.from({ length: n }, () => [0, 0]);
    const ganancia = Array.from({ length: n }, () => [1, 1]);
    const num = Array.from({ length: n }, () => new Float64Array(n));
    for (let it = 0; it < iter; it++) {
        const exag = it < 100 ? 4 : 1;
        const mom = it < 250 ? 0.5 : 0.8;
        let z = 0;
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++) {
                const dx = Y[i][0] - Y[j][0], dy = Y[i][1] - Y[j][1];
                const q = 1 / (1 + dx * dx + dy * dy);
                num[i][j] = num[j][i] = q;
                z += 2 * q;
            }
        const grad = Y.map((_, i) => {
            let gx = 0, gy = 0;
            for (let j = 0; j < n; j++)
                if (j !== i) {
                    const q = num[i][j];
                    const m = 4 * (exag * Q[i][j] - q / z) * q;
                    gx += m * (Y[i][0] - Y[j][0]);
                    gy += m * (Y[i][1] - Y[j][1]);
                }
            return [gx, gy];
        });
        for (let i = 0; i < n; i++)
            for (let d = 0; d < 2; d++) {
                const g = grad[i][d];
                ganancia[i][d] = Math.sign(g) !== Math.sign(vel[i][d]) ? ganancia[i][d] + 0.2 : Math.max(0.01, ganancia[i][d] * 0.8);
                vel[i][d] = mom * vel[i][d] - 10 * ganancia[i][d] * g;
                Y[i][d] += vel[i][d];
            }
    }
    return Y.map((p) => [p[0], p[1]]);
}
function kmedias(X, k, semilla = 3) {
    const n = X.length;
    if (n <= k)
        return X.map((_, i) => i);
    const rnd = aleatorio(semilla);
    const norm = X.map((x) => { const r = Math.sqrt(x.reduce((a, b) => a + b * b, 0)) || 1; return x.map((v) => v / r); });
    const cent = [norm[Math.floor(rnd() * n)]];
    while (cent.length < k) { // k-means++
        const d2 = norm.map((x) => Math.min(...cent.map((c) => 1 - coseno(x, c))));
        let u = rnd() * d2.reduce((a, b) => a + b, 0), i = 0;
        while (i < n - 1 && (u -= d2[i]) > 0)
            i++;
        cent.push(norm[i]);
    }
    let lab = new Array(n).fill(0);
    for (let it = 0; it < 30; it++) {
        const nuevo = norm.map((x) => { let mejor = 0, m = -2; cent.forEach((c, j) => { const s = coseno(x, c); if (s > m) {
            m = s;
            mejor = j;
        } }); return mejor; });
        const igual = nuevo.every((v, i) => v === lab[i]);
        lab = nuevo;
        for (let j = 0; j < k; j++) {
            const m = norm.filter((_, i) => lab[i] === j);
            if (m.length)
                cent[j] = m[0].map((_, q) => m.reduce((a, x) => a + x[q], 0) / m.length);
        }
        if (igual && it > 0)
            break;
    }
    return lab;
}
/** c-TF-IDF: las palabras que mejor describen cada grupo (como BERTopic, Grootendorst, 2022). */
function ctfidf(T, etiquetas, k, top = 6) {
    const clases = Array.from({ length: k }, (_, j) => T.filter((_, i) => etiquetas[i] === j).flat());
    const A = clases.reduce((s, c) => s + c.length, 0) / (k || 1);
    const f = new Map();
    clases.flat().forEach((t) => { var _a; return f.set(t, ((_a = f.get(t)) !== null && _a !== void 0 ? _a : 0) + 1); });
    return clases.map((c) => {
        const tf = new Map();
        c.forEach((t) => { var _a; return tf.set(t, ((_a = tf.get(t)) !== null && _a !== void 0 ? _a : 0) + 1); });
        return [...tf.entries()].map(([t, n]) => { var _a; return [t, (n / (c.length || 1)) * Math.log(1 + A / ((_a = f.get(t)) !== null && _a !== void 0 ? _a : 1))]; }).sort((a, b) => b[1] - a[1]).slice(0, top);
    });
}
// ---------- Ayudas de presentación ----------
/** Tamaño de fuente para la nube de palabras (G1), en escala de raíz cuadrada. */
function tamanoNube(n, max, min = 14, tope = 40) {
    return Math.round(min + (tope - min) * Math.sqrt(n / (max || 1)));
}
/** Disposición circular de la red (G4): posiciones en [0,1]. */
function circulo(n) {
    return Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [0.5 + 0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a)]; });
}
// ---------- Capa Transformer: instrucciones para el modelo de lenguaje (Gemini) ----------
const SISTEMA_MINERIA = `Eres el motor de minería de texto bíblico de «Conociendo».
Trabajas sobre el texto que se te entrega: Reina-Valera 1909 (español) y el original (hebreo del Códice de Leningrado o griego SBL).
Reglas: no inventes datos; usa solo palabras que aparecen en el texto; escribe el hebreo y el griego tal como aparecen;
responde solo con JSON válido.`;
/** Relaciones entre palabras de un versículo, al modo de un mapa de atención (estimado por el modelo, no pesos internos). */
function pedidoRelaciones(doc, idioma) {
    const texto = idioma === 'es' ? doc.es : doc.or.map((t) => t.f).join(' ');
    return `Versículo ${doc.cita} (${idioma === 'es' ? 'Reina-Valera 1909' : 'original'}): «${texto}»
Elige hasta 12 palabras importantes del versículo, en el orden del texto y escritas tal como aparecen${idioma === 'or' ? ' (en hebreo o griego)' : ''}.
Para cada palabra, indica a qué otras palabras de la lista se refiere o de cuáles depende para entenderse (sujeto, objeto, referente de un pronombre, modificador, paralelismo), con un peso de 0 a 1.
Responde: {"tokens":[string], "pares":[{"de":índice,"a":índice,"peso":número,"motivo":string breve}]}`;
}

g.MineriaCore = { STOP_ES, STOP_DOMINIO_ES, normalizar, formasEs, terminos, frecuencias, matrizTfidf, rankingTfidf, ngramas, redCoocurrencia, lda, coseno, tsne2, kmedias, ctfidf, tamanoNube, circulo, SISTEMA_MINERIA, pedidoRelaciones };
})(typeof window !== 'undefined' ? window : globalThis);
