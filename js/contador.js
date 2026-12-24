// Contador anônimo de acessos (GoatCounter: sem cookies, sem dados cadastrados).
//
// Envia só o nome de um evento, como "abertura do app" ou "instalação". Nada do que o aluno
// cadastra (e-mail, nome, disciplinas, faltas, justificativas) é enviado.
// Conta apenas no endereço oficial: testes locais e a página de teste não entram nos números.
// Sem internet, o envio falha em silêncio e aquela abertura simplesmente não é contada.

// Código da conta no GoatCounter: o painel fica em https://faltometro.goatcounter.com
export const CONTA = 'faltometro';
const SITE_OFICIAL = 'gil-pereiras.github.io';

export function contadorAtivo() {
  return location.hostname === SITE_OFICIAL;
}

/** Registra um evento. `caminho` é um nome fixo, ex.: "/abertura/instalado". */
export function contar(caminho, titulo = '') {
  if (!contadorAtivo()) return;
  try {
    const q = new URLSearchParams({ p: caminho, t: titulo, rnd: String(Math.random()).slice(2, 10) });
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = `https://${CONTA}.goatcounter.com/count?${q}`;
  } catch {
    // Contagem nunca pode atrapalhar o app.
  }
}

export function instalado() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

/** Abertura do app, separando quem usa instalado de quem usa pelo navegador. Uma vez por abertura. */
export function contarAbertura() {
  const modo = instalado() ? 'instalado' : 'navegador';
  contar(`/abertura/${modo}`, `Abertura do app (${modo})`);
}

/** Instalação: o Android avisa quando o app é instalado; o iPhone não informa. */
export function vigiarInstalacao() {
  window.addEventListener('appinstalled', () => contar('/instalacao', 'App instalado'));
}
