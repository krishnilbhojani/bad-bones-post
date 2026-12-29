// Publishes the reels Instagram is already holding for @badbonesshow, each at its time (queue.json).
// A reel can never go out twice: Instagram publishes a held film once and then says PUBLISHED.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const GRAPH="https://graph.facebook.com/v27.0",ACCOUNT="badbonesshow",HOUR=3600e3;
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));

export async function run({token,queue,budget=5.6*HOUR,now=Date.now,wait=sleep,ask=fetch,say=console.log}){
  const start=now();
  const call=async(method,path,params={})=>{
    const q=new URLSearchParams({...params,access_token:token});
    const r=await ask(method==="GET"?`${GRAPH}/${path}?${q}`:`${GRAPH}/${path}`,{method,...(method==="GET"?{}:{body:q}),redirect:"manual",signal:AbortSignal.timeout(60e3)});
    const b=await r.json().catch(()=>({}));
    if(!r.ok||b.error)throw new Error(String(b.error?.message||`answer ${r.status}`).replaceAll(token,"[hidden]"));
    return b;
  };
  const again=async(work,tries=8)=>{for(let i=1;;i++)try{return await work()}catch(e){if(i>=tries)throw e;say(`Trying again: ${e.message}`);await wait(15e3)}};
  if(!token)throw new Error("The posting key is missing.");
  const ig=(await again(()=>call("GET","me",{fields:"instagram_business_account{id,username}"}))).instagram_business_account;
  if(ig?.username!==ACCOUNT)throw new Error(`This key is not for @${ACCOUNT}. Nothing was posted.`);
  say(`The key works for @${ACCOUNT}.`);
  const status=c=>again(async()=>(await call("GET",c,{fields:"status_code"})).status_code);
  let failed=false;
  // Held films last 24 hours, so anything older is history.
  for(const x of queue.filter(x=>Date.parse(x.at)>start-24*HOUR).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))){
    const at=Date.parse(x.at);
    try{
      let s=await status(x.container);say(`${x.id}: ${s}, due ${x.at}.`);
      if(s==="PUBLISHED")continue;
      if(s!=="FINISHED")throw new Error(`Instagram says ${s}`);
      const left=start+budget-now();
      if(at-now()>left){say("Too early. The next job goes on waiting.");await wait(Math.max(0,left));break}
      if(at>now()){say("Waiting for the time.");await wait(at-now())}
      await again(async()=>{
        if(await status(x.container)==="PUBLISHED")return;
        await call("POST",`${ig.id}/media_publish`,{creation_id:x.container});
      });
      say(`${x.id}: posted at ${new Date(now()).toISOString()}.`);
    }catch(e){failed=true;say(`${x.id}: NOT POSTED. ${e.message}`)}
  }
  if(failed)throw new Error("Something was not posted. See above.");
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)
  run({token:process.env.IG_PAGE_TOKEN,queue:JSON.parse(readFileSync(new URL("queue.json",import.meta.url),"utf8")),budget:process.argv[2]==="check"?0:undefined}).catch(e=>{console.error(e.message);process.exit(1)});
