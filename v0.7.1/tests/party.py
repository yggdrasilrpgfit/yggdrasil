# Requer: npm i peer@1 peerjs@1.5.5 em /tmp/ps
import asyncio, pathlib, subprocess, time
from playwright.async_api import async_playwright
url = (pathlib.Path(__file__).parent.parent/"docs/index.html").as_uri()
async def player(b, name, e):
    pg = await (await b.new_context(viewport={"width":390,"height":800})).new_page(); pg.on("pageerror", lambda x: e.append(str(x)))
    await pg.add_init_script("window.PARTY_SERVER={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    await pg.goto(url); await pg.add_script_tag(path="/tmp/ps/node_modules/peerjs/dist/peerjs.min.js")
    await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name", name); await pg.click('[data-act="create"]'); await pg.click('[data-mp="open"]'); return pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns"]); e = []
        h = await player(b, "Ana", e); await h.click('[data-mp="host"]'); code = await h.locator('.pwin h3 b').inner_text()
        g = await player(b, "Bia", e); await g.fill('#pcode', code); await g.click('[data-mp="join"]')
        await h.wait_for_selector('text=2/8'); await h.click('[data-mp="start"]'); await g.wait_for_selector('[data-mp="do:attack"]')
        await h.click('[data-mp="do:attack"]'); await g.wait_for_timeout(400)
        assert await h.locator('#pcv').count() == 1; assert "turno 1" in await g.locator('.pwin h3').inner_text()   # espera o segundo jogador
        await g.click('[data-mp="do:attack"]'); await h.wait_for_selector('text=turno 2'); await g.wait_for_timeout(350); await g.screenshot(path="/tmp/p.png")
        for _ in range(60):
            for pg in (h, g):
                if await pg.locator('[data-mp="do:attack"]').count(): await pg.click('[data-mp="do:attack"]')
            await h.wait_for_timeout(100)
            if await g.locator('text=Vitória').count() or await g.locator('text=grupo caiu').count(): break
        print("fim:", await g.locator('.pwin h3').inner_text(), "| energia:", await g.evaluate("JSON.parse(localStorage.getItem('ygg.save')).energy"), e); await b.close()
srv = subprocess.Popen(["/tmp/ps/node_modules/.bin/peerjs", "--port", "9000", "--host", "127.0.0.1"], stdout=subprocess.DEVNULL); time.sleep(2)
try: asyncio.run(main())
finally: srv.kill()
