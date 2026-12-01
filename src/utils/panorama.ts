import { useCallback } from 'react';
import { alignFrames, grayscale, type GrayFrame } from './scanAnalysis';
interface StitchOptions { quality?: number; onProgress?: (pct:number)=>void; signal?:AbortSignal; overlap?:number }
export async function loadScanImage(src:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('One of the photos could not be read. Please remove it and try again.'));img.src=src;});
}
export function sampleImage(image:CanvasImageSource):GrayFrame {
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=54;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Image processing is not supported on this device.');
  ctx.drawImage(image,0,0,96,54);return grayscale(ctx.getImageData(0,0,96,54).data,96,54);
}
/** Registered horizontal panorama, NOT a fabricated 2:1 spherical photograph. */
export async function stitchPanorama(urls:string[],{quality=.88,onProgress,signal}:StitchOptions={}) {
  if(urls.length<2||urls.length>24)throw new Error('Use 2–24 overlapping photos in capture order.');
  const check=()=>signal?.throwIfAborted();
  const images:HTMLImageElement[]=[],samples:GrayFrame[]=[];
  for(let i=0;i<urls.length;i++){check();const image=await loadScanImage(urls[i]);images.push(image);samples.push(sampleImage(image));onProgress?.(Math.round(20*(i+1)/urls.length));}
  const aspect=images[0].width/images[0].height;
  if(images.some(i=>Math.abs(i.width/i.height-aspect)>.08))throw new Error('Keep the same phone orientation for every photo.');
  const w=Math.min(1280,images[0].width),h=Math.round(w/aspect),positions=[{x:0,y:0}];let direction=0;
  for(let i=1;i<images.length;i++){
    check();const match=alignFrames(samples[i-1],samples[i],direction);
    if(match.score<.72||Math.abs(match.x)<7||Math.abs(match.x)>64||Math.abs(match.y)>2)throw new Error(`Views ${i} and ${i+1} do not line up. Rescan slowly with more overlap and keep the phone level.`);
    direction ||= Math.sign(match.x);
    positions.push({x:positions[i-1].x+match.x*w/96,y:positions[i-1].y-match.y*h/54});
    onProgress?.(20+Math.round(35*i/(images.length-1)));await new Promise(r=>setTimeout(r,0));
  }
  const minX=Math.min(...positions.map(p=>p.x)),maxX=Math.max(...positions.map(p=>p.x))+w;
  const top=Math.max(...positions.map(p=>p.y)),bottom=Math.min(...positions.map(p=>p.y+h));
  if(bottom-top<h*.7)throw new Error('Too much vertical movement. Rescan at a consistent height.');
  const scale=Math.min(1,8192/(maxX-minX));
  const canvas=document.createElement('canvas');canvas.width=Math.round((maxX-minX)*scale);canvas.height=Math.round((bottom-top)*scale);
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image processing unavailable');ctx.fillStyle='#111';ctx.fillRect(0,0,canvas.width,canvas.height);
  const ordered=positions.map((p,i)=>({...p,i})).sort((a,b)=>a.x-b.x);
  for(let n=0;n<ordered.length;n++){
    check();const p=ordered[n],tile=document.createElement('canvas');tile.width=w;tile.height=h;const tc=tile.getContext('2d')!;
    tc.drawImage(images[p.i],0,0,w,h);
    if(n){const overlap=Math.max(1,ordered[n-1].x+w-p.x);const g=tc.createLinearGradient(0,0,overlap,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');tc.globalCompositeOperation='destination-in';tc.fillStyle=g;tc.fillRect(0,0,w,h);}
    ctx.drawImage(tile,(p.x-minX)*scale,(p.y-top)*scale,w*scale,h*scale);tile.width=tile.height=1;
    onProgress?.(55+Math.round(35*(n+1)/ordered.length));await new Promise(r=>setTimeout(r,0));
  }
  let blob:Blob|null=null;
  for(const q of [quality,.76,.64]){check();blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',q));if(blob&&blob.size<=4*1024*1024)break;}
  if(!blob||blob.size>4*1024*1024)throw new Error('This panorama is too large. Try a shorter sweep.');
  check();onProgress?.(100);return {blob,dataUrl:canvas.toDataURL('image/jpeg',.76),width:canvas.width,height:canvas.height};
}
export function usePanoramaStitcher(){return {stitch:useCallback(stitchPanorama,[])};}
