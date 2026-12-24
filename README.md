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

## Versões

- Versões 1 a 10: fase de **teste**.
- A partir de 24/12/2026: fase **beta**, começando pela **beta 1**.

A versão aparece no ícone "?" do app (`VERSAO_APP` e `DATA_VERSAO` em `js/app.js`).
Ao publicar uma versão nova, aumente também o número interno dos arquivos: o `?v=` em `index.html`,
nos `import` de `js/app.js` e em `sw.js` (junto com `VERSAO`), para os celulares baixarem os arquivos atualizados.

## Instalação no celular (grátis)

O app está publicado pelo GitHub Pages em https://gil-pereiras.github.io/faltometro/ e é atualizado a cada envio ao `main`.
A página `instalar.html` explica como instalar no Android e no iPhone, com QR code (`icons/qr-instalar.svg` e `.png`)
para cartazes e grupos de turma. O QR code abre https://gil-pereiras.github.io/faltometro/instalar.html.

## Divulgação

A pasta `divulgacao/` tem o cartaz em A4 (`faltometro-cartaz-A4.pdf`, para imprimir) e em imagem (`faltometro-cartaz.png`).
O arquivo `cartaz.html` é a fonte editável: depois de alterá-lo, gere o PDF e o PNG de novo pelo navegador (imprimir em A4, sem margens).

## Privacidade

A política de privacidade fica em `politica.html` (link no ícone "?" e no rodapé do login).
O app não faz nenhuma chamada externa: as fontes Inter e Space Grotesk estão em `fonts/` (licença SIL Open Font License 1.1).

## Suporte

Gil Pereira · gilvan.pereira@uft.edu.br

## Regras de negócio (`js/rules.js`)

- Cada crédito vale 15h, ou 18 encontros no semestre. O aluno pode faltar até 25% dos encontros.
- Créditos: atalhos 2, 3 e 4, ou "+" para outro valor (1 a 12).
- A disciplina tem um ou mais dias na semana, cada um com seu turno.
- Regra fechada: a falta é registrada pelo dia (um dia de aula). Cada falta conta os créditos divididos pelos dias,
  arredondado para cima: quando os dias têm pesos diferentes, todo dia conta como o mais pesado, para o aviso nunca chegar tarde.

| Disciplina | Cada falta conta | Pode faltar até |
|---|---|---|
| 2, 3, 4 ou 6 créditos em 1 dia | todos os créditos | 4 dias |
| 4 créditos em 2 dias (2 + 2) | 2 encontros | 9 dias |
| 3 créditos em 2 dias (2 + 1) | 2 encontros | 6 dias |
| 5 créditos em 2 dias (3 + 2) | 3 encontros | 7 dias |

- "+ Falta" registra 1 dia de aula, com data (não aceita data futura nem duas faltas no mesmo dia) e justificativa opcional.
- Situação: até 49% tranquilo · 50–74% atenção · 75% ou mais risco · no limite "a próxima reprova" · acima do limite **reprovado por falta** (a falta é registrada mesmo assim).
- Estágio fica de fora: essas disciplinas são organizadas fora deste controle.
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
