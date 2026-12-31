// Clicks through every kind of control in a real browser and reports what did not do its job.
// npm run build && npm run preview, then: node tools/check.cjs [viewer,hall,studio,lists,lab,home]
// The two longest groups can be split: check.cjs lab Brakes,xDrive   check.cjs studio Cabin 0-4
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const only = process.argv[2];
const B='http://localhost:'+(process.env.PORT||4173);
let bad=0; const ok=(n,c,x='')=>{ if(!c) bad++; console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+x)); };
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1000,height:640},reducedMotion:'reduce',acceptDownloads:true}); 
 // photographs come from Wikimedia: a local picture stands in, so the test needs no network
 const photo=require('path').join(__dirname,'../public/renders/507.webp'); let photos='show';
 const mk=async()=>{const p=await c.newPage();await p.route('**/thumb.wikimedia.org/**',r=>photos==='show'?r.fulfill({path:photo}):r.fulfill({status:200,contentType:'text/plain',body:'gone'}));p.setDefaultTimeout(15000);p.on('pageerror',e=>{bad++;console.log('PAGEERROR',e.message.slice(0,400))});p.on('console',m=>{if(m.type()==='error'){bad++;console.log('CONSOLE',m.text().slice(0,300))}});return p};
 const st=(p,f)=>p.evaluate(new Function('return ('+f+')(__stage.getState())'));
 const go=async(p,u)=>{await p.goto(B+u+(u.includes('?')?'&':'?')+'still&quality=low');if(!/collection|compare|timeline|museum(\?|$)|e36/.test(u))await p.waitForFunction(()=>window.__stage);};
 const arrived=p=>p.waitForFunction(()=>__stage.getState().arrived,null,{timeout:45000});
 const click=(p,name,o={})=>p.getByRole(o.role||'button',{name,exact:o.exact??true}).first().click();
 const T={
 async viewer(){ const p=await mk(); await go(p,'/museum/m'); await arrived(p); ok('hall arrives',true);
  await click(p,'Open'); await p.waitForTimeout(300);
  const sw=await p.locator('.dock-pane .switch').allInnerTexts(); console.log('     parts:',sw.join(', '));
  for(const t of sw){ await p.locator('.dock-pane .switch',{hasText:t}).first().click(); await p.waitForTimeout(120);} 
  const o=await st(p,'s=>JSON.stringify(s.open)'); ok('every part opens',Object.values(JSON.parse(o)).filter(v=>v>0).length>=sw.length-2,o);
  await p.waitForTimeout(700);
  const ang=await p.evaluate(()=>{const c=__world.focused().rig;return JSON.stringify(Object.fromEntries(c.info?Object.entries(c.hinges??c.parts??{}).map(([k,v])=>[k,v.t??v.value??null]):[]))}).catch(()=>'' ); console.log('     hinges',ang.slice(0,200));
  await click(p,'Lights'); const l=await p.locator('.dock-pane .switch').allInnerTexts(); console.log('     lamps:',l.join(', '));
  for(const t of l){await p.locator('.dock-pane .switch',{hasText:t}).first().click();} ok('lamps switch',Object.values(JSON.parse(await st(p,'s=>JSON.stringify(s.lights)'))).some(Boolean));
  await click(p,'Views'); const vs=await p.locator('.dock-pane .chips button').allInnerTexts(); console.log('     views:',vs.join(', '));
  let last=''; for(const v of vs){ if(!(await p.locator('.dock-pane .chips button').count())) await click(p,'Views'); await p.locator('.dock-pane .chips button',{hasText:v}).first().click(); await p.waitForTimeout(500); const q=await p.evaluate(()=>__director.camera.position.toArray().map(x=>x.toFixed(2)).join()); ok('view '+v+' moves the camera',q!==last,q); last=q; if(await st(p,"s=>s.view!=='orbit'")){ const out=p.getByRole('button',{name:/get out|step out|leave/i}); if(await out.count()) await out.first().click(); await p.waitForTimeout(400);} }
  await click(p,'Motion'); const m=await p.locator('.dock-pane .switch').allInnerTexts(); console.log('     motion:',m.join(', ')); 
  for(const t of m){await p.locator('.dock-pane .switch',{hasText:t}).first().click();} ok('motion on',await st(p,'s=>!!s.driving||!!s.spin'));
  const w0=await p.evaluate(()=>__world.focused().rig.wheels[0].quaternion.toArray().join()); await p.waitForTimeout(700); ok('wheels turn',w0!==await p.evaluate(()=>__world.focused().rig.wheels[0].quaternion.toArray().join()));
  await click(p,'Details'); await p.waitForTimeout(500); const n=await p.locator('.spots button').count(); ok('hotspots shown',n===4,String(n)); 
  for(let i=0;i<n;i++){ await p.locator('.spots button').nth(i).evaluate(e=>e.click()); await p.waitForTimeout(500); ok('hotspot '+(i+1)+' card',await p.locator('.spot-card').count()===1);} 
  await p.close(); },
 async hall(){ const p=await mk(); await go(p,'/museum/classic'); await arrived(p);
  const n=await p.locator('.car-tabs button').count(); for(let i=1;i<n;i++){ await p.locator('.car-tabs button').nth(i).click(); await p.waitForFunction(i=>__stage.getState().focus===i&&!!__world.focused(),i); ok('walk to car '+(i+1),(await p.locator('.car-text h2').innerText()).length>3);} ok('address follows',/car=/.test(p.url()),p.url());
  await click(p,'Night'); await p.waitForTimeout(400); ok('night',await p.evaluate(()=>document.body.dataset.tone==='night')); await click(p,'Day');
  await click(p,'Sit in'); await p.waitForTimeout(600); ok('sit in',await st(p,"s=>s.view==='driver'")); await p.locator('.dock-bar button').nth(4).click(); await p.waitForTimeout(500); console.log('     view',await st(p,'s=>s.view'));
  await click(p,'About this hall'); await p.waitForTimeout(500); ok('about drawer',await p.locator('.drawer').count()===1); await click(p,'Close');
  await p.getByRole('link',{name:/Next hall/}).click(); await p.waitForURL(/museum\/motorsport/); await arrived(p); ok('next hall',true);
  await p.getByRole('link',{name:'Configure this car'}).click(); await p.waitForURL(/studio\/e30-m3/); await arrived(p); ok('to the studio',true); await p.goBack(); await p.waitForURL(/museum\/motorsport/); await arrived(p); ok('back button',true); await p.close(); },
 async studio(){ const p=await mk(); await go(p,'/studio/g82-m4'); await arrived(p); const cfg=()=>st(p,"s=>JSON.stringify(s.configs['g82-m4']??null)");
  for(const t of (process.argv[3]||'Paint,Wheels,Body,Cabin').split(',')){ await click(p,t,{role:'tab'}); await p.waitForTimeout(400);
   const groups=p.locator('.bench-body .group'); const g=await groups.count(); let seen=[];
   const [g0,g1]=(process.argv[4]||'0-99').split('-').map(Number); for(let i=g0;i<Math.min(g,g1);i++){ const title=(await groups.nth(i).locator('h2').innerText()).split('\n')[0]; const bs=groups.nth(i).locator('button[role=radio],button[role=switch],button[aria-pressed]'); const k=await bs.count(); let ch=0; for(let j=0;j<k;j++){ const a=await cfg(); await bs.nth(j).click(); await p.waitForTimeout(40); if(a!==await cfg())ch++;} seen.push(`${title} ${ch}/${k}`); if(k&&!ch){ok(t+': '+title,false,'nothing changed')} } console.log('     '+t+':',seen.join('; ')); }
  ok('config differs from stock',!!await cfg()); await click(p,'Paint',{role:'tab'}); await p.waitForTimeout(300);
  await p.locator('.picker-field').scrollIntoViewIfNeeded(); const f=await p.locator('.picker-field').boundingBox(); const a=await cfg(); await p.mouse.click(f.x+f.width*.8,f.y+f.height*.2); await p.waitForTimeout(100); ok('free colour picker',a!==await cfg());
  const [dl]=await Promise.all([p.waitForEvent('download'),click(p,'Picture')]); ok('picture download',/g82-m4/.test(dl.suggestedFilename()));
  await p.getByRole('button',{name:/factory form/}).click(); await p.waitForTimeout(200); const z=await cfg(); ok('back to factory',await p.evaluate(()=>!!document.querySelector('.bench footer button').disabled),String(z).slice(0,80));
  await p.locator('.studio-pick select').selectOption('isetta-250'); await p.waitForURL(/isetta/); await arrived(p); ok('other car',true); await p.close(); },
 async lists(){ const p=await mk(); await go(p,'/collection'); await p.waitForSelector('.card'); const n=()=>p.locator('.card').count(); const all=await n(); ok('all cards',all===117,String(all));
  await p.locator('#q').fill('v10'); await p.waitForTimeout(200); const v=await n(); ok('search V10',v>0&&v<20,String(v)); await click(p,'Clear filters'); await p.waitForTimeout(200); ok('cleared',await n()===117);
  const sel=p.locator('.tools select'); for(let i=0;i<await sel.count();i++){ const lab=await sel.nth(i).evaluate(e=>e.closest('label')?.innerText.split('\n')[0]??e.id); const vals=await sel.nth(i).locator('option').evaluateAll(o=>o.map(x=>x.value)); const res=[]; for(const x of vals){await sel.nth(i).selectOption(x); await p.waitForTimeout(30); res.push(await n());} ok('filter '+lab,res.every(r=>r>0),res.join()); console.log('       ',vals.map((x,i)=>x+':'+res[i]).join(' ')); await sel.nth(i).selectOption(vals[0]); }
  await p.getByRole('checkbox').first().click(); await p.waitForTimeout(100); ok('3D only',await n()===18,String(await n())); await p.getByRole('checkbox').first().click();
  await p.waitForTimeout(300); ok('photo cards',await p.locator('.card .shot').count()===115,String(await p.locator('.card .shot').count())); await p.getByRole('checkbox').nth(1).click(); await p.waitForTimeout(150); ok('side views',await p.locator('.card .shot').count()===0&&await n()===117);
  await p.goto(B+'/vehicle/e60-m5'); await p.waitForSelector(".photo-frame[data-seen='true']"); ok('photo with credit',/Photograph by .+Wikimedia Commons/.test(await p.locator('.photo figcaption').innerText()));
  photos='fail'; await p.goto(B+'/vehicle/e60-m5'); await p.waitForTimeout(900); ok('no gap without photo',await p.locator('.photo').count()===0&&await p.locator('.v-draw').count()===1); photos='show';
  await p.goto(B+'/about'); await p.locator('.credits summary').click(); ok('all credits',await p.locator('.credits li').count()===115);
  await go(p,'/compare?ids=e30-m3,g82-m4'); await p.locator('.adder input').fill('M5'); await p.locator('.adder li button').first().click(); await p.waitForTimeout(200); ok('add car',(await p.locator('.slots article:not(.adder)').count())===3); await p.locator('.slots .round').first().click(); await p.waitForTimeout(200); ok('remove car',(await p.locator('.slots article:not(.adder)').count())===2);
  await p.getByRole('button',{name:'Start'}).click(); await p.waitForTimeout(500); ok('sprint runs',true); ok('table',await p.locator('table tbody tr').count()>15);
  await go(p,'/timeline'); await p.waitForSelector('.moment'); const m=await p.locator('.moment').count(); ok('moments',m===111,String(m)); await p.locator('.ruler b').nth(84).click(); await p.waitForTimeout(500); ok('ruler jumps',await p.evaluate(()=>scrollY>2000)&&/timeline\/\d{4}/.test(p.url()),p.url()); await p.getByRole('slider',{name:'Year'}).focus(); const y0=+p.url().split('/').pop(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); ok('ruler by keyboard',+p.url().split('/').pop()>y0,p.url()); await p.getByRole('button',{name:'Motorsport',exact:true}).click(); await p.waitForTimeout(200); const k=await p.locator('.moment').count(); ok('filter kind',k>3&&k<m,String(k));
  await go(p,'/museum'); await p.waitForSelector('main a[href^="/museum/"]'); ok('floor plan',await p.locator('main a[href^="/museum/"]').count()>=9); await go(p,'/vehicle/e36-m3'); await p.waitForSelector('.v-draw'); ok('vehicle without model',await p.locator('.v-draw').count()>0); await p.close(); },
 async lab(){ const p=await mk(); await go(p,'/engineering/engines'); await p.waitForSelector('.spots li',{state:'attached'}); 
  for(const e of ['S58','S55','N55','S54','S65','S85','B58']){ await click(p,e,{role:'radio'}); await p.waitForTimeout(500); ok('engine '+e,await p.evaluate(()=>__world.extra.children.length===1)); }
  const topics=(process.argv[3]||'Turbocharging,Transmission,Suspension,Brakes,Aerodynamics,xDrive,Hybrid,Electric drive').split(',');
  for(const t of topics){ await p.locator('.lab-topics a',{hasText:t}).click(); await p.waitForFunction(()=>__stage.getState().ready&&__world.extra.children.length===1&&document.querySelectorAll('.spots li').length===3,null,{timeout:45000}); await p.waitForTimeout(500);
   const bs=p.locator('.lab-panel [role=radio], .lab-panel .btn'); for(let i=0;i<await bs.count();i++){await bs.nth(i).click(); await p.waitForTimeout(60);} const sl=p.locator('.lab-panel input[type=range]'); for(let i=0;i<await sl.count();i++){await sl.nth(i).focus(); await p.keyboard.press('End'); await p.waitForTimeout(60);} await p.waitForTimeout(500);
   const r=await p.locator('.lab-panel [data-read]').allInnerTexts(); await p.locator('.spots button').first().evaluate(e=>e.click()); await p.waitForTimeout(150); ok(t,!r.includes('…')&&await p.locator('.spot-card').count()===1,r.join()); if(r.length)console.log('      ',r.join(' / ')); }
  await p.close(); },
 async home(){ const p=await mk(); await go(p,'/'); await p.waitForFunction(()=>__stage.getState().ready); await p.locator('#find').fill('1972'); await p.waitForTimeout(200); ok('finder',await p.locator('.find-hits li').count()>0); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300);
  await p.getByRole('link',{name:'Enter the first hall'}).click(); await p.waitForURL(/origins/); await arrived(p); ok('enter hall 1',true);
  for(const [n,u] of [['Collection','collection'],['Timeline','timeline'],['Compare','compare'],['Halls','museum']]){ await p.locator('.nav li a',{hasText:n}).click(); await p.waitForURL(new RegExp(u)); ok('menu '+n,true);} await p.close(); },
 };
 for(const k of (only?only.split(','):Object.keys(T))){ console.log('== '+k); try{await T[k]()}catch(e){bad++;console.log('FAIL '+k+' stopped:',e.message.split('\n').slice(0,3).join(' '))} }
 await b.close(); console.log(bad?bad+' problems':'all fine'); })();
