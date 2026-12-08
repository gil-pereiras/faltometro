// Seis avatares de rosto ilustrados (SVG gerado em código).

export const ROSTOS = [
  { label: 'Feminino, cabelo longo liso, óculos', bg: '#F9D3DF', skin: '#F1C7A3', hair: '#4A2C1A', shirt: '#E58FA9', mouth: '#9A4B3C', parts: ['longBack', 'frontLong', 'glasses'] },
  { label: 'Feminino, cabelo afro, óculos', bg: '#FCE8B0', skin: '#8A5A3C', hair: '#1F1712', shirt: '#E2B24A', mouth: '#3A1C12', parts: ['afroBig', 'frontAfro', 'glasses'] },
  { label: 'Feminino, cabelo curto liso', bg: '#DCD4F6', skin: '#E2A97E', hair: '#B9822F', shirt: '#A391E0', mouth: '#8A3F2E', parts: ['bobBack', 'frontBob'] },
  { label: 'Masculino, cabelo curto liso, barba', bg: '#CFE6F7', skin: '#EBC29E', hair: '#3B2416', shirt: '#7FB2DD', mouth: '#F1D3BC', parts: ['frontShort', 'beard'] },
  { label: 'Masculino, cabelo afro curto, bigode', bg: '#CDEBDB', skin: '#6E4329', hair: '#17110D', shirt: '#74BE98', mouth: '#2E150D', parts: ['afroShort', 'frontAfro', 'mustache'] },
  { label: 'Masculino, careca, óculos', bg: '#FFD9C4', skin: '#C98C62', hair: '#2A1A12', shirt: '#EE9C78', mouth: '#6B2F20', parts: ['glasses'] },
];

export function rostoSVG(i, { decorativo = false } = {}) {
  const v = ROSTOS[i] || ROSTOS[0];
  const tem = (p) => v.parts.includes(p);
  const h = v.hair;
  const a11y = decorativo ? 'aria-hidden="true"' : `role="img" aria-label="${v.label}"`;
  return `<svg ${a11y} viewBox="0 0 64 64" width="100%" height="100%">
<circle cx="32" cy="32" r="32" fill="${v.bg}"/>
${tem('longBack') ? `<path fill="${h}" d="M18.5 30c0-12 5.5-18 13.5-18s13.5 6 13.5 18v22c-4 2-8 2-9 0V30H27.5v22c-1 2-5 2-9 0z"/>` : ''}
${tem('afroBig') ? `<g fill="${h}"><circle cx="32" cy="25" r="18"/><circle cx="17" cy="33" r="6.5"/><circle cx="47" cy="33" r="6.5"/></g>` : ''}
${tem('afroShort') ? `<ellipse fill="${h}" cx="32" cy="21" rx="13.5" ry="10"/>` : ''}
${tem('bobBack') ? `<path fill="${h}" d="M19 31c0-12 5-18 13-18s13 6 13 18v8c0 2-3 3-5 2V29H24v12c-2 1-5 0-5-2z"/>` : ''}
<path fill="${v.shirt}" d="M10 64c1-10 10-16 22-16s21 6 22 16z"/>
<rect x="27" y="37" width="10" height="11" fill="${v.skin}"/>
<circle cx="20.5" cy="31" r="2.8" fill="${v.skin}"/><circle cx="43.5" cy="31" r="2.8" fill="${v.skin}"/>
<ellipse cx="32" cy="30" rx="11.5" ry="13.5" fill="${v.skin}"/>
${tem('frontShort') ? `<path fill="${h}" d="M20.5 29c-.5-10 4.5-15 11.5-15s12.5 5 11.5 15c-1.5-3-3-5-5-6-4 2-10 2.5-14 1.5-2 1-3.5 2.5-4 4.5z"/>` : ''}
${tem('frontLong') ? `<path fill="${h}" d="M20.5 31c0-10 4.5-15.5 11.5-15.5S43.5 21 43.5 31c-3-4-7-8-11.5-10.5C27.5 23 23.5 27 20.5 31z"/>` : ''}
${tem('frontAfro') ? `<path fill="${h}" d="M20.5 27c1.5-7 6-10 11.5-10s10 3 11.5 10c-3-2.5-7-3.5-11.5-3.5S23.5 24.5 20.5 27z"/>` : ''}
${tem('frontBob') ? `<path fill="${h}" d="M20.5 29c0-9 5-14 11.5-14s11.5 5 11.5 13c-7-1-12-3.5-14-7-2 3.5-5 6-9 8z"/>` : ''}
${tem('beard') ? `<path fill="${h}" d="M20.8 32c.5 8 5 13.5 11.2 13.5S42.7 40 43.2 32c-1.5 2.5-3 4-5 4.3-1.8-1.6-3.8-2.3-6.2-2.3s-4.4.7-6.2 2.3c-2-.3-3.5-1.8-5-4.3z"/>` : ''}
${tem('mustache') ? `<path fill="${h}" d="M26.5 35.8c2-1.6 4-1.8 5.5-.6 1.5-1.2 3.5-1 5.5.6-2 1.2-3.8 1.3-5.5.4-1.7.9-3.5.8-5.5-.4z"/>` : ''}
<path d="M24.5 26.3h4M35.5 26.3h4" stroke="${h}" stroke-width="1.4" stroke-linecap="round"/>
<circle cx="26.5" cy="30.5" r="1.5" fill="#1E1A1D"/><circle cx="37.5" cy="30.5" r="1.5" fill="#1E1A1D"/>
<path d="M28.5 38c2 1.8 5 1.8 7 0" fill="none" stroke="${v.mouth}" stroke-width="1.5" stroke-linecap="round"/>
${tem('glasses') ? `<g fill="none" stroke="#2E2A33" stroke-width="1.4"><circle cx="26.5" cy="30.5" r="4.3"/><circle cx="37.5" cy="30.5" r="4.3"/><path d="M30.8 30.3h2.4"/></g>` : ''}
</svg>`;
}

/** HTML do avatar do usuário (rosto pronto ou foto). */
export function avatarHTML(avatar, tamanho, { decorativo = true } = {}) {
  const estilo = `width:${tamanho}px;height:${tamanho}px`;
  if (avatar && avatar.tipo === 'foto' && avatar.dataUrl) {
    return `<span class="avatar" style="${estilo}"><img src="${avatar.dataUrl}" alt="${decorativo ? '' : 'Sua foto'}"></span>`;
  }
  const id = avatar && avatar.tipo === 'rosto' ? avatar.id : 0;
  return `<span class="avatar" style="${estilo}">${rostoSVG(id, { decorativo })}</span>`;
}

/** Reduz a foto escolhida para 256×256 (recorte quadrado central) e devolve um data URL. */
export function prepararFoto(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo || !arquivo.type.startsWith('image/')) return reject(new Error('Escolha um arquivo de imagem.'));
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      const lado = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível abrir esta imagem.'));
    };
    img.src = url;
  });
}
