import {games} from '@/features/library/catalog';
import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, Gamepad2, Wifi } from "lucide-react";
import ChessGame from "@/games/chess/ChessGame";
import XiangqiGame from "@/games/xiangqi/XiangqiGame";
import GoGame from "@/games/go/GoGame";
import GomokuGame from "@/games/gomoku/GomokuGame";
import GameRules from "@/features/arena/GameRules";
import GameLobby from "@/features/library/GameLobby";
import ArenaHub from "@/features/arena/ArenaHub";
import OfflineArena from "@/features/arena/OfflineArena";
import { isArenaGame } from "@/features/arena/game-types";
import type { ArenaGame,LibraryGame } from "@/features/arena/game-types";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

import { useArenaPresence } from "@/features/arena/useArenaPresence";
import { useGameCatalog } from "@/features/arena/useGameCatalog";
const AdminPage = lazy(() => import("@/features/arena/AdminPage"));
const WormzillaGame = lazy(() => import("@/games/Wormzilla/WormzillaGame"));
const BlockCrushGame = lazy(() => import('@/games/BlockCrush/BlockCrushGame'));
const OceanEaterGame = lazy(() => import("@/games/OceanEater/OceanEaterGame"));
const TicTacToeGame = lazy(() => import("@/games/TicTacToe/TicTacToeGame"));
const LudoGame = lazy(() => import("@/games/Ludo/LudoGame"));
const OAnQuanGame = lazy(() => import("@/games/OAnQuan/OAnQuanGame"));
const CoChemGame = lazy(() => import("@/games/CoChem/CoChemGame"));
const CoUpGame = lazy(() => import("@/games/CoUp/CoUpGame"));
const TycoonGame = lazy(() => import("@/games/Tycoon/TycoonGame"));
const ShogiGame = lazy(() => import("@/games/Shogi/ShogiGame"));
const CheckersGame = lazy(() => import("@/games/Checkers/CheckersGame"));
const CoTheGame = lazy(() => import("@/games/CoThe/CoTheGame"));
const OthelloGame = lazy(() => import("@/games/Othello/OthelloGame"));

type OnlineGameId = ArenaGame;
type GameId = OnlineGameId;


export default function App() {
  useArenaPresence();
  const catalog = useGameCatalog();
  const visibleGames = games.filter(game => catalog.available(game.id));
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === "#admin" || window.location.pathname === "/admin");
  useEffect(() => { const change = () => setAdminOpen(window.location.hash === "#admin" || window.location.pathname === "/admin"); window.addEventListener("hashchange", change); return () => window.removeEventListener("hashchange", change); }, []);
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [wormOpen,setWormOpen]=useState(false);
  const [blockCrushOpen,setBlockCrushOpen]=useState(false);
  const [oceanOpen,setOceanOpen]=useState(false);
  const [ticOpen,setTicOpen]=useState(false);
  const [pendingGame, setPendingGame] = useState<OnlineGameId | null>(null);
  const [arenaGame, setArenaGame] = useState<OnlineGameId | null>(() => {
    try { if (new URL(window.location.href).searchParams.has('payment')) return 'chess'; const saved = sessionStorage.getItem('arena-game'); return saved && isArenaGame(saved) ? saved : null; } catch { return null; }
  });
  useEffect(() => {
    try { if (arenaGame) sessionStorage.setItem('arena-game', arenaGame); else sessionStorage.removeItem('arena-game'); } catch { /* Storage may be unavailable in private browser policies. */ }
  }, [arenaGame]);
  const exit = () => setSelectedGame(null);
  const openBlockhaven = () => window.location.assign('/blockhaven/?from=arena');
  const openGame = (id: LibraryGame) => { if (!catalog.available(id)) return; if(id==='blockcrush'){setBlockCrushOpen(true);return;}if(id==='blockhaven'){openBlockhaven();return;}if(id==='tictactoe'){setTicOpen(true);return;}if(id==='oceaneater'){setOceanOpen(true);return;}if(id==='wormzilla'){setWormOpen(true);return;}setPendingGame(id); };
  if(blockCrushOpen)return <Suspense fallback={<p role="status">Đang chuẩn bị bàn ghép gỗ…</p>}><BlockCrushGame onExit={()=>setBlockCrushOpen(false)}/></Suspense>;
  if(ticOpen)return <Suspense fallback={<p role="status">Đang mở Tic Tac Toe 3…</p>}><TicTacToeGame onExit={()=>setTicOpen(false)}/></Suspense>;
  if(oceanOpen)return <Suspense fallback={<p role="status">Đang khám phá đại dương…</p>}><OceanEaterGame onExit={()=>setOceanOpen(false)}/></Suspense>;
  if(wormOpen)return <Suspense fallback={<p role="status">Đang mở đấu trường WORMZILLA.IO…</p>}><WormzillaGame onExit={()=>setWormOpen(false)}/></Suspense>;
  if (adminOpen) return <Suspense fallback={<p role="status">Đang mở trang quản trị…</p>}><AdminPage onExit={() => { if (window.location.pathname === "/admin") window.history.replaceState(null, "", "/"); window.location.hash = ""; setAdminOpen(false); }} /></Suspense>;
  if (arenaGame) return <ArenaHub initialGame={arenaGame} onExit={() => setArenaGame(null)} />;
  if (selectedGame) {
    return <div className="game-session"><OfflineArena game={selectedGame} title={games.find(game => game.id === selectedGame)?.title ?? "Bàn cờ"}>
      {selectedGame === "cothe" && <Suspense fallback={<p className="up-loading" role="status">Đang khai mở Thiên Cơ Kỳ Trận…</p>}><CoTheGame onExit={exit} onOnline={()=>{setSelectedGame(null);setArenaGame("cothe");}}/></Suspense>}
      {selectedGame === "chess" && <ChessGame onExit={exit} />}
      {selectedGame === "xiangqi" && <XiangqiGame />}
      {selectedGame === "go" && <GoGame onExit={exit} />}
      {selectedGame === "gomoku" && <GomokuGame onExit={exit} />}
      {selectedGame === "ludo" && <Suspense fallback={<div className="ludo-loading" role="status">Đang chuẩn bị bàn cá ngựa…</div>}><LudoGame onExit={exit} /></Suspense>}
      {selectedGame === "oanquan" && <Suspense fallback={<div className="quan-loading" role="status">Đang nhặt sỏi, bạn chờ chút nhé…</div>}><OAnQuanGame onExit={exit} /></Suspense>}
      {selectedGame === "cochem" && <Suspense fallback={<div className="chem-loading" role="status">Đang bày bàn cờ bên ao sen…</div>}><CoChemGame onExit={exit} /></Suspense>}
      {selectedGame === "coup" && <Suspense fallback={<div className="up-loading" role="status">Đang bày thế trận Long Ẩn Kỳ…</div>}><CoUpGame onExit={exit} /></Suspense>}
      {selectedGame === "tycoon" && <Suspense fallback={<div className="emp-loading" role="status">Đang mở cửa thành phố Empire Avenue…</div>}><TycoonGame onExit={exit} /></Suspense>}
      {selectedGame === "shogi" && <Suspense fallback={<div className="sg-loading" role="status">Đang bày thế trận tại võ đường Shōgun…</div>}><ShogiGame onExit={exit} /></Suspense>}
      {selectedGame === "checkers" && <Suspense fallback={<div className="ck-loading" role="status">Đang tập kết đạo quân Iron Crown…</div>}><CheckersGame onExit={exit} /></Suspense>}
      {selectedGame === "othello" && <Suspense fallback={<div className="ot-loading" role="status">Đang khai mở ngọc đài Huyền Ngọc…</div>}><OthelloGame onExit={exit} /></Suspense>}
      {(selectedGame === "xiangqi") && <button className="session-back" onClick={exit}><ArrowLeft size={16} /> Sảnh game</button>}
    </OfflineArena></div>;
  }
  return <div className="arena">
    <GameLobby games={visibleGames} loading={!catalog.games} error={catalog.error} onChoose={openGame} onPractice={id => { if (catalog.available(id)){if(id==='blockcrush')setBlockCrushOpen(true);else if(id==='blockhaven')openBlockhaven();else if(id==='tictactoe')setTicOpen(true);else if(id==='oceaneater')setOceanOpen(true);else if(id==='wormzilla')setWormOpen(true);else setSelectedGame(id);} }} onOnline={id=>{if(id==='blockcrush')setBlockCrushOpen(true);else if(id==='blockhaven')openBlockhaven();else if(id==='tictactoe')setTicOpen(true);else if(id==='oceaneater')setOceanOpen(true);else if(id==='wormzilla')setWormOpen(true);else setArenaGame(id);}} />
    <Dialog open={pendingGame !== null} onOpenChange={open => { if (!open) setPendingGame(null); }}><DialogContent className="lobby-mode-dialog" showCloseButton={false}>
      <span className="eyebrow">{games.find(g => g.id === pendingGame)?.title}</span><DialogTitle>Bạn muốn chơi thế nào?</DialogTitle><DialogDescription className="sr-only">Chọn luyện tập miễn phí hoặc bàn online có ví xu.</DialogDescription>
      {pendingGame && !catalog.available(pendingGame) && <p role="status">{catalog.games?.find(game => game.id === pendingGame)?.message || "Trò chơi đang bảo trì. Vui lòng chọn trò khác."}</p>}
      <button autoFocus disabled={!catalog.available(pendingGame)} onClick={() => { if (!catalog.available(pendingGame)) return; setSelectedGame(pendingGame); setPendingGame(null); }}><Gamepad2 size={23} /><span><strong>{pendingGame === "cothe" ? "Offline · Phá thế cùng máy" : "Luyện tập cùng bot"}</strong><small>Chơi tự do · Không sử dụng xu</small></span><ChevronRight size={18} /></button>
      <button disabled={!catalog.available(pendingGame)} onClick={() => { if (!catalog.available(pendingGame)) return; setArenaGame(pendingGame); setPendingGame(null); }}><Wifi size={23} /><span><strong>{pendingGame === "cothe" ? "Online · Đấu thế hai người" : "Đấu online · Bàn xu"}</strong><small>{pendingGame === "cothe" ? "Đỏ phá thế · Đen hóa giải · Bàn miễn phí" : "Đăng nhập chung · Bàn 0 xu hoặc đặt cược"}</small></span><ChevronRight size={18} /></button>
      <GameRules game={pendingGame??undefined}/><button className="lobby-mode-close" onClick={() => setPendingGame(null)}>Quay lại</button>
    </DialogContent></Dialog>
  </div>;
}
