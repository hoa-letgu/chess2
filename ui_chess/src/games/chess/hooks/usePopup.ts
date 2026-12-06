import { useState } from "react";
import type { PopupState } from '@/games/common/ui-types';

export function usePopup() {
  const [popup, setPopup] = useState<PopupState>({
    type: null,
    message: "",
    onAccept: null,
    onReject: null,
  });

  const showInfo = (msg: string, onAccept?:()=>void) => {
    setPopup({ type: "info", message: msg, onAccept: () => {setPopup({ type: null });onAccept?.();} });
  };

  return { popup, setPopup, showInfo };
}
