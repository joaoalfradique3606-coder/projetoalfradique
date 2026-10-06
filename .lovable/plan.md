# Plano: personagens comprados, mundo aberto com todos, sorteio corrigido

Os custos são estimativas. Não dá para garantir o valor exato antes de fazer. Total estimado: cerca de 3,0 créditos, abaixo do limite de 5.

## Antes de começar: espere todas as imagens
- Mande as imagens dos sprites em quantas mensagens precisar, nesta ordem: JP, Henry, Andrey, Larissa, Isabella, Emily, Jean, Bernardo, Wallace, João Paulo, Davi, Davi Santos, Esther, Pedro, Calebe, Théo (16 personagens).
- Só aperte "Aprovar" neste plano depois da última imagem. Quando você aprova, eu começo na hora. Enquanto o plano não for aprovado, eu não mexo em nada.
- Mariane e João Miguel não estão na lista. Até chegarem imagens deles, eles não aparecem andando no mundo aberto.

## 1. Comprou na cidade, aparece na seleção (~0,4, teto 0,5)
- Depois de comprar na cidade, o personagem já aparece desbloqueado na tela de seleção, sem precisar sair e entrar de novo.
- A compra continua salva na conta.

## 2. Jogar com qualquer personagem no mundo aberto (~1,0, teto 1,3)
- Cada imagem enviada vira o boneco daquele personagem andando na cidade, com as 4 direções (frente, costas, esquerda, direita).
- O personagem escolhido na seleção é o que você controla na cidade.

## 3. Sorteio só na primeira vitória de cada fase (~0,6, teto 0,8)
- A fase vencida fica registrada.
- Na primeira vitória daquela fase: aparece o disco voador e um personagem é sorteado.
- Se você já tinha vencido a fase: volta direto para a cidade, sem sorteio.
- O sorteio só escolhe quem você ainda não tem e ainda não apareceu. Se todos já saíram, não aparece disco.

## 4. Personagens andando sozinhos pela cidade (~0,6, teto 0,8)
- Cada personagem revelado e ainda não comprado anda pelas ruas, mudando de rumo de vez em quando, sem ficar parado.
- Isso funciona com qualquer quantidade de personagens.
- Eles só andam onde é permitido, nunca em cima de carros ou prédios.
- Ao esbarrar em um deles, abre a compra por 100 moedas, como já acontece hoje.

## Margem: ~0,4 a 1,6 crédito
- Se uma parte passar do teto, eu paro e te aviso antes de seguir.
- Para economizar, eu confiro só se o jogo abre sem erros. Você testa jogando.

## Detalhes técnicos
- `CharacterSelect`: depois de `buyCharacter` no `WorldMap`, repassar o perfil novo com `onProfileChange` até `Index`, e a seleção lê as flags `<id>Unlocked`.
- As imagens viram assets em `src/assets/world/`. Em `worldMap.ts`, `WORLD_FRAMES` ganha um registro para cada personagem, e o fatiamento é medido em cada imagem.
- Fases vencidas: guardar `won_<levelId>` em `characters_unlocked`, sem mudar o banco. `Index.handleGameEnd` só manda para `reward` quando é a primeira vitória.
- NPCs: cada um sorteia um ponto andável (`snapToRoad`) e anda até lá por `findPath`. Quando chega, sorteia outro ponto.
