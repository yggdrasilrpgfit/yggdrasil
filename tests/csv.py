import asyncio, pathlib, datetime as dt
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    t = dt.datetime.now(); f = "%d %b %Y, %H:%M"
    row = f'"A","{(t-dt.timedelta(hours=2)).strftime(f)}","{(t-dt.timedelta(hours=1)).strftime(f)}"\n'
    pathlib.Path("/tmp/h.csv").write_text('"title","start_time","end_time"\n' + row * 3)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto((root/"docs/index.html").as_uri())
        await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name", "Teste"); await pg.click('[data-act="sex:0"]'); await pg.click('[data-act="create"]')
        get = "(() => { const s = JSON.parse(localStorage.getItem('ygg.save')); return [Object.keys(s.workouts).length, s.log.filter(l=>l.k=='workout').length] })()"
        for _ in range(2):
            await pg.keyboard.press("Alt+KeyQ"); await pg.click('[data-act="go:hero"]'); await pg.set_input_files("#csv", "/tmp/h.csv"); await pg.wait_for_timeout(300)
            assert await pg.evaluate(get) == [1, 1]
        assert not errs, errs
        print("CSV: importar duas vezes não duplica"); await b.close()
asyncio.run(main())
