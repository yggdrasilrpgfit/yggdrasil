# Yggdrasil RPG

## Publicar (administrador)
O GitHub Pages grátis exige repositório **público**. Não coloque senhas nem dados dos jogadores nele.
1. Entre no GitHub com a conta do projeto e abra (ou crie) o repositório `yggdrasil`.
2. Apague as pastas antigas `docs`, `src`, `sprites` e `tests` (o envio não apaga arquivos que deixaram de existir).
3. *Add file → Upload files*: arraste o conteúdo desta pasta e confirme em *Commit changes*.
4. *Settings → Pages → Deploy from a branch*, branch `main`, pasta `/docs`, *Save*.

## Jogar
- Abra o endereço no navegador e crie o personagem.
- No Hevy: Perfil → Ajustes → Exportar dados. No jogo, escolha o CSV na tela de treinos.
- Se já houver uma sessão aberta, o jogo pergunta se você quer conectar.
- O progresso fica só no aparelho e navegador usados. Faça backup nas configurações; para trocar de aparelho, restaure o backup.

## Desenvolver
- Edite `src/` e rode `python3 build.py` (gera `docs/`). Não edite `docs/` à mão.
- Imagens em `sprites/`; monstros e objetos ainda sem imagem são desenhados em `src/art.js`.
- Mapa: `src/map.js` (NPCS, SPAWNS, PLACES por reino; regiões em ZONES, estradas em ROADS). Não pinte o mapa inteiro num canvas só.
- Lugar clicável: `portalTo(reino, x, y)` ou `door(dungeon, desenho, x, y, texto)`.

## Testes
- Regras: `node tests/test.js`
- No navegador (Playwright): `csv.py`, `quest.py`, `tip.py`, `v09.py`, `mapa.py`
- Vários jogadores (precisa de `npm i peer@1 peerjs@1.5.5` em `/tmp/ps`): `sessao.py`, `party.py`, `mundo.py`, `raid.py`
- Simuladores de balanceamento: `balance.js`, `party_balance.js`, `raid_sim.js`

Histórico e pendências: [ALTERACOES.md](ALTERACOES.md).
