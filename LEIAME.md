# Yggdrasil RPG

## Publicar (administrador)
O GitHub Pages grátis exige repositório **público**. Não coloque senhas nem dados dos jogadores nele.
1. Entre no GitHub com a conta do projeto e abra (ou crie) o repositório `yggdrasil`.
2. *Add file → Upload files*: arraste o conteúdo desta pasta (incluindo `docs` e `src`) e confirme em *Commit changes*.
3. *Settings → Pages → Deploy from a branch*, branch `main`, pasta `/docs`, *Save*.
4. Em alguns minutos o endereço aparece na mesma tela.

## Jogar
- Abra o endereço no navegador e crie o personagem.
- No Hevy: Perfil → Ajustes → Exportar dados. No jogo, escolha o CSV na tela de treinos.
- O progresso fica só no aparelho e navegador usados. Faça backup nas configurações; para trocar de aparelho, restaure o backup.

## Desenvolver
- Edite `src/`, depois `python3 build.py` (gera `docs/index.html`).
- Testes: `node tests/test.js`, `python3 tests/csv.py`, `python3 tests/smoke.py`.

## Falta
Teste com CSV real do Hevy, Google Sheets + Apps Script, Host/Join, raids, sons, manual completo.
