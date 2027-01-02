# Histórico do Yggdrasil RPG

## Pendências
**Sprites que faltam**
- Tons de pele e estilos de cabelo (as opções existem na criação, mas ainda não mudam o desenho).
- Coroa de Flores, itens de Cabeça da Sigrun e acessórios de rosto (funcionam, mas não aparecem no herói).
- Monstros: javali, javali dourado, urso, vittra, gjenganger, mara, draugr de gelo, cão de caça, jarl e gnawer.
- Cenário: pedras, cristal, trigo, juncos, túmulo, ossos, ruína, espinho de gelo, baús, fogueira e poço.

**Conteúdo e melhorias**
- Missões 2 a 5: Fragmentos de Mjölnir (nível 8), Corvos de Odin (10), Correntes de Fenrir (15), Coração de Yggdrasil (20).
- Planilha no Google Sheets + Apps Script.
- Base de equipamentos: onde se consegue, o que faz e raridade.
- Regravar as animações do guia "Como jogar" (pasta guide/).
- TURN_URL (src/party.js) está vazio: a conexão pode falhar entre redes diferentes.

## v1.1.1
- Limpeza: removidos os desenhos antigos por código que já tinham imagem, textos, estilos e arquivos sem uso.
- As imagens são carregadas logo na abertura.
- Loja da Sigrun sem a prévia de aparência (os sprites ainda não mostram esses itens).
- Documentos reunidos em README.md e neste arquivo; testes antigos removidos.
- GAME_VER 1.1.1: todos precisam recarregar.

## v1.1.0
- Sessão única e automática: o primeiro que abre o jogo vira anfitrião; os outros veem "Já existe uma sessão de jogo. Conectar?" (Sim / Não). Sem código.
- Quem escolhe Não joga sozinho e pode entrar depois em 👥 Grupo.
- Se o anfitrião sair, outro jogador assume. Luta em andamento é cancelada, devolvendo energia e poções.
- Botões Host game, Join game e o código foram removidos.
- GAME_VER 1.1.0: todos precisam recarregar.

## Versões anteriores (do mais antigo ao mais novo)

Combate: cabeçalho oculto, barras únicas, transições e animações desaceleradas.
Exploração: balão de combate, portais Midgard/Alfheim, minimapa e layout ampliado.
Equipamentos: cores elementais, dano neutro +10%, recompensas fixas, pedras raras e encantamento garantido.

Limitações: câmera responsiva não foi redesenhada integralmente; testes de encantamento não cobrem todas as combinações.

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

## v0.9.3 (mapas 4320×2880)
- Quatro reinos andáveis (Midgard, Alfheim, Helheim, Jotunheim), 4320×2880, cada um com 8 regiões com terreno, cenário e nome próprios.
- As 5 dungeons têm entrada no mapa (isto cobre a antiga "parte 3" da v0.9). Portais na vila de Midgard para os outros três reinos.
- Níveis para atravessar: Helheim 8, Alfheim 10, Jotunheim 18.
- Helheim e Jotunheim ganharam 6 pontos de combate cada, com monstros que já existiam.
- Velocidade de caminhada mantida; sem viagem rápida.
- Save antigo: a posição salva é deslocada junto com a vila (S.mapV = 2).
- Pendente: parte 4 (intervalo visual entre os ataques).

### Para quem continuar o código
- src/map.js: conteúdo por reino (NPCS, SPAWNS, PLACES), regiões em ZONES, estradas em ROADS. Não voltar a pintar o mapa inteiro num canvas só: o chão é desenhado em blocos de 512×512 e o cenário só perto da câmera.
- Lugar clicável: portalTo(reino, x, y) ou door(dungeon, desenho, x, y, texto).

## v0.9.4 (reinos em sequência e mapa compartilhado)
- Caminho: Midgard → Helheim → Alfheim → Jotunheim. O portal de avanço fica no fim do reino (canto nordeste); o de volta, no começo.
- Nornas (Urd, Verdandi, Skuld) avisam o nível recomendado (8, 10, 18). Nenhum portal, dungeon ou modo Heroico barra por nível.
- Host/Join: os amigos aparecem no mesmo mapa (e no minimapa) e podem entrar a qualquer momento.
- Batalha no mapa: quem chega primeiro ao monstro abre a sala; os outros vão até lá e tocam em "Entrar na batalha"; quem abriu toca em "Iniciar batalha". Sozinho, é a luta normal.
- Várias lutas em grupo ao mesmo tempo. Dungeon em grupo continua, puxando quem está livre.
- GAME_VER 0.9.4: todos precisam da mesma versão.
- Pendente: intervalo visual entre os ataques. TURN_URL (party.js) vazio: a conexão pode falhar entre redes diferentes.

## v0.9.5
- Texto de hábitos, atributos e classes corrigido (a grade da mochila agora é .bag-grid).
- Batalha em grupo com heróis e monstros no mesmo tamanho da batalha solo.
- 40 grupos de monstros extras por reino e 10 monstros novos.
- Energia: máximo 100, luta 1, dungeons 5 a 7, +10 por hora; 50 EXP no dia enche tudo (1x por dia).
- Hábitos sem teto diário ou semanal (cada um continua valendo 1x por dia).

## v0.9.6
- Altar da Raid no centro de Midgard (quinta a domingo). Solo e dupla liberados, com chefe ajustado por tamanho do grupo (RAID_SCALE em raid.js).

## v0.9.7
- Raid bem mais difícil para Aprendizes (RAID_NOVICE em raid.js: +15% de vida e ataque do chefe com o grupo todo Aprendiz).

## v0.9.8
- Surtr substitui o Rei Troll. Fraqueza da Águia a Raio corrigida.
- Raids dão só peças dos Sets de Valquíria (Lendário) e Divino (Mítico, 35%; Valquíria 65%). Bônus por 2 e 4 peças; aura azul com o Divino completo, fora da batalha.

## v0.9.9
- Introdução de 10 s antes da raid, com a arte do chefe (pasta raid/) e fala da Vala. Todos precisam da mesma versão.

## v1.0.0
- Chefes de raid redesenhados (src/bosses.js), animados, com cenário próprio; sombreado nos monstros.
- Introdução de 25 s com botão para o anfitrião começar antes. Altar maior com ícone no minimapa. Manual no botão ❓.
- Passo a passo "Como jogar" na criação do personagem.
- Barra de zoom na lateral do mapa (até 3x mais longe).
- Painel do altar abre no centro da tela. Convite para lutas contra monstros comuns em grupo. Em português a raid virou Reide; em espanhol, Incursión.

## v1.0.1
- Raid muito mais difícil (solo praticamente impossível). Voltou o nome Raid.

## v1.0.0 (lançamento)
- Guia "Como jogar" passo a passo, com animações gravadas do jogo (pasta guide/), na criação do personagem e no ❓.
- "Mapa" virou "Mundo" (aba) e "tela" (instruções); "mapa" só aparece em minimapa.
- Raid: um lugar em Midgard por chefe (RAID_SPOTS em src/map.js). O monstro aparece animado de quinta a domingo.
- História nova dos quatro chefes. Arte própria (canvas) no lugar das imagens; pasta raid/ removida.
- Vida e Mana voltam ao máximo ao sair de qualquer luta, inclusive entre salas de dungeon. Poções só na batalha. Santuário só dá ouro, sem custo de vida.
- Botões: Mochila, Ajuda, Ajustes; zoom abaixo da engrenagem; tela cheia fora da tela do jogo, à direita; botão Grupo no canto esquerdo.
- GAME_VER 1.0.0: todos precisam recarregar.
- Pendente: prints da exportação do Hevy para o guia; registro de hábitos (aguardando definição com os amigos).
- Habilidades nas lutas em grupo e Raid mostram a descrição (mouse em cima ou segurar).
- Ao carregar a página com personagem salvo: abre a tela Herói, com janela "Lembre de atualizar seu progresso." e botão OK.
- Visual novo de personagens e NPCs: aguardando a escolha entre as opções A, B e C.

## v1.0.0 (pacote artístico A)
- Imagens novas em sprites/: NPCs, monstros, 4 chefes de raid, casas, árvores e entradas (src/sprites.js).
- Herói e heroína com a arte nova (sets, capacetes, classes da heroína) e cerca nova.
- Pendente: estilos de cabelo e tons de pele, baús, fogueira e poço.
- Batalha: herói virado para o monstro; de frente só na vitória. Arte nova do Nisse, Lindorm, Altar de Raid e cogumelo do cenário.
- Arte gerada com Microsoft Copilot.
