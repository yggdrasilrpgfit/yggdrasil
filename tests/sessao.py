# Sessão automática: pergunta Sim/Não, entrar depois e troca de anfitrião. Requer: npm i peer@1 peerjs@1.5.5 em /tmp/ps
import asyncio, pathlib, subprocess, tempfile, time
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    page = pathlib.Path(tempfile.mkdtemp())/"t.html"
    page.write_text((root/"docs/index.html").read_text().replace("function questWin()", "window.ev = c => eval(c);\nfunction questWin()"))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns"]); errs = []
        async def player(name):
            pg = await (await b.new_context(viewport={"width":390,"height":800})).new_page(); pg.on("pageerror", lambda x: errs.append(name+': '+str(x)))
            await pg.add_init_script("window.PARTY_SERVER={host:'127.0.0.1',port:9000,path:'/',secure:false}")
            await pg.goto(page.as_uri()); await pg.add_script_tag(path="/tmp/ps/node_modules/peerjs/dist/peerjs.min.js")
            await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name", name); await pg.click('[data-act="create"]'); return pg
        ev = lambda pg, c: pg.evaluate("c => window.ev(c)", c)
        async def until(pg, c, what, s=30):
            for _ in range(s*10):
                if await ev(pg, c): return
                await pg.wait_for_timeout(100)
            raise AssertionError(what)
        async def count(pg, n): await until(pg, f"mpOn() && Object.keys(GRP.others).length==={n-1}", f"esperava {n} na sessão")
        host = "!!GRP && GRP.host===true && !!GRP.peer"
        a = await player("Ana"); await until(a, host, "o primeiro deveria ser anfitrião")
        assert await a.locator('.pwin').count() == 0
        bia = await player("Bia"); await bia.wait_for_selector('text=Já existe uma sessão de jogo. Conectar?'); await bia.screenshot(path="/tmp/pergunta.png")
        await bia.click('[data-mp="yes"]'); await count(a, 2); await count(bia, 2)
        # Não: joga sozinho e entra depois pelo botão
        c = await player("Cris"); await c.click('[data-mp="no"]'); await c.wait_for_timeout(1500)
        assert await ev(c, "GRP===null"); await count(a, 2)
        await c.click('[data-mp="open"]'); await count(a, 3); await count(c, 3)
        # luta em andamento e o anfitrião fecha o jogo: energia devolvida e outro assume
        await a.click('[data-mp="open"]'); e0 = [round(await ev(x, "energy()")) for x in (bia, c)]
        await a.click('[data-mp="start"]'); await bia.wait_for_selector('[data-mp="do:attack"]'); await c.wait_for_selector('[data-mp="do:attack"]')
        assert round(await ev(bia, "energy()")) < e0[0]
        await bia.click('[data-mp="do:potion"]'); await a.close(run_before_unload=True)
        for pg in (bia, c): await count(pg, 2)
        assert await ev(bia, host) + await ev(c, host) == 1, "deveria haver exatamente um anfitrião"
        assert [round(await ev(x, "energy()")) for x in (bia, c)] == e0, "energia não voltou"
        assert await ev(bia, "S.potions") == await ev(c, "S.potions"), "poção não voltou"
        await bia.wait_for_selector('text=a batalha foi cancelada' if False else 'text=A luta foi cancelada')
        # anfitrião some sem avisar (aparelho travado)
        h, g = (bia, c) if await ev(bia, host) else (c, bia)
        await ev(h, "(()=>{Object.values(GRP.conns).forEach(x=>x.send=()=>{});GRP.peer.destroy();GRP=null;netGen++})()")
        await until(g, host, "quem ficou deveria assumir")
        # sessão cheia de novo: um novo jogador vê a pergunta
        d = await player("Davi"); await d.click('[data-mp="yes"]'); await count(g, 2); await count(d, 2)
        # com personagem salvo: a pergunta aparece depois do lembrete de treinos
        await d.reload(); await d.add_script_tag(path="/tmp/ps/node_modules/peerjs/dist/peerjs.min.js")
        await d.wait_for_timeout(1500); assert await d.locator('[data-mp="yes"]').count() == 0
        await d.click('[data-act="okStart"]'); await d.click('[data-mp="yes"]'); await count(g, 2)
        assert not errs, errs; print("sessão automática: OK"); await b.close()
srv = subprocess.Popen(["/tmp/ps/node_modules/.bin/peerjs", "--port", "9000", "--host", "127.0.0.1"], stdout=subprocess.DEVNULL); time.sleep(2)
try: asyncio.run(main())
finally: srv.kill()
