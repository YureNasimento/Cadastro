// 1) COLE AQUI os dados do seu projeto Supabase
const SUPABASE_URL = "https://plzphocnnblwvtbqfkmy.supabase.com";
const SUPABASE_KEY = "sb_publishable_Fybpn2g7wWtBlA5kjUN5sA_nyqs_zit"; // nunca use a secret key

const $ = (id) => document.getElementById(id);
let cadastrando = false;
let banco = null;

// 2) Alterna entre login e cadastro
$("trocar").onclick = () => {
  cadastrando = !cadastrando;
  $("titulo").textContent = cadastrando ? "Criar conta" : "Entrar";
  $("enviar").textContent = cadastrando ? "Criar conta" : "Entrar";
  $("trocar").textContent = cadastrando ? "Já tenho conta. Entrar" : "Primeiro acesso? Criar conta";
  $("campo-nome").hidden = !cadastrando;
  $("nome").required = cadastrando;
  $("senha").autocomplete = cadastrando ? "new-password" : "current-password";
  $("mensagem").textContent = "";
};

// 3) Mostra o formulário ou a área logada
function mostrar(sessao) {
  $("acesso").hidden = !!sessao;
  $("area").hidden = !sessao;
  if (sessao) {
    $("ola").textContent = "Olá, " + (sessao.user.user_metadata.nome || "usuário") + "!";
    $("usuario").textContent = sessao.user.email;
    $("form").reset();
  }
}

// 4) Envia o formulário
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (!banco) return;
  $("enviar").disabled = true;
  $("mensagem").textContent = "Aguarde...";

  const email = $("email").value.trim();
  const password = $("senha").value;

  const { data, error } = cadastrando
    ? await banco.auth.signUp({ email, password, options: { data: { nome: $("nome").value.trim() } } })
    : await banco.auth.signInWithPassword({ email, password });

  $("enviar").disabled = false;

  if (error) {
    const erros = {
      invalid_credentials: "E-mail ou senha incorretos.",
      user_already_exists: "Este e-mail já tem conta.",
      email_not_confirmed: "Confirme seu e-mail antes de entrar.",
      weak_password: "Senha fraca. Use uma senha maior."
    };
    $("mensagem").textContent = erros[error.code] || "Erro: " + error.message;
  } else if (!data.session) {
    $("mensagem").textContent = "Confira seu e-mail para confirmar a conta.";
  } else {
    $("mensagem").textContent = "";
  }
};

$("sair").onclick = () => banco.auth.signOut();

// 5) Conecta ao Supabase e mantém o usuário logado
if (SUPABASE_URL.startsWith("https://")) {
  banco = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  banco.auth.onAuthStateChange((evento, sessao) => mostrar(sessao));
} else {
  $("mensagem").textContent = "Configure o Supabase no arquivo script.js";
}
