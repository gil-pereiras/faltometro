import * as R from './rules.js?v=14';
import * as S from './store.js?v=14';
import { ROSTOS, rostoSVG, avatarHTML, prepararFoto } from './avatars.js?v=14';
import { esc, icone, toast, abrirSheet, confirmar, baixarArquivo } from './ui.js?v=14';
import { contarAbertura, vigiarInstalacao } from './contador.js?v=14';

const app = document.getElementById('app');

// =====================================================================
// Navegação
// =====================================================================
//
// Sem conta logada:        #/login  ⇄  #/cadastro
// Primeiro acesso:         #/boas-vindas/perfil → #/boas-vindas/avatar → #/boas-vindas/disciplinas
// Área do aluno (abas):    #/inicio · #/disciplinas · #/perfil
// A partir do perfil:      #/perfil/editar · #/perfil/avatar
// Registrar falta e histórico abrem como bottom sheet sobre o #/inicio.

const ROTAS = {
  '/login': () => telaLogin('entrar'),
  '/cadastro': () => telaLogin('criar'),
  '/boas-vindas/perfil': () => telaPerfilForm('onboarding'),
  '/boas-vindas/avatar': () => telaAvatar('onboarding'),
  '/boas-vindas/disciplinas': () => telaDisciplinas('onboarding'),
  '/inicio': () => telaInicio(),
  '/disciplinas': () => telaDisciplinas('aba'),
  '/perfil': () => telaPerfil(),
  '/perfil/editar': () => telaPerfilForm('editar'),
  '/perfil/avatar': () => telaAvatar('editar'),
};
const ETAPAS = ['perfil', 'avatar', 'disciplinas'];
const CURSO_PADRAO = 'Engenharia Ambiental';
// Versão mostrada ao usuário (janela "?"). As versões 1 a 10 foram de teste; a partir daqui, beta.
const VERSAO_APP = 'beta 1';
// Número interno dos arquivos: a cada publicação, aumente e troque também o ?v= em index.html, nos imports acima e em sw.js.
const DATA_VERSAO = '24/12/2026';
const ANO_CRIACAO = 2026;
const DESENVOLVEDOR = 'Gil Pereira';
const EMAIL_SUPORTE = 'gilvan.pereira@uft.edu.br';
let reordenando = false; // modo "Reordenar" da lista de disciplinas

export function ir(caminho) {
  if (location.hash === '#' + caminho) render();
  else location.hash = caminho;
}

function rotaAtual() {
  return location.hash.replace(/^#/, '') || '/';
}

function resolverRota(rota) {
  const u = S.usuarioAtual();
  const publica = rota === '/login' || rota === '/cadastro';
  if (!u) return publica ? rota : '/login';
  if (u.etapa !== 'ok') {
    const alvo = ETAPAS.indexOf(u.etapa);
    const pedida = ETAPAS.indexOf(rota.replace('/boas-vindas/', ''));
    // Pode voltar para etapas já feitas, mas não pular etapas.
    if (rota.startsWith('/boas-vindas/') && pedida !== -1 && pedida <= alvo) return rota;
    return '/boas-vindas/' + u.etapa;
  }
  if (publica || rota.startsWith('/boas-vindas/') || !ROTAS[rota]) return '/inicio';
  return rota;
}

function render() {
  const pedida = rotaAtual();
  const rota = resolverRota(pedida);
  if (rota !== pedida) {
    try {
      history.replaceState(null, '', '#' + rota);
    } catch {
      location.replace('#' + rota);
    }
  }
  if (!rota.endsWith('/disciplinas')) reordenando = false;
  const tela = ROTAS[rota]();
  app.innerHTML = tela.html;
  const corpo = app.querySelector('.tela');
  if (corpo) {
    corpo.insertAdjacentHTML('afterbegin', `<button type="button" class="btn-ajuda" aria-label="Ajuda e informações do app">${icone.ajuda()}</button>`);
    corpo.querySelector('.btn-ajuda').addEventListener('click', sheetSobre);
  }
  document.title = tela.titulo ? `${tela.titulo} · Faltômetro` : 'Faltômetro';
  tela.montar && tela.montar(app);
  window.scrollTo(0, 0);
  const foco = app.querySelector('h1');
  if (foco && render.jaRenderizou) {
    foco.setAttribute('tabindex', '-1');
    foco.focus({ preventScroll: true });
  }
  render.jaRenderizou = true;
}

window.addEventListener('hashchange', render);

// =====================================================================
// Pedaços de tela
// =====================================================================

function topoEtapa(n, voltarPara, extra = '') {
  return `
    <div class="topo">
      ${voltarPara ? `<a class="voltar" href="#${voltarPara}" aria-label="Voltar">${icone.voltar()}</a>` : '<span></span>'}
      <span class="passo">Passo ${n} de 3${extra}</span>
    </div>
    <div class="progresso" aria-hidden="true">${[1, 2, 3].map((i) => `<span class="${i <= n ? 'on' : ''}"></span>`).join('')}</div>`;
}

function topoVoltar(voltarPara, rotulo = '') {
  return `<div class="topo"><a class="voltar" href="#${voltarPara}" aria-label="Voltar">${icone.voltar()}</a><span class="passo">${esc(rotulo)}</span></div>`;
}

function navInferior(ativa) {
  const item = (rota, rot, ico) => `<a href="#${rota}" ${ativa === rota ? 'aria-current="page"' : ''}>${ico}${rot}</a>`;
  return `<nav class="nav" aria-label="Navegação principal"><div>
    ${item('/inicio', 'Início', icone.inicio())}
    ${item('/disciplinas', 'Disciplinas', icone.listaIco())}
    ${item('/perfil', 'Perfil', icone.pessoa())}
  </div></nav>`;
}

function nomeCurto(u) {
  const nome = (u.perfil && u.perfil.nome) || u.email.split('@')[0];
  return nome.trim().split(/\s+/)[0];
}

function linhaPerfil(u) {
  const p = u.perfil || {};
  return [p.curso, p.periodo && `${p.periodo} período`, p.campus, p.turno].filter(Boolean).join(' · ');
}

function opcoesSelect(lista, atual) {
  return lista.map((v) => `<option ${v === atual ? 'selected' : ''}>${esc(v)}</option>`).join('');
}

// =====================================================================
// 1 · Login / Cadastro
// =====================================================================

function telaLogin(modo) {
  const criar = modo === 'criar';
  return {
    titulo: criar ? 'Criar conta' : 'Entrar',
    html: `
    <section class="tela tela-login">
      <div class="marca">
        <div class="marca-icone">${icone.medidor()}</div>
        <div>
          <h1>Faltômetro <span class="selo-beta">beta</span></h1>
          <p class="sub">Registre suas faltas e passe de semestre sem susto.</p>
        </div>
      </div>

      <nav class="abas" aria-label="Acesso">
        <a href="#/login" ${!criar ? 'aria-current="page"' : ''}>Entrar</a>
        <a href="#/cadastro" ${criar ? 'aria-current="page"' : ''}>Criar conta</a>
      </nav>

      <form class="campos" novalidate>
        <div class="campo">
          <label for="email">E-mail institucional</label>
          <input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="usuario@mail.uft.edu.br" required aria-describedby="email-ajuda email-erro">
          <span class="ajuda" id="email-ajuda">Use @uft.edu.br ou @mail.uft.edu.br</span>
          <span class="erro" id="email-erro"></span>
        </div>
        <div class="campo">
          <label for="senha">Senha</label>
          <div class="senha-box">
            <input class="input" id="senha" name="senha" type="password" maxlength="6" autocomplete="${criar ? 'new-password' : 'current-password'}" required aria-describedby="senha-ajuda senha-erro">
            <button type="button" class="olho" data-olho="senha" aria-label="Mostrar senha" aria-pressed="false">${icone.olho()}</button>
          </div>
          <div class="linha-ajuda"><span class="ajuda" id="senha-ajuda">Exatamente 6 caracteres</span><span class="contador" data-contador="senha">0/6</span></div>
          <span class="erro" id="senha-erro"></span>
        </div>
        ${criar ? `
        <div class="campo">
          <label for="senha2">Confirme a senha</label>
          <div class="senha-box">
            <input class="input" id="senha2" name="senha2" type="password" maxlength="6" autocomplete="new-password" required aria-describedby="senha2-erro">
            <button type="button" class="olho" data-olho="senha2" aria-label="Mostrar senha" aria-pressed="false">${icone.olho()}</button>
          </div>
          <span class="erro" id="senha2-erro"></span>
        </div>` : ''}
        <div class="dica">${icone.info()}<span>Use os <b>6 últimos números da sua matrícula</b> como senha.</span></div>
        <span class="erro" id="form-erro" role="alert"></span>
        <button class="btn" type="submit">${criar ? 'Criar conta' : 'Entrar'}</button>
      </form>

      <div class="acoes-fim" style="margin-top:-12px">
        ${!criar ? '<button type="button" class="link" data-esqueci>Esqueci minha senha</button>' : ''}
      </div>
      <p class="rodape">Ferramenta criada por estudantes da Universidade Federal do Tocantins.<br>${S.persistente ? 'Seus dados ficam salvos somente neste aparelho.<br><a href="instalar.html">Como instalar no celular</a> · <a href="politica.html">Política de privacidade</a>' : '<b>Modo de teste:</b> este navegador não permite salvar, os dados somem ao recarregar.'}</p>
    </section>`,
    montar(root) {
      const form = root.querySelector('form');
      const email = form.email;
      const senha = form.senha;
      const contador = root.querySelector('[data-contador]');

      senha.addEventListener('input', () => {
        contador.textContent = `${senha.value.length}/6`;
        contador.classList.toggle('ok', senha.value.length === 6);
      });
      root.querySelectorAll('[data-olho]').forEach((b) =>
        b.addEventListener('click', () => {
          const inp = root.querySelector('#' + b.dataset.olho);
          const mostrar = inp.type === 'password';
          inp.type = mostrar ? 'text' : 'password';
          b.setAttribute('aria-pressed', String(mostrar));
          b.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
          b.innerHTML = mostrar ? icone.olhoFechado() : icone.olho();
        }),
      );

      const erro = (id, msg) => {
        root.querySelector(`#${id}-erro`).textContent = msg;
        const inp = root.querySelector('#' + id);
        if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
        return !!msg;
      };

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        erro('form', '');
        const v = { email: email.value.trim(), senha: senha.value };
        let falhou = erro('email', R.validarEmail(v.email));
        falhou = erro('senha', R.validarSenha(v.senha)) || falhou;
        if (criar) falhou = erro('senha2', form.senha2.value !== v.senha ? 'As senhas não são iguais.' : '') || falhou;
        if (falhou) {
          root.querySelector('[aria-invalid="true"]')?.focus();
          return;
        }
        try {
          if (criar) await S.criarConta(v.email, v.senha);
          else await S.entrar(v.email, v.senha);
          ir('/inicio');
        } catch (err) {
          erro('form', err.message);
        }
      });

      root.querySelector('[data-esqueci]')?.addEventListener('click', () => esqueciSenha(email.value.trim()));
    },
  };
}

function esqueciSenha(emailDigitado) {
  abrirSheet(
    `<h2 id="es-t" class="h1" style="font-size:20px">Esqueceu a senha?</h2>
     <p class="sub" style="margin:0">Como o Faltômetro guarda tudo apenas neste aparelho, não há servidor para enviar um e-mail de recuperação.</p>
     <p class="sub" style="margin:0">Você pode <b>recomeçar a conta</b>: ela será apagada deste aparelho e você cria de novo com outra senha. Se tiver um <b>backup</b> salvo, poderá importá-lo depois em Perfil.</p>
     <div class="campo">
       <label for="es-email">E-mail da conta</label>
       <input class="input" id="es-email" type="email" value="${esc(emailDigitado)}" autocapitalize="off">
       <span class="erro" id="es-erro"></span>
     </div>
     <div class="botoes">
       <button type="button" class="btn claro" data-fechar>Voltar</button>
       <button type="button" class="btn" style="background:#B91C1C" data-ok>Recomeçar</button>
     </div>`,
    (dlg, fechar) => {
      dlg.querySelector('[data-ok]').addEventListener('click', () => {
        const em = dlg.querySelector('#es-email').value.trim();
        if (!S.existeConta(em)) {
          dlg.querySelector('#es-erro').textContent = 'Não há conta com este e-mail neste aparelho.';
          return;
        }
        S.excluirConta(em);
        fechar();
        toast('Conta apagada. Crie uma nova senha.');
        ir('/cadastro');
      });
    },
    { rotulo: 'es-t' },
  );
}

// =====================================================================
// 2 · Perfil acadêmico (primeiro acesso e edição)
// =====================================================================

function telaPerfilForm(modo) {
  const u = S.usuarioAtual();
  const p = u.perfil || {};
  const sem = S.semestreAtual(u);
  const ano = sem ? sem.ano : R.anoSemestreAtual();
  const onboarding = modo === 'onboarding';
  const periodos = Array.from({ length: 12 }, (_, i) => `${i + 1}º`);
  const anos = R.opcoesAnoSemestre();
  if (!anos.includes(ano)) anos.push(ano);
  const campi = [...R.CAMPI, 'Outro'];
  const campusAtual = p.campus || 'Palmas';

  return {
    titulo: 'Perfil acadêmico',
    html: `
    <section class="tela">
      ${onboarding ? topoEtapa(1, null) : topoVoltar('/perfil')}
      <div>
        <h1>${onboarding ? 'Seu perfil acadêmico' : 'Editar perfil'}</h1>
        <p class="sub">Esses dados personalizam sua área e o semestre que você vai acompanhar.</p>
      </div>
      <form class="campos" novalidate>
        <div class="campo">
          <label for="nome">Como quer ser chamado(a)?</label>
          <input class="input" id="nome" name="nome" autocomplete="name" value="${esc(p.nome || '')}" placeholder="Seu nome" required>
          <span class="erro" id="nome-erro"></span>
        </div>
        <div class="campo">
          <label for="campus">Câmpus</label>
          <select class="input" id="campus" name="campus">${opcoesSelect(campi, campusAtual)}</select>
        </div>
        <div class="campo">
          <label for="curso-sel">Curso</label>
          <select class="input" id="curso-sel" aria-describedby="curso-ajuda curso-erro"></select>
          <input class="input" id="curso" name="curso" value="${esc(p.curso || '')}" placeholder="Digite o nome do seu curso" aria-label="Nome do curso" hidden>
          <span class="ajuda" id="curso-ajuda"></span>
          <span class="erro" id="curso-erro"></span>
        </div>
        <div class="grid2">
          <div class="campo">
            <label for="periodo">Período</label>
            <select class="input" id="periodo" name="periodo">${periodos.map((x) => `<option value="${x}" ${x === (p.periodo || '1º') ? 'selected' : ''}>${x} período</option>`).join('')}</select>
          </div>
          <div class="campo">
            <label for="ano">Semestre atual</label>
            <select class="input" id="ano" name="ano">${opcoesSelect(anos, ano)}</select>
          </div>
        </div>
        <fieldset>
          <legend>Turno das aulas</legend>
          <div class="opcoes c2 turnos">
            ${R.TURNOS.map((t) => `<label class="opcao"><input type="radio" name="turno" value="${t}" ${t === (p.turno || 'Matutino') ? 'checked' : ''}><span>${t}</span></label>`).join('')}
          </div>
        </fieldset>
        <button class="btn" type="submit" style="margin-top:8px">${onboarding ? 'Continuar' : 'Salvar alterações'}</button>
      </form>
    </section>`,
    montar(root) {
      const form = root.querySelector('form');
      const sel = root.querySelector('#curso-sel');
      const ajuda = root.querySelector('#curso-ajuda');
      const OUTRO = '__outro__';
      // Monta a lista de cursos do câmpus escolhido, mantendo o curso já escolhido quando ele existe lá.
      const montarCursos = (preferido) => {
        const campus = form.campus.value;
        const lista = R.cursosDoCampus(campus);
        let valor = '';
        if (!lista.length || preferido === OUTRO) valor = OUTRO;
        else if (lista.includes(preferido)) valor = preferido;
        else if (!preferido && lista.includes(CURSO_PADRAO)) valor = CURSO_PADRAO;
        sel.innerHTML =
          `<option value="" disabled ${valor ? '' : 'selected'}>Selecione seu curso</option>` +
          lista.map((c) => `<option ${c === valor ? 'selected' : ''}>${esc(c)}</option>`).join('') +
          `<option value="${OUTRO}" ${valor === OUTRO ? 'selected' : ''}>Outro curso (digitar)</option>`;
        ajuda.textContent = lista.length ? `Cursos de graduação do câmpus ${campus}, em ordem alfabética.` : 'Digite o nome do seu curso.';
        if (valor === OUTRO && preferido !== OUTRO) form.curso.value = '';
        sincronizar();
      };
      const sincronizar = () => {
        const outro = sel.value === OUTRO;
        form.curso.hidden = !outro;
        if (!outro) form.curso.value = sel.value;
      };
      sel.addEventListener('change', () => {
        if (sel.value === OUTRO) { form.curso.value = ''; sincronizar(); form.curso.focus(); } else sincronizar();
      });
      form.campus.addEventListener('change', () => montarCursos(sel.value));
      const cursoSalvo = p.curso || '';
      if (cursoSalvo && !R.cursosDoCampus(campusAtual).includes(cursoSalvo)) {
        montarCursos(OUTRO);
        form.curso.value = cursoSalvo;
      } else {
        montarCursos(cursoSalvo);
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const dados = {
          nome: form.nome.value.trim(),
          curso: form.curso.value.trim(),
          periodo: form.periodo.value,
          campus: form.campus.value,
          turno: form.turno.value,
        };
        let primeiro = null;
        for (const k of ['nome', 'curso']) {
          const msg = dados[k] ? '' : 'Preencha este campo.';
          root.querySelector(`#${k}-erro`).textContent = k === 'curso' && msg ? (sel.value === OUTRO ? 'Digite o nome do curso.' : 'Escolha seu curso.') : msg;
          const campoErro = k === 'curso' && sel.value !== OUTRO ? sel : form[k];
          campoErro.setAttribute('aria-invalid', msg ? 'true' : 'false');
          if (msg && !primeiro) primeiro = campoErro;
        }
        if (primeiro) return primeiro.focus();
        S.salvarPerfil(dados, form.ano.value);
        if (onboarding) {
          S.atualizar((x) => { if (x.etapa === 'perfil') x.etapa = 'avatar'; });
          ir('/boas-vindas/avatar');
        } else {
          toast('Perfil atualizado.');
          ir('/perfil');
        }
      });
    },
  };
}

// =====================================================================
// 3 · Avatar
// =====================================================================

function telaAvatar(modo) {
  const u = S.usuarioAtual();
  const onboarding = modo === 'onboarding';
  let escolha = u.avatar ? { ...u.avatar } : { tipo: 'rosto', id: 0 };

  return {
    titulo: 'Avatar',
    html: `
    <section class="tela">
      ${onboarding ? topoEtapa(2, '/boas-vindas/perfil') : topoVoltar('/perfil')}
      <div>
        <h1>Escolha seu avatar</h1>
        <p class="sub">Ele aparece na sua área de usuário. Você pode trocar depois.</p>
      </div>
      <div class="avatar-preview">
        <div data-preview>${avatarHTML(escolha, 116, { decorativo: false })}</div>
        <strong>${esc((u.perfil && u.perfil.nome) || '')}</strong>
      </div>
      <fieldset>
        <legend>Você se reconhece abaixo?</legend>
        <div class="rostos">
          ${ROSTOS.map((r, i) => `<label class="rosto-op"><input type="radio" name="rosto" value="${i}" aria-label="${esc(r.label)}" ${escolha.tipo === 'rosto' && escolha.id === i ? 'checked' : ''}><span>${rostoSVG(i, { decorativo: true })}</span></label>`).join('')}
        </div>
      </fieldset>
      <div class="secao">
        <span class="rotulo">Ou use sua foto</span>
        <div class="grid2" style="gap:10px">
          <label class="btn tracejado">${icone.galeria()}Galeria<input type="file" accept="image/*" class="sr-only" data-foto></label>
          <label class="btn tracejado">${icone.camera()}Câmera<input type="file" accept="image/*" capture="user" class="sr-only" data-foto></label>
        </div>
        <span class="erro" data-foto-erro role="alert"></span>
      </div>
      <div class="acoes-fim">
        <button class="btn" type="button" data-salvar>${onboarding ? 'Continuar' : 'Salvar avatar'}</button>
        ${onboarding ? '<button type="button" class="link" data-pular>Pular por enquanto</button>' : ''}
      </div>
    </section>`,
    montar(root) {
      const preview = root.querySelector('[data-preview]');
      const atualizarPreview = () => (preview.innerHTML = avatarHTML(escolha, 116, { decorativo: false }));

      root.querySelectorAll('input[name="rosto"]').forEach((r) =>
        r.addEventListener('change', () => {
          escolha = { tipo: 'rosto', id: Number(r.value) };
          atualizarPreview();
        }),
      );
      root.querySelectorAll('[data-foto]').forEach((inp) =>
        inp.addEventListener('change', async () => {
          const erro = root.querySelector('[data-foto-erro]');
          erro.textContent = '';
          try {
            escolha = { tipo: 'foto', dataUrl: await prepararFoto(inp.files[0]) };
            root.querySelectorAll('input[name="rosto"]').forEach((r) => (r.checked = false));
            atualizarPreview();
          } catch (e) {
            erro.textContent = e.message;
          }
          inp.value = '';
        }),
      );

      const seguir = () => {
        if (onboarding) {
          S.atualizar((x) => { if (x.etapa === 'avatar') x.etapa = 'disciplinas'; });
          ir('/boas-vindas/disciplinas');
        } else {
          toast('Avatar atualizado.');
          ir('/perfil');
        }
      };
      root.querySelector('[data-salvar]').addEventListener('click', () => {
        try {
          S.atualizar((x) => (x.avatar = escolha));
          seguir();
        } catch (e) {
          root.querySelector('[data-foto-erro]').textContent = e.message;
        }
      });
      root.querySelector('[data-pular]')?.addEventListener('click', seguir);
    },
  };
}

// =====================================================================
// 4 · Cadastro de disciplinas (primeiro acesso e aba "Disciplinas")
// =====================================================================

function telaDisciplinas(modo) {
  const u = S.usuarioAtual();
  const sem = S.semestreAtual(u);
  const onboarding = modo === 'onboarding';
  const lista = sem.disciplinas;
  const totalCred = lista.reduce((s, d) => s + d.creditos, 0);
  const turnoPadrao = u.perfil && u.perfil.turno !== 'Integral' ? u.perfil.turno : 'Matutino';
  const proximaCor = (() => {
    const usadas = lista.map((d) => d.cor);
    const livre = R.CORES.findIndex((_, i) => !usadas.includes(i));
    return livre === -1 ? lista.length % R.CORES.length : livre;
  })();

  const ordenando = reordenando && lista.length > 1;
  const acoes = (d, i) =>
    ordenando
      ? `<button type="button" class="icone-btn" data-mover="${d.id}" data-delta="-1" aria-label="Mover ${esc(d.nome)} para cima" ${i === 0 ? 'disabled' : ''}>${icone.cima()}</button><button type="button" class="icone-btn" data-mover="${d.id}" data-delta="1" aria-label="Mover ${esc(d.nome)} para baixo" ${i === lista.length - 1 ? 'disabled' : ''}>${icone.baixo()}</button>`
      : `<button type="button" class="icone-btn" data-editar="${d.id}" aria-label="Editar ${esc(d.nome)}">${icone.editar()}</button><button type="button" class="icone-btn" data-excluir="${d.id}" aria-label="Excluir ${esc(d.nome)}">${icone.lixo()}</button>`;
  const linhas = lista
    .map(
      (d, i) => `
      <tr class="${ordenando ? 'ordenando' : ''}" data-linha="${d.id}">
        <td><div class="nome"><span class="bolinha" style="background:${R.cor(d.cor).hex}"></span>${esc(d.nome)}</div></td>
        <td style="text-align:center;font-weight:600">${d.creditos}</td>
        <td style="color:#4A5568;line-height:1.3">${esc(R.textoHorarios(R.horariosDe(d))).replace(' · ', '<br>')}</td>
        <td style="white-space:nowrap;text-align:right;padding:2px">${acoes(d, i)}</td>
      </tr>`,
    )
    .join('');

  return {
    titulo: 'Disciplinas',
    html: `
    <section class="tela ${onboarding ? '' : 'com-nav'}" style="gap:16px">
      ${onboarding ? topoEtapa(3, '/boas-vindas/avatar', ` · ${esc(sem.ano)}`) : ''}
      <div>
        <h1>${onboarding ? 'Suas disciplinas' : 'Disciplinas'}</h1>
        ${onboarding ? '' : `<p class="sub">Semestre ${esc(sem.ano)} · ${esc(sem.periodo)} período</p>`}
      </div>

      <form class="cartao" novalidate aria-label="Cadastro de disciplina">
        <input type="hidden" name="id" value="">
        <div class="campo">
          <label for="d-nome">Nome da disciplina</label>
          <input class="input" id="d-nome" name="nome" placeholder="Ex.: Algoritmos e Programação" maxlength="80" required>
          <span class="erro" id="d-nome-erro"></span>
        </div>
        <fieldset>
          <legend>Créditos</legend>
          <div class="opcoes c3 cred">
            ${R.CREDITOS.map((c) => `<label class="opcao"><input type="radio" name="creditos" value="${c}" ${c === 4 ? 'checked' : ''}><span>${c} <small>· ${c * R.HORAS_POR_CREDITO}h</small></span></label>`).join('')}
            <label class="opcao cred-mais" title="Outro número de créditos"><input type="radio" name="creditos" value="outro" aria-label="Outro número de créditos" data-cred-mais><span data-cred-mais-txt>${icone.mais('#4A5568', 18)}</span></label>
          </div>
          <div class="campo cred-outro" data-cred-outro hidden>
            <label for="d-cred">Quantos créditos?</label>
            <input class="input" id="d-cred" type="number" inputmode="numeric" min="${R.CREDITOS_MIN}" max="${R.CREDITOS_MAX}" step="1" value="6" aria-describedby="d-cred-erro">
            <span class="erro" id="d-cred-erro"></span>
          </div>
          <p class="ajuda" data-info-creditos style="margin:6px 0 0"></p>
        </fieldset>
        <fieldset>
          <legend>Dias da aula <span class="opcional">(um ou mais)</span></legend>
          <div class="opcoes c6">
            ${R.DIAS.map((d, i) => `<label class="opcao"><input type="checkbox" name="dias" value="${d.id}" aria-label="${d.longo}" ${i === 0 ? 'checked' : ''}><span style="font-size:13.5px">${d.curto}</span></label>`).join('')}
          </div>
          <span class="erro" id="d-dias-erro" role="alert"></span>
        </fieldset>
        <div class="turnos-dia" data-turnos></div>
        <fieldset>
          <legend>Cor</legend>
          <div class="cores">
            ${R.CORES.map((c, i) => `<label class="cor-op" style="--c:${c.hex}"><input type="radio" name="cor" value="${i}" aria-label="${c.nome}" ${i === proximaCor ? 'checked' : ''}><span style="background:${c.hex}"></span></label>`).join('')}
            <label class="cor-op cor-mais" title="Outra cor" data-cor-mais>
              <input type="radio" name="cor" value="" aria-label="Outra cor" data-cor-radio>
              <span aria-hidden="true">${icone.mais('#4A5568', 14)}</span>
            </label>
            <input type="color" class="sr-only" tabindex="-1" aria-hidden="true" data-cor-picker value="#0F766E">
          </div>
        </fieldset>
        <button type="submit" class="btn escuro" data-enviar>${icone.mais()}Adicionar disciplina</button>
        <button type="button" class="link" data-cancelar hidden style="align-self:center;margin-top:-6px">Cancelar edição</button>
      </form>

      <div class="secao" style="gap:8px">
        <div class="tabela-cab"><h2 style="font-size:15px">Cadastradas</h2><span>${lista.length} ${lista.length === 1 ? 'disciplina' : 'disciplinas'} · ${totalCred} créditos</span></div>
        ${lista.length > 1 ? `<div class="ordem-barra">${ordenando ? '<span>Use as setas para mudar a ordem. Ela vale também para a tela inicial.</span>' : ''}<button type="button" class="btn claro ordem-btn" data-reordenar aria-pressed="${ordenando}">${ordenando ? 'Concluir ordem' : 'Reordenar'}</button></div>` : ''}
        ${lista.length
          ? `<table class="tabela">
              <thead><tr><th scope="col">Disciplina</th><th scope="col" style="text-align:center">CR</th><th scope="col">Dias · Turno</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
              <tbody>${linhas}</tbody>
            </table>`
          : '<p class="vazio">Nenhuma disciplina ainda. Preencha o formulário acima e toque em <b>Adicionar disciplina</b>.</p>'}
      </div>

      ${onboarding ? `
      <div class="acoes-fim">
        <span class="erro" data-concluir-erro role="alert"></span>
        <button class="btn" type="button" data-concluir>Concluir e ir para o painel</button>
      </div>` : ''}
    </section>
    ${onboarding ? '' : navInferior('/disciplinas')}`,
    montar(root) {
      const form = root.querySelector('form');
      const info = root.querySelector('[data-info-creditos]');
      const btnEnviar = root.querySelector('[data-enviar]');
      const btnCancelar = root.querySelector('[data-cancelar]');

      // Créditos: atalhos 2, 3 e 4, ou "+" para digitar outro valor.
      const credOutro = root.querySelector('[data-cred-outro]');
      const credInput = root.querySelector('#d-cred');
      const credErro = root.querySelector('#d-cred-erro');
      const credMaisTxt = root.querySelector('[data-cred-mais-txt]');
      const credValido = (n) => Number.isInteger(n) && n >= R.CREDITOS_MIN && n <= R.CREDITOS_MAX;
      const creditosEscolhidos = () => (form.creditos.value === 'outro' ? Number(credInput.value) : Number(form.creditos.value));
      const atualizarInfo = () => {
        const outro = form.creditos.value === 'outro';
        credOutro.hidden = !outro;
        const n = creditosEscolhidos();
        credMaisTxt.innerHTML = outro && credValido(n) ? `${n} <small>· ${n * R.HORAS_POR_CREDITO}h</small>` : icone.mais('#4A5568', 18);
        credMaisTxt.parentElement.classList.toggle('com-valor', outro && credValido(n));
        credMaisTxt.closest('.cred').classList.toggle('com-valor', outro && credValido(n));
        if (!credValido(n)) return (info.textContent = `Use um número inteiro de ${R.CREDITOS_MIN} a ${R.CREDITOS_MAX}.`);
        credErro.textContent = '';
        credInput.removeAttribute('aria-invalid');
        const c = R.cargaDaDisciplina(n, Math.max(1, diasMarcados().length));
        const exato = (c.limiteEncontros / c.encontrosPorFalta).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
        info.textContent = `${c.horas}h no semestre · limite de 25% = ${exato} faltas · pode faltar ${c.limiteFaltas}, a ${c.limiteFaltas + 1}ª reprova`;
      };

      // Dias da aula: um ou mais, cada um com seu turno.
      const turnosBox = root.querySelector('[data-turnos]');
      const diasErro = root.querySelector('#d-dias-erro');
      let turnoPorDia = {};
      const diasMarcados = () => [...form.querySelectorAll('input[name="dias"]:checked')].map((x) => x.value);
      const desenharTurnos = () => {
        const dias = diasMarcados();
        turnosBox.classList.toggle('varios', dias.length > 1);
        turnosBox.innerHTML = dias
          .map((id) => {
            const rotulo = dias.length > 1 ? `Turno · ${R.dia(id).longo}` : 'Turno';
            return `<div class="campo"><label for="t-${id}">${rotulo}</label><select class="input" id="t-${id}" data-turno-dia="${id}" style="padding:0 6px">${opcoesSelect(R.TURNOS, turnoPorDia[id] || turnoPadrao)}</select></div>`;
          })
          .join('');
        turnosBox.querySelectorAll('[data-turno-dia]').forEach((sel) => sel.addEventListener('change', () => (turnoPorDia[sel.dataset.turnoDia] = sel.value)));
      };
      form.addEventListener('change', (e) => {
        if (e.target.name === 'dias') {
          if (diasMarcados().length) diasErro.textContent = '';
          desenharTurnos();
          atualizarInfo();
        }
        if (e.target.name !== 'creditos') return;
        atualizarInfo();
        if (form.creditos.value === 'outro') credInput.focus();
      });
      desenharTurnos();
      credInput.addEventListener('input', atualizarInfo);
      atualizarInfo();

      // "+" depois das 6 cores: abre o seletor e usa uma cor personalizada.
      const corMais = root.querySelector('[data-cor-mais]');
      const corRadio = root.querySelector('[data-cor-radio]');
      const corPicker = root.querySelector('[data-cor-picker]');
      const pintarCorMais = () => {
        const hex = corRadio.value;
        corMais.classList.toggle('escolhida', !!hex);
        corMais.style.setProperty('--c', hex || '#9AA6B8');
        corMais.querySelector('span').style.background = hex || '';
        corMais.querySelector('span').innerHTML = hex ? '' : icone.mais('#4A5568', 14);
        corRadio.setAttribute('aria-label', hex ? `Outra cor (${hex})` : 'Outra cor');
      };
      const definirCorPersonalizada = (hex) => {
        corRadio.value = hex;
        corRadio.checked = true;
        pintarCorMais();
      };
      corRadio.addEventListener('click', (e) => {
        e.preventDefault();
        if (corRadio.value) corPicker.value = corRadio.value;
        try {
          corPicker.showPicker ? corPicker.showPicker() : corPicker.click();
        } catch {
          corPicker.click();
        }
      });
      corPicker.addEventListener('input', () => definirCorPersonalizada(corPicker.value.toUpperCase()));
      corPicker.addEventListener('change', () => definirCorPersonalizada(corPicker.value.toUpperCase()));

      const limparForm = () => {
        form.reset();
        form.id.value = '';
        turnoPorDia = {};
        diasErro.textContent = '';
        desenharTurnos();
        corRadio.value = '';
        pintarCorMais();
        form.querySelector(`input[name="cor"][value="${proximaCor}"]`).checked = true;
        btnEnviar.innerHTML = `${icone.mais()}Adicionar disciplina`;
        btnCancelar.hidden = true;
        atualizarInfo();
      };

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nome = form.nome.value.trim();
        const erroNome = root.querySelector('#d-nome-erro');
        const duplicada = sem.disciplinas.some((d) => d.id !== form.id.value && d.nome.toLowerCase() === nome.toLowerCase());
        erroNome.textContent = !nome ? 'Informe o nome da disciplina.' : duplicada ? 'Você já cadastrou uma disciplina com este nome.' : '';
        form.nome.setAttribute('aria-invalid', erroNome.textContent ? 'true' : 'false');
        if (erroNome.textContent) return form.nome.focus();
        const creditos = creditosEscolhidos();
        if (!credValido(creditos)) {
          credErro.textContent = `Informe de ${R.CREDITOS_MIN} a ${R.CREDITOS_MAX} créditos.`;
          credInput.setAttribute('aria-invalid', 'true');
          return credInput.focus();
        }
        const dias = diasMarcados();
        if (!dias.length) {
          diasErro.textContent = 'Escolha pelo menos um dia da aula.';
          return form.querySelector('input[name="dias"]').focus();
        }
        const editando = !!form.id.value;
        S.salvarDisciplina({
          id: form.id.value || null,
          nome,
          creditos,
          horarios: dias.map((id) => ({ dia: id, turno: turnoPorDia[id] || turnoPadrao })),
          cor: R.COR_HEX.test(form.cor.value) ? form.cor.value : Number(form.cor.value),
        });
        toast(editando ? 'Disciplina atualizada.' : `${nome} adicionada.`);
        render();
        if (!editando) app.querySelector('#d-nome').focus();
      });

      btnCancelar.addEventListener('click', limparForm);

      root.querySelectorAll('[data-editar]').forEach((b) =>
        b.addEventListener('click', () => {
          const d = S.disciplina(b.dataset.editar);
          form.id.value = d.id;
          form.nome.value = d.nome;
          if (R.CREDITOS.includes(d.creditos)) form.querySelector(`input[name="creditos"][value="${d.creditos}"]`).checked = true;
          else {
            form.querySelector('[data-cred-mais]').checked = true;
            credInput.value = d.creditos;
          }
          const hs = R.horariosDe(d);
          turnoPorDia = Object.fromEntries(hs.map((h) => [h.dia, h.turno]));
          form.querySelectorAll('input[name="dias"]').forEach((x) => (x.checked = hs.some((h) => h.dia === x.value)));
          diasErro.textContent = '';
          desenharTurnos();
          if (typeof d.cor === 'string') definirCorPersonalizada(d.cor);
          else {
            corRadio.value = '';
            pintarCorMais();
            form.querySelector(`input[name="cor"][value="${d.cor}"]`).checked = true;
          }
          btnEnviar.textContent = 'Salvar alterações';
          btnCancelar.hidden = false;
          atualizarInfo();
          form.scrollIntoView({ behavior: 'smooth', block: 'start' });
          form.nome.focus({ preventScroll: true });
        }),
      );

      root.querySelectorAll('[data-excluir]').forEach((b) =>
        b.addEventListener('click', async () => {
          const d = S.disciplina(b.dataset.excluir);
          const n = d.faltas.length;
          const ok = await confirmar({
            titulo: `Excluir ${d.nome}?`,
            texto: n ? `As <b>${n} ${n === 1 ? 'falta registrada' : 'faltas registradas'}</b> nesta disciplina também serão apagadas.` : 'A disciplina será removida do seu semestre.',
            ok: 'Excluir',
            perigo: true,
          });
          if (!ok) return;
          S.excluirDisciplina(d.id);
          toast('Disciplina excluída.');
          render();
        }),
      );

      root.querySelector('[data-reordenar]')?.addEventListener('click', () => {
        reordenando = !reordenando;
        render();
        app.querySelector('[data-reordenar]')?.focus();
      });

      root.querySelectorAll('[data-mover]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.dataset.mover;
          const delta = Number(b.dataset.delta);
          S.moverDisciplina(id, delta);
          render();
          // mantém o foco na mesma seta da disciplina movida, para mover várias vezes seguidas
          const alvo = app.querySelector(`[data-mover="${id}"][data-delta="${delta}"]`);
          (alvo && !alvo.disabled ? alvo : app.querySelector(`[data-mover="${id}"]:not([disabled])`))?.focus();
        }),
      );

      root.querySelector('[data-concluir]')?.addEventListener('click', () => {
        reordenando = false;
        if (!S.semestreAtual().disciplinas.length) {
          root.querySelector('[data-concluir-erro]').textContent = 'Cadastre pelo menos uma disciplina para continuar.';
          return;
        }
        S.atualizar((x) => (x.etapa = 'ok'));
        ir('/inicio');
      });
    },
  };
}

// =====================================================================
// 5 · Tela principal
// =====================================================================

function telaInicio() {
  const u = S.usuarioAtual();
  const sem = S.semestreAtual(u);
  const dados = sem.disciplinas.map((d) => ({ d, r: R.resumo(d) }));
  const totalAulas = dados.reduce((s, x) => s + x.r.faltas, 0);
  const emRisco = dados.filter((x) => x.r.nivel >= 2).length;

  const linhas = dados
    .map(({ d, r }) => {
      const c = R.cor(d.cor).hex;
      const t = R.textoSobre(c);
      return `
      <tr style="background:${c}14">
        <td>
          <div class="disc-nome"><span class="bolinha" style="background:${c}"></span>${esc(d.nome)}</div>
          <div class="disc-info">${d.creditos} créditos · ${esc(R.textoHorarios(R.horariosDe(d)))}</div>
          <div class="disc-acoes">
            <button type="button" class="btn-falta" style="background:${c};color:${t}" data-falta="${d.id}" aria-label="Registrar falta em ${esc(d.nome)}">${icone.mais(t, 14)}Falta</button>
            <button type="button" class="icone-btn btn-hist" data-historico="${d.id}" aria-label="Histórico de faltas de ${esc(d.nome)}">${icone.relogio()}</button>
          </div>
        </td>
        <td>
          <div class="contagem"><b>${r.faltas}</b><span>/ ${r.limiteFaltas} faltas</span></div>
          <div class="barra" role="progressbar" aria-label="Faltas em ${esc(d.nome)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.barra}" aria-valuetext="${r.pct}% do limite de faltas"><i style="width:${r.barra}%;background:${c}"></i></div>
          <div class="status" style="color:${r.corStatus}">${r.pct}% · ${r.status}</div>
          ${r.nivel === 3 ? '<span class="reprovado-tag">REPROVADO POR FALTA</span>' : ''}
        </td>
      </tr>`;
    })
    .join('');

  return {
    titulo: 'Início',
    html: `
    <section class="tela com-nav" style="gap:16px">
      <div class="ola">
        ${avatarHTML(u.avatar, 48)}
        <div style="flex:1;min-width:0">
          <h1>Olá, ${esc(nomeCurto(u))}</h1>
          <p>${esc(linhaPerfil(u))}</p>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><b>${dados.length}</b><span>${dados.length === 1 ? 'disciplina' : 'disciplinas'}</span></div>
        <div class="stat"><b>${totalAulas}</b><span>${totalAulas === 1 ? 'falta' : 'faltas'}</span></div>
        <div class="stat ${emRisco ? 'risco' : ''}"><b>${emRisco}</b><span>em risco</span></div>
      </div>

      <div class="tabela-cab"><h2>Semestre ${esc(sem.ano)}</h2><span style="font-size:12.5px">limite: 25% da carga horária</span></div>

      ${dados.length
        ? `<table class="painel">
            <thead><tr><th scope="col">Disciplina</th><th scope="col">Faltas</th></tr></thead>
            <tbody>${linhas}</tbody>
          </table>`
        : '<p class="vazio">Você ainda não tem disciplinas neste semestre.<br><a href="#/disciplinas">Cadastrar disciplinas</a></p>'}
    </section>
    ${navInferior('/inicio')}`,
    montar(root) {
      root.querySelectorAll('[data-falta]').forEach((b) => b.addEventListener('click', () => sheetFalta(b.dataset.falta)));
      root.querySelectorAll('[data-historico]').forEach((b) => b.addEventListener('click', () => sheetHistorico(b.dataset.historico)));
    },
  };
}

// =====================================================================
// 6 · Registrar falta (bottom sheet)
// =====================================================================

function sheetFalta(id) {
  const d = S.disciplina(id);
  if (!d) return;
  const c = R.cor(d.cor).hex;
  const antes = R.resumo(d);
  const hs = R.horariosDe(d);
  const depois = R.situacao(d.creditos, hs.length, d.faltas.length + 1);
  const aviso = R.avisoDepoisDaFalta(esc(d.nome), depois);
  const largAntes = Math.min(antes.pct, 100);
  const largNova = Math.max(0, Math.min(depois.pct, 100) - largAntes);

  abrirSheet(
    `<div class="sheet-titulo">
       <span class="ico" style="background:${c}">${icone.x(R.textoSobre(c))}</span>
       <div><h2 id="sf-t">Registrar falta</h2><p>${esc(d.nome)} · ${d.creditos} créditos · ${esc(R.textoHorarios(hs))}</p></div>
     </div>
     <div class="campo">
       <label for="sf-data">Data da aula</label>
       <input class="input" id="sf-data" type="date" max="${R.hojeISO()}" value="${R.ultimaAulaDe(hs)}" required>
       <span class="ajuda" data-data-txt></span>
       <span class="erro" data-erro role="alert"></span>
     </div>
     <div class="campo">
       <label for="sf-just">Justificativa <span class="opcional">(opcional)</span></label>
       <textarea class="input area" id="sf-just" rows="2" maxlength="300" placeholder="Ex.: consulta médica, atestado"></textarea>
     </div>
     <div class="resumo">
       <div class="par"><span>Esta falta conta</span><b>1 dia de aula</b></div>
       <div class="par"><span>Depois de registrar</span><b>${depois.faltas} / ${depois.limiteFaltas} faltas</b></div>
       <div class="barra" aria-hidden="true"><i style="width:${largAntes}%;background:${c}"></i><i style="width:${largNova}%;background:${c};opacity:.45"></i></div>
       ${aviso ? `<div class="alerta ${depois.nivel === 1 ? 'amarelo' : ''}">${icone.alerta(depois.nivel === 1 ? '#B45309' : '#B91C1C')}<span>${aviso}</span></div>` : ''}
     </div>
     <div class="botoes">
       <button type="button" class="btn claro" data-fechar>Cancelar</button>
       <button type="button" class="btn" style="background:${c};color:${R.textoSobre(c)}" data-ok>Confirmar falta</button>
     </div>
     <button type="button" class="link" style="align-self:center" data-hist>Ver histórico de faltas (${d.faltas.length})</button>`,
    (dlg, fechar) => {
      const data = dlg.querySelector('#sf-data');
      const txt = dlg.querySelector('[data-data-txt]');
      const erro = dlg.querySelector('[data-erro]');
      const mostrar = () => {
        erro.textContent = '';
        if (!data.value) return (txt.textContent = '');
        const outroDia = !hs.some((h) => h.dia === R.diaDaSemanaId(data.value));
        const dias = hs.map((h) => R.dia(h.dia).longo.toLowerCase());
        const quando = dias.length > 1 ? `as aulas são ${dias.slice(0, -1).join(', ')} e ${dias[dias.length - 1]}` : `a aula é na ${dias[0]}`;
        txt.textContent = R.formatarData(data.value) + (outroDia ? ` · atenção: ${quando}` : '');
      };
      data.addEventListener('input', mostrar);
      mostrar();
      dlg.querySelector('[data-ok]').addEventListener('click', () => {
        if (!data.value) return (erro.textContent = 'Escolha a data da aula.');
        if (data.value > R.hojeISO()) return (erro.textContent = 'Não dá para registrar falta em data futura.');
        try {
          const falta = S.registrarFalta(d.id, data.value, dlg.querySelector('#sf-just').value);
          fechar();
          render();
          const r = R.resumo(S.disciplina(d.id));
          toast(`Falta registrada · ${r.pct}% do limite`, {
            acao: 'Desfazer',
            onAcao: () => {
              S.removerFalta(d.id, falta.id);
              render();
              toast('Falta removida.');
            },
          });
        } catch (e) {
          erro.textContent = e.message;
        }
      });
      dlg.querySelector('[data-hist]').addEventListener('click', () => {
        fechar();
        sheetHistorico(d.id);
      });
    },
    { rotulo: 'sf-t' },
  );
}

function sheetHistorico(id) {
  const d = S.disciplina(id);
  if (!d) return;
  const c = R.cor(d.cor).hex;
  const r = R.resumo(d);
  const itens = d.faltas
    .slice()
    .reverse()
    .map((f) => `<li><div class="hist-txt"><span>${R.formatarData(f.data)}</span>${f.justificativa ? `<small>${esc(f.justificativa)}</small>` : ''}</div><button type="button" class="icone-btn" data-remover="${f.id}" aria-label="Remover falta de ${R.formatarData(f.data)}">${icone.lixo()}</button></li>`)
    .join('');

  abrirSheet(
    `<div class="sheet-titulo">
       <span class="ico" style="background:${c}">${icone.relogio(R.textoSobre(c))}</span>
       <div><h2 id="sh-t">Histórico de faltas</h2><p>${esc(d.nome)} · ${r.faltas} de ${r.limiteFaltas} faltas · ${r.pct}% do limite</p></div>
     </div>
     ${d.faltas.length ? `<ul class="historico">${itens}</ul>` : '<p class="vazio" style="margin:0">Nenhuma falta registrada nesta disciplina. Continue assim!</p>'}
     <button type="button" class="btn claro" data-fechar>Fechar</button>`,
    (dlg, fechar) => {
      dlg.querySelectorAll('[data-remover]').forEach((b) =>
        b.addEventListener('click', () => {
          S.removerFalta(d.id, b.dataset.remover);
          fechar();
          render();
          toast('Falta removida.');
          sheetHistorico(d.id);
        }),
      );
    },
    { rotulo: 'sh-t' },
  );
}

// =====================================================================
// Perfil (aba)
// =====================================================================

function telaPerfil() {
  const u = S.usuarioAtual();
  const sem = S.semestreAtual(u);
  const anteriores = u.semestres.slice(0, -1).reverse();

  const resumoSemestre = (s) => {
    const reprov = s.disciplinas.filter((d) => R.resumo(d).nivel === 3).length;
    const faltas = s.disciplinas.reduce((t, d) => t + d.faltas.length, 0);
    const nd = s.disciplinas.length;
    return `${nd} ${nd === 1 ? 'disciplina' : 'disciplinas'} · ${faltas} ${faltas === 1 ? 'falta' : 'faltas'}${reprov ? ` · ${reprov} reprovação por falta` : ''}`;
  };
  const unico = u.semestres.length < 2;
  const acoesSemestre = (s) =>
    `<div class="lista-acoes"><button type="button" class="icone-btn" data-editar-sem="${s.id}" aria-label="Editar semestre ${esc(s.ano)}">${icone.editar()}</button>${unico ? '' : `<button type="button" class="icone-btn" data-excluir-sem="${s.id}" aria-label="Excluir semestre ${esc(s.ano)}">${icone.lixo()}</button>`}</div>`;

  return {
    titulo: 'Perfil',
    html: `
    <section class="tela com-nav">
      <div class="perfil-topo">
        ${avatarHTML(u.avatar, 72)}
        <div style="min-width:0">
          <h1>${esc((u.perfil && u.perfil.nome) || nomeCurto(u))}</h1>
          <p>${esc(u.email)}</p>
        </div>
      </div>

      <div class="secao">
        <h2>Dados acadêmicos</h2>
        <div class="lista">
          <div class="lista-item"><div>${esc(u.perfil.curso)}<small>${esc(linhaPerfil(u).split(' · ').slice(1).join(' · '))}</small></div></div>
        </div>
        <div class="grid2" style="gap:10px">
          <a class="btn claro" href="#/perfil/editar" style="height:46px;font-size:14.5px;text-decoration:none">Editar perfil</a>
          <a class="btn claro" href="#/perfil/avatar" style="height:46px;font-size:14.5px;text-decoration:none">Trocar avatar</a>
        </div>
      </div>

      <div class="secao">
        <h2>Semestre</h2>
        <div class="lista">
          <div class="lista-item"><div>Atual: <b>${esc(sem.ano)}</b> · ${esc(sem.periodo)} período<small>${esc(resumoSemestre(sem))}</small></div>${acoesSemestre(sem)}</div>
          ${anteriores.map((s) => `<div class="lista-item"><div>${esc(s.ano)} · ${esc(s.periodo)} período<small>${esc(resumoSemestre(s))}</small></div>${acoesSemestre(s)}</div>`).join('')}
        </div>
        <button type="button" class="btn claro" style="height:46px;font-size:14.5px" data-novo-semestre>Iniciar novo semestre</button>
      </div>

      <div class="secao">
        <h2>Backup</h2>
        <p class="ajuda" style="margin:0;line-height:1.45">Seus dados ficam só neste aparelho. Salve um backup para não perder nada se trocar de celular ou limpar o navegador.</p>
        <div class="grid2" style="gap:10px">
          <button type="button" class="btn claro" style="height:46px;font-size:14.5px" data-exportar>Exportar</button>
          <label class="btn claro" style="height:46px;font-size:14.5px">Importar<input type="file" accept="application/json,.json" class="sr-only" data-importar></label>
        </div>
      </div>

      <div class="secao">
        <h2>Conta</h2>
        <button type="button" class="btn claro" style="height:46px;font-size:14.5px" data-sair>Sair</button>
        <button type="button" class="btn perigo" style="height:46px;font-size:14.5px" data-excluir-conta>Excluir conta e dados</button>
      </div>
    </section>
    ${navInferior('/perfil')}`,
    montar(root) {
      root.querySelector('[data-sair]').addEventListener('click', () => {
        S.sair();
        ir('/login');
      });

      root.querySelector('[data-excluir-conta]').addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: 'Excluir conta?',
          texto: 'Sua conta, disciplinas e faltas serão apagadas deste aparelho. Essa ação não pode ser desfeita.',
          ok: 'Excluir',
          perigo: true,
        });
        if (!ok) return;
        S.excluirConta();
        ir('/cadastro');
      });

      root.querySelector('[data-exportar]').addEventListener('click', () => {
        const nome = `faltometro-${u.email.split('@')[0]}-${R.hojeISO()}.json`;
        baixarArquivo(nome, S.exportarBackup());
        toast('Backup exportado.');
      });

      root.querySelector('[data-importar]').addEventListener('change', async (e) => {
        const arq = e.target.files[0];
        e.target.value = '';
        if (!arq) return;
        const ok = await confirmar({
          titulo: 'Importar backup?',
          texto: 'Os dados atuais desta conta (perfil, disciplinas e faltas) serão substituídos pelos do arquivo.',
          ok: 'Importar',
        });
        if (!ok) return;
        try {
          S.importarBackup(await arq.text());
          toast('Backup importado.');
          ir('/inicio');
        } catch (err) {
          toast(err.message);
        }
      });

      root.querySelector('[data-novo-semestre]').addEventListener('click', () => sheetNovoSemestre());

      root.querySelectorAll('[data-editar-sem]').forEach((b) => b.addEventListener('click', () => sheetEditarSemestre(b.dataset.editarSem)));

      root.querySelectorAll('[data-excluir-sem]').forEach((b) =>
        b.addEventListener('click', async () => {
          const lista = S.usuarioAtual().semestres;
          const i = lista.findIndex((x) => x.id === b.dataset.excluirSem);
          const s = lista[i];
          const nd = s.disciplinas.length;
          const nf = s.disciplinas.reduce((t, d) => t + d.faltas.length, 0);
          const eraAtual = i === lista.length - 1;
          const perde = nd ? `${nd} ${nd === 1 ? 'disciplina' : 'disciplinas'} e ${nf} ${nf === 1 ? 'falta' : 'faltas'} serão apagadas deste aparelho.` : 'O semestre não tem disciplinas cadastradas.';
          const volta = eraAtual ? ` O semestre ${lista[i - 1].ano} volta a ser o atual.` : '';
          const ok = await confirmar({
            titulo: `Excluir o semestre ${s.ano}?`,
            texto: `${esc(perde + volta)} Essa ação não pode ser desfeita.${nd ? ' Para guardar uma cópia, use <b>Exportar</b> antes.' : ''}`,
            ok: 'Excluir',
            perigo: true,
          });
          if (!ok) return;
          S.excluirSemestre(s.id);
          toast(eraAtual ? `Semestre ${s.ano} excluído. O atual agora é ${lista[i - 1].ano}.` : `Semestre ${s.ano} excluído.`);
          render();
        }),
      );
    },
  };
}

function sheetEditarSemestre(id) {
  const u = S.usuarioAtual();
  const s = u.semestres.find((x) => x.id === id);
  if (!s) return;
  // Só datas entre o semestre anterior e o seguinte, para a lista continuar em ordem.
  const i = u.semestres.indexOf(s);
  const antes = i > 0 ? u.semestres[i - 1].ano : '';
  const depois = i < u.semestres.length - 1 ? u.semestres[i + 1].ano : '9999';
  const anos = [...new Set([...R.opcoesAnoSemestre(), s.ano])].filter((a) => a === s.ano || (a > antes && a < depois)).sort();
  const periodos = Array.from({ length: 12 }, (_, i) => `${i + 1}º`);
  const atual = s === u.semestres[u.semestres.length - 1];

  abrirSheet(
    `<h2 id="es-t" class="h1" style="font-size:20px">Editar semestre</h2>
     <p class="sub" style="margin:0">Corrija o semestre ou o período. As disciplinas e faltas continuam as mesmas.</p>
     <div class="grid2">
       <div class="campo"><label for="es-ano">Semestre</label><select class="input" id="es-ano">${opcoesSelect(anos, s.ano)}</select></div>
       <div class="campo"><label for="es-per">Período</label><select class="input" id="es-per">${periodos.map((x) => `<option value="${x}" ${x === s.periodo ? 'selected' : ''}>${x} período</option>`).join('')}</select></div>
     </div>
     ${atual ? '' : '<p class="ajuda" style="margin:0">A lista mostra só os semestres entre o anterior e o seguinte.</p>'}
     <div class="botoes">
       <button type="button" class="btn claro" data-fechar>Cancelar</button>
       <button type="button" class="btn" data-ok>Salvar</button>
     </div>`,
    (dlg, fechar) => {
      dlg.querySelector('[data-ok]').addEventListener('click', () => {
        try {
          S.editarSemestre(id, dlg.querySelector('#es-ano').value, dlg.querySelector('#es-per').value);
        } catch (err) {
          return toast(err.message);
        }
        fechar();
        toast('Semestre atualizado.');
        render();
      });
    },
    { rotulo: 'es-t' },
  );
}

function sheetSobre() {
  const assunto = `Faltômetro – suporte (versão ${VERSAO_APP})`;
  const corpo = `Olá, Gil.\n\nEscreva aqui sua dúvida ou o problema encontrado:\n\n\n\n—\nFaltômetro versão ${VERSAO_APP} (${DATA_VERSAO})`;
  const mailto = `mailto:${EMAIL_SUPORTE}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  abrirSheet(
    `<div class="sheet-titulo">
       <span class="ico" style="background:var(--primary)">${icone.medidor(24)}</span>
       <div><h2 id="sb-t">Faltômetro</h2><p>Versão ${VERSAO_APP} · ${DATA_VERSAO}</p></div>
     </div>
     <div class="sobre">
       <section>
         <h3>Como as faltas são contadas</h3>
         <p>O limite é de 25% da carga horária (cada crédito vale 15h). Cada falta registrada conta um dia de aula. Se a disciplina tem mais de um dia na semana, o app divide os créditos pelos dias e usa o dia mais pesado.</p>
       </section>
       <section>
         <h3>Seus dados</h3>
         <p>Ficam salvos somente neste aparelho. Para não perder nada, use <b>Exportar</b> na tela Perfil e guarde o arquivo.</p>
       </section>
       <section>
         <h3>Suporte</h3>
         <p>Dúvidas, erros ou sugestões:<br><a href="${mailto}">${EMAIL_SUPORTE}</a></p>
       </section>
       <section>
         <h3>Instalar no celular</h3>
         <p>Grátis, no Android e no iPhone, com QR code para compartilhar. <a href="instalar.html">Ver como instalar</a></p>
       </section>
       <section>
         <h3>Privacidade</h3>
         <p>Nada do que você cadastra é enviado pela internet. O app só conta aberturas e instalações, de forma anônima. <a href="politica.html">Leia a política de privacidade</a></p>
       </section>
       <section>
         <h3>Desenvolvimento</h3>
         <p>Desenvolvido por ${esc(DESENVOLVEDOR)}. Criado em ${ANO_CRIACAO}.</p>
       </section>
       <div class="dica">${icone.info()}<span>Ferramenta independente, não é um sistema oficial da UFT. Em caso de dúvida, vale o registro do professor.</span></div>
       <p class="copy">© ${ANO_CRIACAO} ${esc(DESENVOLVEDOR)}. Todos os direitos reservados.</p>
     </div>
     <div class="botoes um">
       <a class="btn" href="${mailto}" style="text-decoration:none">Falar com o suporte</a>
       <button type="button" class="btn claro" data-fechar>Fechar</button>
     </div>`,
    null,
    { rotulo: 'sb-t' },
  );
}

function sheetNovoSemestre() {
  const u = S.usuarioAtual();
  const atual = S.semestreAtual(u);
  const anos = R.opcoesAnoSemestre().filter((a) => a > atual.ano);
  const periodos = Array.from({ length: 12 }, (_, i) => `${i + 1}º`);
  const proxPeriodo = periodos[Math.min(periodos.indexOf(u.perfil.periodo) + 1, 11)] || '1º';

  abrirSheet(
    `<h2 id="ns-t" class="h1" style="font-size:20px">Iniciar novo semestre</h2>
     <p class="sub" style="margin:0">O semestre ${esc(atual.ano)} fica guardado no histórico, e você começa uma lista de disciplinas nova.</p>
     ${anos.length ? `
     <div class="grid2">
       <div class="campo"><label for="ns-ano">Semestre atual</label><select class="input" id="ns-ano">${opcoesSelect(anos, anos[0])}</select></div>
       <div class="campo"><label for="ns-per">Período</label><select class="input" id="ns-per">${periodos.map((x) => `<option value="${x}" ${x === proxPeriodo ? 'selected' : ''}>${x} período</option>`).join('')}</select></div>
     </div>
     <div class="botoes">
       <button type="button" class="btn claro" data-fechar>Cancelar</button>
       <button type="button" class="btn" data-ok>Começar</button>
     </div>` : `<p class="vazio" style="margin:0">Não há semestre seguinte disponível ainda.</p><button type="button" class="btn claro" data-fechar>Fechar</button>`}`,
    (dlg, fechar) => {
      dlg.querySelector('[data-ok]')?.addEventListener('click', () => {
        S.novoSemestre(dlg.querySelector('#ns-ano').value, dlg.querySelector('#ns-per').value);
        fechar();
        toast('Novo semestre criado. Cadastre suas disciplinas.');
        ir('/disciplinas');
      });
    },
    { rotulo: 'ns-t' },
  );
}

// =====================================================================
// Início
// =====================================================================

render();
contarAbertura();
vigiarInstalacao();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
