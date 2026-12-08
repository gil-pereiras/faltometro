# Faltômetro

App (PWA) para estudantes da UFT registrarem faltas por disciplina e evitarem reprovação por falta.
Funciona no navegador do celular e pode ser instalado na tela inicial. Os dados ficam **somente no aparelho** (localStorage).

## Como rodar no computador

Qualquer servidor de arquivos estáticos serve. Exemplo com Python:

```bash
python3 -m http.server 8000
```

Abra http://localhost:8000 (no celular, use o IP do computador na mesma rede).
Abrir o `index.html` direto (file://) não ativa o modo offline.

## Como publicar (grátis)

Envie a pasta para um repositório no GitHub e ative **GitHub Pages** (Settings › Pages › branch `main`, pasta `/`).
Também funciona em Netlify ou Vercel arrastando a pasta. É preciso **https** para instalar o app e usar offline.

Ao publicar uma versão nova, altere `VERSAO` em `sw.js` para os celulares baixarem os arquivos atualizados.

## Regras de negócio (`js/rules.js`)

| Créditos | Carga | Encontros | Encontros por aula | Limite |
|---|---|---|---|---|
| 2 | 30h | 36 | 2 | 8 encontros (4 aulas) |
| 3 | 45h | 54 | 3 | 12 encontros (4 aulas) |
| 4 | 60h | 72 | 4 | 16 encontros (4 aulas) |

- "+ Falta" registra 1 aula inteira, com data (não aceita data futura nem duas faltas no mesmo dia).
- Situação: até 49% tranquilo · 50–74% atenção · 75–99% risco · 100% limite atingido · acima de 4 aulas **reprovado por falta** (a falta é registrada mesmo assim).
- E-mail aceito: `usuario@uft.edu.br` ou `usuario@mail.uft.edu.br`. Senha: exatamente 6 caracteres (guardada como hash SHA-256 com salt).

## Navegação

```
#/login ⇄ #/cadastro
   └─ primeiro acesso: #/boas-vindas/perfil → #/boas-vindas/avatar → #/boas-vindas/disciplinas
        └─ abas: #/inicio · #/disciplinas · #/perfil (#/perfil/editar, #/perfil/avatar)
             (Registrar falta e Histórico abrem como painel sobre a tela inicial)
```

## Arquivos

- `index.html`, `manifest.webmanifest`, `sw.js`: casca do PWA, instalação e modo offline
- `css/app.css`: visual
- `js/app.js`: telas e navegação
- `js/rules.js`: regras de faltas, datas e validações
- `js/store.js`: contas, disciplinas, faltas e backup (localStorage)
- `js/avatars.js`: os 6 rostos e o tratamento da foto
- `js/ui.js`: ícones, painéis (bottom sheet), avisos

## Limitações por guardar tudo no aparelho

- Sem recuperação de senha por e-mail e sem confirmação do e-mail: "Esqueci minha senha" apaga a conta do aparelho para recomeçar.
- Trocar de celular ou limpar os dados do navegador apaga tudo. Use **Perfil › Backup › Exportar** e depois **Importar**.
