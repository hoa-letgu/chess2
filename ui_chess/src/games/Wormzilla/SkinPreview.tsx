import {useEffect,useRef} from 'react';
import {drawWormSkin} from './skin-renderer';
export default function SkinPreview({skin}:{skin:number}){
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;let frame=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw=(time:number)=>{ctx.clearRect(0,0,400,300);ctx.save();ctx.scale(1.9,1.9);const body=Array.from({length:68},(_,i)=>({x:165-i*1.8,y:74+Math.sin(i*.105+(reduced?0:time*.00045))*23}));drawWormSkin(ctx,body,-.35,skin);ctx.restore();frame=requestAnimationFrame(draw);};frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame);
  },[skin]);
  return <canvas ref={canvas} width={400} height={300} className="wz-skin-preview" aria-label="Xem trước skin đang chọn"/>;
}
