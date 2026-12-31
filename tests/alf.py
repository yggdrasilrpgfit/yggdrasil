# Visita Alfheim no modo de teste: mapa, elfa, luta, forja com encantamento e o Bosque.
import asyncio, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":400,"height":900}); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type=="error" and errs.append(m.text))
        await pg.goto((root/"docs/index.html").as_uri())
        async def tap(wx, wy):
            for _ in range(9):
                pos = await pg.evaluate("window.__cam()"); box = await pg.locator("#map").bounding_box()
                sx, sy = wx-pos['x'], wy-pos['y']; inside = 8 < sx < 376 and 8 < sy < 280
                await pg.mouse.click(box['x']+3+max(8,min(376,sx))*(box['width']-6)/384, box['y']+3+max(8,min(280,sy))*(box['height']-6)/288)
                await pg.wait_for_timeout(2600)
                if inside or not await pg.locator("#map").count(): return
        await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="sex:0"]'); await pg.click('[data-act="create"]')
        print("Alfheim travado:", await pg.locator('[data-act="travel:alfheim"]:disabled').count())
        await pg.click('[data-act="go:conf"]'); await pg.click('[data-act="testOn"]')
        for _ in range(3): await pg.click('[data-act="testLv"]')
        await pg.click('[data-act="testOff"]')
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage['ygg.test']);s.char.gold=2000;localStorage['ygg.test']=JSON.stringify(s)})()")
        await pg.click('[data-act="go:conf"]'); await pg.click('[data-act="testOn"]')
        await pg.click('[data-act="go:hero"]'); await pg.click('[data-act="class:sword"]'); await pg.click('[data-act="class:sword"]')
        for _ in range(20): await pg.click('[data-act="attr:str"]')
        for _ in range(15): await pg.click('[data-act="attr:vit"]')
        await pg.click('[data-act="go:town"]'); await tap(92,400)
        await pg.click('[data-act="forge:weapon"]'); await pg.click('[data-act="go:bag"]'); await pg.click('[data-act^="equip:"]')
        await pg.click('[data-act="go:town"]'); await tap(92,400)
        await pg.click('[data-act="enchant:fire"]'); await pg.click('[data-act="enchant:fire"]')
        print("aviso:", await pg.inner_text(".toast") if await pg.locator(".toast").count() else await pg.locator("h3").all_inner_texts())
        await pg.screenshot(path="/tmp/a0.png", full_page=True)
        await pg.click('[data-act="travel:alfheim"]'); await pg.wait_for_timeout(300); await pg.screenshot(path="/tmp/a1.png")
        await tap(120,400); print("elfa:", await pg.locator('[data-act="buy"]').count())
        await tap(330,480); await pg.screenshot(path="/tmp/a2.png", full_page=True)
        print("monstro:", await pg.locator('[data-act="wild:i"]').count()); await pg.click('[data-act="wild:i"]'); await pg.wait_for_timeout(400); await pg.screenshot(path="/tmp/a3.png", full_page=True)
        async def fight():
            for i in range(120):
                if await pg.locator('[data-act="leave"]').count(): return
                for sel in ['[data-act="skill:cleave"]:enabled','[data-act="attack"]','[data-act="chest"]','[data-act="shrine:heal"]']:
                    if await pg.locator(sel).count(): await pg.click(sel); break
                await pg.wait_for_timeout(300 if i % 4 else 1100)
        await fight(); await pg.click('[data-act="leave"]')
        await tap(830,140); await pg.screenshot(path="/tmp/a4.png", full_page=True)
        print("bosque:", await pg.locator('[data-act="enter:3:0"]').count())
        await pg.click('[data-act="enter:3:0"]'); await pg.wait_for_timeout(400); await pg.screenshot(path="/tmp/a5.png", full_page=True)
        await fight(); await pg.screenshot(path="/tmp/a6.png", full_page=True); await pg.click('[data-act="leave"]')
        await pg.click('[data-act="travel:midgard"]')
        print("largura", await pg.evaluate("document.documentElement.scrollWidth"), "erros", errs)
        await b.close()
asyncio.run(main())
