import './lobby.css';
import {categories,type LobbyGame} from '@/features/library/catalog';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Bot, ChevronRight, Crown, Gamepad2, Heart, LayoutGrid, Search, ShieldCheck, Swords, Users, Wallet, Wifi, X } from 'lucide-react';
import type { LibraryGame } from '@/features/arena/game-types';
import GameCard from './GameCard';
import GameRules from '@/features/arena/GameRules';
import Promotions from '@/features/arena/Promotions';


const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const readFilters = () => {
  const params = new URLSearchParams(window.location.search);
  return { query: params.get('q') ?? '', category: categories.some(item => item.id === params.get('category')) ? params.get('category')! : 'all', favoritesOnly: params.get('view') === 'favorites' };
};

export default function GameLobby({ games, loading, error, onChoose, onPractice, onOnline }: {
  games: LobbyGame[]; loading: boolean; error: string;
  onChoose: (game: LibraryGame) => void; onPractice: (game: LibraryGame) => void; onOnline: (game: LibraryGame) => void;
}) {
  const [filters, setFilters] = useState(readFilters);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem('arena-favorites') ?? '[]'); return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []; } catch { return []; }
  });
  useEffect(() => { const sync = () => setFilters(readFilters()); window.addEventListener('popstate', sync); return () => window.removeEventListener('popstate', sync); }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries({ q: filters.query, category: filters.category === 'all' ? '' : filters.category, view: filters.favoritesOnly ? 'favorites' : '' })) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
  }, [filters]);
  const toggleFavorite = (id: string) => {
    setFavorites(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  };
  useEffect(() => { try { localStorage.setItem('arena-favorites', JSON.stringify(favorites)); } catch { /* Use session state if storage is restricted. */ } }, [favorites]);
  const reset = () => setFilters({ query: '', category: 'all', favoritesOnly: false });
  const activeCategory = categories.find(item => item.id === filters.category)!;
  const filtered = games.filter(game => (filters.category === 'all' || activeCategory.games.includes(game.id)) && (!filters.favoritesOnly || favorites.includes(game.id)) && normalize(`${game.title} ${game.subtitle}`).includes(normalize(filters.query.trim())));
  const featured = games.find(game => game.id === 'chess') ?? games[0];
  const jumpToLibrary = (favoritesOnly: boolean) => { setFilters({ query: '', category: 'all', favoritesOnly }); document.getElementById('games')?.scrollIntoView({ block: 'start' }); };

  return <>
    <a className="lobby-skip" href="#main-content">Đi đến nội dung chính</a>
    <aside className="arena-rail" aria-label="Điều hướng sảnh game">
      <a href="#top" className="arena-wordmark" aria-label="Board Arena — Trang chủ" translate="no"><span className="arena-mark"><Crown size={23} aria-hidden="true" /></span><span>BOARD<span>ARENA</span></span></a>
      <span className="rail-caption">KHÔNG GIAN CỦA BẠN</span>
      <nav className="rail-navigation">
        <button aria-label="Thư viện game" className={`rail-link ${!filters.favoritesOnly ? 'active' : ''}`} onClick={() => jumpToLibrary(false)}><LayoutGrid size={19} aria-hidden="true" /><span>Thư viện game</span><ChevronRight size={14} aria-hidden="true" /></button>
        <button className="rail-link" aria-label="Sảnh online" disabled={!featured} onClick={() => featured && onOnline(featured.id)}><Swords size={19} aria-hidden="true" /><span>Sảnh online</span><span className="nav-dot" /></button>
        <button className="rail-link" aria-label="Luyện cùng bot" disabled={!featured} onClick={() => featured && onPractice(featured.id)}><Bot size={19} aria-hidden="true" /><span>Luyện cùng bot</span></button>
        <button aria-label="Yêu thích" className={`rail-link ${filters.favoritesOnly ? 'active' : ''}`} onClick={() => jumpToLibrary(true)}><Heart size={19} aria-hidden="true" /><span>Yêu thích</span><span className="nav-count">{games.filter(game => favorites.includes(game.id)).length}</span></button>
      </nav>
      <div className="rail-collection"><span className="rail-caption">MỘT CHÚT THỬ THÁCH</span><div className="rail-chess-icon" aria-hidden="true">♞</div><h2>Mỗi ván cờ,<br />một cách nghĩ mới.</h2><p>Chọn một trò chơi và tìm nước đi của riêng bạn.</p><a href="#games">Chọn bàn cờ <ArrowUpRight size={16} aria-hidden="true" /></a></div>
      <div className="rail-bottom"><a href="#admin" aria-label="Quản trị"><ShieldCheck size={17} aria-hidden="true" /><span>Quản trị</span><ArrowUpRight size={14} aria-hidden="true" /></a><span>BOARD ARENA CLUB</span></div>
    </aside>
    <div className="arena-body" id="top">
      <header className="arena-header"><div className="header-breadcrumb"><Gamepad2 size={18} aria-hidden="true" /><span>Sảnh game</span><span className="header-slash">/</span><span>Chơi theo cách của bạn</span></div><a href="#games" className="header-library" aria-label="Tìm trò chơi"><Search size={20} aria-hidden="true" /></a><button className="lobby-wallet" onClick={() => onOnline(featured?.id ?? 'chess')}><Wallet size={17} aria-hidden="true" /><span>Tài khoản & ví xu</span><ArrowUpRight size={15} aria-hidden="true" /></button></header>
      <main className="arena-main" id="main-content" tabIndex={-1}>
        <section className="arena-hero" aria-labelledby="hero-title" data-enter>
          <div className="hero-copy"><span className="eyebrow"><span /> BOARD ARENA · WEBGAME</span><h1 id="hero-title">Thế giới cờ.<br /><span>Trong tầm tay.</span></h1><p>Từ bàn cờ quen thuộc đến những thử thách mới. Luyện cùng bot hoặc rủ bạn vào một ván đấu online.</p><div className="hero-actions"><a className="arena-primary" href="#games">Chọn trò chơi <ArrowDown size={17} aria-hidden="true" /></a><button className="arena-secondary" disabled={!featured} onClick={() => featured && onOnline(featured.id)}>Vào sảnh online <ArrowUpRight size={17} aria-hidden="true" /></button></div><div className="hero-note"><Gamepad2 size={15} aria-hidden="true" /> Chơi với bot miễn phí, không cần tài khoản</div></div>
          <div className="hero-art"><img src="/lobby/chess-club.jpg" alt="" width={1536} height={1024} fetchPriority="high" /><span className="hero-art-label"><Crown size={18} aria-hidden="true" /> THE NEXT MOVE IS YOURS</span></div>
        </section>
        <div className="lobby-benefits" aria-label="Trải nghiệm chơi"><span><LayoutGrid size={17} aria-hidden="true" /> {loading ? 'Đang tải thư viện…' : `${games.length} trò chơi trong một sảnh`}</span><span><Bot size={17} aria-hidden="true" /> Luyện tập với bot</span><span><Users size={17} aria-hidden="true" /> Kết nối qua phòng đấu</span><span className="benefit-last">Mở trình duyệt. Vào bàn cờ. <ArrowRight size={16} aria-hidden="true" /></span></div>
        <Promotions />
        <section className="game-library" id="games" aria-labelledby="library-title">
          <div className="library-heading"><div><span className="eyebrow muted">TÌM BÀN CỜ CỦA BẠN</span><h2 id="library-title">{filters.favoritesOnly ? 'Trò chơi yêu thích' : 'Thư viện trò chơi'}<span className="library-count">{games.length}</span></h2></div><div className="library-search"><Search size={18} aria-hidden="true" /><label htmlFor="lobby-game-search" className="sr-only">Tìm trò chơi</label><input id="lobby-game-search" type="search" name="game-search" autoComplete="off" placeholder="Tìm trò chơi…" value={filters.query} onChange={event => setFilters(current => ({ ...current, query: event.target.value }))} />{filters.query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setFilters(current => ({ ...current, query: '' }))}><X size={17} aria-hidden="true" /></button>}</div></div>
          <div className="library-toolbar"><div className="library-filters" role="group" aria-label="Thể loại trò chơi">{categories.map(category => <button key={category.id} aria-pressed={filters.category === category.id} onClick={() => setFilters(current => ({ ...current, category: category.id }))}>{category.title}</button>)}</div><span className="library-results" role="status">{loading ? 'Đang tải…' : `${filtered.length} trò chơi${filters.query ? ' phù hợp' : ''}`}</span></div>
          {loading ? <div className="library-state" role="status">{error ? <><Wifi size={30} aria-hidden="true" /><h3>Chưa tải được thư viện</h3><p>{error} Kiểm tra kết nối và thử tải lại trang.</p><button className="arena-secondary" onClick={() => window.location.reload()}>Tải lại trang <ArrowRight size={16} aria-hidden="true" /></button></> : <><LayoutGrid size={30} aria-hidden="true" /><p>Đang chuẩn bị các bàn cờ…</p></>}</div> : !games.length ? <div className="library-state" role="status"><ShieldCheck size={30} aria-hidden="true" /><h3>Thư viện đang bảo trì</h3><p>Các bàn cờ sẽ trở lại khi bảo trì hoàn tất.</p></div> : !filtered.length ? <div className="library-state" role="status"><Search size={30} aria-hidden="true" /><h3>{filters.favoritesOnly && !favorites.length ? 'Lưu bàn cờ bạn thích' : 'Chưa tìm thấy trò chơi'}</h3><p>{filters.favoritesOnly && !favorites.length ? 'Chạm vào trái tim trên thẻ trò chơi để lưu tại trình duyệt này.' : 'Thử từ khóa khác hoặc xem lại tất cả trò chơi.'}</p><button className="arena-secondary" onClick={reset}>Xem tất cả trò chơi <ArrowRight size={16} aria-hidden="true" /></button></div> : <div className="arena-game-grid">{filtered.map(game => <GameCard key={game.id} {...game} favorite={favorites.includes(game.id)} onFavorite={() => toggleFavorite(game.id)} onClick={() => onChoose(game.id)} />)}</div>}
        </section>
        <section className="lobby-play-banner" aria-labelledby="play-banner-title"><div className="play-banner-mark"><Swords size={30} aria-hidden="true" /></div><div><h2 id="play-banner-title">Một mình luyện cờ. Cùng bạn so tài.</h2><p>Chọn chế độ ngay khi vào game. Phòng online có bàn miễn phí 0 xu.</p></div><a href="#games">Tìm trò chơi <ArrowUpRight size={18} aria-hidden="true" /></a></section>
        <footer className="arena-footer"><GameRules/><a href="#top" translate="no"><Crown size={18} aria-hidden="true" /> BOARD ARENA</a><span>Cờ trí tuệ & trò chơi dân gian</span><a href="#admin">Quản trị <ArrowUpRight size={14} aria-hidden="true" /></a></footer>
      </main>
    </div>
  </>;
}
