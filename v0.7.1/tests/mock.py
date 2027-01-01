# Simula o Claude (conector Hevy + banco) para testar a sincronização.
import asyncio, pathlib, datetime
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
now = datetime.datetime.now(datetime.timezone.utc)
ws = ",".join(f'{{id:"w{i}",start_time:"{(now-datetime.timedelta(minutes=200+i*1440)).isoformat()}",end_time:"{(now-datetime.timedelta(minutes=100+i*1440)).isoformat()}"}}' for i in range(5))
MOCK = """window.DB=null; window.claude={use:async n=>({
 mcp:{callTool:async()=>({payload:{page:1,page_count:1,workouts:[__W__]}})},
 user:{id:async()=>'u1'}, downloads:null,
 db:{doc:()=>({get:async()=>({exists:!!window.DB,data:()=>window.DB}),set:async v=>{window.DB=v},delete:async()=>{window.DB=null}})}
}[n]||null)};""".replace("__W__", ws)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto((root/"docs/index.html").as_uri())
        await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","M"); await pg.click('[data-act="sex:0"]'); await pg.click('[data-act="create"]'); await pg.click('[data-act="go:altar"]')
        for _ in range(2):
            await pg.click('[data-act="sync"]'); await pg.wait_for_timeout(1200)
            print(await pg.inner_text(".toast"))
        print("nuvem salva:", await pg.evaluate("!!window.DB"), "erros:", errs)
        await b.close()
asyncio.run(main())
