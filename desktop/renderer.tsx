import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {createSmilesEngine} from '../src/services/engineAdapter';
import { prepareSpeech } from './local-speech';
import { startDesktopSpeech } from './live-speech';
import { extractMarkedSpans } from '../src/services/spanEngine';
import './style.css';
const bridge=(window as any).smilesDesktop;
const engine=createSmilesEngine((async(path:any,init:any)=>{const r=await bridge.request(path,init?.body?JSON.parse(init.body):undefined);return new Response(JSON.stringify(r.data),{status:r.status});}) as typeof fetch);
function Widget(){
 const [state,setState]=useState('Ready');
 const [message,setMessage]=useState('Start dictation');
 const [dragging,setDragging]=useState(false);
 const output=useRef('');
 const setOutput=(text:string)=>{output.current=text;};
 const stopRecording=useRef<null|(()=>void)>(null),busy=useRef(false),connecting=useRef(false),cancelled=useRef(false),timer=useRef<any>(null),toggle=useRef(()=>{});
 const dragRef=useRef<{active:boolean;moved:boolean;startX:number;startY:number;pointerId:number}>({active:false,moved:false,startX:0,startY:0,pointerId:-1});
 const suppressClickRef=useRef(false);
 const statusTimer=useRef<number|undefined>(undefined);
 function showStatus(label:string,duration?:number){
  window.clearTimeout(statusTimer.current);
  bridge.status(label);
  if(duration)statusTimer.current=window.setTimeout(()=>bridge.status(''),duration);
 }
 useEffect(()=>bridge.onToggle(()=>toggle.current()),[]);
 useEffect(()=>{
  void prepareSpeech().catch(()=>{});
  void bridge.request('/api/health').catch(()=>{});
 },[]);
 async function start(){
  if(stopRecording.current){stopRecording.current();return;}
  if(busy.current){
   if(connecting.current){cancelled.current=true;setMessage('Cancelled.');}
   return;
  }
  busy.current=true;connecting.current=true;cancelled.current=false;
  showStatus('');setState('Connecting');setMessage('Starting microphone...');
  let stream:MediaStream|undefined;
  let speech:Awaited<ReturnType<typeof startDesktopSpeech>>|undefined;
  try{
   const [,micStream]=await Promise.all([
    bridge.captureTarget(),
    navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}}),
   ]);
   stream=micStream;
   if(cancelled.current){
    stream.getTracks().forEach(t=>t.stop());
    busy.current=false;connecting.current=false;setState('Ready');
    return;
   }
   speech=await startDesktopSpeech(stream);
   if(cancelled.current){
    speech.dispose();
    stream.getTracks().forEach(t=>t.stop());
    busy.current=false;connecting.current=false;setState('Ready');
    return;
   }
   connecting.current=false;
   const activeSpeech=speech;
   const releaseStream=()=>stream?.getTracks().forEach(t=>t.stop());
   const stop=async()=>{
    stopRecording.current=null;
    clearTimeout(timer.current);
    setState('Processing');
    showStatus('Transcribing');
    try{
     const text=(await activeSpeech.finish(releaseStream)).trim();
     if(!text){showStatus('Didn’t catch it',2000);setMessage('No speech captured.');return;}
     setOutput(text);
     if(extractMarkedSpans(text).length){
      showStatus('Formatting');
      const result=await engine.interpretText(text,bridge.confirmCorrection);
      setOutput(result.outputText);
      if(result.clarifications.length){setMessage(result.statusNote+' Review and copy when ready.');showStatus('');return;}
     }
     const placement=await bridge.insert(output.current);
     if(placement.inserted){
      setMessage('Text inserted.');
      showStatus('');
     }else{
      await bridge.copy(output.current).catch(()=>{});
      setMessage((placement.message?placement.message+' ':'')+'Copied to clipboard.');
      showStatus('Copied',2000);
     }
    }catch(e:any){
     releaseStream();
     activeSpeech.dispose();
     showStatus('Try again',2000);
     setMessage(e.message);
    }finally{busy.current=false;setState('Ready');}
   };
   stopRecording.current=stop;
   setState('Listening');showStatus('Listening',2000);setMessage('Listening locally.');
   timer.current=setTimeout(stop,25000);
  }catch(e:any){
   speech?.dispose();
   stream?.getTracks().forEach(t=>t.stop());
   connecting.current=false;busy.current=false;setState('Ready');
   showStatus('Try again',2000);setMessage(e.message);
  }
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
