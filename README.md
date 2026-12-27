# The Last of Us Remastered no Nintendo Switch: instalador web

Página que prepara o cartão SD com a **sua própria cópia** do jogo de PS4 (CUSA00557, atualização 1.09), no Chrome ou no Edge.
Tudo roda no seu computador. Nenhum arquivo é enviado e nenhum arquivo do jogo está neste repositório.

## O que ela faz
1. Lê a pasta do jogo e a da atualização, e confere se está tudo lá.
2. Monta o `boot-linked.bin` a partir do seu `eboot.bin`, com os scripts do projeto (`py/`) rodando no navegador (Pyodide).
3. Copia tudo para `switch/tlou` no cartão. Se parar no meio, continua de onde parou.

## Você precisa de
- cartão SD em exFAT com cerca de 60 GB livres;
- Switch com Atmosphère e Sphaira;
- o programa `tlou_switch.nro`, que **ainda não foi lançado**.

O port está em desenvolvimento: tem erros e ainda roda devagar.

## Testar no computador
```
python -m http.server 8080
node test/image_node.mjs PASTA_DO_JOGO
```

## Créditos
- Port: [@Davidwstt](https://www.youtube.com/@Davidwstt).
- O port usa código do [shadPS4](https://github.com/shadps4-emu/shadPS4), do [deko3d](https://github.com/devkitPro/deko3d) e de outros
  projetos livres; a lista completa sairá junto com o programa.
- [Pyodide](https://github.com/pyodide/pyodide) (MPL-2.0), em `vendor/pyodide`, sem mudanças.

Licença: GPL-2.0-or-later. Projeto de fã, sem relação com a Sony ou a Naughty Dog.
