# Requer: npm i peer@1 peerjs@1.5.5 em /tmp/ps
import asyncio, pathlib, subprocess, time
from playwright.async_api import async_playwright
tmp = pathlib.Path(__file__).parent.parent/"docs/_teste.html"
tmp.write_text((pathlib.Path(__file__).parent.parent/"docs/index.html").read_text().replace("\n})();\n</script>", "\nwindow.__raid=openRaid;\n})();\n</script>"))
url = tmp.as_uri()
# raid: só de quinta a domingo
async def player(b, name, e):
    pg = await (await b.new_context(viewport={"width":390,"height":800})).new_page(); pg.on("pageerror", lambda x: e.append(str(x)))
    await pg.add_init_script("window.PARTY_SERVER={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    await pg.goto(url); await pg.add_script_tag(path="/tmp/ps/node_modules/peerjs/dist/peerjs.min.js")
    await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name", name); await pg.click('[data-act="create"]'); await pg.click('[data-mp="open"]'); return pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns"]); e = []
        h = await player(b, "Ana", e); await h.click('[data-mp="quit"]'); await h.evaluate("window.__raid()"); code = await h.locator('.pwin h3 b').inner_text()
        g = await player(b, "Bia", e); await g.fill('#pcode', code); await g.click('[data-mp="join"]')
        c2 = await player(b, "Cris", e); await c2.fill('#pcode', code); await c2.click('[data-mp="join"]'); await h.wait_for_selector('text=3/8'); await h.click('[data-mp="start"]'); await g.wait_for_selector('.raid-intro img'); await g.wait_for_timeout(5000); await g.screenshot(path="/tmp/i.png"); assert await g.evaluate("document.querySelector('.raid-intro img').naturalWidth") > 0; await h.click('[data-mp="now"]'); await g.wait_for_selector('[data-mp="do:attack"]'); await g.wait_for_timeout(600); await g.screenshot(path="/tmp/f.png")
        for pg in (h, g): await pg.click('[data-mp="do:attack"]')
        await g.wait_for_timeout(400); assert "turno 1" in await g.locator('.pwin h3').inner_text()
        await c2.click('[data-mp="do:mpotion"]'); await h.wait_for_selector('text=turno 2'); await h.wait_for_timeout(500); await h.screenshot(path="/tmp/r.png")
        assert "(1)" in await c2.locator('[data-mp="do:mpotion"]').inner_text()
        for _ in range(90):
            for pg in (h, g, c2):
                if await pg.locator('[data-mp="do:defend"]').count(): await pg.click('[data-mp="do:defend"]' if await pg.locator('.pwin .toast').count() else '[data-mp="do:attack"]')
            await h.wait_for_timeout(100)
            if await g.locator('text=Vitória').count() or await g.locator('text=grupo caiu').count(): break
        print("fim:", await g.locator('.pwin h3').inner_text(), "| energia:", await g.evaluate("JSON.parse(localStorage.getItem('ygg.save')).energy"), e); await b.close()
srv = subprocess.Popen(["/tmp/ps/node_modules/.bin/peerjs", "--port", "9000", "--host", "127.0.0.1"], stdout=subprocess.DEVNULL); time.sleep(2)
try: asyncio.run(main())
finally: srv.kill(); tmp.unlink(missing_ok=True)
