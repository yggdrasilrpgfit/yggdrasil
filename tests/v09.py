import asyncio, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
async def main():
    pathlib.Path("/tmp/v9.html").write_text((root/"docs/index.html").read_text().replace("function questWin()", "window.ev = c => eval(c);\nfunction questWin()"))
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":800}); e = []; pg.on("pageerror", lambda x: e.append(str(x)))
        await pg.goto("file:///tmp/v9.html"); await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="create"]')
        ev = lambda c: pg.evaluate("c => window.ev(c)", c)
        await ev("mp.x=330; mp.y=430; mp.path=[]; savePos()"); saved = await ev("[S.pos.midgard.x, S.pos.midgard.y].join()")
        await pg.reload(); assert await ev("[Math.round(mp.x), Math.round(mp.y)].join()") == saved
        await ev("S.pos.midgard={x:-999,y:99999}; save()"); await pg.reload(); assert await ev("mp.x>0 && mp.y<WORLD.h && !region().blocked[cellOf(mp.x,mp.y)]")
        # salvamento v0.8: capuz cosmético equipado junto de um chapéu normal
        await ev("S.owned={1:1}; S.cos=2; S.tickets=1; S.inv.push({uid:'h1',slot:'hat',base:0,rarity:1,level:1,st:{def:4}}); S.equip.hat='h1'; save()"); await pg.reload()
        assert await ev("S.equip.hat==='h1' && S.inv.filter(i=>i.uid==='sig1').length===1 && !S.cos && S.tickets===1")
        await pg.click('[data-act="go:bag"]'); await pg.click('[data-act="pick:sig1"]'); assert await pg.locator('.cmp .cols > div').count() == 2; assert await ev("S.equip.hat==='h1'")
        await pg.screenshot(path="/tmp/b.png"); await pg.click('.cmp [data-act="equip:sig1"]')
        await pg.locator('.cell').first.hover(); assert await pg.locator('#tip').is_visible()
        await pg.click('[data-act="cat:arms"]'); assert await pg.locator('.cell').count() == 0 and await ev("S.inv.length===2"); await pg.click('[data-act="cat:all"]')
        assert await ev("S.equip.hat==='sig1' && S.char.cos===2 && S.inv.some(i=>i.uid==='h1') && gear().filter(i=>i.slot==='hat').length===1 && gear().find(i=>i.slot==='hat').st.int===3")
        await ev("for(let n=0;n<300;n++){const it=makeItem(5,1,'hat',Math.random); if(BASES.hat[it.base].sig!==undefined) throw 'caiu item da loja'}")
        await ev("S.potions=2; S.manaPotions=1; S.res={hp:10,sp:0,at:now()}; render()")
        await pg.click('[data-act="drink:potions"]'); await ev("drink('potions')")
        assert await ev("S.potions===1 && resNow().hp>10")
        await pg.wait_for_timeout(600); await pg.click('[data-act="drink:manaPotions"]'); assert await ev("S.manaPotions===0 && resNow().sp>0")
        await ev("screen='town'; render()"); await pg.wait_for_timeout(500); await pg.screenshot(path="/tmp/v9.png")
        assert not e, e; print("v0.9: posição, Sigrun, poções e mochila OK"); await b.close()
asyncio.run(main())
