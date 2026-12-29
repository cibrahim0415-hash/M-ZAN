import { useState } from 'react';
import { Copy, Check, Power, Send, Users, Radio } from 'lucide-react';
import { formatTRY } from '../game/rules';
import type { GameState } from '../game/types';

export interface OnlineMember {
  playerCode: string;
  bankName: string;
  founderName: string;
  rating: string;
  contributedCapital: number;
  sharePct: number;
  online: boolean;
}

export interface ConsortiumDeal {
  id: string;
  title: string;
  targetCapital: number;
  fundedAmount: number;
  expectedReturnPct: number;
  status: 'acik' | 'tamamlandi';
  creatorCode: string;
}

export interface RoomMessage {
  id: string;
  senderCode: string;
  senderBank: string;
  text: string;
  createdAt: string;
}

export interface PartnershipRoom {
  roomCode: string;
  roomName: string;
  hostPlayerCode: string;
  sharedCapitalPool: number;
  totalDistributedProfit: number;
  members: OnlineMember[];
  activeDeals: ConsortiumDeal[];
  messages: RoomMessage[];
}

export interface ServerStatsSummary {
  onlinePlayersCount: number;
  activeRoomsCount: number;
  roomsSummary: Array<{
    roomCode: string;
    roomName: string;
    hostPlayerCode: string;
    memberCount: number;
    sharedCapitalPool: number;
  }>;
}

interface OnlineServerDeskProps {
  state: GameState;
  serverEnabled: boolean;
  wsStatus: 'disconnected' | 'connecting' | 'connected';
  playerCode: string;
  liveOnlineCount?: number;
  serverStats: ServerStatsSummary;
  activeRoom: PartnershipRoom | null;
  serverError: string | null;
  onToggleServer: () => void;
  onCreateRoom: (roomName: string) => void;
  onJoinByCode: (targetCode: string) => void;
  onContributeCapital: (amount: number) => void;
  onLaunchDeal: (title: string, targetCapital: number, expectedReturnPct: number) => void;
  onSendChat: (text: string) => void;
  onLeaveRoom: () => void;
}

export function OnlineServerDesk({
  state,
  serverEnabled,
  wsStatus,
  playerCode,
  liveOnlineCount = 1,
  serverStats,
  activeRoom,
  serverError,
  onToggleServer,
  onCreateRoom,
  onJoinByCode,
  onContributeCapital,
  onLaunchDeal,
  onSendChat,
  onLeaveRoom,
}: OnlineServerDeskProps) {
  const [roomNameInput, setRoomNameInput] = useState(`${state.bankName} Konsorsiyumu`);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [dealTitleInput, setDealTitleInput] = useState('İstanbul-Kocaeli Yeşil Lojistik Ortaklığı');
  const [copied, setCopied] = useState(false);
  const [bannerErr, setBannerErr] = useState(false);

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(playerCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Hero Artwork + Server Toggle Switch */}
      <section className="game-panel rounded-2xl border-emerald-400/35 overflow-hidden grid grid-cols-1 md:grid-cols-[230px_1fr]">
        <div className="relative h-32 sm:h-40 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/game_hero_city_tycoon_1795795289702.jpg"
              alt="Online banka konsorsiyumu ve canlı sunucu ağı"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-emerald-300">
              Canlı Sunucu Lobisi
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111A2E]/65 pointer-events-none" />
        </div>

        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Çok Oyunculu Sendikasyon · Gerçek Zamanlı Konsorsiyum
            </div>
            <h2
              className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Canlı Banka Sunucusu · Online Ortaklık &amp; Oyuncu Kodu
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Sunucuyu açtığınızda gerçek zamanlı WebSocket ağına bağlanırsınız; kendi Oyuncu Kodunuzu paylaşarak veya arkadaşınızın kodunu girerek ortaklık konsorsiyumu kurabilirsiniz.
            </p>
          </div>

          <button
            type="button"
            data-testid="toggle-live-server-btn"
            onClick={onToggleServer}
            className={`game-btn-3d px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto ${
              serverEnabled
                ? 'bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 hover:bg-emerald-400'
                : 'bg-sky-400 border-b-4 border-sky-600 text-slate-950 hover:bg-sky-300'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {serverEnabled
                ? wsStatus === 'connected'
                  ? 'Sunucu Açık · Kapat'
                  : 'Sunucu Bağlanıyor...'
                : 'Sunucuyu Aç (Canlıya Geç)'}
            </span>
          </button>
        </div>
      </section>

      {/* Live Telemetry & Player Code Card */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="game-panel rounded-2xl border-sky-400/25 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sunucu Bağlantı Durumu</span>
            <Radio className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                wsStatus === 'connected'
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                  : wsStatus === 'connecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-500'
              }`}
            />
            <span className="font-extrabold text-sm text-white" data-testid="ws-status-label">
              {wsStatus === 'connected'
                ? 'Canlı Sunucu Aktif (WebSocket)'
                : wsStatus === 'connecting'
                  ? 'Sunucuya Bağlanılıyor...'
                  : 'Yerel Mod (Sunucu Kapalı)'}
            </span>
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums space-y-0.5">
            <div>
              Oyunda Canlı: <strong className="text-emerald-300">{liveOnlineCount} Oyuncu</strong>
            </div>
            <div>
              Ortaklık Odası Ağı: <strong className="text-sky-300">{serverStats.onlinePlayersCount}</strong> · Açık Oda:{' '}
              <strong className="text-amber-300">{serverStats.activeRoomsCount}</strong>
            </div>
          </div>
        </div>

        <div className="game-panel rounded-2xl border-emerald-400/40 bg-gradient-to-br from-[#0F2426] to-[#111A2E] p-4 space-y-2">
          <div className="text-xs font-bold text-emerald-300">
            Size Özel Oyuncu Kodu (Online Ortaklık Kimliği)
          </div>
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-mono font-extrabold text-xl tracking-wider text-white tabular-nums"
              data-testid="player-code-display"
            >
              {playerCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="game-btn-3d px-3 py-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 text-xs font-bold hover:bg-emerald-500/25 cursor-pointer flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Kopyalandı' : 'Kodu Kopyala'}</span>
            </button>
          </div>
          <div className="text-[11px] text-emerald-200/80">
            Diğer oyuncular bu Oyuncu Kodunu girerek doğrudan ortaklık odanıza katılabilir.
          </div>
        </div>

        <div className="game-panel rounded-2xl border-sky-400/25 p-4 space-y-2">
          <div className="text-xs font-bold text-sky-300">
            Aktif Banka Profiliniz
          </div>
          <div className="text-sm font-extrabold text-white truncate">
            {state.bankName}
          </div>
          <div className="text-xs text-slate-300">
            Kurucu: {state.founderName} · Derece: <strong className="text-amber-300">{state.rating}</strong>
          </div>
          <div className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
            Aktarılabilir Kasa: {formatTRY(state.cash)}
          </div>
        </div>
      </section>

      {serverError && (
        <div className="rounded-2xl border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-xs font-bold text-rose-200">
          {serverError}
        </div>
      )}

      {/* Offline Prompt or Live Room UI */}
      {!serverEnabled || wsStatus !== 'connected' ? (
        <section className="game-panel rounded-2xl p-6 text-center space-y-2.5">
          <h3 className="text-base font-extrabold text-white">
            Canlı Ortaklık Sunucusu Şu Anda Kapalı
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Yukarıdaki &quot;Sunucuyu Aç (Canlıya Geç)&quot; düğmesine bastığınızda gerçek zamanlı sunucu bağlantısı başlar; diğer oyuncularla ortak sermaye havuzu kurup sendikasyon ihalesi açabilirsiniz.
          </p>
        </section>
      ) : !activeRoom ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Create Room */}
          <div className="game-panel rounded-2xl border-sky-400/25 p-5 space-y-3">
            <h3 className="text-base font-extrabold text-white">
              Yeni Online Ortaklık Odası Kur
            </h3>
            <p className="text-xs text-slate-300">
              Kendi bankanız adına bir sendikasyon odası açın; oda kodunu veya Oyuncu Kodunuzu paylaşın.
            </p>
            <input
              type="text"
              maxLength={40}
              value={roomNameInput}
              onChange={(e) => setRoomNameInput(e.target.value)}
              placeholder="Ortaklık Odası Adı..."
              aria-label="Ortaklık Odası Adı"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1222] text-sm text-white"
            />
            <button
              type="button"
              data-testid="create-room-btn"
              onClick={() => onCreateRoom(roomNameInput)}
              className="game-btn-3d w-full px-4 py-2.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-sky-300 cursor-pointer"
            >
              Ortaklık Odası Kur ve Yayınla
            </button>
          </div>

          {/* Join Room by Player Code or Room Code */}
          <div className="game-panel rounded-2xl border-emerald-400/25 p-5 space-y-3">
            <h3 className="text-base font-extrabold text-white">
              Oyuncu Kodu veya Oda Kodu ile Katıl
            </h3>
            <p className="text-xs text-slate-300">
              Ortağınızın Oyuncu Kodunu (Örn: OYN-4A8F) veya Oda Kodunu (ORT-1B2C) girerek canlı odaya bağlanın.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={18}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="OYN-XXXX veya ORT-XXXX"
                aria-label="Oyuncu veya Oda Kodu"
                className="w-full sm:flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1222] font-mono text-sm text-white uppercase"
              />
              <button
                type="button"
                data-testid="join-room-btn"
                onClick={() => onJoinByCode(joinCodeInput)}
                className="game-btn-3d w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
              >
                Ortaklığa Katıl
              </button>
            </div>

            {serverStats.roomsSummary.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-400">
                  Sunucudaki Açık Ortaklık Odaları
                </div>
                {serverStats.roomsSummary.map((rm) => (
                  <div
                    key={rm.roomCode}
                    className="flex items-center justify-between gap-2 text-xs bg-[#0B1222] border border-white/10 rounded-xl px-3 py-2"
                  >
                    <div>
                      <strong className="text-white">{rm.roomName}</strong>{' '}
                      <span className="font-mono text-sky-300">
                        ({rm.roomCode} · Kurucu {rm.hostPlayerCode})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinByCode(rm.roomCode)}
                      className="game-btn-3d px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                    >
                      Katıl ({rm.memberCount})
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        /* Active Live Partnership Room */
        <div className="space-y-4">
          <section className="game-panel rounded-2xl border-emerald-400/40 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="text-xs font-mono font-bold text-emerald-300">
                  Oda Kodu: {activeRoom.roomCode} · Kurucu Oyuncu Kodu: {activeRoom.hostPlayerCode}
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  {activeRoom.roomName}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Ortak Sermaye Havuzu</div>
                  <div className="font-mono font-extrabold text-base text-emerald-300 tabular-nums">
                    {formatTRY(activeRoom.sharedCapitalPool)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="game-btn-3d px-3 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] cursor-pointer"
                >
                  Odadan Ayrıl
                </button>
              </div>
            </div>

            {/* Members List */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 mb-2">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bağlı Ortak Bankalar ({activeRoom.members.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeRoom.members.map((m) => (
                  <div
                    key={m.playerCode}
                    className="rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {m.bankName}{' '}
                        <span className="font-mono text-sky-300">({m.playerCode})</span>
                      </div>
                      <div className="text-slate-400">
                        {m.founderName} · Derece {m.rating} ·{' '}
                        <span className={m.online ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                          {m.online ? 'Çevrimiçi' : 'Çevrimdışı'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-bold text-white">{formatTRY(m.contributedCapital)}</div>
                      <div className="text-[11px] text-emerald-300 font-bold">%{m.sharePct} Pay</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contribute Capital */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="text-xs font-bold text-slate-300">
                Ortaklık Konsorsiyum Havuzuna Sermaye Aktar:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[250_000, 500_000, 1_000_000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={state.cash < amt}
                    onClick={() => onContributeCapital(amt)}
                    className="game-btn-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-2 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 disabled:opacity-45 cursor-pointer font-mono tabular-nums whitespace-nowrap"
                  >
                    +{formatTRY(amt)} Yatır
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Consortium Deals & Live Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Deals */}
            <section className="game-panel rounded-2xl p-4 space-y-3">
              <h4 className="text-sm font-extrabold text-white">
                Ortak Sendikasyon Projeleri
              </h4>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  maxLength={55}
                  value={dealTitleInput}
                  onChange={(e) => setDealTitleInput(e.target.value)}
                  className="w-full sm:flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-white/15 bg-[#0B1222] text-xs text-white"
                  aria-label="Konsorsiyum Proje Başlığı"
                />
                <button
                  type="button"
                  onClick={() => onLaunchDeal(dealTitleInput, 1_500_000, 24)}
                  className="game-btn-3d w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
                >
                  Proje Aç
                </button>
              </div>

              <div className="space-y-2">
                {activeRoom.activeDeals.map((d) => {
                  const pct = Math.min(
                    100,
                    Math.round((d.fundedAmount / Math.max(1, d.targetCapital)) * 100)
                  );
                  return (
                    <div
                      key={d.id}
                      className="rounded-xl border border-white/10 bg-[#0B1222] p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-white">{d.title}</strong>
                        <span
                          className={`font-bold whitespace-nowrap ${
                            d.status === 'tamamlandi' ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {d.status === 'tamamlandi'
                            ? `Tamamlandı (+%${d.expectedReturnPct})`
                            : `%${pct} Fonlandı (+%${d.expectedReturnPct})`}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatTRY(d.fundedAmount)} / {formatTRY(d.targetCapital)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Live Partner Chat */}
            <section className="game-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-white mb-2">
                  Canlı Ortaklık Sohbeti &amp; Ağ Akışı
                </h4>
                <div className="h-48 overflow-y-auto space-y-2 pr-1">
                  {activeRoom.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl bg-[#0B1222] border border-white/10 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="font-bold text-sky-300">
                          {msg.senderBank} ({msg.senderCode})
                        </span>
                        <span className="font-mono">{msg.createdAt}</span>
                      </div>
                      <div className="text-slate-100 mt-0.5">{msg.text}</div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  onSendChat(chatInput);
                  setChatInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  maxLength={220}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ortaklara mesaj gönder..."
                  aria-label="Ortaklık Sohbet Mesajı"
                  className="flex-1 px-3 py-2 rounded-xl border border-white/15 bg-[#0B1222] text-xs text-white"
                />
                <button
                  type="submit"
                  className="game-btn-3d px-3.5 py-2 rounded-xl bg-sky-400 border-b-2 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 cursor-pointer flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gönder</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
