import asyncio, pathlib
from playwright.async_api import async_playwright
url = (pathlib.Path(__file__).parent.parent/"docs/index.html").as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":800}); e = []; pg.on("pageerror", lambda x: e.append(str(x)))
        await pg.goto(url); await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="sex:1"]'); await pg.click('[data-act="create"]')
        await pg.click('[data-act="go:char"]') if await pg.locator('[data-act="go:char"]').count() else await pg.click('[data-act="go:hero"]')
        row = pg.locator('.row[data-tip="bash"]'); await row.scroll_into_view_if_needed(); await row.hover()
        assert await pg.locator('#tip').is_visible(); await pg.screenshot(path="/tmp/t.png")
        r = await pg.evaluate("""async () => { const el = document.querySelector('.row[data-tip="bash"]'), o = {bubbles:true, pointerType:'touch'};
          let clicks = 0; el.addEventListener('click', () => clicks++);
          el.dispatchEvent(new PointerEvent('pointerdown', o)); await new Promise(r => setTimeout(r, 500)); const shown = !document.querySelector('#tip').hidden;
          el.dispatchEvent(new PointerEvent('pointerup', o)); el.click(); const held = clicks;
          el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); el.click();
          return [shown, document.querySelector('#tip').hidden, held, clicks]; }""")
        assert r == [True, True, 0, 1] and not e, (r, e)
        print("Dica: mouse e segurar o dedo funcionam"); await b.close()
asyncio.run(main())
