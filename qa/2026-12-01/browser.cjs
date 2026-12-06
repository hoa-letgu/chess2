const {createRequire}=require('node:module');
const fs=require('node:fs');
const pw=require('C:/Users/hoale/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright');
const root=__dirname,base='http://127.0.0.1:3317';
const results=[],errors=[],failures=[];
const games=[['chess','Cờ vua'],['xiangqi','Cờ tướng'],['go','Cờ vây'],['gomoku','Cờ caro'],['ludo','Cờ cá ngựa'],['oanquan','Ô ăn quan'],['cochem','Cờ chém'],['coup','Cờ úp'],['tycoon','Cờ tỷ phú'],['shogi','Shogi'],['checkers','Cờ Đam'],['othello','Othello'],['cothe','Cờ thế']];
let browser;
async function check(name,fn){try{const detail=await fn();results.push({name,status:'pass',detail});console.log('PASS',name);}catch(e){results.push({name,status:'fail',error:e.message});console.log('FAIL',name,e.message.slice(0,160));}}
async function entry(p,title,online=false){await p.goto(base);await p.getByRole('button',{name:new RegExp(title,'i')}).first().click();await p.getByRole('button',{name:online?/Đấu online/:/Luyện tập cùng bot|Phá thế|Chơi offline/}).last().click();}
async function login(context,name){const r=await context.request.post(base+'/api/arena/auth/login',{headers:{'X-Arena-Request':'1',Origin:base},data:{username:name,password:'Qa_Local_12345'}});if(r.status()!==200)throw Error(await r.text());}
(async()=>{
browser=await pw.chromium.connectOverCDP('http://127.0.0.1:9223');
const ctx=await browser.newContext({viewport:{width:1366,height:900}}),page=await ctx.newPage();page.setDefaultTimeout(7000);page.setDefaultNavigationTimeout(15000);
page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ABORTED'))failures.push({url:r.url(),error:r.failure()?.errorText});});
await check('catalog-13',async()=>{await page.goto(base);await page.getByRole('button',{name:/Cờ tỷ phú/i}).first().waitFor();return (await page.locator('body').innerText()).includes('13 trò chơi');});
for(const [id,title]of games)await check('offline-'+id,async()=>{await entry(page,title);await page.waitForTimeout(1200);const board=page.locator('[data-arena-board-surface]');await board.first().waitFor({timeout:12000});const text=await page.locator('body').innerText();if(/Unexpected|Something went wrong/.test(text))throw Error(text);const broken=await page.locator('img').evaluateAll(es=>es.filter(e=>e.complete&&e.naturalWidth===0).map(e=>e.src));await page.screenshot({path:root+'/offline-'+id+'.png'});await page.setViewportSize({width:393,height:852});await page.waitForTimeout(100);const size=await page.evaluate(()=>({view:innerWidth,scroll:document.documentElement.scrollWidth}));await page.screenshot({path:root+'/mobile-'+id+'.png'});await page.setViewportSize({width:1366,height:900});return {boardCount:await board.count(),broken,size};});
await check('admin-denied-player',async()=>{await login(ctx,'qa_player_a');await page.goto(base+'/#admin');await page.reload();await page.getByText(/chưa được cấp quyền/i).first().waitFor();return 'Normal player denied';});
await login(ctx,'qa_admin');
await check('admin-dashboard',async()=>{await page.goto(base+'/#admin');await page.reload();await page.getByRole('button',{name:/Người chơi/}).first().waitFor();await page.screenshot({path:root+'/admin-desktop.png'});return (await page.locator('body').innerText()).slice(0,1800);});
fs.writeFileSync(root+'/admin-buttons.json',JSON.stringify(await page.locator('button').allTextContents(),null,2));
await page.setViewportSize({width:393,height:852});await page.screenshot({path:root+'/admin-mobile.png'});results.push({name:'admin-mobile',status:'pass',detail:await page.evaluate(()=>({view:innerWidth,scroll:document.documentElement.scrollWidth}))});
await ctx.close();
fs.writeFileSync(root+'/browser-results.json',JSON.stringify({ui:'prebuilt 2026-11-20',results,errors,failures},null,2));
await browser.close();
})().catch(e=>{fs.writeFileSync(root+'/browser-results.json',JSON.stringify({results,errors,failures,fatal:e.stack},null,2));console.error(e);process.exitCode=1;});
