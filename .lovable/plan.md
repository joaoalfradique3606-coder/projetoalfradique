
## O que vou construir

### 1. Nova tela de título
- Tela cheia com a imagem enviada ("JP e Amigos contra Gatos Alienígenas") como fundo.
- Texto pulsante "Pressione / toque para começar".
- Qualquer clique/tecla avança para a tela de login por email.

### 2. Novo login por email (substitui a tela atual)
- Campo de email + senha, botões **Entrar** e **Criar conta**.
- Contas salvas na nuvem (Lovable Cloud / Supabase Auth) — progresso (moedas, personagens desbloqueados, giros da roleta) fica vinculado ao email e nunca se perde.
- No canto, ícone de **coroa 👑**: ao clicar pede senha; se for `127`, entra como **admin (João)** com moedas infinitas, todos personagens desbloqueados e acesso ao Editor de Fases.
- Só o admin vê o botão **Editor** no menu.

### 3. Menu Principal novo (4 retângulos grandes, layout da imagem)
- **Azul – Seleção de Personagem**: tela só para escolher personagem (sem botões Jogar/Fun Kit/Editor).
- **Verde – Fases**: seletor de fase → Jogar.
- **Roxo – Roleta**: nova mecânica (abaixo).
- **Laranja – Configurações**: som (mute), **tela cheia** (Fullscreen API — some a barra do navegador), e Sair da conta.
- Fun Kit e Editor (admin) ficam dentro de Configurações para não poluir o menu.

### 4. Roleta
- A cada estrela pega no fim da fase → +1 giro disponível (armazenado na conta).
- Girar dá 10–100 moedas com pesos: recompensas maiores são mais raras (10 muito comum, 100 muito raro).
- Animação de roleta com 8 fatias e ponteiro; contador de "giros disponíveis" no topo.

### 5. Correções de bugs
- **Retrato do Henry**: reprocessar removendo o fundo preto (chroma-key preto → transparente) e regravar o asset.
- **Tamanhos uniformes** de Davi/Emily/Isabella nos cards de seleção (mesmo container, `object-contain`, altura fixa igual à dos outros).
- **Música**: ao sair do menu / entrar em fase, parar a track do menu imediatamente antes de iniciar a track da fase (fade-out rápido de ~100ms e cancelar timeouts pendentes).
- **Tela cheia**: botão em Configurações usa `document.documentElement.requestFullscreen()` para esconder a barra do navegador.

## Detalhes técnicos

- Auth: Supabase Auth (email/senha, sem confirmação de email para não travar login).
- Nova tabela `profiles` (user_id, coins, spins, characters_unlocked jsonb, is_admin) com RLS por `auth.uid()` e GRANTs.
- Migração de progresso local (localStorage) para nuvem quando o usuário faz login pela 1ª vez.
- Admin: flag `is_admin` derivada de email/senha especial armazenada server-side (edge function que valida senha `127` e marca a linha). Nada de "admin" no client.
- Fluxo de telas: `Title → Login → MainMenu → { CharSelect | LevelSelect→Game | Roleta | Settings }`.
- Henry portrait: baixar a imagem atual do asset, aplicar remoção de preto via Python/PIL, subir novo asset e apontar `henry.png.asset.json` para ele.
- Música: adicionar `stop({fade:true})` que faz `masterGain.linearRampToValueAtTime(0, +0.1)` e limpa `stopFn`, chamado no `useEffect` de troca de rota.

Posso começar?
