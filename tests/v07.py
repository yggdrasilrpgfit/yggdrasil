import asyncio, pathlib, subprocess, sys, time
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    html = (root/"docs/index.html").read_text().replace("function questWin()", "window.ev = c => eval(c);\nfunction questWin()")
    (root/"docs/_t.html").write_text(html)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":800}); e = []; pg.on("pageerror", lambda x: e.append(str(x)))
        await pg.goto("http://127.0.0.1:8765/_t.html"); await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="create"]')
        ev = lambda c: pg.evaluate("c => window.ev(c)", c)
        await pg.wait_for_timeout(1500); assert await ev("playing && playing.name") == "midgard"
        await pg.screenshot(path="/tmp/v.png")
        # salvamento v0.6: sem vida guardada, com cosmético comprado
        await ev("delete S.res; delete S.manaPotions; S.owned={0:1}; S.cos=1; S.tickets=1; S.potions=3; save()"); await pg.reload()
        assert await ev("resNow().hp === resNow().maxHp && S.equip.hat==='sig0' && S.tickets===1 && S.potions===3")
        await ev("S.res={hp:10,sp:0,at:now()-61000}; save()"); await pg.reload()
        m = await ev("heroUnit(hero()).maxHp"); assert await ev("resNow().hp") == 10 + 2 * -(-m * 5 // 100)
        await ev("S.res={hp:20,sp:5,at:now()-1000}; run={d:DUNGEONS[0],extra:0,room:0,unit:restedUnit(),gold:0,items:[],stones:{},over:null}; screen='run'; startRoom(); render()")
        await pg.wait_for_timeout(1500); assert await ev("run.unit.hp <= 20 && run.unit.sp <= 8 && playing.name === 'batalha'")
        await ev("battle=null; run.room=2"); await pg.wait_for_timeout(300); assert await ev("playing.name") == "batalha"
        await ev("finish('lose'); run=null; screen='town'; render()"); assert await ev("resNow().hp < resNow().maxHp")
        await ev("const d=DUNGEONS[0]; run={d,extra:0,room:d.rooms.length-1,unit:restedUnit(),gold:0,items:[],stones:{},over:null}; screen='run'; startRoom(); render()")
        await pg.wait_for_timeout(1500); assert await ev("playing.name") == "chefe"
        await ev("run=null; battle=null; screen='town'; S.cos=0; delete S.owned[0]; S.tickets=1; questAction('buy',0); render()")
        assert await ev("!!S.owned[0] && !S.cos && S.tickets===0")
        await pg.wait_for_timeout(1200); assert await ev("playing.name") == "midgard"
        await ev("au.on=false"); await pg.wait_for_timeout(600); assert await ev("playing") is None
        assert not e, e; print("v0.7: som, vida/mana, regeneração, migração e cosméticos OK"); await b.close()
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1", "-d", str(root/"docs")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try: asyncio.run(main())
finally: srv.kill(); (root/"docs/_t.html").unlink(missing_ok=True)
