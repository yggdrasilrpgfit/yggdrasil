# Atualização Yggdrasil RPG

Combate: cabeçalho oculto, barras únicas, transições e animações desaceleradas.
Exploração: balão de combate, portais Midgard/Alfheim, minimapa e layout ampliado.
Equipamentos: cores elementais, dano neutro +10%, recompensas fixas, pedras raras e encantamento garantido.

Testes executados: node tests/test.js; python tests/smoke.py; python tests/update_smoke.py.

Limitações: câmera responsiva não foi redesenhada integralmente; testes de encantamento não cobrem todas as combinações.

Publicação: substituir os arquivos do repositório mantendo a estrutura e confirmar GitHub Pages configurado para /docs. Faça backup do progresso no jogo antes de atualizar.

Ajustes adicionais: vitrine de equipamentos com herói maior; janela de mapa 512x288 (16:9), sem expandir mundo; instruções de toque removidas.

Proporções de equipamentos no celular restauradas ao desenho original (até 600px); ampliação do herói mantida em desktop.

Interface V4: removido painel inferior de pontos; barra superior agora mostra apenas Altar e engrenagem Ajustes; Mapa, Portais, Herói e Crônica ocultos da navegação. Personagem no mapa abre mochila; clique no personagem da mochila retorna ao mapa; botões de atributos e habilidades dentro da mochila. Histórico permanece interno.

V5: engrenagem posicionada sobre o canto superior direito do mapa; Altar transferido para o painel de personagem; botão voltar ao mapa em Ajustes e Altar; navegação superior removida.

V6: abas permanentes Mapa, Equipamento, Herói e Altar, sempre na mesma ordem; seleção destacada em azul claro; botões redundantes de navegação removidos. Engrenagem sobre o mapa mantida.

## v0.7 (parcial)
- Trilha sonora (audio.js, pasta audio/), vida e mana persistentes com regeneração, poções de mana, novo baú 40/35/25, cosméticos não equipam sozinhos, Sigrun reposicionada, partículas.
- Pendente: Midgard 4320×2880 com oito regiões e renderização por regiões; vida persistente na luta em grupo.

## v0.9 (parte 1)
- Posição salva por reino; itens da Sigrun viraram equipamentos de Cabeça (alto); poções usáveis na mochila; botão de mochila no mapa; baú não desloca; PWA ligado pelo build.py.
- Parte 2: mochila em grade com ícones, filtros, ordenação, dica e comparação.
- Pendente: cinco dungeons acessíveis, entrada de dungeon dentro do mapa, ritmo das animações.
