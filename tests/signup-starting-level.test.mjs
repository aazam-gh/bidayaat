import test from 'node:test';
import assert from 'node:assert/strict';
import {renderLevelPicker} from '../public/level-picker.js';
import {persistStartingLevel,restoreStartingLevel} from '../public/starting-level.js';
import {readRoute,routeURL,requiresAccount} from '../public/bidayaat-navigation.js';

test('verified signup uses the same ten-level slider without institution fields or bypass actions',()=>{
 for(let level=1;level<=10;level++){
  const html=renderLevelPicker({level,signed:true,setup:true});
  assert.match(html,/3 of 3 · Your starting point/);
  assert.equal((html.match(/type="range"/g)||[]).length,1);
  assert.match(html,new RegExp('Open Level '+level));
  assert.doesNotMatch(html,/<select|institution|Back to learning path/);
 }
 const busy=renderLevelPicker({setup:true,signed:true,busy:true});
 assert.match(busy,/disabled aria-busy="true"/);
 assert.match(busy,/Saving…/);
 assert.match(busy,/data-setup-error role="alert"/);
 assert.equal(readRoute(routeURL('https://bidayaat.qa/?classroom=BD123456',{view:'finish-signup'})).view,'finish-signup');
 assert.equal(requiresAccount('finish-signup'),true);
});

test('starting level setup uses only auth preference metadata and survives a fresh session',async()=>{
 const calls=[];
 const auth={updateUser:async input=>{calls.push(input);return {data:{user:{id:'new-user',user_metadata:input.data}}};}};
 const user=await persistStartingLevel(auth,7,{setup:true});
 assert.deepEqual(calls,[{data:{bidayaat_starting_level:7,bidayaat_setup_pending:false}}]);
 assert.deepEqual(restoreStartingLevel({metadata:user.user_metadata}),{familiarity:7,level:'advanced'});
 assert.deepEqual(restoreStartingLevel({saved:{familiarity:2,level:'beginner'},intent:'7'}),{familiarity:7,level:'advanced'});
 assert.equal(restoreStartingLevel({remote:{familiarity:1},metadata:user.user_metadata}).familiarity,7);
 await persistStartingLevel(auth,4);
 assert.deepEqual(calls[1],{data:{bidayaat_starting_level:4}});
});

test('failed account updates do not falsely confirm setup',async()=>{
 await assert.rejects(persistStartingLevel({updateUser:async()=>({error:new Error('offline')})},5,{setup:true}),/offline/);
 await assert.rejects(persistStartingLevel({updateUser:async()=>({data:{}})},5,{setup:true}),/could not be confirmed/);
});
