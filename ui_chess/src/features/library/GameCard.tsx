import { ArrowUpRight, Bot, Gamepad2, Heart, Users } from "lucide-react";
interface GameCardProps {
  title: string;
  subtitle?: string;
  description: string;
  image: string;
  accent?: string;
  number?: string;
  secondaryLabel?: string;
  primaryLabel?: string;
  solo?: boolean;
  favorite: boolean;
  onFavorite: () => void;
  onClick: () => void;
}
export default function GameCard({ title, subtitle, description, image, favorite, onFavorite, onClick, primaryLabel,secondaryLabel,solo }: GameCardProps) {
  return <article className="arena-game-card">
    <button type="button" className="game-card-play" onClick={onClick} aria-label={`Chơi ${title}`}>
      <div className="game-card-art"><img src={image} alt="" width={640} height={400} loading="lazy" /><span className="game-card-launch"><ArrowUpRight size={22} aria-hidden="true" /></span></div>
      <div className="game-card-copy"><span className="game-card-subtitle">{subtitle?.split(' · ')[0]}</span><h3>{title}</h3><p>{description}</p><div className="game-card-meta"><span>{solo?<Gamepad2 size={14} aria-hidden="true" />:primaryLabel==='Online miễn phí'?<Users size={14} aria-hidden="true" />:<Bot size={14} aria-hidden="true" />} {primaryLabel??'Đấu bot'}</span><span><Users size={14} aria-hidden="true" /> {secondaryLabel??'Online'}</span><ArrowUpRight size={17} aria-hidden="true" /></div></div>
    </button>
    <button type="button" className={`game-card-favorite ${favorite ? 'is-favorite' : ''}`} aria-label={`${favorite ? 'Bỏ yêu thích' : 'Yêu thích'} ${title}`} aria-pressed={favorite} onClick={onFavorite}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" /></button>
  </article>;
}
