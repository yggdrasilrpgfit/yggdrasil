import asyncio, pathlib, datetime
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/opt/pw-browsers/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell')
        pg = await b.new_page(viewport={"width":400,"height":860})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type=="error" and errs.append(m.text))
        await pg.goto((root/"docs/index.html").as_uri())
        await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name", "Teste <b>"); await pg.screenshot(path="/tmp/s1.png")
        await pg.click('[data-act="sex:0"]'); await pg.click('[data-act="create"]'); await pg.screenshot(path="/tmp/s2.png")
        for s in ["altar","conf"]:
            await pg.click(f'[data-act="go:{s}"]')
        await pg.click('[data-act="go:conf"]'); await pg.click('[data-act="testOn"]')
        for _ in range(4): await pg.click('[data-act="testLv"]')
        await pg.evaluate("screen='bag';render()"); await pg.click('[data-act="go:hero"]')
        await pg.click('[data-act="class:mage"]'); await pg.click('[data-act="class:mage"]')
        for _ in range(12): await pg.click('[data-act="attr:int"]')
        await pg.screenshot(path="/tmp/s3.png", full_page=True)
        await pg.evaluate("screen='portal';render()"); await pg.click('[data-act="enter:2:0"]'); await pg.screenshot(path="/tmp/s4.png", full_page=True)
        for i in range(150):
            if await pg.locator('[data-act="leave"]').count(): break
            for sel in ['[data-act="okloot"]','[data-act="skill:storm"]:not([aria-disabled])','[data-act="skill:fireball"]:not([aria-disabled])','[data-act="attack"]','[data-act="chest"]','[data-act="shrine:heal"]']:
                if await pg.locator(sel).count():
                    await pg.click(sel); break
            await pg.wait_for_timeout(250 if i % 4 else 1000)
        await pg.screenshot(path="/tmp/s5.png", full_page=True)
        await pg.click('[data-act="leave"]'); await pg.keyboard.press("Alt+KeyQ"); await pg.screenshot(path="/tmp/s6.png")
        await pg.click('[data-act="testOff"]')
        await pg.click('[data-act="go:altar"]')
        t = datetime.datetime.now(); f = "%d %b %Y, %H:%M"
        (pathlib.Path("/tmp/h.csv")).write_text(f'"title","start_time","end_time"\n"A","{(t-datetime.timedelta(hours=2)).strftime(f)}","{(t-datetime.timedelta(hours=1)).strftime(f)}"\n')
        await pg.set_input_files("#csv", "/tmp/h.csv"); await pg.wait_for_timeout(300)
        await pg.set_input_files("#csv", "/tmp/h.csv"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="/tmp/s7.png")
        print("save:", await pg.evaluate("JSON.parse(localStorage.getItem('ygg.save'))?.log.map(l=>l.k+':'+(typeof l.a[0]=='number'?l.a[0]:''))"))
        print("width", await pg.evaluate("document.documentElement.scrollWidth"), "errors", errs)
        await b.close()
asyncio.run(main())
