# Joga o mapa: anda, conversa, luta, visita a gruta e confere o save. Uso: python3 tests/map.py
import asyncio, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":400,"height":900}, device_scale_factor=1)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type=="error" and errs.append(m.text))
        await pg.goto((root/"docs/index.html").as_uri())
        await pg.screenshot(path="/tmp/m0.png")
        await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="sex:0"]'); await pg.click('[data-act="create"]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path="/tmp/m1.png")
        async def tap(wx, wy, wait=True):
            # toca em um ponto do mundo; anda em etapas se estiver fora da janela
            for _ in range(8):
                pos = await pg.evaluate("window.__cam()")
                box = await pg.locator("#map").bounding_box()
                sx, sy = wx-pos['x'], wy-pos['y']
                inside = 8 < sx < 376 and 8 < sy < 280
                cx, cy = max(8,min(376,sx)), max(8,min(280,sy))
                await pg.mouse.click(box['x']+3+cx*(box['width']-6)/384, box['y']+3+cy*(box['height']-6)/288)
                await pg.wait_for_timeout(2600)
                if inside or not await pg.locator("#map").count(): return
        await tap(196,270); await pg.screenshot(path="/tmp/m2.png")
        print("vidente:", await pg.locator('[data-act="quest"]').count()); await pg.click('[data-act="quest"]')
        await tap(92,400); print("ferreira:", await pg.locator('[data-act^="forge"]').count())
        await tap(312,400); print("poções:", await pg.locator('[data-act="buy"]').count())
        await tap(470,450); await pg.screenshot(path="/tmp/m3.png")
        print("monstro:", await pg.locator('[data-act="wild:a"]').count())
        if await pg.locator('[data-act="wild:a"]').count():
            await pg.click('[data-act="wild:a"]'); await pg.wait_for_timeout(300); await pg.screenshot(path="/tmp/m4.png")
            for i in range(30):
                if await pg.locator('[data-act="leave"]').count(): break
                if await pg.locator('[data-act="attack"]').count(): await pg.click('[data-act="attack"]')
                await pg.wait_for_timeout(500)
            await pg.click('[data-act="leave"]'); await pg.wait_for_timeout(200)
        await tap(830,120); await pg.screenshot(path="/tmp/m5.png")
        print("gruta:", await pg.locator('[data-act="enter:1:0"]').count())
        await tap(200,180); print("portal:", await pg.locator('[data-act^="enter"]').count())
        print(await pg.evaluate("(()=>{const s=JSON.parse(localStorage['ygg.save']);return [s.quest,Object.keys(s.mapKills||{}),s.char.gold]})()"))
        print("largura", await pg.evaluate("document.documentElement.scrollWidth"), "erros", errs)
        await b.close()
asyncio.run(main())
