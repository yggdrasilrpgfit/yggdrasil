import asyncio, pathlib
from playwright.async_api import async_playwright
URL=(pathlib.Path(__file__).parent.parent/'docs/index.html').as_uri()
BIN='/opt/pw-browsers/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=BIN)
  page=await b.new_page(viewport={'width':390,'height':800})
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  await page.goto(URL)
  await page.click('[data-act="begin"] >> nth=0');await page.fill('#name','PortalTest');await page.click('[data-act="sex:0"]');await page.click('[data-act="create"]')
  assert await page.locator('#minimap').count()==1
  assert await page.locator('[data-act^="travel:"]').count()==0
  await page.click('[data-act="go:conf"]');await page.click('[data-act="testOn"]')
  for _ in range(3):await page.click('[data-act="testLv"]')
  await page.click('[data-act="go:town"]')
  # Click upward in the visible world, walk toward portal; repeat until portal enters view.
  for _ in range(8):
   cam=await page.evaluate('window.__cam()'); box=await page.locator('#map').bounding_box()
   wx,wy=200,214
   sx=max(12,min(370,wx-cam['x']));sy=max(12,min(270,wy-cam['y']))
   await page.mouse.click(box['x']+sx*box['width']/384,box['y']+sy*box['height']/288)
   await page.wait_for_timeout(2100)
   if await page.evaluate("JSON.parse(localStorage.getItem('ygg.test')).region === 'alfheim'"):break
  assert await page.evaluate("JSON.parse(localStorage.getItem('ygg.test')).region === 'alfheim'"), 'portal Midgard -> Alfheim'
  assert await page.locator('#minimap').count()==1
  assert not errs,errs
  print('Portal, minimapa e navegação: OK')
  await b.close()
asyncio.run(main())
