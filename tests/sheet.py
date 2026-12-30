# Gera uma folha com todos os desenhos. Uso: python3 tests/sheet.py
import asyncio, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).parent.parent
js = "".join((root/"src"/f).read_text() for f in ["rules.js","data.js","art.js"])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1200,"height":1400})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.set_content('<body style="margin:0"><canvas id=c width=1200 height=1400></canvas>')
        await pg.add_script_tag(content=js + """
        const g=document.getElementById('c').getContext('2d'); g.imageSmoothingEnabled=false; g.fillStyle='#3a5a44'; g.fillRect(0,0,1200,1200);
        Object.keys(OUTFIT).forEach((c,i)=>drawHero(g,75+(i%8)*150,160+Math.floor(i/8)*160,{skin:i%4,hair:i%3,hairColor:i%7},c,null,2));
        ['cap','horns','wizard','flowers','wolfhood','wings','crown'].forEach((h,i)=>drawHero(g,75+i*150,480,{skin:0,hair:i%3,hairColor:1},'novice',h,2));
        const keys=Object.keys(ART); keys.forEach((k,i)=>{const [w,h,d]=ART[k];const s=Sprite(w,h);d(s);s.draw(g,10+(i%6)*200,500+Math.floor(i/6)*150,1.5)});
        ['town','forest','alf'].forEach((k,i)=>{const c=document.createElement('canvas');c.width=384;c.height=216;drawScene(c.getContext('2d'),k,0);g.drawImage(c,i*400,1150)});
        """)
        await pg.screenshot(path="/tmp/art.png"); print(errs); await b.close()
asyncio.run(main())
