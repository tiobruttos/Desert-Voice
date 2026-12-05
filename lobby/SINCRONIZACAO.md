# Sincronização do Desert Voice

A fonte compartilhada é `tiobruttos/Desert-Voice`, com a versão jogável em
`main:lobby/dist/`. `desert-voice-lobby` permanece como registro da importação
inicial da v43. O planejamento continua em `docs/`.

- **Dot e Agent Office:** atualize a base a partir de `main` antes de editar.
  Crie uma branch por tarefa e use pull requests para integrar em `main`,
  preservando o trabalho dos dois ambientes. Não use push forçado.
- **Testes:** rode o lobby localmente conforme o README, confira a
  funcionalidade alterada e informe o commit verificado.
- **Publicação:** a hospedagem pública é separada do GitHub. Ao publicar o
  lobby, confira o commit correspondente em `main`; um push não atualiza
  automaticamente o site.
- **Segurança:** mantenha credenciais, chaves, saves e gravações pessoais
  fora dos arquivos versionados.

A v43 corresponde ao código e à arte da revisão publicada
`35d3a5a062799e96f48a804f316dbef3cb687d4a`; a distribuição no GitHub não
inclui as duas gravações pessoais. Os caminhos opcionais e a operação sem
locução estão documentados no [guia do lobby](README.md).

## v44: corrida e encaixe dos equipamentos

Revisão da hospedagem: `08c79ccba056d2df0144dedb4a89382150152771`. A corrida lateral e
diagonal usa o mesmo conjunto de sprites com postura ajustada; os pés
continuam ancorados pela passada. Os slots maiores e as correções de luvas
e capa não mudam o conteúdo do inventário.

Para repetir a verificação visual das oito direções com armadura completa,
pano e apenas peitoral, execute `python -m http.server 8000 --directory lobby`
da raiz do repositório e abra `http://localhost:8000/tests/corrida-guardiao.html`.
