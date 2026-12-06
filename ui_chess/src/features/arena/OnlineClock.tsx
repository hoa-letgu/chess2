import { useEffect, useState } from 'react';
export type MatchClock = { control:string;label:string;ms:number;increment:number;perTurn?:boolean;remaining:[number,number];activeSince:number|null };
export default function OnlineClock({ clock, status, turn, serverNow, players }: { clock?:MatchClock;status:string;turn:number;serverNow?:number;players:{username:string}[] }) {
  const [at,setAt]=useState(Date.now);
  useEffect(()=>{const offset=Date.now()-(serverNow??Date.now());const timer=setInterval(()=>setAt(Date.now()-offset),250);return()=>clearInterval(timer);},[serverNow]);
  if(!clock||clock.control==='none')return <p className="coin-small">Thời gian: không giới hạn{!clock?' · Bàn cũ':''}</p>;
  const remaining=clock.remaining.map((ms,index)=>Math.max(0,ms-(status==='playing'&&turn===index&&clock.activeSince!==null?Math.max(0,at-clock.activeSince):0)));
  const format=(ms:number)=>{const seconds=Math.ceil(ms/1000);return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;};
  return <><div className="online-clocks" aria-label={clock.label}>{remaining.map((ms,index)=><div key={index} className={`online-clock ${status==='playing'&&turn===index?'active':''} ${ms<30000?'low':''}`}><small>{players[index]?.username??`Người chơi ${index+1}`}{status==='playing'&&turn===index?' · Đang đi':''}</small><time role="timer" aria-label={`Thời gian ${players[index]?.username??index+1}`}>{format(ms)}</time></div>)}</div><p className="coin-small">{clock.label} · Máy chủ quyết định hết giờ. Đồng hồ vẫn chạy khi mất kết nối; thời gian máy chủ ngừng hoạt động không tính. Cộng giây/đặt lại giới hạn chỉ khi chuyển sang đối phương, không tính mỗi bước của chuỗi bắt.</p></>;
}
