# Pixel Jumper

O Gemini disse

Para criar um jogo no estilo do Super Mario Bros. original com controles adaptados para o PC, você deve implementar uma lógica de plataforma 2D onde o jogador controla o protagonista em um mundo de rolagem lateral (side-scrolling) com o objetivo de chegar ao mastro da bandeira no final de cada fase. O movimento básico é mapeado para as teclas de seta ou A e D para caminhar lateralmente, sendo que o personagem possui uma física de inércia, o que significa que ele não para instantaneamente e leva um breve momento para atingir a velocidade máxima. Para correr, o jogador deve segurar a tecla Shift ou X enquanto se move, permitindo saltar buracos mais largos e passar por espaços de um único bloco. O pulo é acionado pela tecla Espaço ou Z, e sua altura é variável: quanto mais tempo a tecla for pressionada, mais alto o personagem pula, respeitando um limite máximo de gravidade. No ar, o jogador mantém um controle sutil sobre a direção do salto.

A progressão de poder é fundamental: ao coletar um cogumelo, o personagem dobra de tamanho e ganha a habilidade de quebrar blocos de tijolos ao pular sob eles; se for atingido por um inimigo nesse estado, ele apenas volta à forma pequena em vez de perder uma vida. Ao coletar uma flor de fogo, o personagem ganha a habilidade de disparar projéteis pressionando a mesma tecla de corrida (Shift ou X), permitindo eliminar inimigos à distância. Os inimigos comuns, como os Goombas, são derrotados ao serem pisados por cima, enquanto os Koopas deixam um casco que pode ser chutado para eliminar outros oponentes em linha reta. O jogo deve conter um temporizador regressivo que, ao chegar a zero, causa a perda de uma vida, e o sistema de pontuação é alimentado pela coleta de moedas espalhadas pelo cenário (onde 100 moedas concedem uma vida extra), eliminação de inimigos e o tempo restante ao finalizar a fase.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://projetoalfradique.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/18372d98-67cd-41cb-93bd-a662eb045bec).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
