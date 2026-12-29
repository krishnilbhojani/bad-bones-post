import test from "node:test";import assert from "node:assert/strict";import {run} from "./post.mjs";
const T=Date.parse("2026-12-30T01:00:00Z"),H=3600e3;
function world({t=T-7*H,status="FINISHED",user="badbonesshow",lose=0}={}){
  const w={t,status,posts:[],lines:[]};
  w.go=()=>run({token:"tok-SECRET",queue:[{id:"ep04",container:"C1",at:"2026-12-30T01:00:00.000Z"}],now:()=>w.t,wait:async ms=>{w.t+=ms},say:s=>w.lines.push(s),
    ask:async(url,o)=>{const p=new URL(url).pathname,J=(b,s=200)=>new Response(JSON.stringify(b),{status:s});
      if(p.endsWith("/me"))return J({instagram_business_account:{id:"IG",username:user}});
      if(p.endsWith("/C1"))return J({status_code:w.status});
      if(p.endsWith("/IG/media_publish")){assert.equal(o.body.get("creation_id"),"C1");assert.equal(w.status,"FINISHED");w.status="PUBLISHED";w.posts.push(w.t);if(lose-->0)throw new TypeError("lost");return J({id:"m"})}
      return J({error:{message:"? tok-SECRET"}},400)}});
  return w}
test("two jobs in a row post once, on the second",async()=>{const w=world();await w.go();assert.equal(w.posts.length,0);await w.go();await w.go();assert.deepEqual(w.posts,[T])});
test("late start posts at once",async()=>{const w=world({t:T+2*H});await w.go();assert.deepEqual(w.posts,[T+2*H])});
test("a lost answer does not post twice",async()=>{const w=world({t:T,lose:1});await w.go();assert.equal(w.posts.length,1)});
test("wrong account, or an expired film, fails and posts nothing",async()=>{let w=world({user:"other"});await assert.rejects(w.go());assert.equal(w.posts.length,0);w=world({status:"EXPIRED"});await assert.rejects(w.go());assert.equal(w.posts.length,0);assert.ok(!w.lines.join().includes("SECRET"))});
test("old entries are ignored",async()=>{const w=world({t:T+25*H,status:"EXPIRED"});await w.go();assert.equal(w.posts.length,0)});
