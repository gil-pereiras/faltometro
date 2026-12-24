// Utilidades de interface: escape de HTML, ícones, bottom sheets e toast.

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const svg = (d, { size = 22, stroke = 'currentColor', width = 2, extra = '' } = {}) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;

export const icone = {
  voltar: () => svg('<path d="M15 18l-6-6 6-6"/>'),
  medidor: (size = 30) => svg('<path d="M3.5 17a8.5 8.5 0 1 1 17 0"/><path d="M12 17l4.5-5.5"/><circle cx="12" cy="17" r="1.6"/><path d="M6.5 11.5l1 1M12 8.5V10M17.5 11.5l-1 1"/>', { size, stroke: '#fff' }),
  olho: () => svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', { size: 20, stroke: '#4A5568' }),
  olhoFechado: () => svg('<path d="M3 3l18 18M10.6 5.1A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', { size: 20, stroke: '#4A5568' }),
  ajuda: (stroke = '#0F1B2D') => svg('<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.4-2.6 4"/><path d="M12 17.3h.01"/>', { size: 22, stroke, width: 2.1 }),
  info: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', { size: 18, stroke: '#0B5CAD' }),
  mais: (stroke = '#fff', size = 18) => svg('<path d="M12 5v14M5 12h14"/>', { size, stroke, width: 2.6 }),
  editar: () => svg('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', { size: 18, stroke: '#0B5CAD' }),
  lixo: (stroke = '#B91C1C') => svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', { size: 18, stroke }),
  x: (stroke = '#fff') => svg('<path d="M18 6L6 18M6 6l12 12"/>', { size: 20, stroke, width: 2.2 }),
  cima: () => svg('<path d="M18 15l-6-6-6 6"/>', { size: 20, stroke: '#0F1B2D' }),
  baixo: () => svg('<path d="M6 9l6 6 6-6"/>', { size: 20, stroke: '#0F1B2D' }),
  alerta: (stroke = '#B91C1C') => svg('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>', { size: 18, stroke }),
  relogio: (stroke = '#0F1B2D') => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', { size: 18, stroke }),
  galeria: () => svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>', { size: 20, stroke: '#0B5CAD' }),
  camera: () => svg('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', { size: 20, stroke: '#0B5CAD' }),
  inicio: () => svg('<path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  listaIco: () => svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  pessoa: () => svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'),
};

// ---------- Toast ----------

let toastTimer;
export function toast(msg, { acao, onAcao, ms = 4000 } = {}) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(msg)}</span>${acao ? `<button type="button">${esc(acao)}</button>` : ''}`;
  if (acao) {
    el.querySelector('button').onclick = () => {
      el.classList.remove('on');
      onAcao && onAcao();
    };
  }
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// ---------- Bottom sheet ----------

/**
 * Abre um bottom sheet modal (<dialog>). `montar(dlg, fechar)` liga os eventos.
 * Retorna uma Promise resolvida com o valor passado a `fechar(valor)`.
 */
export function abrirSheet(html, montar, { rotulo } = {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'sheet';
    if (rotulo) dlg.setAttribute('aria-labelledby', rotulo);
    dlg.innerHTML = `<div class="sheet-corpo"><div class="alca" aria-hidden="true"></div>${html}</div>`;
    document.body.appendChild(dlg);
    let valor;
    const fechar = (v) => {
      valor = v;
      dlg.close();
    };
    dlg.addEventListener('close', () => {
      dlg.remove();
      resolve(valor);
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) fechar();
    });
    dlg.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => fechar()));
    montar && montar(dlg, fechar);
    dlg.showModal();
  });
}

export function confirmar({ titulo, texto, ok = 'Confirmar', perigo = false }) {
  return abrirSheet(
    `<h2 id="cf-t" class="h1" style="font-size:20px">${esc(titulo)}</h2>
     <p class="sub" style="margin:0">${texto}</p>
     <div class="botoes">
       <button type="button" class="btn claro" data-fechar>Cancelar</button>
       <button type="button" class="btn" data-ok style="${perigo ? 'background:#B91C1C' : ''}">${esc(ok)}</button>
     </div>`,
    (dlg, fechar) => dlg.querySelector('[data-ok]').addEventListener('click', () => fechar(true)),
    { rotulo: 'cf-t' },
  ).then(Boolean);
}

export function baixarArquivo(nome, texto, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
