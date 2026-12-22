// Regras de negócio do Faltômetro.
//
// Créditos → carga horária → encontros: cada crédito vale 15h, ou 18 encontros no semestre.
// O aluno pode faltar até 25% dos encontros da disciplina.
//
// Regra fechada: o aluno cadastra os dias da semana da disciplina e registra a falta pelo dia.
// Cada falta (um dia de aula) conta os créditos divididos pelos dias, arredondado para cima:
// quando os dias têm pesos diferentes, todo dia conta como o mais pesado, para o aviso nunca chegar tarde.
//   2, 3, 4 ou 6 créditos em 1 dia → pode faltar 4 dias
//   4 créditos em 2 dias (2 + 2)   → cada falta = 2 encontros → 9 dias
//   3 créditos em 2 dias (2 + 1)   → cada falta = 2 encontros → 6 dias

export const LIMITE_PCT = 0.25;
export const ENCONTROS_POR_CREDITO = 18;
export const HORAS_POR_CREDITO = 15;
export const CREDITOS = [2, 3, 4];
// Outro valor de créditos, pelo botão "+" do formulário.
export const CREDITOS_MIN = 1;
export const CREDITOS_MAX = 12;

export const DIAS = [
  { id: 'seg', curto: 'Seg', longo: 'Segunda', js: 1 },
  { id: 'ter', curto: 'Ter', longo: 'Terça', js: 2 },
  { id: 'qua', curto: 'Qua', longo: 'Quarta', js: 3 },
  { id: 'qui', curto: 'Qui', longo: 'Quinta', js: 4 },
  { id: 'sex', curto: 'Sex', longo: 'Sexta', js: 5 },
  { id: 'sab', curto: 'Sáb', longo: 'Sábado', js: 6 },
];

export const TURNOS = ['Matutino', 'Vespertino', 'Noturno', 'Integral'];

// Cursos de graduação presenciais por câmpus, conforme a página de cursos da UFT
// (www.uft.edu.br/graduacao/cursos, consultada em dezembro de 2026).
export const CURSOS_POR_CAMPUS = {
  Palmas: [
    'Administração', 'Arquitetura e Urbanismo', 'Ciência da Computação', 'Ciências Contábeis', 'Ciências Econômicas',
    'Direito', 'Enfermagem', 'Engenharia Ambiental', 'Engenharia Civil', 'Engenharia de Alimentos', 'Engenharia Elétrica',
    'Filosofia', 'Inteligência Artificial', 'Jornalismo', 'Licenciatura Intercultural Indígena', 'Medicina', 'Nutrição',
    'Pedagogia', 'Segunda Licenciatura em Educação Bilíngue de Surdos', 'Teatro',
  ],
  Arraias: ['Direito', 'Educação do Campo', 'Educação Escolar Quilombola', 'Matemática', 'Pedagogia', 'Turismo Patrimonial e Socioambiental'],
  Gurupi: [
    'Agroindústria', 'Agronomia', 'Biotecnologia', 'Engenharia de Bioprocessos e Biotecnologia', 'Engenharia Florestal',
    'Medicina Veterinária', 'Química', 'Química Ambiental',
  ],
  Miracema: ['Educação Física', 'Pedagogia', 'Psicologia', 'Serviço Social'],
  'Porto Nacional': [
    'Ciências Biológicas', 'Ciências Sociais', 'Educação Intercultural Indígena', 'Geografia', 'História', 'Letras',
    'Letras - Libras', 'Relações Internacionais',
  ],
};

export const CAMPI = Object.keys(CURSOS_POR_CAMPUS);

/** Cursos de um câmpus em ordem alfabética (vazio para "Outro"). */
export function cursosDoCampus(campus) {
  return (CURSOS_POR_CAMPUS[campus] || []).slice().sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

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

export const COR_HEX = /^#[0-9a-f]{6}$/i;

/** Cor da disciplina: índice de uma das 6 cores ou uma cor personalizada (#rrggbb). */
export function cor(c) {
  if (typeof c === 'string' && COR_HEX.test(c)) return { nome: 'Personalizada', hex: c.toUpperCase() };
  return CORES[c] || CORES[0];
}

/** Cor de texto legível (branco ou escuro) sobre um fundo. */
export function textoSobre(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (1.05) / (lum + 0.05) >= 4.5 ? '#FFFFFF' : '#0F1B2D';
}

/** Números fixos de uma disciplina a partir dos créditos e de quantos dias por semana ela tem. */
export function cargaDaDisciplina(creditos, nDias = 1) {
  const dias = Math.max(1, nDias);
  const encontrosPorFalta = Math.ceil(creditos / dias);
  const limiteEncontros = creditos * ENCONTROS_POR_CREDITO * LIMITE_PCT;
  return {
    horas: creditos * HORAS_POR_CREDITO,
    encontrosTotais: creditos * ENCONTROS_POR_CREDITO,
    nDias: dias,
    encontrosPorFalta,
    limiteEncontros,
    limiteFaltas: Math.floor(limiteEncontros / encontrosPorFalta + 1e-9),
  };
}

/** Número com vírgula decimal quando precisa (13,5). */
export function num(n) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

/** Situação para um número de faltas (dias de aula). */
export function situacao(creditos, nDias, faltas) {
  const c = cargaDaDisciplina(creditos, nDias);
  const pct = Math.round((faltas / c.limiteFaltas) * 100);
  const resta = Math.max(0, c.limiteFaltas - faltas);
  let nivel;
  let status;
  if (faltas > c.limiteFaltas) {
    nivel = 3;
    status = 'reprovado por falta';
  } else if (faltas === c.limiteFaltas) {
    nivel = 2;
    status = 'a próxima reprova';
  } else if (pct >= 75) {
    nivel = 2;
    status = resta === 1 ? 'resta 1 falta' : `restam ${resta} faltas`;
  } else if (pct >= 50) {
    nivel = 1;
    status = 'atenção';
  } else {
    nivel = 0;
    status = 'tranquilo';
  }
  return { ...c, faltas, pct, barra: Math.min(pct, 100), resta, nivel, status, corStatus: NIVEIS[nivel].cor };
}

/** Horários da disciplina: [{ dia, turno }]. Disciplinas antigas tinham um só dia. */
export function horariosDe(d) {
  if (Array.isArray(d.horarios) && d.horarios.length) return d.horarios;
  return [{ dia: d.dia || 'seg', turno: d.turno || 'Matutino' }];
}

export function resumo(d) {
  return situacao(d.creditos, horariosDe(d).length, d.faltas.length);
}

function juntar(lista) {
  return lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} e ${lista[lista.length - 1]}`;
}

/** "Ter e Qui · Matutino", ou "Ter (Matutino) e Qui (Vespertino)" quando os turnos mudam. */
export function textoHorarios(hs, longo = false) {
  const nome = (h) => (longo ? dia(h.dia).longo : dia(h.dia).curto);
  const turnos = [...new Set(hs.map((h) => h.turno))];
  if (turnos.length === 1) return `${juntar(hs.map(nome))} · ${turnos[0]}`;
  return juntar(hs.map((h) => `${nome(h)} (${h.turno})`));
}

/** Mensagem curta mostrada antes de confirmar uma falta. */
export function avisoDepoisDaFalta(nomeDisciplina, depois) {
  const lim = depois.limiteFaltas;
  if (depois.nivel === 3) {
    return `Passando de ${lim} ${lim === 1 ? 'falta' : 'faltas'}, você fica <b>reprovado(a) por falta</b> em ${nomeDisciplina}.`;
  }
  if (depois.faltas === lim) {
    return `Você chegará ao <b>limite de ${lim} faltas</b>. Mais uma falta em ${nomeDisciplina} causa reprovação por falta.`;
  }
  if (depois.nivel === 2) {
    return `Você chegará a <b>${depois.pct}% do limite</b>. Depois desta, ${depois.resta === 1 ? 'resta só 1 falta' : `restam ${depois.resta} faltas`}.`;
  }
  if (depois.nivel === 1) {
    return `Você chegará a <b>${depois.pct}% do limite</b> de faltas.`;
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
/** Data mais recente (até hoje) em que houve aula num dos dias. */
export function ultimaAulaDe(hs, hoje = new Date()) {
  return hs.map((h) => ultimaAula(h.dia, hoje)).sort().pop();
}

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
