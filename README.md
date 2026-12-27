# Meu Ano

App pessoal, fofo e na nuvem para **hábitos, humor, tarefas, metas do ano, áreas da vida, diário, estudos, livros, filmes/séries/animes** e um **perfil** com capa, signo, fixados, postagens com fotos/GIFs e galeria.

- Funciona no iPhone, Android, tablet e computador (layout pensado primeiro para o celular).
- Os dados ficam no **Supabase** (banco + fotos privadas), com login. Cada pessoa só enxerga o que é seu.
- Hospedado na **Vercel**, igual ao Finance House.
- **Widget na tela inicial do iPhone** pelo app gratuito **Scriptable**.

---

## 1. Criar o banco (Supabase) — 5 min

1. Entre em <https://supabase.com>, crie um projeto (região **South America (São Paulo)**).
2. Abra **SQL Editor → New query**, cole todo o arquivo `supabase/schema.sql` e clique em **Run**.
   Isso cria as tabelas, as regras de privacidade e o espaço privado para fotos e GIFs.
3. Em **Authentication → Sign In / Providers → Email**, se quiser entrar sem precisar confirmar o e-mail, desligue **Confirm email**.
4. Em **Project Settings → API**, copie:
   - `Project URL`
   - `anon public` key
   - `service_role` key (secreta)

## 2. Publicar na Vercel — 5 min

1. Suba esta pasta para um repositório no GitHub (ex.: `meu-ano`).
2. Na Vercel: **Add New → Project → Import** o repositório. Framework: **Next.js** (detecta sozinho).
3. Em **Environment Variables**, cadastre (veja `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (usada só pela rota do widget; nunca vai para o navegador)
4. **Deploy**. Abra o endereço, crie sua conta e pronto.

> Rodar no computador: `npm install`, crie `.env.local` com as 3 variáveis e rode `npm run dev`.

## 3. Ícone na tela do celular

- **iPhone:** abra o app no **Safari** → botão Compartilhar → **Adicionar à Tela de Início**. Ele abre em tela cheia, sem barra do navegador.
- **Android:** no Chrome, menu ⋮ → **Instalar app** / **Adicionar à tela inicial**.

## 4. Widget no iPhone (Scriptable)

1. Instale **Scriptable** (App Store, grátis).
2. No Meu Ano, vá em **Perfil → Widget do iPhone → Copiar endereço**.
3. No Scriptable, toque em **+**, cole o código copiado em **Widget do iPhone > Copiar meu código** (já vem com o seu endereço) e dê o nome **Meu Ano**.
4. Na tela inicial: segure num espaço vazio → **Editar → Adicionar widget → Scriptable** → escolha o tamanho (pequeno, médio ou grande).
5. Segure o widget → **Editar widget** → Script: **Meu Ano**.

O widget mostra os hábitos de hoje (com progresso de água/leitura), as tarefas abertas, o humor e as horas de estudo. Ao tocar, abre o app. O iOS atualiza widgets a cada 15–30 minutos, mais ou menos (quem decide é o sistema).

> Widgets do iPhone não permitem marcar hábitos direto neles sem um app nativo; o toque abre o Meu Ano na tela Hoje.

## O que tem em cada parte

| Tela | O que faz |
| --- | --- |
| **Hoje** | Semana em cima, check-in de hábitos (sim/não ou quantidade), humor com carinhas, frase do dia, tarefas, horas de estudo e o calendário do mês (cor = humor, anel = hábitos, número = tarefas). |
| **Hábitos** | Mapa das últimas 12 semanas, sequência atual e melhor sequência, % do mês, criar/editar/arquivar. |
| **Humor** | Médias da semana, mês e ano; gráfico dia a dia; distribuição; média de cada mês. |
| **Metas do ano** | Palavra do ano, “como quero estar no fim do ano”, metas por área com prazo, motivo, progresso e concluída. Pode fixar no perfil. |
| **Áreas da vida** | Nota de 0–10 por área a cada mês (espiritualidade, saúde, família…), reflexão do mês e radar comparando mês × mês ou ano × ano. Áreas editáveis. |
| **Diário** | Gratidão, texto livre, aprendizados; busca nas páginas anteriores; salva sozinho. |
| **Estudos** | Disciplinas com cor e meta semanal, cronômetro (continua contando mesmo fechando o app), registro manual, objetivos, últimos 7 dias. |
| **Livros** | Estante por situação, capa, páginas lidas por dia, nota com meia estrela, resenha, favoritos, coleções/séries com nota e comentário geral da série. |
| **Telas** | Filmes, séries, animes, doramas…: nota, resenha, cenários, episódios com nota e comentário, personagens favoritos com foto e resenha, galeria de imagens/GIFs. |
| **Perfil** | Capa, foto, bio, signo (automático pelo aniversário), fixados, mural de postagens com fotos/GIFs, galeria e configuração do widget. |

## Privacidade

- Regras de segurança do banco (RLS) garantem que cada conta só lê e grava as próprias linhas.
- Fotos e GIFs ficam num bucket **privado**; o app mostra por links temporários.
- O endereço do widget tem um código secreto; se vazar, gere outro em **Perfil → Widget do iPhone**.

## v4: planner, corpo e cuidado, bem-estar, avisos e busca automática
1. **Antes de publicar**, rode `supabase/v4.sql` no Supabase (SQL Editor). Ele só acrescenta tabelas e colunas.
2. Publique o código na Vercel.
3. **Depois de publicar**, rode `supabase/avisos.sql`: é o relógio que dispara as notificações a cada minuto.
4. No iPhone, abra o app pelo ícone da Tela de Início e ative em Avisos (iOS 16.4 ou mais novo).
5. Opcional, em Settings > Environment Variables: `TMDB_API_KEY` (filmes, séries e doramas em português, com pôster) e `GOOGLE_BOOKS_API_KEY` (mais livros).

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Dados de séries: TVmaze (CC BY-SA).
