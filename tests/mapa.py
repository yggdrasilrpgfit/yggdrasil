# Mapas 4320x2880: tudo alcançável, portais e dungeons por toque, caminhada real e save antigo. Uso: python3 tests/mapa.py
import asyncio, pathlib, tempfile
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
REACH = """(()=>{const out=[];for(const R of Object.values(REGIONS)){const seen=new Uint8Array(COLS*ROWS),q=[cellOf(R.start.x,R.start.y)];seen[q[0]]=1;
 for(let h=0;h<q.length;h++){const c=q[h],x=c%COLS,y=c/COLS|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(y+dy)*COLS+x+dx;if(x+dx<0||x+dx>=COLS||y+dy<0||y+dy>=ROWS||seen[n]||R.blocked[n])continue;seen[n]=1;q.push(n)}}
 const chk=(id,x,y)=>{if(!seen[cellOf(x,y)])out.push(R.id+':'+id)};
 R.npcs.forEach(n=>chk(n.id,n.x+36,n.y+6));R.spawns.forEach(s=>chk(s.id,s.x-30,s.y+4));R.places.forEach(p=>chk(p.id,p.x,p.y));
 if(R.id==='midgard')for(let i=0;i<5;i++)chk('freya'+i,R.spawns[i].x+(i<3?0:0),R.spawns[i].y+48)}return out.join()})()"""
async def main():
    page = pathlib.Path(tempfile.mkdtemp())/"t.html"
    page.write_text((root/"docs/index.html").read_text().replace("function questWin()", "window.ev = c => eval(c);\nfunction questWin()"))
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":390,"height":800}); e = []; pg.on("pageerror", lambda x: e.append(str(x)))
        await pg.goto(page.as_uri()); await pg.click('[data-act="begin"] >> nth=0'); await pg.fill("#name","Ana"); await pg.click('[data-act="create"]')
        ev = lambda c: pg.evaluate("c => window.ev(c)", c)
        assert await ev("WORLD.w===4320 && WORLD.h===2880 && Object.keys(REGIONS).length===4")
        assert await ev(REACH) == "", await ev(REACH)
        async def tap(x, y):   # toque de verdade no canvas, num ponto do mundo visível
            box = await pg.locator("#map").bounding_box(); cam = await ev("camera()"); bw = await ev("document.querySelector('#map').clientLeft")
            w, h = box['width']-2*bw, box['height']-2*bw
            await pg.mouse.click(box['x']+bw+(x-cam['x'])*w/512, box['y']+bw+(y-cam['y'])*h/288)
        async def goto_place(realm, pid):
            await ev(f"(()=>{{S.region='{realm}';const p=REGIONS['{realm}'].places.find(p=>p.id==='{pid}');mp.x=p.x;mp.y=p.y+60;mp.path=[];mp.talk=null;msg='';render()}})()")
            await pg.wait_for_timeout(100); v = await ev(f"(()=>{{const p=region().places.find(p=>p.id==='{pid}');return [p.x,p.base-40]}})()")
            await tap(*v); await pg.wait_for_timeout(1200)
        # nível baixo atravessa: a Norna só avisa
        await goto_place('midgard','next'); assert await ev("S.region==='helheim'")
        assert await ev("Math.hypot(mp.x-REGIONS.helheim.places.find(p=>p.to==='midgard').x, mp.y-REGIONS.helheim.places.find(p=>p.to==='midgard').y)<20")
        for realm, nxt, lvl in [('midgard','Helheim',8),('helheim','Alfheim',10),('alfheim','Jotunheim',18)]:
            await ev(f"(()=>{{S.region='{realm}';const n=region().npcs.find(n=>n.warn);mp.x=n.x;mp.y=n.y+60;mp.path=[];mp.talk=null;render()}})()")
            await pg.wait_for_timeout(150); n = await ev("(()=>{const n=region().npcs.find(n=>n.warn);return [n.x,n.y-30]})()"); await tap(*n)
            await pg.wait_for_selector('[data-act="dialogueNext"]'); txt = await pg.locator('.dialogue-text').get_attribute('data-full'); assert nxt in txt and str(lvl) in txt, txt
            await pg.click('[data-act="dialogueNext"]'); await pg.click(f'[data-act="cross:{nxt.lower()}"]'); assert await ev("S.region") == nxt.lower()
        await ev("S.region='midgard'; mp.talk=null; render()")
        assert await ev("lv().level") == 1
        await goto_place('jotunheim','back'); await goto_place('jotunheim','pass'); assert await pg.locator('[data-act="enter:4:0"]:not([disabled])').count() == 1
        await ev("S.testLv=1; levelFromXp=()=>({level:30,into:0,next:1})")
        assert await ev("lv().level") == 30
        for realm, portal, dest in [('midgard','next','helheim'),('helheim','next','alfheim'),('alfheim','next','jotunheim'),('jotunheim','back','alfheim'),('alfheim','back','helheim'),('helheim','back','midgard')]:
            await goto_place(realm, portal); got = await ev("S.region"); assert got == dest, (realm, portal, got)
        for realm, pid, i in [('midgard','roots',0),('midgard','cave',1),('helheim','barrow',2),('alfheim','thicket',3),('jotunheim','pass',4)]:
            await goto_place(realm, pid); assert await pg.locator(f'[data-act="enter:{i}:0"]').count() == 1, pid
        # caminhada real
        await ev("S.region='midgard'; mp.x=1900; mp.y=2050; mp.path=[]; mp.talk=null; render()"); await tap(2100, 2060); await pg.wait_for_timeout(2500)
        assert await ev("Math.hypot(mp.x-2100, mp.y-2060) < 20"), await ev("[mp.x,mp.y]")
        # save do mapa antigo (960x640): a posição acompanha a vila, uma única vez
        await ev("delete S.mapV; S.region='midgard'; S.pos={midgard:{x:330,y:430}, alfheim:{x:240,y:460}}; screen='conf'; save(); testMode=true")
        await pg.reload()
        assert await ev("S.mapV===2 && S.pos.midgard.x===1470 && S.pos.midgard.y===2230 && S.pos.alfheim.x===1380"), await ev("JSON.stringify([S.mapV,S.pos])")
        await ev("save()"); await pg.reload(); assert await ev("S.pos.midgard.x===1470")
        assert not e, e; print("mapas 4320x2880: alcance, portais, 5 dungeons, caminhada e save antigo OK"); await b.close()
asyncio.run(main())
