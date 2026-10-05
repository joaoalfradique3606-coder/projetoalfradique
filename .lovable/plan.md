# Plano: Calebe, início direto, caveira, disco voador e compras na cidade

Os custos abaixo são estimativas. Não dá para garantir o valor exato de cada parte.

## 1. Consertar o Calebe (~0,7)
- Trocar o nome "Calendário Valente" por "Calebe" em todos os lugares: seleção, avisos e HUD.
- A chuva passa a acompanhar a tela durante os 45 segundos do especial.
- O raio passa a cair no lugar certo, no gato atingido, com o clarão e o dano em área.

## 2. Tirar a tela de início (~0,3)
- O jogo abre direto no menu, ou no login na primeira vez.
- A música começa no primeiro toque.

## 3. Gatilho da caveira (~0,5)
- O chefe começa quando o jogador passa pela coluna da caveira, pulando por cima ou passando por baixo.
- A caveira some na hora, a tela trava na arena e o chefe aparece.

## 4. Disco voador no lugar da roleta (~1,2)
- A roleta sai do jogo.
- Depois de vencer uma fase, aparece um disco voador. Ele quebra com 10 toques: treme, solta faíscas e mostra o contador.
- Quando quebra: explosão, e o jogo mostra um personagem aleatório ainda bloqueado ("NOVO HERÓI VISTO NA CIDADE!").

## 5. Personagens na cidade a 100 moedas (~1,0)
- Usar a imagem que você mandou, com os 18 personagens chibi (2 fileiras de 9), como a arte deles andando na cidade. Como a imagem mostra cada um parado, de frente, eles vão deslizar pela cidade com um leve balanço, sem animação de passos.
- Para ligar cada boneco ao personagem certo, eu sigo a ordem da imagem e uso o rosto de cada um na seleção. Se algum ficar trocado, você me avisa e eu corrijo.
- O personagem revelado começa a andar pela cidade.
- Ao esbarrar nele, abre uma janela para comprá-lo por 100 moedas, que fica salvo na conta.
- Todos os personagens passam a custar 100 moedas.

Total estimado: ~3,7 créditos.

## Detalhes técnicos
- Chuva em `renderer.ts`: as gotas usam a posição da câmera (cameraX). O raio não desconta mais a câmera duas vezes.
- `Index.tsx`: a tela inicial vira `menu`/`auth`, e as views `title` e `roleta` saem. A tela de recompensa vira o disco voador.
- `engine.ts`: o gatilho K checa se `player.x` cruzou a coluna da caveira e limpa o tile.
- Personagens revelados ficam salvos no perfil: `characters_unlocked` com a flag `seen_<id>` (sem mudar o banco). Eles aparecem em `WorldMap` em pontos de spawn e são comprados por `buyCharacter` a 100 moedas.
- A folha de 18 chibis é registrada como asset. Os quadros são fatiados em uma grade de 9x2.
