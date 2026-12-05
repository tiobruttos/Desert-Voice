# Desert Voice • Lobby jogável

Esta pasta contém o protótipo web da Praça do Guardião: câmera que acompanha o personagem, NPCs, arena com dois alvos, banco, loja de poções e inventário de equipamentos. O jogo usa HTML, CSS, JavaScript e Canvas, sem dependências de build.

## Rodar localmente

Na raiz do repositório, execute:

```sh
python -m http.server 8000 --directory lobby/dist
```

Abra `http://localhost:8000`. No Windows, também é possível usar `py` no lugar de `python`.

- **WASD**, setas ou clique/toque no chão: andar.
- **Espaço**: ataque. **Shift**: esquiva. **1 a 4**: habilidades.
- **Q / E**: poções. **B**: inventário. **F**: conversar.
- Na engrenagem, abra **Acessibilidade** para mover os botões.
- Clique na tenda roxa da Loja para testar compra e venda de poções.

Os saldos, equipamentos e preferências são de teste e ficam no navegador. Esta versão não faz pagamentos nem sincroniza partidas entre jogadores.

## Onde mexer

- `dist/index.html`: tela e menus.
- `dist/game.js`: câmera, mapa, movimento, personagens e combate.
- `dist/loadout.js` e `dist/gear-art.js`: equipamentos e visual do Guardião.
- `dist/economy.js`: loja, saldos e promoções.
- `dist/settings.js`: configurações e posição dos botões.
- `dist/*.webp`, `dist/*.svg` e `dist/gear/`: artes do jogo.

## Trabalho em equipe

Faça as próximas alterações em branches e use pull requests para revisão. O código do lobby fica em `lobby/dist/`; os documentos de planejamento continuam na pasta `docs/` da raiz.

[Versão jogável](https://desert-voice-lobby.fruitfulmatch6.chatgpt.site/). O link do jogo é publicado separadamente: enviar uma alteração ao GitHub não atualiza automaticamente a versão jogável.

### Fala da lojista

A edição pública do jogo inclui uma gravação de voz que não faz parte deste
repositório. O diálogo e a loja funcionam sem ela. Para testar a reprodução
localmente, coloque um MP3 de teste autorizado em
`dist/audio/lojista-boas-vindas.mp3`. Não envie gravações privadas ao GitHub.

A partir da v22, o quadro de missões também aceita um áudio licenciado de teste em `dist/audio/escriva-missoes-v22.mp3`. Sem o arquivo, o jogo mostra a transcrição e abre o quadro automaticamente. As gravações pessoais não fazem parte deste repositório.
