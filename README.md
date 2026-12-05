# Desert Voice

RPG de ação mobile na horizontal, ambientado em um mundo medieval de fantasia cristã protestante. O jogador parte da cidade para levar o Evangelho, servir às comunidades e enfrentar potestades espirituais. Pode jogar sozinho ou em um trio online.

## Jogar agora: lobby v43

A versão jogável está em [lobby/dist](lobby/dist) na branch padrão `main`.
O código é HTML, CSS e JavaScript com Canvas. Os sprites, animações, ícones, roupas,
itens e artes do mapa também estão nessa pasta; não há etapa de build.

Na raiz do repositório, rode:

```sh
python -m http.server 8000 --directory lobby/dist
```

No Windows, pode usar `py` no lugar de `python`. Abra `http://localhost:8000`
e clique em **Jogar**. Veja o [guia do lobby](lobby/README.md), a
[lista dos 196 arquivos da v43](lobby/ARQUIVOS-v43.txt) e o
[fluxo de trabalho do Dot e do Agent Office](lobby/SINCRONIZACAO.md).

[Versão pública do lobby](https://desert-voice-lobby.fruitfulmatch6.chatgpt.site/).
Os dois áudios pessoais opcionais não são distribuídos pelo GitHub; localmente
o jogo mantém os diálogos escritos e abre a loja e o quadro de missões.

- [Design do jogo](docs/design-do-jogo.md)
- [Campanhas e referências bíblicas](docs/campanhas.md)

## Plano de 28 dias

| Semana | Entrega |
|---|---|
| 1 a 7 de dezembro de 2026 | Praça provisória, câmera e joystick. Teste de convite e transição para uma cena provisória compartilhada por três jogadores. |
| 8 a 14 de dezembro | Primeiro percurso completo da cidade à Trilha 1 no modo Fácil, com duas etapas e um chefe. |
| 15 a 21 de dezembro | Aplicar arte e efeitos nas cenas e testar a trilha solo e em trio em celulares. |
| 22 a 28 de dezembro | Corrigir problemas de controles, carregamento e combate. Reservar os dois últimos dias para imprevistos e entrega. |

O MVP implementa a primeira das sete trilhas. A classe inicial do protótipo e a mira ainda precisam de decisão. Guardião e mira na direção do joystick, com alvo próximo quando solto, são propostas. Motor, plataforma inicial e tecnologia de rede também estão em aberto.
