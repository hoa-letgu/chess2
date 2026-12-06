import {useEffect,useRef,type ReactNode} from 'react';
export default function BlockModal({children,label,onClose}:{children:ReactNode;label:string;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current,focus=document.activeElement;if(dialog&&!dialog.open)dialog.showModal();return()=>{dialog?.close();if(focus instanceof HTMLElement&&focus.isConnected)focus.focus();};},[]);
  return <dialog className="bc-overlay" ref={ref} aria-label={label} onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose();}}>{children}</dialog>;
}
