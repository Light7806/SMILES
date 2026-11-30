import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {installSpeech} from '../server/speech.mjs';
async function withServer(options,run){const app=express();installSpeech(app,options);const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));try{await run(`http://127.0.0.1:${server.address().port}`);}finally{await new Promise(r=>server.close(r));}}
const audio=Buffer.alloc(100,1).toString('base64');
const post=(url,body)=>fetch(url+'/api/v1/speech/transcribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('speech without credentials is explicit',()=>withServer({apiKey:''},async url=>{assert.equal((await post(url,{})).status,503);}));
test('rejects invalid audio before calling provider',()=>withServer({apiKey:'test',fetchImpl:()=>{throw Error('must not call');}},async url=>{assert.equal((await post(url,{audio:'bad',mimeType:'text/plain'})).status,400);}));
test('Gemini audio returns transcript and uses server credential',()=>withServer({apiKey:'test-key',model:'test',fetchImpl:async(url,init)=>{assert.equal(init.headers['x-goog-api-key'],'test-key');return Response.json({candidates:[{content:{parts:[{text:'water as formula'}]}}]});}},async url=>{const response=await post(url,{audio,mimeType:'audio/webm'});assert.equal(response.status,200);assert.equal((await response.json()).transcript,'water as formula');const mp4=await post(url,{audio,mimeType:'audio/mp4;codecs=mp4a.40.2'});assert.equal(mp4.status,200);}));
test('provider failure does not leak details',()=>withServer({apiKey:'test',fetchImpl:async()=>new Response('secret detail',{status:500})},async url=>{const response=await post(url,{audio,mimeType:'audio/webm'});assert.equal(response.status,502);assert.ok(!(await response.text()).includes('secret'));}));
/* Sarvam speech tests disabled while Sarvam is commented out:
test('Sarvam keyterms stay within Sarvam 50-term and 64-char limits', () => {
  assert.ok(CHEMISTRY_KEYTERMS.length <= 50);
  for (const term of CHEMISTRY_KEYTERMS) {
    assert.ok(term.length <= 64);
  }
});
test('Sarvam speech sends language_code and chemistry keyterms and hides auth error details',async()=>{
  ...
});
*/
