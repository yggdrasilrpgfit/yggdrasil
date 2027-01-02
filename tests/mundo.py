# Mapa compartilhado: ver amigos, entrar na batalha do mapa, várias lutas, sair. Requer: npm i peer@1 peerjs@1.5.5 em /tmp/ps
import asyncio, pathlib, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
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
        async def until(pg, c, what):
            for _ in range(60):
                if await ev(pg, c): return
                await pg.wait_for_timeout(100)
            raise AssertionError(what)
        async def near(pg, s):   # chega ao lado do monstro, como depois de tocar nele
            await ev(pg, f"(()=>{{const s=region().spawns.find(m=>m.id==='{s}');mp.x=s.x-30;mp.y=s.y+4;mp.path=[];mp.goal=['mob','{s}'];arrive()}})()")
        h = await player("Ana"); g = await player("Bia")
        await h.click('[data-mp="open"]'); await h.click('[data-mp="host"]'); code = await h.locator('.pwin h3 b').inner_text()
        await h.click('[data-mp="hide"]')
        await g.click('[data-mp="open"]'); await g.fill('#pcode', code); await g.click('[data-mp="join"]')
        await until(h, "mpPeers('midgard').length===1", "anfitrião não vê o amigo"); await until(g, "mpPeers('midgard').length===1", "amigo não vê o anfitrião")
        assert await g.locator('.pwin').count() == 0
        # movimento aparece no outro aparelho
        await ev(g, "mp.x=1500; mp.y=2270; mp.path=[]"); await until(h, "(()=>{const o=mpPeers('midgard',now())[0];return Math.hypot(o.tx-1500,o.ty-2270)<5})()", "posição não sincronizou")
        # reinos diferentes: não se veem
        await ev(g, "travelRealm('helheim'); render()"); await until(h, "mpPeers('midgard').length===0", "ainda aparece"); await ev(g, "travelRealm('midgard'); render()")
        await until(h, "mpPeers('midgard').length===1", "não voltou")
        # sala de batalha
        await near(h, 'a'); await h.wait_for_selector('[data-act="mproom:start.a"]')
        await until(g, "!!mpRoom('a')", "sala não apareceu"); await near(g, 'a'); await g.wait_for_selector('[data-act="mproom:join.a"]')
        await g.wait_for_timeout(500); assert await ev(g, "!mpRooms()[0].members.some(m=>m.id===GRP.me)"), "entrou sem apertar"
        if SHOTS: await ev(g, "mp.x-=50"); await g.wait_for_timeout(400); await g.screenshot(path=str(SHOTS/"sala.png"))
        await g.click('[data-act="mproom:join.a"]'); await h.wait_for_selector('text=Ana + Bia')
        assert await g.locator('[data-act^="mproom:start"]').count() == 0
        if SHOTS: await h.screenshot(path=str(SHOTS/"lider.png"))
        e0 = [await ev(h, "energy()"), await ev(g, "energy()")]
        await h.click('[data-act="mproom:start.a"]'); await h.wait_for_selector('[data-mp="do:attack"]'); await g.wait_for_selector('[data-mp="do:attack"]')
        e1 = [await ev(h, "energy()"), await ev(g, "energy()")]; assert [round(x) for x in e1] == [round(x)-1 for x in e0], (e0, e1)
        # terceiro jogador entra no meio e luta em outro monstro ao mesmo tempo
        c = await player("Cris"); await c.click('[data-mp="open"]'); await c.fill('#pcode', code); await c.click('[data-mp="join"]')
        await until(c, "mpPeers('midgard').length===2", "terceiro não vê os outros")
        await near(c, 'b'); await c.wait_for_selector('[data-act="mproom:start.b"]'); await c.click('[data-act="mproom:start.b"]')
        await until(c, "screen==='run' && !!battle", "sozinho deveria usar a luta normal")
        if SHOTS: await g.screenshot(path=str(SHOTS/"luta.png"))
        for _ in range(60):
            for pg in (h, g):
                if await pg.locator('[data-mp="do:attack"]').count(): await pg.click('[data-mp="do:attack"]')
            await h.wait_for_timeout(150)
            if await h.locator('text=Vitória').count() and await g.locator('text=Vitória').count(): break
        for pg in (h, g):
            assert await ev(pg, "!!S.mapKills.a && S.char.gold>50"), await ev(pg, "JSON.stringify([S.mapKills,S.char.gold])")
            await pg.click('[data-mp="hide"]'); assert await pg.locator('.pwin').count() == 0
        # sala some quando o dono se afasta; o outro herda o comando
        await near(h, 'd'); await until(g, "!!mpRoom('d')", "sala d"); await near(g, 'd'); await g.click('[data-act="mproom:join.d"]'); await h.wait_for_selector('text=Ana + Bia')
        await ev(h, "mp.talk=null; render()"); await g.wait_for_selector('[data-act="mproom:start.d"]')
        await ev(g, "mp.talk=null; render()"); await until(h, "mpRooms().length===0", "sala ficou presa")
        # o anfitrião sozinho usa a luta normal
        await near(h, 'e'); await h.wait_for_selector('[data-act="mproom:start.e"]'); await h.click('[data-act="mproom:start.e"]')
        await until(h, "screen==='run' && !!battle", "anfitrião sozinho"); await ev(h, "run=null; battle=null; screen='town'; render()")
        # dungeon em grupo ainda funciona, com quem está livre
        await h.click('[data-mp="open"]'); await h.click('[data-mp="start"]'); await h.wait_for_selector('[data-mp="do:attack"]'); await g.wait_for_selector('[data-mp="do:attack"]')
        # quem sai não trava a luta
        await h.click('[data-mp="do:attack"]'); await g.click('[data-mp="quit"]'); await h.wait_for_selector('text=turno 2')
        await h.click('[data-mp="quit"]'); await until(c, "!GRP || GRP.error===3 || !mpOn()", "cliente não soube que o anfitrião saiu")
        assert not errs, errs; print("mundo compartilhado: 3 jogadores OK"); await b.close()
srv = subprocess.Popen(["/tmp/ps/node_modules/.bin/peerjs", "--port", "9000", "--host", "127.0.0.1"], stdout=subprocess.DEVNULL); time.sleep(2)
try: asyncio.run(main())
finally: srv.kill()
