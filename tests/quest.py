import asyncio, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    pathlib.Path("/tmp/q.html").write_text((root/"docs/index.html").read_text().replace("function questWin()", "window.ev = c => eval(c);\nfunction questWin()"))
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":800}); e = []; pg.on("pageerror", lambda x: e.append(str(x)))
        await pg.goto("file:///tmp/q.html"); await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="create"]')
        ev = pg.evaluate
        await ev("ev(\"S.since=0; S.workouts={}; for(let i=0;i<9;i++){const s=Date.now()-i*7*864e5-36e5; S.workouts['t'+i]={start:s,end:s+36e5}} questAction('start')\")")
        assert await ev("ev('lv().level>=5 && !!S.freya')")
        await ev("ev(\"questAction('boss'); questAction('rune',0,0)\")")   # não pode pular etapas
        assert await ev("ev('screen!==\"run\" && !S.freya.root[0]')")
        await ev("ev(\"[0,1,2].forEach(i=>questAction('clue',i)); questAction('rune',0,1)\")")
        assert await ev("ev('S.freya.fail[0]===1')")
        await ev("ev(\"ROOTS.forEach((q,i)=>q.forEach(r=>questAction('rune',i,r))); mp.talk=['quest','spirit']; render(); questAction('boss'); render()\")")
        assert await ev("ev('screen===\"run\" && battle.foes[0].key===\"guardian\" && run.unit.elem===\"holy\"')")
        await pg.screenshot(path="/tmp/q1.png")
        r = await ev("ev(\"battle.foes[0].hp=0; const g=S.char.gold, n=S.inv.length; roomCleared(); render(); questWin(); [S.tickets, S.freya.done, S.char.gold-g, S.inv.length-n]\")")
        assert r == [1,1,0,0], r
        await ev("ev(\"run=null; screen='town'; questAction('buy',0); questAction('buy',0); mp.talk=['npc','sigrun']; render()\")")
        assert await ev("ev('S.tickets===0 && S.cos===1 && !!S.owned[0]')")
        await pg.locator('.cos').first.scroll_into_view_if_needed(); await pg.screenshot(path="/tmp/q2.png")
        assert not e, e
        print("Missão de Freya e loja: OK"); await b.close()
asyncio.run(main())
