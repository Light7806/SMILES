import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {createSmilesEngine} from '../src/services/engineAdapter';
import './style.css';
const bridge=(window as any).smilesDesktop;
const engine=createSmilesEngine((async(path:any,init:any)=>{const r=await bridge.request(path,init?.body?JSON.parse(init.body):undefined);return new Response(JSON.stringify(r.data),{status:r.status});}) as typeof fetch);
function Widget(){
 const [state,setState]=useState('Ready');
 const [message,setMessage]=useState('Start dictation');
 const [dragging,setDragging]=useState(false);
 const output=useRef('');
 const setOutput=(text:string)=>{output.current=text;};
 const recorder=useRef<MediaRecorder|null>(null),busy=useRef(false),timer=useRef<any>(null),toggle=useRef(()=>{});
 const dragRef=useRef<{active:boolean;moved:boolean;startX:number;startY:number;pointerId:number}>({active:false,moved:false,startX:0,startY:0,pointerId:-1});
 const suppressClickRef=useRef(false);
 const statusTimer=useRef<number|undefined>(undefined);
 function showStatus(label:string,duration?:number){
  window.clearTimeout(statusTimer.current);
  bridge.status(label);
  if(duration)statusTimer.current=window.setTimeout(()=>bridge.status(''),duration);
 }
 useEffect(()=>bridge.onToggle(()=>toggle.current()),[]);
 async function start(){
  if(recorder.current?.state==='recording'){recorder.current.stop();return;}
  if(busy.current)return;
  busy.current=true;showStatus('');setState('Connecting');setMessage('Checking speech service...');
  let stream:MediaStream|undefined;
  try{
   await bridge.captureTarget();
   const health=await bridge.request('/api/health');
   if(!health.data.speechConfigured)throw Error('Speech service unavailable. Check your backend connection.');
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   const r=new MediaRecorder(stream,{mimeType:'audio/webm'});recorder.current=r;const chunks:Blob[]=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onerror=()=>{r.onstop=null;stream?.getTracks().forEach(t=>t.stop());clearTimeout(timer.current);busy.current=false;showStatus('Try again',2000);setState('Ready');setMessage('Recording failed. Please retry.');};
   r.onstop=async()=>{
    clearTimeout(timer.current);stream?.getTracks().forEach(t=>t.stop());setState('Processing');
    try{
     const bytes=new Uint8Array(await new Blob(chunks,{type:'audio/webm'}).arrayBuffer());
     if(!bytes.length){showStatus('Didn’t catch it',2000);setMessage('No speech captured.');return;}
     showStatus('Transcribing');
     const base64Chunks:string[]=[];
     for(let i=0;i<bytes.length;i+=8192)base64Chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
     const reply=await bridge.request('/api/v1/speech/transcribe',{audio:btoa(base64Chunks.join('')),mimeType:'audio/webm'});
     if(reply.status===422 || (reply.status===200 && !reply.data.transcript?.trim())){showStatus('Didn’t catch it',2000);setMessage('No speech captured.');return;}
     if(reply.status!==200)throw Error(reply.data.error||'Transcription failed');
     showStatus('Formatting');
     setOutput(reply.data.transcript);
     const result=await engine.interpretText(reply.data.transcript, bridge.confirmCorrection);
     setOutput(result.outputText);
     if(result.clarifications.length){setMessage(result.statusNote+' Review and copy when ready.');}
     else {const placement=await bridge.insert(result.outputText);setMessage(placement.inserted?result.statusNote:placement.message);}
     showStatus('');
    }catch(e:any){showStatus('Try again',2000);setMessage(e.message);}finally{busy.current=false;setState('Ready');}
   };
   r.start();setState('Listening');showStatus('Listening',2000);setMessage('Say "as formula" for chemistry. Stops after 25 seconds.');timer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},25000);
  }catch(e:any){stream?.getTracks().forEach(t=>t.stop());busy.current=false;showStatus('Try again',2000);setState('Ready');setMessage(e.message);}
 }
 toggle.current=start;
 const listening = state === 'Listening';

 function onPointerDown(event: React.PointerEvent<HTMLElement>) {
  if (event.button !== 0) return;
  event.currentTarget.setPointerCapture(event.pointerId);
  dragRef.current = {active: true, moved: false, startX: event.screenX, startY: event.screenY, pointerId: event.pointerId};
  suppressClickRef.current = false;
  bridge.dragStart();
 }
 function onPointerMove(event: React.PointerEvent<HTMLElement>) {
  const drag = dragRef.current;
  if (!drag.active || drag.pointerId !== event.pointerId) return;
  if (!drag.moved && Math.hypot(event.screenX - drag.startX, event.screenY - drag.startY) > 4) {
   drag.moved = true;
   setDragging(true);
  }
  if (drag.moved) bridge.dragMove();
 }
 function onPointerUp(event: React.PointerEvent<HTMLElement>) {
  const drag = dragRef.current;
  if (!drag.active || drag.pointerId !== event.pointerId) return;
  drag.active = false;
  setDragging(false);
  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
   event.currentTarget.releasePointerCapture(event.pointerId);
  }
  if (drag.moved) {
   suppressClickRef.current = true;
   bridge.dragEnd();
   window.setTimeout(() => { suppressClickRef.current = false; }, 120);
  } else if (event.target === event.currentTarget) {
   void start();
  }
 }
 function onPointerCancel(event: React.PointerEvent<HTMLElement>) {
  const drag = dragRef.current;
  if (!drag.active || drag.pointerId !== event.pointerId) return;
  drag.active = false;
  setDragging(false);
  if (drag.moved) bridge.dragEnd();
 }
 function onButtonClick() {
  if (suppressClickRef.current) {
   suppressClickRef.current = false;
   return;
  }
  void start();
 }

 return <main
   className={dragging?'dragging':undefined}
   onPointerDown={onPointerDown}
   onPointerMove={onPointerMove}
   onPointerUp={onPointerUp}
   onPointerCancel={onPointerCancel}
   onContextMenu={event=>{event.preventDefault();bridge.menu(output.current,message);}}
 >
   <button className={listening?'record listening':'record'} onClick={onButtonClick}
     aria-label={listening?'Stop dictation':'Start dictation'} aria-pressed={listening}
     aria-disabled={state==='Connecting'||state==='Processing'} />
 </main>;
}
createRoot(document.getElementById('root')!).render(<Widget/>);
