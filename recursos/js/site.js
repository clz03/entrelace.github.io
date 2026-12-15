(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const WHATS = '5511912532345';
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const estreito = matchMedia('(max-width: 800px)');
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const whats = texto => `https://wa.me/${WHATS}?text=${encodeURIComponent(texto)}`;

  /* ---------- topo e menu ---------- */
  const abertura = $('.abertura'), topo = $('.topo'), menu = $('.menu');
  const abrirMenu = aberto => {
    topo.classList.toggle('aberto', aberto);
    menu.setAttribute('aria-expanded', aberto);
    menu.textContent = aberto ? 'Fechar' : 'Menu';
    document.body.style.overflow = aberto ? 'hidden' : '';
  };
  menu.addEventListener('click', () => abrirMenu(!topo.classList.contains('aberto')));
  $$('.topo nav a').forEach(a => a.addEventListener('click', () => abrirMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && topo.classList.contains('aberto')) { abrirMenu(false); menu.focus(); }
  });
  matchMedia('(min-width: 1361px)').addEventListener('change', () => abrirMenu(false));

  /* ---------- filme da abertura ---------- */
  // com movimento reduzido ou economia de dados, fica só a imagem parada
  const video = $('.filme video');
  video.addEventListener('playing', () => video.classList.add('rodando'));
  if (!calmo.matches && !navigator.connection?.saveData) new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return video.pause();
    if (!video.src) video.src = estreito.matches ? video.dataset.vertical : video.dataset.horizontal;
    video.play().catch(() => {});
  }).observe(video);

  /* ---------- espetáculo: muda sozinho depois da data ---------- */
  const agora = Date.now();
  $$('[data-ate]').forEach(el => { if (agora > Date.parse(el.dataset.ate)) el.hidden = true; });

  /* ---------- giro: bailarina e fitas comandadas pela rolagem ---------- */
  const giro = $('.giro'), tela = $('.giro canvas'), ctx = tela.getContext('2d', { alpha: false });
  const falas = $$('.falas p');
  const TOTAL = 120, quadros = new Array(TOTAL);
  let L = 0, A = 0, progresso = 0, alvo = 0, visivel = false, carregou = false;

  const carregar = () => {
    if (carregou) return;
    carregou = true;
    // primeiro de 8 em 8, depois preenche os intervalos
    const ordem = [];
    for (const passo of [8, 4, 2, 1]) for (let i = 0; i < TOTAL; i += passo) if (!ordem.includes(i)) ordem.push(i);
    const proximo = () => {
      const i = ordem.shift();
      if (i === undefined) return;
      const img = new Image();
      img.onload = () => { quadros[i] = img; sujo = true; proximo(); };
      img.onerror = proximo;
      img.src = `recursos/giro/${String(i).padStart(3, '0')}.webp`;
    };
    for (let n = 0; n < 6; n++) proximo();
  };
  const maisPerto = i => {
    for (let d = 0; d < TOTAL; d++) { if (quadros[i - d]) return quadros[i - d]; if (quadros[i + d]) return quadros[i + d]; }
  };

  const FITAS = [
    { cor: [245, 130, 32], fase: 0 },
    { cor: [52, 96, 205], fase: Math.PI },
  ];
  const PASSOS = estreito.matches ? 360 : 620;
  const pontosDaFita = (fita, p, t, alturaCena) => {
    const pts = [], cx = L / 2, raio = Math.min(L * .36, alturaCena * .21);
    const fim = .12 + p * 1.05;
    for (let i = 0; i <= PASSOS; i++) {
      const s = i / PASSOS;
      if (s > fim) break;
      const longe = Math.abs(s - .46) * 2;
      const r = raio * (.72 + Math.pow(longe, 2.4) * 2.6) * (1 + .04 * Math.sin(t * .9 + s * 9));
      const ang = s * 11.5 + fita.fase + p * 7.5 + Math.sin(t * .5 + s * 4) * .12;
      const larg = alturaCena * .034 * Math.min(1, (fim - s) * 9) * (1 + .25 * Math.sin(s * 14 + fita.fase + t * .6));
      pts.push({
        x: cx + r * Math.cos(ang),
        y: A * (-.08 + s * 1.12) + r * .2 * Math.sin(ang),
        prof: Math.sin(ang), nx: Math.cos(ang), larg,
      });
    }
    return pts;
  };
  const tracar = (fita, pts, frente) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if ((a.prof + b.prof > 0) !== frente) continue;
      const prof = (a.prof + b.prof) / 2, nx = (a.nx + b.nx) / 2;
      // luz vinda da esquerda; o verso da fita fica na sombra
      const luz = frente ? .5 + .5 * Math.max(0, prof * .75 - nx * .55) : .2 + .16 * Math.abs(nx);
      const brilho = frente ? Math.pow(Math.max(0, prof * .8 - nx * .6), 14) * 62 : 0;
      ctx.fillStyle = ctx.strokeStyle = `rgb(${fita.cor.map(c => Math.min(255, c * luz * 1.15 + brilho) | 0)})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - a.larg); ctx.lineTo(b.x, b.y - b.larg);
      ctx.lineTo(b.x, b.y + b.larg); ctx.lineTo(a.x, a.y + a.larg);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  const desenhar = (p, t) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#040818';
    ctx.fillRect(0, 0, L, A);
    const h = Math.min(A * 1.1, L * 2.15), w = h * 640 / 996;
    const fitas = FITAS.map(f => [f, pontosDaFita(f, p, t, h)]);
    ctx.lineWidth = 1;
    fitas.forEach(([f, pts]) => tracar(f, pts, false));
    const img = maisPerto(Math.round(p * (TOTAL - 1)));
    if (img) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.drawImage(img, (L - w) / 2, (A - h) / 2 + (estreito.matches ? -A * .06 : A * .07), w, h);
      ctx.globalCompositeOperation = 'source-over';
    }
    fitas.forEach(([f, pts]) => tracar(f, pts, true));
  };
  let sujo = true;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 1.75);
    L = tela.clientWidth; A = tela.clientHeight;
    tela.width = L * d; tela.height = A * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    sujo = true;
  };

  /* ---------- travelling pelas modalidades ---------- */
  const cenas = $('.cenas'), trilho = $('.trilho'), figuras = $$('.cena img');
  const empilhado = () => document.documentElement.classList.contains('empilhado');
  const avanco = el => {
    const r = el.getBoundingClientRect();
    return limitar(-r.top / (r.height - innerHeight));
  };
  const arranjar = () => {
    document.documentElement.classList.toggle('empilhado', estreito.matches || calmo.matches);
    medir();
  };
  // teclado: se o foco cai numa cena fora do quadro, rola até ela
  trilho.addEventListener('focusin', e => {
    if (empilhado() || !e.target.matches(':focus-visible')) return;
    const cena = e.target.closest('.cena');
    const p = limitar(cena.offsetLeft / (trilho.scrollWidth - innerWidth));
    $('.cenas .quadro').scrollLeft = 0;
    scrollTo({ top: cenas.offsetTop + p * (cenas.offsetHeight - innerHeight), behavior: 'instant' });
  });

  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(giro);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { carregar(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(giro);

  let xCena = 0;
  const quadro = ms => {
    topo.classList.toggle('solido', scrollY > innerHeight * .06);
    if (scrollY < innerHeight * 1.5) abertura.style.setProperty('--apagar', calmo.matches ? 0 : limitar((scrollY / innerHeight - .12) * 1.5));
    if (visivel) {
      if (calmo.matches) {
        if (sujo) { desenhar(.58, 0); sujo = false; }
      } else {
        alvo = avanco(giro);
        progresso += (alvo - progresso) * .14;
        desenhar(progresso, ms / 1000);
        const n = Math.min(falas.length - 1, Math.floor(alvo * falas.length));
        falas.forEach((f, i) => f.classList.toggle('ativa', i === n));
      }
    }
    if (!empilhado()) {
      const p = avanco(cenas);
      xCena += (p - xCena) * .16;
      trilho.style.transform = `translate3d(${-xCena * (trilho.scrollWidth - innerWidth)}px,0,0)`;
      figuras.forEach((f, i) => { f.style.transform = `translate3d(${(xCena * (figuras.length - 1) - i) * 9}vw,0,0)`; });
    }
    requestAnimationFrame(quadro);
  };
  if (calmo.matches) falas.at(-1).classList.add('ativa');
  addEventListener('resize', arranjar);
  estreito.addEventListener('change', arranjar);
  calmo.addEventListener('change', arranjar);
  arranjar();
  requestAnimationFrame(quadro);

  /* ---------- turmas ---------- */
  const linhas = $$('.lista li'), vazio = $('.vazio');
  const filtro = { tipo: 'todas', dia: 'todos' };
  linhas.forEach(li => {
    const turma = $('h3', li).textContent.trim();
    const a = $('a', li);
    a.href = whats(`Olá! Gostaria de saber o horário e as vagas da turma ${turma}.`);
    a.setAttribute('aria-label', `Consultar horário da turma ${turma} no WhatsApp`);
  });
  const filtrar = () => {
    let n = 0;
    linhas.forEach(li => {
      const ok = (filtro.tipo === 'todas' || li.dataset.tipo === filtro.tipo)
        && (filtro.dia === 'todos' || (li.dataset.dias || '').split(' ').includes(filtro.dia));
      li.hidden = !ok;
      n += ok;
    });
    vazio.hidden = n > 0;
    $$('.filtros button').forEach(b => b.setAttribute('aria-pressed', filtro[b.dataset.filtro] === b.value));
    $('#contagem').textContent = `${n} ${n === 1 ? 'turma' : 'turmas'}`;
  };
  $$('.filtros button').forEach(b => b.addEventListener('click', () => { filtro[b.dataset.filtro] = b.value; filtrar(); }));
  $$('[data-ver]').forEach(a => a.addEventListener('click', () => { filtro.tipo = a.dataset.ver; filtro.dia = 'todos'; filtrar(); }));
  filtrar();

  /* ---------- aula experimental ---------- */
  $('#experimental').addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(e.target);
    const partes = [`Olá! Gostaria de agendar uma aula experimental de ${d.get('modalidade')}.`];
    if (d.get('nome').trim()) partes.push(`Meu nome é ${d.get('nome').trim()}.`);
    if (d.get('idade')) partes.push(`Idade de quem vai dançar: ${d.get('idade')} anos.`);
    open(whats(partes.join(' ')), '_blank', 'noopener');
  });
})();
