"""Plays most of a Free Play match in a headless browser (grid rules) and reports errors.
Needs a local server first:   python3 -m http.server 8765   (from the repo root)
Run:   python3 tools/test_match.py                 random teams
       python3 tools/test_match.py vampyrix turtillery   put these Stars in your slots 3, 4... and the CPU's too
       python3 tools/test_match.py --shot           also screenshot the block read to /tmp
Pass = 'ERR []' at the end."""
import asyncio, sys
from playwright.async_api import async_playwright
SHOT = '--shot' in sys.argv
FORCE = [a for a in sys.argv[1:] if not a.startswith('--')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1400,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.setItem('volleystars-tutorial','done')"); await pg.reload(); await pg.wait_for_timeout(400)
        await pg.click('#menuFree'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Random team')b.click()})"); await pg.wait_for_timeout(200)
        for i, sid in enumerate(FORCE[:6]):
            await pg.evaluate(f"builder.slots[{(i + 2) % 6 + 1}]='{sid}'; builder.opp.team[{(i + 2) % 6 + 1}]='{sid}'")
        await pg.evaluate("startMatch()"); await pg.wait_for_timeout(2500)
        print('grid', await pg.evaluate("M.grid"), 'aim', await pg.evaluate("M.aim"))
        shots=set(); stats={}
        for i in range(1500):
            st = await pg.evaluate("""(()=>{ if(!M) return 'nomatch';
              const sp=document.getElementById('servePick'); if(sp && !sp.classList.contains('hidden')) { document.getElementById(Math.random()<0.5?'serveFloat':'serveHard').click(); return 'st'; }
              const tb=document.getElementById('timing'); if(tb && !tb.classList.contains('hidden')) { document.getElementById('court').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); return 'timing'; }
              const p=M.pending; if(!p) return 'wait';
              if (p.defRead) return p.setRead ? 'setread' : 'read';
              let a;
              if (p.canSpike && Math.random()<0.2) a={type:'tip', target: Rules.FRONT[Math.floor(Math.random()*3)]};
              else a=defaultAction(p);
              M.pending=null; p.resolve(a); return 'act:'+a.type; })()""")
            if st=='nomatch': break
            if st in ('setread','read'):
                if SHOT and st not in shots:
                    fr = await pg.evaluate("Rules.FRONT.slice(0,2).map(q=>{const r=hitOf.get(M.player.at[q]).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})")
                    for x,y in fr: await pg.mouse.click(x,y); await pg.wait_for_timeout(120)
                    await pg.mouse.move(5,5); await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f'/tmp/grid_{st}.png'); shots.add(st)
                    await pg.keyboard.press('Space')
                else:
                    await pg.evaluate("(()=>{const p=M.pending; M.pending=null; p.resolve({type:'read', blockers: Rules.FRONT.filter(()=>Math.random()<0.4), lean:null});})()")
            stats[st.split(':')[0]+(':'+st.split(':')[1] if ':' in st else '')]=stats.get(st,0)+1
            await pg.wait_for_timeout(110)
            sc = await pg.evaluate("M? M.score.player+M.score.cpu : -1")
            if sc>=12: break
        logt = await pg.evaluate("document.getElementById('log').innerText")
        print(await pg.evaluate("M&&M.score"), stats)
        print('\n'.join([l for l in logt.split('\n') if any(k in l for k in ['tip','Tip','block','Block','gap','Nobody'])][:20]))
        print('ERR', errs[:5])
        await b.close()
asyncio.run(main())
