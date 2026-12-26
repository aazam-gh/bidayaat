import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {NextRequest} from 'next/server.js';
import {GET,POST} from '../app/api/classrooms/route.js';

test('verified ordinary accounts can create both activity types; ownership and guest restrictions hold',async t=>{
 const directory=await mkdtemp(join(tmpdir(),'bidayaat-account-route-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.match(String(url),/\/auth\/v1\/user$/); // No institution-role dependency.
  const token=options.headers.Authorization.slice(7);
  if(token==='invalid')return new Response(null,{status:401});
  return Response.json({id:token,email:token+'@example.test',email_confirmed_at:token==='unconfirmed'?null:'2026-12-26',is_anonymous:token==='anonymous',user_metadata:{display_name:token},app_metadata:{}});
 });
 const oldFile=process.env.BIDAYAAT_CLASSROOM_FILE,oldDir=process.env.BIDAYAAT_PROFILE_DIRECTORY;
 process.env.BIDAYAAT_CLASSROOM_FILE=join(directory,'rooms.json');
 process.env.BIDAYAAT_PROFILE_DIRECTORY=directory;
 t.after(()=>{
  if(oldFile===undefined)delete process.env.BIDAYAAT_CLASSROOM_FILE;else process.env.BIDAYAAT_CLASSROOM_FILE=oldFile;
  if(oldDir===undefined)delete process.env.BIDAYAAT_PROFILE_DIRECTORY;else process.env.BIDAYAAT_PROFILE_DIRECTORY=oldDir;
 });
 async function request(token,command,query=''){
  const headers={'Content-Type':'application/json',origin:'http://localhost:4201',host:'localhost:4201'};
  if(token)headers.Authorization='Bearer '+token;
  const req=new NextRequest('http://localhost:4201/api/classrooms/'+query,{headers,method:command?'POST':'GET',...(command?{body:JSON.stringify(command)}:{})});
  const response=await (command?POST:GET)(req);
  return {status:response.status,...await response.json()};
 }
 for(const token of ['ordinary-a','ordinary-b']){
  assert.equal((await request(token)).canTeach,true);
  for(const mode of ['quiz','market']){
   const created=await request(token,{action:'create',name:token+' '+mode,mode});
   assert.equal(created.status,200);
   assert.equal(created.room.role,'teacher');
   assert.equal(created.room.challengeMode,mode);
   const other=token==='ordinary-a'?'ordinary-b':'ordinary-a';
   assert.equal((await request(other,{action:'rename-room',roomId:created.room.id,name:'Hijack'})).status,403);
   const joined=await request(other,{action:'join',code:created.room.code});
   assert.equal(joined.status,200);
   assert.equal(joined.room.role,'student');
   assert.notEqual((await request(other,{action:'rename-room',roomId:created.room.id,name:'Hijack'})).status,200);
  }
 }
 for(const token of [null,'invalid','unconfirmed','anonymous']){
  assert.notEqual((await request(token,{action:'create',name:'Forbidden'})).status,200);
 }
 assert.notEqual((await request('ordinary-a',{action:'create',name:'Preview forbidden'},'?preview=student')).status,200);
});
