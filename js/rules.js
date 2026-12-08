// Regras de negócio do Faltômetro.
//
// Créditos → carga horária → encontros:
//   2 créditos = 30h = 36 encontros · cada aula = 2 encontros · limite 8 encontros
//   3 créditos = 45h = 54 encontros · cada aula = 3 encontros · limite 12 encontros
//   4 créditos = 60h = 72 encontros · cada aula = 4 encontros · limite 16 encontros
// Em todos os casos o aluno pode faltar até 4 aulas.

export const LIMITE_AULAS = 4;
export const ENCONTROS_POR_CREDITO = 18;
export const HORAS_POR_CREDITO = 15;
export const CREDITOS = [2, 3, 4];

export const DIAS = [
  { id: 'seg', curto: 'Seg', longo: 'Segunda', js: 1 },
  { id: 'ter', curto: 'Ter', longo: 'Terça', js: 2 },
  { id: 'qua', curto: 'Qua', longo: 'Quarta', js: 3 },
  { id: 'qui', curto: 'Qui', longo: 'Quinta', js: 4 },
  { id: 'sex', curto: 'Sex', longo: 'Sexta', js: 5 },
  { id: 'sab', curto: 'Sáb', longo: 'Sábado', js: 6 },
];

export const TURNOS = ['Matutino', 'Vespertino', 'Noturno', 'Integral'];

export const CAMPI = ['Palmas', 'Porto Nacional', 'Gurupi', 'Miracema', 'Arraias'];

export const CORES = [
  { nome: 'Azul', hex: '#1D4ED8' },
  { nome: 'Laranja', hex: '#C2410C' },
  { nome: 'Verde', hex: '#15803D' },
  { nome: 'Roxo', hex: '#7C3AED' },
  { nome: 'Rosa', hex: '#BE185D' },
  { nome: 'Ciano', hex: '#0E7490' },
];

export const NIVEIS = [
  { nome: 'tranquilo', cor: '#15803D' },
  { nome: 'atenção', cor: '#B45309' },
  { nome: 'risco', cor: '#B91C1C' },
  { nome: 'reprovado', cor: '#B91C1C' },
];

export function dia(id) {
  return DIAS.find((d) => d.id === id) || DIAS[0];
}

export function cor(i) {
  return CORES[i] || CORES[0];
}

/** Números fixos de uma disciplina a partir dos créditos. */
export function cargaDaDisciplina(creditos) {
  return {
    horas: creditos * HORAS_POR_CREDITO,
    encontrosTotais: creditos * ENCONTROS_POR_CREDITO,
    encontrosPorAula: creditos,
    limiteEncontros: creditos * LIMITE_AULAS,
    limiteAulas: LIMITE_AULAS,
  };
}

/** Situação de faltas para um número de aulas faltadas. */
export function situacao(creditos, aulasFaltadas) {
  const c = cargaDaDisciplina(creditos);
  const encontros = aulasFaltadas * c.encontrosPorAula;
  const pct = Math.round((encontros / c.limiteEncontros) * 100);
  const resta = LIMITE_AULAS - aulasFaltadas;
  let nivel;
  let status;
  if (aulasFaltadas > LIMITE_AULAS) {
    nivel = 3;
    status = 'reprovado por falta';
  } else if (aulasFaltadas === LIMITE_AULAS) {
    nivel = 2;
    status = 'limite atingido';
  } else if (pct >= 75) {
    nivel = 2;
    status = resta === 1 ? 'resta 1 aula' : `restam ${resta} aulas`;
  } else if (pct >= 50) {
    nivel = 1;
    status = 'atenção';
  } else {
    nivel = 0;
    status = 'tranquilo';
  }
  return {
    ...c,
    aulas: aulasFaltadas,
    encontros,
    pct,
    barra: Math.min(pct, 100),
    resta,
    nivel,
    status,
    corStatus: NIVEIS[nivel].cor,
  };
}

export function resumo(disciplina) {
  return situacao(disciplina.creditos, disciplina.faltas.length);
}

/** Mensagem curta mostrada antes de confirmar uma falta. */
export function avisoDepoisDaFalta(nomeDisciplina, depois) {
  if (depois.nivel === 3) {
    return `Passando de ${LIMITE_AULAS} aulas, você fica <b>reprovado(a) por falta</b> em ${nomeDisciplina}.`;
  }
  if (depois.aulas === LIMITE_AULAS) {
    return `Você chegará a <b>100% do limite</b>. Mais uma falta em ${nomeDisciplina} causa reprovação por falta.`;
  }
  if (depois.nivel === 2) {
    return `Você chegará a <b>${depois.pct}% do limite</b>. Depois desta, ${depois.resta === 1 ? 'resta só 1 aula' : `restam ${depois.resta} aulas`}.`;
  }
  if (depois.nivel === 1) {
    return `Você chegará a <b>metade do limite</b> de faltas.`;
  }
  return '';
}

// ---------- Datas ----------

export function hojeISO() {
  return isoDe(new Date());
}

export function isoDe(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Data mais recente (até hoje) que cai no dia da semana da disciplina. */
export function ultimaAula(diaId, hoje = new Date()) {
  const alvo = dia(diaId).js;
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const volta = (d.getDay() - alvo + 7) % 7;
  d.setDate(d.getDate() - volta);
  return isoDe(d);
}

const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function formatarData(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${SEMANA[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export function diaDaSemanaId(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  const achado = DIAS.find((x) => x.js === js);
  return achado ? achado.id : null;
}

// ---------- Semestre letivo ----------

export function anoSemestreAtual(hoje = new Date()) {
  return `${hoje.getFullYear()}.${hoje.getMonth() < 6 ? 1 : 2}`;
}

export function opcoesAnoSemestre(hoje = new Date()) {
  const y = hoje.getFullYear();
  const out = [];
  for (let ano = y - 1; ano <= y + 1; ano++) out.push(`${ano}.1`, `${ano}.2`);
  return out;
}

// ---------- Validação de conta ----------

export const EMAIL_UFT = /^[a-z0-9._%+-]+@(mail\.)?uft\.edu\.br$/i;
export const TAMANHO_SENHA = 6;

export function validarEmail(email) {
  if (!email) return 'Informe seu e-mail institucional.';
  if (!EMAIL_UFT.test(email)) return 'Use um e-mail @uft.edu.br ou @mail.uft.edu.br.';
  return '';
}

export function validarSenha(senha) {
  if (senha.length !== TAMANHO_SENHA) return `A senha deve ter exatamente ${TAMANHO_SENHA} caracteres.`;
  return '';
}
