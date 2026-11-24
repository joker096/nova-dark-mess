/**
 * Phone screen artwork.
 *
 * Ported verbatim from the original hero renderer so the 3D screens keep their
 * original behaviour: the unfolded display cycles through six app scenes
 * (chat, map, 12-word seed, channel, mesh radar, real screenshots) with
 * cross-fades, while the folded cover display shows the lock screen.
 *
 * `inner` is the big unfolded display (1580x1110) and `outer` is the cover
 * display (616x896).
 */
var tr = i => typeof window < "u" && window.__T && window.__T[i] || i, COLORS = {
    bg: "#08080c",
    card: "#13131b",
    line: "rgba(255,255,255,.09)",
    acc: "#ff7a1a",
    acc2: "#ffb347",
    vio: "#7a4bff",
    txt: "#f4f4f7",
    mut: "#8d8d9a",
    ok: "#3ddc97"
}, FONT_SANS = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif', FONT_MONO = "ui-monospace,Menlo,Consolas,monospace", font = (i, e, t) => `${i} ${e}px ${t ? FONT_MONO : FONT_SANS}`, clamp = (i, e = 0, t = 1) => Math.max(e, Math.min(t, i)), easeOutCubic = i => 1 - Math.pow(1 - clamp(i), 3), easeInOutCubic = i => (i = clamp(i), 
i < .5 ? 4 * i * i * i : 1 - Math.pow(-2 * i + 2, 3) / 2);

function roundRect(i, e, t, n, s, r) {
    i.beginPath(), i.roundRect ? i.roundRect(e, t, n, s, r) : i.rect(e, t, n, s);
}

function orb(i, e, t, n, s, r) {
    let a = i.createLinearGradient(e - n, t - n, e + n, t + n);
    a.addColorStop(0, s), a.addColorStop(1, r), i.fillStyle = a, i.beginPath(), i.arc(e, t, n, 0, 6.2832), 
    i.fill();
}

function lockBadge(i, e, t, n, s, r) {
    i.save(), r && (i.shadowColor = s, i.shadowBlur = r), i.strokeStyle = s, i.fillStyle = s, 
    i.lineWidth = n * .11, i.lineCap = "round", i.beginPath(), i.arc(e, t - n * .12, n * .26, Math.PI, 0), 
    i.stroke(), roundRect(i, e - n * .38, t - n * .12, n * .76, n * .6, n * .12), i.fill(), 
    i.fillStyle = "#0a0a0e", i.beginPath(), i.arc(e, t + n * .17, n * .07, 0, 6.2832), 
    i.fill(), i.restore();
}

function drawBackdrop(i, e, t, n, s = .16) {
    i.fillStyle = COLORS.bg, i.fillRect(0, 0, e, t);
    let r = i.createRadialGradient(e * (.85 + .05 * Math.sin(n * .4)), 0, 0, e * .85, 0, e * .7);
    r.addColorStop(0, `rgba(255,122,26,${s})`), r.addColorStop(1, "rgba(255,122,26,0)"), 
    i.fillStyle = r, i.fillRect(0, 0, e, t), r = i.createRadialGradient(0, t, 0, 0, t, e * .6), 
    r.addColorStop(0, `rgba(122,75,255,${s * .9})`), r.addColorStop(1, "rgba(122,75,255,0)"), 
    i.fillStyle = r, i.fillRect(0, 0, e, t);
}

function scramble(i, e, t) {
    let n = i.length, s = Math.floor(n * clamp(e)), r = "", a = "0123456789abcdef#%&@$";
    for (let o = 0; o < n; o++) {
        let c = i[o];
        if (c === " ") {
            r += " ";
            continue;
        }
        r += o < s ? c : a[Math.floor(t * 97 + o * 13 + Math.random() * 21) % a.length];
    }
    return r;
}

var MESSAGES = [ {
    side: "in",
    t: .4,
    txt: tr("Привет! Ключи сверил?")
}, {
    side: "out",
    t: 1.7,
    txt: tr("Да, safety number совпал ✓")
}, {
    side: "in",
    t: 3,
    txt: tr("Кидаю файл через mesh")
}, {
    side: "out",
    t: 4.3,
    txt: tr("Принял. Исчезнет через 24 ч")
} ];

function drawChat(i, e, t, n) {
    let s = e / 2;
    i.fillStyle = "#0a0a0f", i.fillRect(0, 0, s, t), i.fillStyle = COLORS.txt, i.font = font(700, 60), 
    i.textBaseline = "middle", i.fillText(tr("Чаты"), 56, 92), roundRect(i, s - 250, 62, 190, 60, 30), 
    i.fillStyle = "rgba(255,122,26,.14)", i.fill(), i.strokeStyle = "rgba(255,122,26,.35)", 
    i.lineWidth = 2, i.stroke(), lockBadge(i, s - 218, 92, 34, COLORS.acc2), i.fillStyle = COLORS.acc2, 
    i.font = font(600, 28), i.fillText("E2E", s - 190, 93);
    let r = [ [ tr("Алекс"), "linear-gradient", "#ff8a2e", "#7a3cff" ], [ tr("Команда"), 0, "#3aa57a", "#14604a" ], [ tr("Мира"), 0, "#a44fff", "#4a2aa8" ], [ "Nova Digest", 0, "#ffb347", "#a8521a" ] ], a = clamp((n - .5) / .5);
    r.forEach((d, f) => {
        let g = 190 + f * 150, v = f === 0;
        roundRect(i, 36, g, s - 72, 130, 26), i.fillStyle = v ? "rgba(255,122,26,.10)" : "#12121a", 
        i.fill(), v && (i.strokeStyle = "rgba(255,122,26,.5)", i.lineWidth = 2, i.stroke()), 
        orb(i, 100, g + 65, 40, d[2], d[3]), i.fillStyle = COLORS.txt, i.font = font(650, 36), 
        i.fillText(d[0], 168, g + 44), i.fillStyle = COLORS.mut, i.font = font(400, 30);
        let m = [ tr("Ключи сверил? Да ✓"), tr("Релиз завтра в 10:00"), tr("🎙 Голосовое"), tr("Новый пост в канале") ][f];
        if (f === 0) {
            let p = Math.min(MESSAGES.length, 1 + Math.floor(n / 1.3));
            m = scramble(tr("Зашифрованное сообщение"), 0, 0).replace(/./g, "•").slice(0, 14) + tr(" зашифровано"), 
            n > 1.1 && (m = MESSAGES[Math.min(p, 3) - 1].txt);
        }
        i.fillText(m.length > 26 ? m.slice(0, 26) + "…" : m, 168, g + 90), f === 0 && a > 0 && (i.fillStyle = COLORS.acc, 
        i.beginPath(), i.arc(s - 92, g + 44, 20 * easeOutCubic(a), 0, 6.2832), i.fill());
    });
    let o = s, c = i.createLinearGradient(o, 0, o, t);
    c.addColorStop(0, "#0e0e15"), c.addColorStop(1, "#08080c"), i.fillStyle = c, i.fillRect(o, 0, s, t), 
    i.fillStyle = "rgba(255,255,255,.07)", i.fillRect(o, 0, 3, t), orb(i, o + 86, 86, 36, "#ff8a2e", "#7a3cff"), 
    i.fillStyle = COLORS.txt, i.font = font(700, 38), i.fillText("@nova_alex", o + 140, 70), 
    i.fillStyle = COLORS.ok, i.font = font(500, 27), i.fillText(tr("● в сети · ключи подтверждены"), o + 140, 108), 
    lockBadge(i, o + s - 80, 88, 48, COLORS.acc2, 18), i.fillStyle = "rgba(255,255,255,.07)", i.fillRect(o, 150, s, 2);
    let l = easeOutCubic(n / .6);
    i.globalAlpha = l, roundRect(i, o + s / 2 - 250, 180 - (1 - l) * 14, 500, 50, 25), i.fillStyle = "rgba(61,220,151,.10)", 
    i.fill(), i.strokeStyle = "rgba(61,220,151,.3)", i.lineWidth = 2, i.stroke(), i.fillStyle = COLORS.ok, 
    i.font = font(550, 26), i.textAlign = "center", i.fillText(tr("Сквозное шифрование включено"), o + s / 2, 206), 
    i.textAlign = "left", i.globalAlpha = 1;
    let u = 270;
    MESSAGES.forEach(d => {
        i.font = font(500, 38);
        let f = Math.min(660, i.measureText(d.txt).width + 76), g = 88, v = clamp((n - d.t) / .5);
        if (v > 0) {
            let m = clamp((n - d.t - .55) / .7), p = d.side === "out", _ = p ? o + s - 60 - f : o + 50, T = u + (1 - easeOutCubic(v)) * 30;
            if (i.globalAlpha = easeOutCubic(v), roundRect(i, _, T, f, g, 36), p) {
                let A = i.createLinearGradient(_, T, _ + f, T + g);
                A.addColorStop(0, "#ff8a2e"), A.addColorStop(1, "#e0560a"), i.fillStyle = A;
            } else i.fillStyle = "#1c1c25";
            i.fill();
            let S = m >= 1 ? d.txt : scramble(d.txt, m, d.t);
            i.font = font(550, 38), i.fillStyle = p ? "#1c0e00" : m >= 1 ? COLORS.txt : COLORS.acc2, i.save(), 
            roundRect(i, _, T, f, g, 36), i.clip(), i.fillText(S, _ + 38, T + g / 2 + 2), i.restore(), 
            m < 1 && lockBadge(i, _ + f - 26, T - 6, 30, COLORS.acc2, 10), i.globalAlpha = 1;
        }
        u += g + 34;
    });
    let h = clamp((n - 5.5) / .3) * (1 - clamp((n - 6.2) / .1));
    if (h > 0) {
        i.globalAlpha = h, roundRect(i, o + 50, u, 150, 70, 35), i.fillStyle = "#1c1c25", i.fill();
        for (let d = 0; d < 3; d++) i.fillStyle = COLORS.mut, i.beginPath(), i.arc(o + 90 + d * 34, u + 35 - Math.max(0, Math.sin(n * 8 - d)) * 8, 9, 0, 6.2832), 
        i.fill();
        i.globalAlpha = 1;
    }
    roundRect(i, o + 40, t - 110, s - 80, 70, 35), i.fillStyle = "#14141b", i.fill(), i.fillStyle = COLORS.mut, 
    i.font = font(400, 30), i.fillText(tr("Сообщение…"), o + 80, t - 74);
}

var NODES = (() => {
    let i = 7, e = () => (i = i * 16807 % 2147483647) / 2147483647, t = [];
    for (let n = 0; n < 10; n++) {
        let s = n / 10 * 6.2832 + e() * .5, r = 200 + e() * 300;
        t.push({
            a: s,
            d: r,
            lat: 28 + Math.floor(e() * 60),
            id: n + 1
        });
    }
    return t;
})();

function drawMap(i, e, t, n) {
    drawBackdrop(i, e, t, n, .1);
    let s = e / 2 - 110, r = t * .56;
    i.strokeStyle = "rgba(255,255,255,.05)", i.lineWidth = 2;
    for (let h = 0; h < e; h += 70) i.beginPath(), i.moveTo(h, 0), i.lineTo(h, t), i.stroke();
    for (let h = 0; h < t; h += 70) i.beginPath(), i.moveTo(0, h), i.lineTo(e, h), i.stroke();
    for (let h = 1; h <= 4; h++) i.strokeStyle = "rgba(255,150,70,.22)", i.lineWidth = 2, 
    i.beginPath(), i.arc(s, r, h * 130, 0, 6.2832), i.stroke();
    let a = n * 1.7;
    i.save(), i.translate(s, r), i.rotate(a);
    let o = i.createConicGradient ? i.createConicGradient(-1.2, 0, 0) : null;
    o && (o.addColorStop(0, "rgba(255,122,26,0)"), o.addColorStop(.19, "rgba(255,122,26,.55)"), 
    o.addColorStop(.2, "rgba(255,122,26,0)"), i.fillStyle = o, i.beginPath(), i.arc(0, 0, 540, 0, 6.2832), 
    i.fill()), i.restore();
    let c = NODES.map(h => ({
        x: s + Math.cos(h.a) * h.d * .95,
        y: r + Math.sin(h.a) * h.d * .85,
        n: h
    })), l = h => {
        let d = ((a - h.a) % 6.2832 + 6.2832) % 6.2832;
        return n < 3 ? clamp(n / .8 - h.d / 900) : 1;
    };
    c.forEach((h, d) => {
        let f = c[(d + 1) % c.length], g = c[(d + 3) % c.length], v = Math.min(l(h.n), l(f.n));
        i.strokeStyle = `rgba(255,170,90,${.28 * v})`, i.lineWidth = 2, i.beginPath(), i.moveTo(h.x, h.y), 
        i.lineTo(f.x, f.y), i.stroke(), i.strokeStyle = `rgba(255,170,90,${.35 * l(h.n)})`, 
        i.beginPath(), i.moveTo(s, r), i.lineTo(h.x, h.y), i.stroke(), d % 3 === 0 && (i.strokeStyle = `rgba(122,75,255,${.3 * v})`, 
        i.beginPath(), i.moveTo(h.x, h.y), i.lineTo(g.x, g.y), i.stroke());
    });
    for (let h = 0; h < 3; h++) {
        let d = (n * .55 + h / 3) % 1, f = c[(h * 3 + 2) % c.length], g = c[(h * 3 + 5) % c.length], v = [ {
            x: s,
            y: r
        }, f, g ], m = d * 2, p = Math.min(1, Math.floor(m)), _ = m - p, T = v[p].x + (v[p + 1].x - v[p].x) * _, S = v[p].y + (v[p + 1].y - v[p].y) * _;
        i.save(), i.shadowColor = COLORS.acc2, i.shadowBlur = 26, i.fillStyle = "#fff3dc", i.beginPath(), 
        i.arc(T, S, 9, 0, 6.2832), i.fill(), i.restore();
    }
    c.forEach(h => {
        let d = l(h.n);
        if (d <= 0) return;
        let f = (Math.sin(n * 3 + h.n.id) + 1) / 2;
        i.fillStyle = `rgba(255,179,71,${.12 * d})`, i.beginPath(), i.arc(h.x, h.y, 20 + f * 14, 0, 6.2832), 
        i.fill(), i.fillStyle = `rgba(255,200,120,${d})`, i.beginPath(), i.arc(h.x, h.y, 11, 0, 6.2832), 
        i.fill(), i.globalAlpha = d, i.fillStyle = COLORS.mut, i.font = font(500, 24, !0), i.fillText(`#${String(h.n.id).padStart(2, "0")} · ${h.n.lat} ${tr("мс")}`, h.x + 22, h.y - 16), 
        i.globalAlpha = 1;
    }), i.save(), i.shadowColor = "#fff", i.shadowBlur = 30, i.fillStyle = "#fff", i.beginPath(), 
    i.arc(s, r, 15, 0, 6.2832), i.fill(), i.restore(), i.fillStyle = COLORS.txt, i.font = font(700, 56), 
    i.fillText(tr("Mesh-радар"), 60, 86), i.fillStyle = COLORS.mut, i.font = font(400, 30), 
    i.fillText(tr("узлы · задержка · маршруты"), 60, 134), [ [ tr("Узлов"), "10" ], [ tr("Задержка"), tr("38 мс") ], [ tr("Каналов"), "14" ] ].forEach((h, d) => {
        let f = e - 340, g = 60 + d * 130;
        roundRect(i, f, g, 280, 108, 24), i.fillStyle = "rgba(255,255,255,.04)", i.fill(), i.strokeStyle = COLORS.line, 
        i.lineWidth = 2, i.stroke(), i.fillStyle = COLORS.mut, i.font = font(500, 26), i.fillText(h[0], f + 28, g + 34), 
        i.fillStyle = COLORS.txt, i.font = font(700, 42), i.fillText(h[1], f + 28, g + 76);
    });
}

var Fb = [ "harbor", "velvet", "orbit", "lantern", "copper", "meadow", "quartz", "ripple", "falcon", "ember", "cobalt", "willow" ];

function drawSeed(i, e, t, n) {
    drawBackdrop(i, e, t, n, .14), i.textAlign = "center", i.fillStyle = COLORS.txt, i.font = font(700, 64), 
    i.fillText(tr("Ваш ключ — 12 слов"), e / 2, 150), i.fillStyle = COLORS.mut, i.font = font(400, 32), 
    i.fillText(tr("Хранится только у вас. Ни номера, ни SMS, ни облака."), e / 2, 210), 
    i.textAlign = "left";
    let s = 330, r = 140, a = 36, o = 34, c = (e - (4 * s + 3 * a)) / 2, l = 300;
    Fb.forEach((d, f) => {
        let g = f % 4, v = Math.floor(f / 4), m = c + g * (s + a), p = l + v * (r + o), _ = clamp((n - .3 - f * .15) / .3);
        if (_ <= 0) return;
        let T = Math.abs(Math.cos((1 - _) * Math.PI / 2));
        i.save(), i.translate(m + s / 2, p + r / 2), i.scale(1, Math.max(.02, T)), roundRect(i, -s / 2, -r / 2, s, r, 28), 
        i.fillStyle = "rgba(255,255,255,.045)", i.fill(), i.strokeStyle = _ >= 1 ? "rgba(255,150,70,.35)" : "rgba(255,255,255,.12)", 
        i.lineWidth = 2, i.stroke(), i.fillStyle = COLORS.acc2, i.font = font(600, 26, !0), i.fillText(String(f + 1).padStart(2, "0"), -s / 2 + 28, -r / 2 + 42), 
        i.fillStyle = COLORS.txt, i.font = font(650, 44), i.fillText(d, -s / 2 + 28, 26), i.restore();
    });
    let u = clamp((n - 2.6) / .4), h = (Math.sin(n * 3) + 1) / 2;
    i.globalAlpha = u, lockBadge(i, e / 2 - 250, t - 110, 56, COLORS.acc2, 20 + h * 20), i.fillStyle = COLORS.txt, 
    i.font = font(600, 40), i.fillText(tr("Фраза проверена — ключи на устройстве"), e / 2 - 190, t - 98), 
    i.globalAlpha = 1;
}

function drawScreenshots(i, e, t, n, s) {
    i.fillStyle = "#07070a", i.fillRect(0, 0, e, t);
    let r = 1 + .035 * clamp(n / 5.5), a = e / 2, o = (c, l, u) => {
        if (!c) return;
        i.save(), i.beginPath(), i.rect(l, 0, a, t), i.clip();
        let h = Math.max(a / c.width, t / c.height) * r, d = a / h, f = t / h;
        i.drawImage(c, (c.width - d) * .5, (c.height - f) * u, d, f, l, 0, a, t), i.restore();
    };
    o(s.list, 0, 0), o(s.chat, a, 1), i.fillStyle = "rgba(255,255,255,.08)", i.fillRect(a - 2, 0, 4, t);
}

function drawChannel(i, e, t, n) {
    let s = e / 2;
    i.fillStyle = "#0a0a0f", i.fillRect(0, 0, s, t), drawBackdrop(i, e, t, n, .08), i.fillStyle = "#0a0a0f", 
    i.fillRect(0, 0, s, t), orb(i, 92, 90, 38, "#ff5a4a", "#a02a6a"), i.fillStyle = COLORS.txt, 
    i.font = font(700, 42), i.fillText("Nova Digest", 150, 72), i.fillStyle = COLORS.mut, 
    i.font = font(400, 28), i.fillText(tr("канал · публичный"), 150, 112), roundRect(i, s - 250, 62, 194, 58, 29), 
    i.fillStyle = "rgba(255,255,255,.06)", i.fill(), i.strokeStyle = COLORS.line, i.lineWidth = 2, 
    i.stroke(), i.fillStyle = COLORS.txt, i.font = font(600, 27), i.fillText(tr("🔔 Подписан"), s - 232, 92), 
    i.fillStyle = "rgba(255,255,255,.07)", i.fillRect(0, 150, s, 2);
    let r = easeOutCubic(n / .6);
    i.globalAlpha = r;
    let a = 190 + (1 - r) * 30;
    roundRect(i, 36, a, s - 72, 420, 30), i.fillStyle = "#12121a", i.fill(), i.strokeStyle = COLORS.line, 
    i.lineWidth = 2, i.stroke(), i.save(), roundRect(i, 52, a + 16, s - 104, 230, 22), i.clip();
    let o = i.createRadialGradient(150, a + 80, 0, 150, a + 80, 360);
    o.addColorStop(0, "#ff8a2e"), o.addColorStop(1, "rgba(255,138,46,0)"), i.fillStyle = "#161620", 
    i.fillRect(52, a + 16, s - 104, 230), i.fillStyle = o, i.fillRect(52, a + 16, s - 104, 230), 
    o = i.createRadialGradient(s - 120, a + 210, 0, s - 120, a + 210, 300), o.addColorStop(0, "#7a4bff"), 
    o.addColorStop(1, "rgba(122,75,255,0)"), i.fillStyle = o, i.fillRect(52, a + 16, s - 104, 230), 
    i.restore(), i.fillStyle = COLORS.txt, i.font = font(650, 36), i.fillText(tr("Обновление: отложенные публикации"), 60, a + 284), 
    i.fillStyle = COLORS.mut, i.font = font(400, 28), i.fillText(tr("Планируйте посты наперёд — выйдут сами"), 60, a + 330);
    let c = (g, v) => Math.round(g + (v - g) * easeOutCubic((n - .8) / 3));
    [ [ "🔥", c(120, 184) ], [ "❤️", c(80, 131) ], [ "👍", c(40, 72) ] ].forEach((g, v) => {
        let m = 60 + v * 150;
        roundRect(i, m, a + 358, 136, 46, 23), i.fillStyle = "rgba(255,255,255,.06)", i.fill(), 
        i.fillStyle = COLORS.txt, i.font = font(600, 26), i.fillText(g[0] + " " + g[1], m + 18, a + 382);
    }), i.globalAlpha = 1;
    let l = easeOutCubic((n - .6) / .6);
    i.globalAlpha = l, roundRect(i, 36, a + 450, s - 72, 130, 28), i.fillStyle = "rgba(255,122,26,.08)", 
    i.fill(), i.strokeStyle = "rgba(255,122,26,.35)", i.lineWidth = 2, i.stroke(), i.fillStyle = COLORS.acc2, 
    i.font = font(700, 32), i.fillText(tr("⏱ Запланировано"), 70, a + 492), i.fillStyle = COLORS.txt, 
    i.font = font(500, 32), i.fillText(tr("завтра, 09:00 · выйдет автоматически"), 70, a + 540), 
    i.globalAlpha = 1;
    let u = s;
    i.fillStyle = "#0b0b11", i.fillRect(u, 0, s, t), i.fillStyle = "rgba(255,255,255,.07)", 
    i.fillRect(u, 0, 3, t), i.fillStyle = COLORS.txt, i.font = font(700, 52), i.fillText(tr("Календарь публикаций"), u + 56, 92), 
    i.fillStyle = COLORS.mut, i.font = font(500, 30), i.fillText(tr("НОЯБРЬ 2026"), u + 56, 146);
    let h = [ tr("ПН"), tr("ВТ"), tr("СР"), tr("ЧТ"), tr("ПТ"), tr("СБ"), tr("ВС") ], d = (s - 112) / 7;
    h.forEach((g, v) => {
        i.fillStyle = COLORS.mut, i.font = font(600, 24), i.textAlign = "center", i.fillText(g, u + 56 + v * d + d / 2, 214);
    });
    let f = {
        3: 1,
        7: 2,
        10: 1,
        14: 3,
        17: 1,
        19: 2,
        21: 1,
        22: 2,
        25: 1,
        28: 1
    };
    for (let g = 1; g <= 30; g++) {
        let v = g - 1 + 6, m = v % 7, p = Math.floor(v / 7), _ = u + 56 + m * d + d / 2, T = 270 + p * 108, S = easeOutCubic((n - .2 - g * .04) / .4);
        if (S <= 0) continue;
        i.globalAlpha = S;
        let A = g === 22, E = (Math.sin(n * 4) + 1) / 2;
        A && (roundRect(i, _ - d / 2 + 6, T - 42, d - 12, 92, 22), i.fillStyle = "rgba(255,122,26,.16)", 
        i.fill(), i.strokeStyle = `rgba(255,150,70,${.6 + .4 * E})`, i.lineWidth = 3, i.stroke()), 
        i.fillStyle = A ? COLORS.acc2 : f[g] ? COLORS.txt : COLORS.mut, i.font = font(A ? 700 : 550, 34), 
        i.fillText(String(g), _, T - 6);
        for (let b = 0; b < (f[g] || 0); b++) i.fillStyle = A ? COLORS.acc : "rgba(255,170,90,.8)", 
        i.beginPath(), i.arc(_ + (b - (f[g] - 1) / 2) * 16, T + 28, 5, 0, 6.2832), i.fill();
        i.globalAlpha = 1;
    }
    i.textAlign = "left";
}

var ko = [ [ "#ff8a2e", "#e0560a", "#1c0e00" ], [ "#7a4bff", "#4a2aa8", "#ffffff" ], [ "#2fd6a0", "#0f8a64", "#04251b" ] ];

function drawMesh(i, e, t, n) {
    drawBackdrop(i, e, t, n, .14);
    let s = e / 2, r = easeOutCubic(n / .6);
    i.globalAlpha = r;
    let a = 120 + (1 - r) * 30;
    roundRect(i, 70, a, s - 140, 840, 40), i.fillStyle = "rgba(30,19,10,.9)", i.fill();
    let o = n * .6 % 1, c = i.createLinearGradient(70 + o * 600 - 200, a, 70 + o * 600 + 200, a + 840);
    c.addColorStop(0, "rgba(255,150,70,.15)"), c.addColorStop(.5, "rgba(255,240,220,.8)"), 
    c.addColorStop(1, "rgba(255,150,70,.15)"), i.strokeStyle = c, i.lineWidth = 4, i.stroke(), 
    i.fillStyle = COLORS.acc2, i.font = font(700, 30), i.fillText(tr("★ ПРЕМИУМ"), 120, a + 80), 
    i.fillStyle = COLORS.txt, i.font = font(500, 120), i.fillText("3,90 $", 120, a + 200);
    let l = i.measureText("3,90 $").width;
    i.fillStyle = COLORS.mut, i.font = font(500, 34), i.fillText(tr("/ 30 дней"), 120 + l + 20, a + 205), 
    [ tr("Премиум-иконки папок"), tr("Цвета сообщений"), tr("Премиум-обои"), tr("Стикерпаки") ].forEach((M, N) => {
        let C = easeOutCubic((n - .8 - N * .35) / .4);
        i.globalAlpha = C * r, i.fillStyle = COLORS.acc2, i.font = font(800, 38), i.fillText("✓", 120, a + 340 + N * 84), 
        i.fillStyle = COLORS.txt, i.font = font(550, 36), i.fillText(M, 176, a + 340 + N * 84);
    }), i.globalAlpha = r;
    let u = clamp((n - 3.4) / .15) * (1 - clamp((n - 3.7) / .25)), h = s - 240, d = 104, f = 120 + u * 3, g = a + 700 + u * 3;
    roundRect(i, f, g, h - u * 6, d, 52);
    let v = i.createLinearGradient(f, g, f + h, g);
    v.addColorStop(0, "#ff8a2e"), v.addColorStop(1, "#ffb347"), i.fillStyle = v, i.fill(), 
    i.fillStyle = "#1c0e00", i.font = font(750, 38), i.textAlign = "center", i.fillText(tr("Получить Премиум"), f + h / 2, g + d / 2 + 2), 
    i.textAlign = "left", i.globalAlpha = 1, i.fillStyle = COLORS.mut, i.font = font(400, 26), 
    i.fillText(tr("Оплата через PaymentO · без привязки карты"), 90, a + 880);
    let m = s, p = ko[Math.floor(n / 1.3) % 3], _ = ko[(Math.floor(n / 1.3) + 1) % 3], T = easeInOutCubic(n % 1.3 / .5), S = (M, N) => {
        let C = [ 1, 3, 5 ].map(B => parseInt(M.slice(B, B + 2), 16)), L = [ 1, 3, 5 ].map(B => parseInt(N.slice(B, B + 2), 16));
        return `rgb(${C.map((B, H) => Math.round(B + (L[H] - B) * 0).toString()).join(",")})`;
    }, A = M => ko[Math.floor(n / 1.3) % 3][M];
    i.fillStyle = "#0b0b11", i.fillRect(m, 0, s, t), i.fillStyle = "rgba(255,255,255,.07)", 
    i.fillRect(m, 0, 3, t), i.fillStyle = COLORS.txt, i.font = font(700, 46), i.fillText(tr("Предпросмотр"), m + 60, 92), 
    [ tr("Все"), tr("Работа"), "⭐ VIP", tr("🔒 Семья") ].forEach((M, N) => {
        let C = m + 60 + N * 170;
        roundRect(i, C, 140, N === 3 ? 190 : 150, 56, 28), i.fillStyle = N === Math.floor(n * 1.2) % 4 ? A(0) : "rgba(255,255,255,.06)", 
        i.fill(), i.fillStyle = N === Math.floor(n * 1.2) % 4 ? A(2) : COLORS.mut, i.font = font(600, 26), 
        i.fillText(M, C + 22, 170);
    });
    let E = [ [ "in", tr("Как тебе новая тема?") ], [ "out", tr("Выглядит дорого ✨") ], [ "in", tr("Свои цвета сообщений") ], [ "out", tr("Беру на 30 дней") ] ], b = 270;
    E.forEach((M, N) => {
        i.font = font(500, 38);
        let C = Math.min(660, i.measureText(M[1]).width + 76), L = 88, B = M[0] === "out", H = B ? m + s - 60 - C : m + 60, P = easeOutCubic((n - .5 - N * .4) / .4);
        if (i.globalAlpha = P, roundRect(i, H, b + (1 - P) * 24, C, L, 36), B) {
            let U = i.createLinearGradient(H, b, H + C, b + L);
            U.addColorStop(0, A(0)), U.addColorStop(1, A(1)), i.fillStyle = U;
        } else i.fillStyle = "#1c1c25";
        i.fill(), i.fillStyle = B ? A(2) : COLORS.txt, i.fillText(M[1], H + 38, b + L / 2 + 2 + (1 - P) * 24), 
        i.globalAlpha = 1, b += L + 34;
    }), ko.forEach((M, N) => {
        let C = N === Math.floor(n / 1.3) % 3, L = i.createLinearGradient(0, 0, 60, 60);
        i.save(), i.translate(m + 60 + N * 86, t - 130), L.addColorStop(0, M[0]), L.addColorStop(1, M[1]), 
        i.fillStyle = L, i.beginPath(), i.arc(30, 30, C ? 30 : 22, 0, 6.2832), i.fill(), 
        C && (i.strokeStyle = "#fff", i.lineWidth = 3, i.beginPath(), i.arc(30, 30, 38, 0, 6.2832), 
        i.stroke()), i.restore();
    });
}

var SCENES = [ {
    d: 6.4,
    f: drawChat
}, {
    d: 4.6,
    f: drawMap
}, {
    d: 4.4,
    f: drawSeed
}, {
    d: 5.2,
    f: drawChannel
}, {
    d: 5.2,
    f: drawMesh
}, {
    d: 3.8,
    f: drawScreenshots
} ], SCENE_TOTAL = SCENES.reduce((i, e) => i + e.d, 0), CROSSFADE = .5;

function createScreenCanvases(i) {
    let e = document.createElement("canvas");
    e.width = 1580, e.height = 1110;
    let t = e.getContext("2d"), n = document.createElement("canvas");
    n.width = 616, n.height = 896;
    let s = n.getContext("2d"), r = document.createElement("canvas");
    r.width = 1580, r.height = 1110;
    function a(c) {
        t.textBaseline = "middle", t.textAlign = "left", t.globalAlpha = 1;
        let l = c % SCENE_TOTAL, u = 0;
        for (;l >= SCENES[u].d; ) l -= SCENES[u].d, u++;
        let h = SCENES[u];
        h.f(t, 1580, 1110, l, i);
        let d = h.d - l;
        if (d < CROSSFADE) {
            let f = SCENES[(u + 1) % SCENES.length];
            t.globalAlpha = 1 - d / CROSSFADE;
            let g = r.getContext("2d");
            g.textBaseline = "middle", g.textAlign = "left", f.f(g, 1580, 1110, 0, i), t.drawImage(r, 0, 0), 
            t.globalAlpha = 1;
        }
        l < CROSSFADE * 0;
    }
    function o(c) {
        let h = s;
        drawBackdrop(h, 616, 896, c, .28);
        let d = new Date;
        h.textAlign = "center", h.textBaseline = "middle", h.fillStyle = "rgba(255,255,255,.9)", 
        h.font = font(200, 190), h.fillText(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), 616 / 2, 170), 
        h.fillStyle = COLORS.mut, h.font = font(450, 34), h.fillText(d.toLocaleDateString("ru-RU", {
            weekday: "long",
            day: "numeric",
            month: "long"
        }), 616 / 2, 262);
        let f = 470;
        for (let _ = 0; _ < 3; _++) {
            let T = (c * .45 + _ / 3) % 1;
            h.strokeStyle = `rgba(255,150,70,${.4 * (1 - T)})`, h.lineWidth = 3, h.beginPath(), 
            h.arc(616 / 2, f, 60 + T * 130, 0, 6.2832), h.stroke();
        }
        let g = h.createRadialGradient(616 / 2, f, 0, 616 / 2, f, 90);
        g.addColorStop(0, "rgba(255,122,26,.45)"), g.addColorStop(1, "rgba(255,122,26,0)"), 
        h.fillStyle = g, h.beginPath(), h.arc(616 / 2, f, 90, 0, 6.2832), h.fill(), lockBadge(h, 616 / 2, f, 92, "#ffd9ad", 30);
        let v = 6, m = c % v, p = easeOutCubic((m - .4) / .6) * (1 - clamp((m - 5.3) / .5));
        if (h.textAlign = "left", p > 0) {
            let _ = 640 + (1 - easeOutCubic((m - .4) / .6)) * 40;
            h.globalAlpha = p, roundRect(h, 40, _, 536, 120, 30), h.fillStyle = "rgba(20,20,28,.85)", 
            h.fill(), h.strokeStyle = "rgba(255,255,255,.12)", h.lineWidth = 2, h.stroke(), 
            orb(h, 100, _ + 60, 34, "#ff8a2e", "#7a3cff"), h.fillStyle = COLORS.txt, h.font = font(650, 32), 
            h.fillText("@nova_alex", 156, _ + 42), h.fillStyle = COLORS.mut, h.font = font(500, 28, !0), 
            h.fillText(scramble(tr("Новое сообщение"), ((m - 1) / 1.4 > 1, 0), 0).replace(/[^ ]/g, "▒").slice(0, 15), 156, _ + 86), 
            lockBadge(h, 532, _ + 60, 38, COLORS.acc2), h.globalAlpha = 1;
        }
        h.textAlign = "center", h.fillStyle = "rgba(255,255,255,.55)", h.font = font(500, 28), 
        h.fillText(tr("Разверните, чтобы прочитать"), 616 / 2, 822), roundRect(h, 616 / 2 - 90, 862, 180, 8, 4), 
        h.fillStyle = "rgba(255,255,255,.35)", h.fill(), h.textAlign = "left";
    }
    return {
        inner: e,
        outer: n,
        drawInner: a,
        drawOuter: o
    };
}

export { createScreenCanvases };
