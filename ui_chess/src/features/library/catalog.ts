import type {LibraryGame} from '../arena/game-types';
export interface LobbyGame { id:LibraryGame;title:string;subtitle:string;description:string;image:string;accent:string;number:string;secondaryLabel?:string;primaryLabel?:string;solo?:boolean }
export const games:LobbyGame[] = [
  {id:"blockcrush",title:"Block Crush",subtitle:"WOODEN PUZZLE · XẾP KHỐI & GHÉP KHUÔN",description:"Ghép từng khối gỗ, xóa hàng thật đã. Thư giãn với bàn 8×8 hoặc thử tài ghép kín khuôn.",image:"/blockcrush/cover.svg",accent:"gold",number:"18",primaryLabel:"Xếp khối · Ghép khuôn",secondaryLabel:"Chơi đơn miễn phí",solo:true},
  { id:"blockhaven",title:"BLOCK HAVEN",subtitle:"THẾ GIỚI KHỐI VUÔNG · SANDBOX 3D",description:"Đào, xây và khám phá thế giới của bạn. Chơi đơn hoặc tạo phòng cùng bạn bè.",image:"/blockhaven/assets/icon.svg",accent:"sage",number:"17",primaryLabel:"Sáng tạo · Sinh tồn",secondaryLabel:"Chơi cùng bạn bè",solo:true },
  { id:"tictactoe",title:"Tic Tac Toe 3",subtitle:"NEON CLASSIC · 3 × 3",description:"X hồng, O xanh. Ba quân thẳng hàng, một khoảnh khắc tỏa sáng.",image:"/tictactoe/cover.svg",accent:"purple",number:"16",primaryLabel:"Bot · 3 độ khó",secondaryLabel:"2 người cùng máy",solo:true },
  { id:"oceaneater",title:"Cá lớn nuốt cá bé",subtitle:"OCEAN CHOMP · 10 VÙNG ĐẠI DƯƠNG",description:"Từ cá hề bé xíu đến chúa tể biển sâu. Khám phá 10 vành cung, ăn cá để tiến hóa.",image:"/ocean-eater/art-v2/cover.webp",accent:"blue",number:"15",primaryLabel:"10 vùng",secondaryLabel:"Chơi đơn",solo:true },
  { id:"wormzilla",title:"WORMZILLA.IO",subtitle:"NEON SURVIVAL · MULTIPLAYER",description:"Nhỏ nhưng lì. Lớn là trùm. Rủ hội bạn vào đấu trường sâu neon.",image:"/wormzilla/cover.svg",accent:"sage",number:"14",primaryLabel:"Online miễn phí" },
  { id: "chess", title: "Cờ vua", subtitle: "CHESS", description: "Mỗi nước đi, một bước tiến. Làm chủ bàn cờ 64 ô.", image: "/chess/bgcovua.png", accent: "gold", number: "01" },
  { id: "xiangqi", title: "Cờ tướng", subtitle: "XIANGQI", description: "Bày binh bố trận. Khẳng định tài cầm quân.", image: "/xiangqi/bgcotuong.png", accent: "red", number: "02" },
  { id: "go", title: "Cờ vây", subtitle: "GO", description: "Tư duy rộng mở. Tạo thế trận từ từng quân cờ.", image: "/go/bgcovay.png", accent: "sage", number: "03" },
  { id: "gomoku", title: "Cờ caro", subtitle: "GOMOKU", description: "Năm quân liên tiếp. Một khoảnh khắc quyết định.", image: "/gomoku/bgxo.png", accent: "blue", number: "04" },
  { id: "ludo", title: "Cờ cá ngựa", subtitle: "LUDO · NEON CLUB", description: "Bốn sắc màu. Một cuộc đua. Tung xúc xắc và bứt phá.", image: "/ludo/cover.svg", accent: "purple", number: "05", secondaryLabel: "Online · 2 người" },
  { id: "oanquan", title: "Ô ăn quan", subtitle: "LÀNG QUÊ · TRÒ CHƠI VIỆT", description: "Nhặt từng hòn sỏi. Gửi cả tuổi thơ dưới bóng tre làng.", image: "/oanquan/cover.svg", accent: "terracotta", number: "06", secondaryLabel: "Online · 2 người" },
  { id: "cochem", title: "Cờ chém", subtitle: "SÂN ĐÌNH · CỜ GÁNH 5×5", description: "Đi một nước thật khéo, gánh đôi niềm vui bên ao sen làng.", image: "/cochem/cover.svg", accent: "lotus", number: "07", secondaryLabel: "Online · 2 người" },
  { id: "coup", title: "Cờ úp", subtitle: "LONG ẨN KỲ · MYSTERY XIANGQI", description: "Ẩn quân dưỡng thế. Lật cờ định giang sơn.", image: "/coup/cover.svg", accent: "crimson", number: "08", secondaryLabel: "Online · 2 người" },
  { id: "tycoon", title: "Cờ tỷ phú", subtitle: "EMPIRE AVENUE · AMERICAN CITY", description: "Mua phố. Xây nhà. Viết giấc mơ Mỹ theo cách của bạn.", image: "/tycoon/cover.svg", accent: "empire", number: "09", secondaryLabel: "Online · 2 người" },
  { id: "shogi", title: "Shogi", subtitle: "SHŌGUN DOJO · CHIẾN KỲ NHẬT BẢN", description: "Tĩnh tâm. Định thế trận. Một nước cờ, một ý chí.", image: "/shogi/cover.svg", accent: "shogun", number: "10", secondaryLabel: "Online · 2 người" },
  { id: "checkers", title: "Cờ Đam", subtitle: "IRON CROWN · WESTERN DRAUGHTS", description: "Định chiến tuyến. Đoạt vương quyền. Viết nên khúc khải hoàn.", image: "/checkers/cover.svg", accent: "iron", number: "11", secondaryLabel: "Online · 2 người" },
  { id: "othello", title: "Othello", subtitle: "HUYỀN NGỌC · JADE DYNASTY", description: "Một nước chuyển thế. Hắc bạch giao tranh. Nắm càn khôn trên ngọc đài.", image: "/othello/cover.svg", accent: "jade", number: "12", secondaryLabel: "Online · 2 người" },
  { id: "cothe", title: "Cờ thế", subtitle: "THIÊN CƠ KỲ TRẬN · XIANGQI PUZZLES", description: "Phá thế hiểm. Khai mở kỳ trận. Một nước định càn khôn.", image: "/cothe/cover.svg", accent: "crimson", number: "13", primaryLabel: "Offline · Phá thế", secondaryLabel: "Online · 2 người" },
];

export const categories = [
  { id: 'all', title: 'Tất cả', games: [] },
  { id: 'strategy', title: 'Chiến thuật', games: ['chess', 'xiangqi', 'go', 'gomoku', 'coup', 'shogi', 'checkers', 'othello', 'cothe'] },
  { id: 'vietnamese', title: 'Dân gian Việt', games: ['oanquan', 'cochem'] },
  { id: 'casual', title: 'Giải trí', games: ['ludo', 'tycoon', 'wormzilla', 'oceaneater', 'tictactoe', 'blockhaven', 'blockcrush'] },
];
