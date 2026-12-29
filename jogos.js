// Mostrar ou esconder a senha
$("ver").onclick = () => {
  const escondida = $("senha").type === "password";
  $("senha").type = escondida ? "text" : "password";
  $("ver").textContent = escondida ? "Esconder senha" : "Mostrar senha";
};

const NOMES = ["reflexo", "memoria", "cores"];
let atual = "";
let partida = 0;      // muda a cada jogo, para cancelar o anterior
let relogio = null;

const placar = (texto) => ($("placar").textContent = texto);

// Espera um tempo e só continua se a partida for a mesma
function depois(ms, funcao) {
  const minha = partida;
  setTimeout(() => { if (minha === partida) funcao(); }, ms);
}

function parar() {
  partida++;
  clearInterval(relogio);
  $("palco").innerHTML = "";
  $("aviso").textContent = "";
}

function jogar(nome) {
  parar();
  atual = nome;
  $("menu").hidden = true;
  $("tela").hidden = false;
  ({ reflexo, memoria, cores })[nome]();
}

function voltar() {
  parar();
  $("menu").hidden = false;
  $("tela").hidden = true;
}

document.querySelectorAll("[data-jogo]").forEach((b) => (b.onclick = () => jogar(b.dataset.jogo)));
$("de-novo").onclick = () => jogar(atual);
$("voltar").onclick = voltar;

function criarBotao(pai) {
  const b = document.createElement("button");
  b.type = "button";
  pai.appendChild(b);
  return b;
}

// Jogo 1: toque no alvo o máximo de vezes em 20 segundos
function reflexo() {
  let pontos = 0, tempo = 20;
  const alvo = criarBotao($("palco"));
  alvo.id = "alvo";
  alvo.setAttribute("aria-label", "Alvo");
  const mover = () => {
    alvo.style.left = Math.random() * ($("palco").clientWidth - 58) + "px";
    alvo.style.top = Math.random() * ($("palco").clientHeight - 58) + "px";
  };
  const mostrarPlacar = () => placar(`Pontos: ${pontos} · Tempo: ${tempo}s`);
  alvo.onpointerdown = () => { pontos++; mover(); mostrarPlacar(); };
  mover();
  mostrarPlacar();
  relogio = setInterval(() => {
    tempo--;
    mostrarPlacar();
    if (tempo === 0) {
      clearInterval(relogio);
      alvo.remove();
      fim("reflexo", pontos);
    }
  }, 1000);
}

// Jogo 2: ache os pares (menos jogadas = mais pontos)
function memoria() {
  const icones = ["🍎", "🚀", "🐸", "⭐", "⚽", "🎸"];
  const baralho = [...icones, ...icones].sort(() => Math.random() - 0.5);
  const grade = document.createElement("div");
  grade.className = "grade cartas";
  $("palco").appendChild(grade);
  let abertas = [], jogadas = 0, pares = 0;
  placar("Jogadas: 0");

  baralho.forEach((icone) => {
    const carta = criarBotao(grade);
    carta.onclick = () => {
      if (abertas.length === 2 || carta.textContent) return;
      carta.textContent = icone;
      carta.classList.add("aberta");
      abertas.push(carta);
      if (abertas.length < 2) return;
      placar("Jogadas: " + ++jogadas);
      if (abertas[0].textContent === icone) {
        abertas = [];
        if (++pares === icones.length) fim("memoria", Math.max(10, 160 - jogadas * 10));
      } else {
        depois(700, () => {
          abertas.forEach((c) => { c.textContent = ""; c.classList.remove("aberta"); });
          abertas = [];
        });
      }
    };
  });
}

// Jogo 3: repita a sequência de cores
function cores() {
  const grade = document.createElement("div");
  grade.className = "grade botoes";
  $("palco").appendChild(grade);
  const sequencia = [];
  let passo = 0, ouvindo = false;

  const piscar = (b) => { b.classList.add("aceso"); depois(350, () => b.classList.remove("aceso")); };

  const botoes = ["#ef4444", "#22c55e", "#3b82f6", "#eab308"].map((cor, i) => {
    const b = criarBotao(grade);
    b.style.background = cor;
    b.setAttribute("aria-label", "Cor " + (i + 1));
    b.onclick = () => {
      if (!ouvindo) return;
      piscar(b);
      if (sequencia[passo] !== b) {
        ouvindo = false;
        fim("cores", sequencia.length - 1);
      } else if (++passo === sequencia.length) {
        ouvindo = false;
        depois(800, rodada);
      }
    };
    return b;
  });

  function rodada() {
    sequencia.push(botoes[Math.floor(Math.random() * 4)]);
    passo = 0;
    placar("Rodada " + sequencia.length + ": observe");
    sequencia.forEach((b, i) => depois(600 * i + 500, () => piscar(b)));
    depois(600 * sequencia.length + 500, () => { ouvindo = true; placar("Sua vez!"); });
  }
  rodada();
}

// Salva a pontuação no Supabase
async function fim(jogo, pontos) {
  placar(`Fim! Você fez ${pontos} pontos`);
  if (!banco) return;
  $("aviso").textContent = "Salvando...";
  const { error } = await banco.from("pontuacoes").insert({ jogo, pontos });
  $("aviso").textContent = error ? "Não salvou: " + error.message : "Pontuação salva ✅";
  if (!error) carregarRecordes();
}

async function carregarRecordes() {
  for (const jogo of NOMES) {
    const { data, error } = await banco.from("pontuacoes").select("pontos")
      .eq("jogo", jogo).order("pontos", { ascending: false }).limit(1);
    if (error) { $("aviso").textContent = "Erro nos recordes: " + error.message; return; }
    $("r-" + jogo).textContent = data[0]?.pontos ?? 0;
  }
}

if (banco) {
  banco.auth.onAuthStateChange((evento, sessao) => {
    voltar();
    NOMES.forEach((j) => ($("r-" + j).textContent = 0));
    if (sessao) setTimeout(carregarRecordes, 0);
  });
}
