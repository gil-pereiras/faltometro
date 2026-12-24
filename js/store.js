// Armazenamento local (somente neste aparelho), em localStorage.
//
// Formato:
// {
//   versao: 1,
//   sessao: "email@uft.edu.br" | null,
//   usuarios: {
//     "email": {
//       email, salt, hash, criadoEm,
//       etapa: "perfil" | "avatar" | "disciplinas" | "ok",
//       perfil: { nome, curso, periodo, campus, turno },
//       avatar: { tipo: "rosto", id: 0..5 } | { tipo: "foto", dataUrl },
//       semestres: [{ id, ano, periodo, criadoEm, disciplinas: [Disciplina] }]  // o último é o atual
//     }
//   }
// }
// Disciplina: { id, nome, creditos, horarios: [{ dia, turno }], dia, turno, cor, faltas: [{ id, data, justificativa?, criadoEm }] }
// (dia e turno repetem o primeiro horário, para backups de versões anteriores continuarem legíveis)

const CHAVE = 'faltometro:v1';

// Se o navegador bloquear o localStorage (modo privado, página embutida), usa memória.
const memoria = {};
export let persistente = true;
const armazenamento = (() => {
  try {
    const t = '__faltometro_teste__';
    localStorage.setItem(t, '1');
    localStorage.removeItem(t);
    return localStorage;
  } catch {
    persistente = false;
    return { getItem: (k) => (k in memoria ? memoria[k] : null), setItem: (k, v) => (memoria[k] = String(v)) };
  }
})();

function vazio() {
  return { versao: 1, sessao: null, usuarios: {} };
}

function carregar() {
  try {
    const bruto = armazenamento.getItem(CHAVE);
    if (!bruto) return vazio();
    const db = JSON.parse(bruto);
    if (!db || typeof db !== 'object' || !db.usuarios) return vazio();
    return db;
  } catch {
    return vazio();
  }
}

let db = carregar();

function salvar() {
  try {
    armazenamento.setItem(CHAVE, JSON.stringify(db));
  } catch (e) {
    throw new Error('Não foi possível salvar: o armazenamento do aparelho está cheio.');
  }
}

export function novoId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ---------- Senha ----------

function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashSenha(senha, salt) {
  const dados = new TextEncoder().encode(`${salt}:${senha}`);
  if (crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', dados));
  // Contexto sem crypto.subtle (ex.: http sem TLS): hash simples, apenas para não guardar texto puro.
  let h = 2166136261;
  for (const b of dados) h = Math.imul(h ^ b, 16777619);
  return 'fnv' + (h >>> 0).toString(16);
}

// ---------- Conta ----------

export function usuarioAtual() {
  return db.sessao ? db.usuarios[db.sessao] || null : null;
}

export async function criarConta(email, senha) {
  const chave = email.trim().toLowerCase();
  if (db.usuarios[chave]) throw new Error('Já existe uma conta com este e-mail neste aparelho. Use "Entrar".');
  const salt = novoId();
  db.usuarios[chave] = {
    email: chave,
    salt,
    hash: await hashSenha(senha, salt),
    criadoEm: new Date().toISOString(),
    etapa: 'perfil',
    perfil: null,
    avatar: { tipo: 'rosto', id: 0 },
    semestres: [],
  };
  db.sessao = chave;
  salvar();
  return db.usuarios[chave];
}

export async function entrar(email, senha) {
  const chave = email.trim().toLowerCase();
  const u = db.usuarios[chave];
  if (!u) throw new Error('Não encontramos uma conta com este e-mail neste aparelho. Crie uma conta.');
  if ((await hashSenha(senha, u.salt)) !== u.hash) throw new Error('Senha incorreta.');
  db.sessao = chave;
  salvar();
  return u;
}

export function sair() {
  db.sessao = null;
  salvar();
}

export function excluirConta(email) {
  const chave = (email || db.sessao || '').toLowerCase();
  delete db.usuarios[chave];
  if (db.sessao === chave) db.sessao = null;
  salvar();
}

export function existeConta(email) {
  return !!db.usuarios[email.trim().toLowerCase()];
}

// ---------- Perfil / avatar / etapas ----------

export function atualizar(fn) {
  const u = usuarioAtual();
  if (!u) throw new Error('Sessão expirada.');
  fn(u);
  salvar();
  return u;
}

export function salvarPerfil(perfil, ano) {
  return atualizar((u) => {
    u.perfil = perfil;
    if (!u.semestres.length) {
      u.semestres.push({ id: novoId(), ano, periodo: perfil.periodo, criadoEm: new Date().toISOString(), disciplinas: [] });
    } else {
      const s = u.semestres[u.semestres.length - 1];
      s.ano = ano;
      s.periodo = perfil.periodo;
    }
  });
}

export function semestreAtual(u = usuarioAtual()) {
  return u && u.semestres.length ? u.semestres[u.semestres.length - 1] : null;
}

/** Corrige o ano/semestre e o período de um semestre. Se for o atual, o período do perfil acompanha. */
export function editarSemestre(id, ano, periodo) {
  return atualizar((u) => {
    const s = u.semestres.find((x) => x.id === id);
    if (!s) return;
    if (u.semestres.some((x) => x.id !== id && x.ano === ano)) throw new Error(`Já existe o semestre ${ano}.`);
    s.ano = ano;
    s.periodo = periodo;
    if (s === u.semestres[u.semestres.length - 1]) u.perfil.periodo = periodo;
  });
}

/** Apaga um semestre com suas disciplinas e faltas. O único semestre não pode ser apagado. */
export function excluirSemestre(id) {
  return atualizar((u) => {
    if (u.semestres.length < 2) throw new Error('É preciso manter pelo menos um semestre.');
    const eraAtual = u.semestres[u.semestres.length - 1].id === id;
    u.semestres = u.semestres.filter((x) => x.id !== id);
    if (eraAtual) u.perfil.periodo = u.semestres[u.semestres.length - 1].periodo;
  });
}

export function novoSemestre(ano, periodo) {
  return atualizar((u) => {
    u.perfil.periodo = periodo;
    u.semestres.push({ id: novoId(), ano, periodo, criadoEm: new Date().toISOString(), disciplinas: [] });
  });
}

// ---------- Disciplinas ----------

export function salvarDisciplina(dados) {
  const horarios = dados.horarios.map((h) => ({ dia: h.dia, turno: h.turno }));
  const campos = { nome: dados.nome, creditos: dados.creditos, horarios, dia: horarios[0].dia, turno: horarios[0].turno, cor: dados.cor };
  return atualizar((u) => {
    const s = semestreAtual(u);
    if (dados.id) {
      const d = s.disciplinas.find((x) => x.id === dados.id);
      if (d) Object.assign(d, campos);
    } else {
      s.disciplinas.push({ id: novoId(), ...campos, faltas: [] });
    }
  });
}

export function excluirDisciplina(id) {
  return atualizar((u) => {
    const s = semestreAtual(u);
    s.disciplinas = s.disciplinas.filter((d) => d.id !== id);
  });
}

export function moverDisciplina(id, delta) {
  return atualizar((u) => {
    const lista = semestreAtual(u).disciplinas;
    const i = lista.findIndex((d) => d.id === id);
    const j = i + delta;
    if (i === -1 || j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
  });
}

export function disciplina(id) {
  const s = semestreAtual();
  return s ? s.disciplinas.find((d) => d.id === id) || null : null;
}

// ---------- Faltas ----------

export function registrarFalta(disciplinaId, data, justificativa = '') {
  let falta;
  atualizar((u) => {
    const d = semestreAtual(u).disciplinas.find((x) => x.id === disciplinaId);
    if (!d) throw new Error('Disciplina não encontrada.');
    if (d.faltas.some((f) => f.data === data)) throw new Error('Já existe uma falta registrada nesta data.');
    falta = { id: novoId(), data, criadoEm: new Date().toISOString() };
    const j = String(justificativa || '').trim().slice(0, 300);
    if (j) falta.justificativa = j;
    d.faltas.push(falta);
    d.faltas.sort((a, b) => a.data.localeCompare(b.data));
  });
  return falta;
}

export function removerFalta(disciplinaId, faltaId) {
  return atualizar((u) => {
    const d = semestreAtual(u).disciplinas.find((x) => x.id === disciplinaId);
    if (d) d.faltas = d.faltas.filter((f) => f.id !== faltaId);
  });
}

// ---------- Backup ----------

export function exportarBackup() {
  const u = usuarioAtual();
  const { salt, hash, ...dados } = u;
  return JSON.stringify({ app: 'faltometro', versao: 1, exportadoEm: new Date().toISOString(), dados }, null, 2);
}

export function importarBackup(texto) {
  let obj;
  try {
    obj = JSON.parse(texto);
  } catch {
    throw new Error('Arquivo inválido: não é um backup do Faltômetro.');
  }
  const dados = obj && obj.app === 'faltometro' ? obj.dados : null;
  if (!dados || !Array.isArray(dados.semestres)) throw new Error('Arquivo inválido: não é um backup do Faltômetro.');
  return atualizar((u) => {
    u.perfil = dados.perfil || u.perfil;
    u.avatar = dados.avatar || u.avatar;
    u.semestres = dados.semestres;
    u.etapa = u.perfil && u.semestres.length ? 'ok' : 'perfil';
  });
}
