import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { ArenaGame } from './game-types';
import { RULEBOOK, RULESET_VERSION } from './rulebook';
import type { RuleEntry } from './rulebook';
import './player-services.css';

export default function GameRules({ game, version, snapshot }: { game?: ArenaGame; version?: string; snapshot?: { version: string; entry: RuleEntry } }) {
  const [open,setOpen]=useState(false), [selected,setSelected]=useState<ArenaGame>(game??'chess');
  const rule=snapshot?.entry?.id===selected?snapshot.entry:RULEBOOK.find(item=>item.id===selected)!;
  const shownVersion=snapshot?.entry?.id===selected?snapshot.version:RULESET_VERSION;
  return <><button type="button" className="game-rules-trigger" onClick={()=>{setSelected(game??'chess');setOpen(true);}}><BookOpen size={16} aria-hidden="true"/> Luật chơi</button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="player-dialog"><DialogTitle>Luật chơi · {rule.title}</DialogTitle><DialogDescription>Bộ luật cộng đồng {shownVersion}. Các ván hiện tại là giao hữu, chưa xếp hạng thi đấu.</DialogDescription>{version&&!snapshot&&version!==RULESET_VERSION&&<p role="status">Bàn cũ không có bộ luật mới. Nội dung dưới đây mô tả bản hiện hành; không tự thay luật giữa ván.</p>}<label>Chọn trò chơi<select value={selected} onChange={e=>setSelected(e.target.value as ArenaGame)}>{RULEBOOK.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><h3>{rule.variant}</h3><ul>{rule.play.map(text=><li key={text}>{text}</li>)}</ul><h3>Thắng và hòa</h3><p>{rule.finish}</p><h3>Chơi online</h3><p>{rule.online}</p><h3>Luyện tập offline</h3><p>{rule.offline}</p><h3>Giới hạn cần biết</h3><ul className="rule-limitations">{rule.limits.map(text=><li key={text}>{text}</li>)}</ul><p className="player-note">Bàn xu giữ cược ở máy chủ; hòa hoàn cược. Quy tắc thời gian và mất kết nối hiển thị theo từng bàn. Bot không dùng xu.</p></DialogContent></Dialog></>;
}
