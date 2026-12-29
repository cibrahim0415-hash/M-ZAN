import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

interface QuotePayload {
  price: number;
  prevPrice: number;
  history: number[];
}

interface CachedMarketResponse {
  fetchedAt: number;
  source: 'live' | 'fallback';
  updatedAt: string;
  quotes: Record<string, QuotePayload>;
}

let marketCache: CachedMarketResponse | null = null;
const CACHE_TTL_MS = 45_000;

async function fetchYahooChart(
  symbol: string
): Promise<{ price: number; prevPrice: number; history: number[] } | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const result = json.chart?.result?.[0];
    const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
      (n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0
    );
    const price = result?.meta?.regularMarketPrice ?? closes.at(-1);
    if (!price || !Number.isFinite(price)) return null;
    const history = closes.slice(-14).map((v) => Number(v.toFixed(2)));
    if (history.length >= 2) {
      history[history.length - 1] = Number(price.toFixed(2));
    }
    const prevPrice =
      history.length >= 2
        ? history[history.length - 2]
        : Number((result?.meta?.chartPreviousClose ?? price).toFixed(2));
    return {
      price: Number(price.toFixed(2)),
      prevPrice,
      history: history.length >= 4 ? history : [prevPrice, price],
    };
  } catch {
    return null;
  }
}

async function fetchLiveMarketQuotes(): Promise<CachedMarketResponse> {
  if (marketCache && Date.now() - marketCache.fetchedAt < CACHE_TTL_MS) {
    return marketCache;
  }

  const quotes: Record<string, QuotePayload> = {};
  let liveHits = 0;

  // Fetch FX spot rates
  let usdTrySpot: number | null = null;
  let eurTrySpot: number | null = null;
  let gbpTrySpot: number | null = null;
  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(3500),
    });
    if (fxRes.ok) {
      const fxJson = (await fxRes.json()) as { rates?: Record<string, number> };
      const rates = fxJson.rates;
      if (rates?.TRY && rates?.EUR && rates?.GBP) {
        usdTrySpot = Number(rates.TRY.toFixed(2));
        eurTrySpot = Number((rates.TRY / rates.EUR).toFixed(2));
        gbpTrySpot = Number((rates.TRY / rates.GBP).toFixed(2));
        liveHits += 1;
      }
    }
  } catch {
    // fallback handled below
  }

  // Fetch Yahoo Finance charts in parallel for realistic zigzag historical closes
  const [
    yfUsd,
    yfEur,
    yfGbp,
    yfGoldOz,
    yfBrent,
    yfThyao,
    yfAsels,
    yfBimas,
    yfEkgyo,
    yfEregl,
    yfTuprs,
    yfFroto,
    yfToaso,
  ] = await Promise.all([
    fetchYahooChart('TRY=X'),
    fetchYahooChart('EURTRY=X'),
    fetchYahooChart('GBPTRY=X'),
    fetchYahooChart('GC=F'),
    fetchYahooChart('BZ=F'),
    fetchYahooChart('THYAO.IS'),
    fetchYahooChart('ASELS.IS'),
    fetchYahooChart('BIMAS.IS'),
    fetchYahooChart('EKGYO.IS'),
    fetchYahooChart('EREGL.IS'),
    fetchYahooChart('TUPRS.IS'),
    fetchYahooChart('FROTO.IS'),
    fetchYahooChart('TOASO.IS'),
  ]);

  if (yfUsd) {
    quotes['fx-usd'] = {
      ...yfUsd,
      price: usdTrySpot ?? yfUsd.price,
    };
    liveHits += 1;
  } else if (usdTrySpot) {
    quotes['fx-usd'] = {
      price: usdTrySpot,
      prevPrice: Number((usdTrySpot * 0.996).toFixed(2)),
      history: [usdTrySpot * 0.985, usdTrySpot * 0.994, usdTrySpot * 0.989, usdTrySpot * 0.998, usdTrySpot * 0.993, usdTrySpot],
    };
  }

  if (yfEur) {
    quotes['fx-eur'] = { ...yfEur, price: eurTrySpot ?? yfEur.price };
    liveHits += 1;
  } else if (eurTrySpot) {
    quotes['fx-eur'] = {
      price: eurTrySpot,
      prevPrice: Number((eurTrySpot * 0.995).toFixed(2)),
      history: [eurTrySpot * 0.986, eurTrySpot * 0.996, eurTrySpot * 0.991, eurTrySpot * 1.001, eurTrySpot * 0.995, eurTrySpot],
    };
  }

  if (yfGbp) {
    quotes['fx-gbp'] = { ...yfGbp, price: gbpTrySpot ?? yfGbp.price };
    liveHits += 1;
  } else if (gbpTrySpot) {
    quotes['fx-gbp'] = {
      price: gbpTrySpot,
      prevPrice: Number((gbpTrySpot * 0.996).toFixed(2)),
      history: [gbpTrySpot * 0.988, gbpTrySpot * 0.995, gbpTrySpot * 0.99, gbpTrySpot * 0.999, gbpTrySpot * 0.996, gbpTrySpot],
    };
  }

  const effectiveUsdTry = quotes['fx-usd']?.price ?? usdTrySpot ?? 34.4;
  if (yfGoldOz) {
    const ozToGram = 31.1034768;
    const gramHistory = yfGoldOz.history.map((oz, idx) => {
      const fx = quotes['fx-usd']?.history[idx] ?? effectiveUsdTry;
      return Math.round((oz / ozToGram) * fx);
    });
    const gramPrice = Math.round((yfGoldOz.price / ozToGram) * effectiveUsdTry);
    const gramPrev = gramHistory.at(-2) ?? Math.round(gramPrice * 0.99);
    quotes['gold-gr'] = {
      price: gramPrice,
      prevPrice: gramPrev,
      history: gramHistory,
    };
    quotes['gold-tam'] = {
      price: Math.round(gramPrice * 7.016),
      prevPrice: Math.round(gramPrev * 7.016),
      history: gramHistory.map((g) => Math.round(g * 7.016)),
    };
    quotes['gold-ata'] = {
      price: Math.round(gramPrice * 7.216),
      prevPrice: Math.round(gramPrev * 7.216),
      history: gramHistory.map((g) => Math.round(g * 7.216)),
    };
    liveHits += 1;
  }

  if (yfBrent) {
    const brentHistory = yfBrent.history.map((usd, idx) => {
      const fx = quotes['fx-usd']?.history[idx] ?? effectiveUsdTry;
      return Math.round(usd * fx);
    });
    const brentPrice = Math.round(yfBrent.price * effectiveUsdTry);
    const brentPrev = brentHistory.at(-2) ?? Math.round(brentPrice * 0.99);
    quotes['oil-brent'] = {
      price: brentPrice,
      prevPrice: brentPrev,
      history: brentHistory,
    };
    liveHits += 1;
  }

  const stockPairs: Array<[string, QuotePayload | null]> = [
    ['stk-thyao', yfThyao],
    ['stk-asels', yfAsels],
    ['stk-bimas', yfBimas],
    ['stk-ekgyo', yfEkgyo],
    ['stk-eregl', yfEregl],
    ['stk-tuprs', yfTuprs],
    ['stk-froto', yfFroto],
    ['stk-toaso', yfToaso],
  ];
  for (const [id, data] of stockPairs) {
    if (data) {
      quotes[id] = data;
      liveHits += 1;
    }
  }

  const payload: CachedMarketResponse = {
    fetchedAt: Date.now(),
    source: liveHits >= 3 ? 'live' : 'fallback',
    updatedAt: new Date().toISOString(),
    quotes,
  };
  marketCache = payload;
  return payload;
}

interface GeocodeCacheItem {
  provinceName: string | null;
  districtName: string | null;
  formattedAddress: string | null;
  location: { lat: number; lng: number } | null;
}

const geocodeCache = new Map<string, GeocodeCacheItem>();

function getGoogleMapsKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  );
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/market-quotes', async (_req, res) => {
    const data = await fetchLiveMarketQuotes();
    res.json({
      source: data.source,
      updatedAt: data.updatedAt,
      quotes: data.quotes,
    });
  });

  // SHA-256 digest of default preview VIP code (never stored in client bundle or plaintext)
  const DEFAULT_VIP_DIGEST_HEX =
    'e6bde486399da38c4634561ad33ad4a509437e0f581dd50efca699eb60939831';

  app.post('/api/vip/verify', (req, res) => {
    const rawCode = req.body && typeof req.body === 'object' ? (req.body as { code?: unknown }).code : '';
    if (typeof rawCode !== 'string') {
      res.status(400).json({ ok: false, error: 'Lütfen geçerli bir erişim kodu girin.' });
      return;
    }
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized || normalized.length > 64) {
      res.status(400).json({ ok: false, error: 'Erişim kodu boş olamaz (en fazla 64 karakter).' });
      return;
    }

    const inputDigest = crypto.createHash('sha256').update(normalized).digest();
    const envCode = (process.env.VIP_ACCESS_CODE || '').trim().toUpperCase();
    const expectedDigest =
      envCode && envCode !== 'MY_VIP_ACCESS_CODE'
        ? crypto.createHash('sha256').update(envCode).digest()
        : Buffer.from(DEFAULT_VIP_DIGEST_HEX, 'hex');

    const matches =
      inputDigest.length === expectedDigest.length &&
      crypto.timingSafeEqual(inputDigest, expectedDigest);

    if (!matches) {
      res.status(403).json({
        ok: false,
        error: 'Geçersiz erişim kodu. Admin onayı veya geçerli VIP kodu gereklidir.',
      });
      return;
    }

    res.json({ ok: true, unlocked: true });
  });

  app.get('/api/maps-config', (_req, res) => {
    res.json({
      apiKey: getGoogleMapsKey(),
    });
  });

  app.get('/api/maps/geocode', async (req, res) => {
    const apiKey = getGoogleMapsKey();
    if (!apiKey) {
      res.status(503).json({ error: 'MAPS_KEY_MISSING' });
      return;
    }

    const lat = typeof req.query.lat === 'string' ? req.query.lat : '';
    const lng = typeof req.query.lng === 'string' ? req.query.lng : '';
    const address = typeof req.query.address === 'string' ? req.query.address : '';

    if (!address && (!lat || !lng)) {
      res.status(400).json({ error: 'MISSING_PARAMS' });
      return;
    }

    const cacheKey = address
      ? `addr:${address.trim().toLowerCase()}`
      : `latlng:${Number(lat).toFixed(3)},${Number(lng).toFixed(3)}`;

    const cached = geocodeCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const params = new URLSearchParams({
        language: 'tr',
        region: 'tr',
        key: apiKey,
      });
      if (address) {
        params.set('address', address);
      } else {
        params.set('latlng', `${lat},${lng}`);
      }

      const headers: Record<string, string> = {};
      if (typeof req.headers.referer === 'string') {
        headers.Referer = req.headers.referer;
      }

      const gRes = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`,
        {
          headers,
          signal: AbortSignal.timeout(5000),
        }
      );

      if (gRes.status === 429) {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED' } });
        return;
      }

      const data = (await gRes.json()) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          formatted_address?: string;
          geometry?: { location?: { lat: number; lng: number } };
          address_components?: Array<{
            long_name: string;
            short_name: string;
            types: string[];
          }>;
        }>;
      };

      if (data.status === 'OVER_QUERY_LIMIT') {
        res.status(429).json({ error: { status: 'RESOURCE_EXHAUSTED' } });
        return;
      }

      if (data.status !== 'OK' || !data.results?.length) {
        res.json({
          provinceName: null,
          districtName: null,
          formattedAddress: null,
          location: null,
          status: data.status ?? 'ZERO_RESULTS',
        });
        return;
      }

      let provinceName: string | null = null;
      let districtName: string | null = null;
      for (const r of data.results) {
        for (const comp of r.address_components ?? []) {
          if (!provinceName && comp.types.includes('administrative_area_level_1')) {
            provinceName = comp.long_name;
          }
          if (!districtName && comp.types.includes('administrative_area_level_2')) {
            districtName = comp.long_name;
          }
        }
        if (provinceName && districtName) break;
      }

      const primary = data.results[0];
      const payload: GeocodeCacheItem = {
        provinceName,
        districtName,
        formattedAddress: primary.formatted_address ?? null,
        location: primary.geometry?.location ?? null,
      };
      geocodeCache.set(cacheKey, payload);
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'GEOCODE_FETCH_FAILED' });
    }
  });

  // Real-time Online Bank Partnership & Player Code Server
  interface OnlineMember {
    playerCode: string;
    bankName: string;
    founderName: string;
    rating: string;
    contributedCapital: number;
    sharePct: number;
    online: boolean;
  }

  interface ConsortiumDeal {
    id: string;
    title: string;
    targetCapital: number;
    fundedAmount: number;
    expectedReturnPct: number;
    status: 'acik' | 'tamamlandi';
    creatorCode: string;
  }

  interface RoomMessage {
    id: string;
    senderCode: string;
    senderBank: string;
    text: string;
    createdAt: string;
  }

  interface PartnershipRoom {
    roomCode: string;
    roomName: string;
    hostPlayerCode: string;
    sharedCapitalPool: number;
    totalDistributedProfit: number;
    members: OnlineMember[];
    activeDeals: ConsortiumDeal[];
    messages: RoomMessage[];
  }

  interface ConnectedSocketMeta {
    playerCode: string;
    bankName: string;
    founderName: string;
    rating: string;
    roomCode: string | null;
  }

  const rooms = new Map<string, PartnershipRoom>();
  const socketMeta = new Map<WebSocket, ConnectedSocketMeta>();
  const playerToRoom = new Map<string, string>();
  const playerProfiles = new Map<string, { bankName: string; founderName: string; rating: string }>();
  const livePresenceMap = new Map<string, { lastSeen: number; playerCode?: string }>();
  const PRESENCE_TTL_MS = 40_000;
  const SAFE_CLIENT_ID_RE = /^[A-Za-z0-9_-]{4,48}$/;

  const SAFE_CODE_RE = /^[A-Z0-9-]{4,18}$/;

  function pruneLivePresence(now = Date.now()): void {
    for (const [cid, entry] of livePresenceMap.entries()) {
      if (now - entry.lastSeen > PRESENCE_TTL_MS) {
        livePresenceMap.delete(cid);
      }
    }
  }

  function getMergedOnlinePlayersCount(): number {
    pruneLivePresence();
    const activeEntities = new Set<string>();
    for (const [cid, entry] of livePresenceMap.entries()) {
      const code = entry.playerCode;
      if (code && code !== 'OYN-KAYIT' && code !== 'OYN-LOCAL') {
        activeEntities.add(`p:${code}`);
      } else {
        activeEntities.add(`c:${cid}`);
      }
    }
    for (const meta of socketMeta.values()) {
      if (meta.playerCode && meta.playerCode !== 'OYN-KAYIT') {
        activeEntities.add(`p:${meta.playerCode}`);
      } else {
        activeEntities.add(`ws:${meta.playerCode}`);
      }
    }
    return activeEntities.size;
  }

  function generateCode(prefix: 'OYN' | 'ORT'): string {
    const token = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `${prefix}-${token}`;
  }

  function sanitizeLabel(input: unknown, fallback: string, maxLen = 36): string {
    if (typeof input !== 'string') return fallback;
    const trimmed = input.trim().slice(0, maxLen);
    return trimmed || fallback;
  }

  function recomputeMemberShares(room: PartnershipRoom): void {
    const total = room.members.reduce((acc, m) => acc + m.contributedCapital, 0);
    for (const m of room.members) {
      m.sharePct =
        total > 0
          ? Math.round((m.contributedCapital / total) * 100)
          : Math.round(100 / Math.max(1, room.members.length));
    }
  }

  function getServerStatsPayload() {
    const onlineCodes = new Set<string>();
    for (const meta of socketMeta.values()) {
      onlineCodes.add(meta.playerCode);
    }
    return {
      type: 'server:stats',
      onlinePlayersCount: Math.max(onlineCodes.size, getMergedOnlinePlayersCount()),
      wsPlayersCount: onlineCodes.size,
      activeRoomsCount: rooms.size,
      roomsSummary: Array.from(rooms.values()).map((r) => ({
        roomCode: r.roomCode,
        roomName: r.roomName,
        hostPlayerCode: r.hostPlayerCode,
        memberCount: r.members.length,
        sharedCapitalPool: r.sharedCapitalPool,
      })),
    };
  }

  function sendJson(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastServerStats(): void {
    const payload = getServerStatsPayload();
    for (const client of socketMeta.keys()) {
      sendJson(client, payload);
    }
  }

  function broadcastRoomState(roomCode: string): void {
    const room = rooms.get(roomCode);
    if (!room) return;
    const payload = {
      type: 'room:state',
      room,
    };
    for (const [client, meta] of socketMeta.entries()) {
      if (meta.roomCode === roomCode) {
        sendJson(client, payload);
      }
    }
    broadcastServerStats();
  }

  app.post('/api/presence/heartbeat', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawCid = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const clientId = SAFE_CLIENT_ID_RE.test(rawCid)
      ? rawCid
      : `anon-${crypto.randomBytes(4).toString('hex')}`;
    const rawCode = typeof body.playerCode === 'string' ? body.playerCode.trim().toUpperCase() : '';
    const playerCode = SAFE_CODE_RE.test(rawCode) ? rawCode : undefined;

    livePresenceMap.set(clientId, {
      lastSeen: Date.now(),
      playerCode,
    });
    const liveOnlineCount = getMergedOnlinePlayersCount();
    res.json({ ok: true, liveOnlineCount });
  });

  app.post('/api/presence/leave', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawCid = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    if (rawCid) {
      livePresenceMap.delete(rawCid);
    }
    res.json({ ok: true, liveOnlineCount: getMergedOnlinePlayersCount() });
  });

  app.get('/api/presence/count', (_req, res) => {
    res.json({ liveOnlineCount: getMergedOnlinePlayersCount() });
  });

  app.get('/api/server/status', (_req, res) => {
    res.json(getServerStatsPayload());
  });

  app.get('/googlebe5eafac464d43db.html', (_req, res) => {
    res.type('text/html').send('google-site-verification: googlebe5eafac464d43db.html');
  });

  app.get('/manifest.json', (_req, res) => {
    const prodManifest = path.resolve(__dirname, 'dist', 'manifest.json');
    const pubManifest = path.resolve(__dirname, 'public', 'manifest.json');
    const filePath =
      process.env.NODE_ENV === 'production' && fs.existsSync(prodManifest)
        ? prodManifest
        : pubManifest;
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(filePath);
  });

  app.get('/sw.js', (_req, res) => {
    const prodSw = path.resolve(__dirname, 'dist', 'sw.js');
    const pubSw = path.resolve(__dirname, 'public', 'sw.js');
    const filePath =
      process.env.NODE_ENV === 'production' && fs.existsSync(prodSw)
        ? prodSw
        : pubSw;
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(filePath);
  });

  app.get('/api/download-shortcut', (req, res) => {
    const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim();

    if (!/^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost)) {
      res.status(400).send('Gecersiz sunucu adresi.');
      return;
    }

    let targetUrl: string;
    try {
      const parsed = new URL(`${proto}://${rawHost}/`);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        res.status(400).send('Gecersiz protokol.');
        return;
      }
      targetUrl = parsed.toString();
    } catch {
      res.status(400).send('Adres olusturulamadi.');
      return;
    }

    const escapeHtmlAttr = (val: string) =>
      val
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const safeHref = escapeHtmlAttr(targetUrl);
    const safeJsUrl = JSON.stringify(targetUrl).replace(/</g, '\\u003c');

    const shortcutHtml = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="refresh" content="0;url=${safeHref}" />
    <title>MİZAN — Oyunu Aç</title>
    <style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#090E1C;color:#F8FAFC;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px;box-sizing:border-box}
      .card{max-width:380px;width:100%;background:#101A32;border:1px solid rgba(251,191,36,.35);border-radius:18px;padding:28px;text-align:center;box-shadow:0 18px 48px rgba(0,0,0,.45)}
      h1{margin:0 0 8px;font-size:22px;letter-spacing:.02em}
      p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#CBD5E1}
      a{display:inline-flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;padding:12px 16px;border-radius:12px;background:#10B981;color:#052E16;font-weight:800;font-size:14px;text-decoration:none}
      a:hover{background:#34D399}
    </style>
  </head>
  <body>
    <div class="card">
      <h1>MİZAN</h1>
      <p>Oyun tek tıkla açılıyor. Otomatik yönlendirme başlamazsa aşağıdaki düğmeye dokunun.</p>
      <a href="${safeHref}" rel="noopener noreferrer">MİZAN Oyununu Aç</a>
    </div>
    <script>window.location.replace(${safeJsUrl});</script>
  </body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="MIZAN-Kisayol.html"');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(shortcutHtml);
  });

  app.get('/api/download-game-html', (_req, res) => {
    const standalonePath = path.resolve(__dirname, 'dist-html', 'MIZAN-Oyunu.html');
    const prodStandalonePath = path.resolve(__dirname, 'dist', 'MIZAN-Oyunu.html');
    const filePath = fs.existsSync(standalonePath)
      ? standalonePath
      : fs.existsSync(prodStandalonePath)
        ? prodStandalonePath
        : '';

    if (!filePath) {
      res.status(503).send('Tek dosya HTML sürümü henüz hazırlanmadı.');
      return;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="MIZAN-Oyunu.html"');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build missing');
      }
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/bank-server' });

  wss.on('connection', (ws, req) => {
    let preferredFromQuery = '';
    try {
      const parsedUrl = new URL(req.url || '', 'http://localhost');
      const qCode = (parsedUrl.searchParams.get('code') || '').trim().toUpperCase();
      if (SAFE_CODE_RE.test(qCode)) {
        preferredFromQuery = qCode;
      }
    } catch {
      // Fallback to generated code
    }
    const initialCode = preferredFromQuery || generateCode('OYN');
    const existingRoomCode = playerToRoom.get(initialCode) ?? null;
    const meta: ConnectedSocketMeta = {
      playerCode: initialCode,
      bankName: 'MİZAN Katılım Bankası',
      founderName: 'Kurucu Genel Müdür',
      rating: 'AA',
      roomCode: existingRoomCode && rooms.has(existingRoomCode) ? existingRoomCode : null,
    };
    socketMeta.set(ws, meta);
    playerProfiles.set(initialCode, {
      bankName: meta.bankName,
      founderName: meta.founderName,
      rating: meta.rating,
    });
    sendJson(ws, {
      type: 'player:registered',
      playerCode: meta.playerCode,
    });
    sendJson(ws, getServerStatsPayload());

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      const eventType = typeof msg.type === 'string' ? msg.type : '';
      const currentMeta = socketMeta.get(ws);
      if (!currentMeta) return;

      if (eventType === 'player:register') {
        const preferred =
          typeof msg.preferredCode === 'string'
            ? msg.preferredCode.trim().toUpperCase()
            : '';
        const nextCode =
          preferred && SAFE_CODE_RE.test(preferred) ? preferred : currentMeta.playerCode;
        currentMeta.playerCode = nextCode;
        currentMeta.bankName = sanitizeLabel(msg.bankName, currentMeta.bankName, 36);
        currentMeta.founderName = sanitizeLabel(msg.founderName, currentMeta.founderName, 36);
        currentMeta.rating = sanitizeLabel(msg.rating, 'AA', 6);
        playerProfiles.set(nextCode, {
          bankName: currentMeta.bankName,
          founderName: currentMeta.founderName,
          rating: currentMeta.rating,
        });

        const existingRoomCode = playerToRoom.get(nextCode);
        if (existingRoomCode && rooms.has(existingRoomCode)) {
          currentMeta.roomCode = existingRoomCode;
          const rm = rooms.get(existingRoomCode)!;
          const m = rm.members.find((x) => x.playerCode === nextCode);
          if (m) {
            m.online = true;
            m.bankName = currentMeta.bankName;
            m.founderName = currentMeta.founderName;
            m.rating = currentMeta.rating;
          }
          broadcastRoomState(existingRoomCode);
        }

        sendJson(ws, {
          type: 'player:registered',
          playerCode: currentMeta.playerCode,
        });
        broadcastServerStats();
        return;
      }

      if (eventType === 'room:create') {
        const roomName = sanitizeLabel(
          msg.roomName,
          `${currentMeta.bankName} Konsorsiyumu`,
          44
        );
        let roomCode = generateCode('ORT');
        while (rooms.has(roomCode)) {
          roomCode = generateCode('ORT');
        }
        const room: PartnershipRoom = {
          roomCode,
          roomName,
          hostPlayerCode: currentMeta.playerCode,
          sharedCapitalPool: 0,
          totalDistributedProfit: 0,
          members: [
            {
              playerCode: currentMeta.playerCode,
              bankName: currentMeta.bankName,
              founderName: currentMeta.founderName,
              rating: currentMeta.rating,
              contributedCapital: 0,
              sharePct: 100,
              online: true,
            },
          ],
          activeDeals: [
            {
              id: `deal-${Date.now()}`,
              title: 'Anadolu Solar & Lojistik Sendikasyon Fonu',
              targetCapital: 1_500_000,
              fundedAmount: 0,
              expectedReturnPct: 24,
              status: 'acik',
              creatorCode: currentMeta.playerCode,
            },
          ],
          messages: [
            {
              id: `sys-${Date.now()}`,
              senderCode: 'SUNUCU',
              senderBank: 'MİZAN Ağ Merkezi',
              text: `${currentMeta.bankName} (${currentMeta.playerCode}) online ortaklık odasını açtı.`,
              createdAt: new Date().toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          ],
        };
        rooms.set(roomCode, room);
        currentMeta.roomCode = roomCode;
        playerToRoom.set(currentMeta.playerCode, roomCode);
        broadcastRoomState(roomCode);
        return;
      }

      if (eventType === 'room:join') {
        const target =
          typeof msg.targetCode === 'string'
            ? msg.targetCode.trim().toUpperCase()
            : '';
        if (!SAFE_CODE_RE.test(target)) {
          sendJson(ws, {
            type: 'server:error',
            message: 'Geçersiz Oda veya Oyuncu Kodu formatı.',
          });
          return;
        }
        const resolvedRoomCode = rooms.has(target)
          ? target
          : playerToRoom.get(target) ?? null;
        if (!resolvedRoomCode || !rooms.has(resolvedRoomCode)) {
          sendJson(ws, {
            type: 'server:error',
            message: `${target} koduna bağlı aktif bir ortaklık odası bulunamadı.`,
          });
          return;
        }
        const room = rooms.get(resolvedRoomCode)!;
        const already = room.members.find(
          (m) => m.playerCode === currentMeta.playerCode
        );
        if (!already) {
          room.members.push({
            playerCode: currentMeta.playerCode,
            bankName: currentMeta.bankName,
            founderName: currentMeta.founderName,
            rating: currentMeta.rating,
            contributedCapital: 0,
            sharePct: 0,
            online: true,
          });
          recomputeMemberShares(room);
          room.messages.push({
            id: `join-${Date.now()}`,
            senderCode: 'SUNUCU',
            senderBank: 'MİZAN Ağ Merkezi',
            text: `${currentMeta.bankName} (${currentMeta.playerCode}) ortaklığa katıldı.`,
            createdAt: new Date().toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          });
        } else {
          already.online = true;
          already.bankName = currentMeta.bankName;
          already.founderName = currentMeta.founderName;
          already.rating = currentMeta.rating;
        }
        currentMeta.roomCode = resolvedRoomCode;
        playerToRoom.set(currentMeta.playerCode, resolvedRoomCode);
        broadcastRoomState(resolvedRoomCode);
        return;
      }

      if (eventType === 'room:contribute' && currentMeta.roomCode) {
        const room = rooms.get(currentMeta.roomCode);
        if (!room) return;
        const rawAmount = Number(msg.amount);
        if (!Number.isFinite(rawAmount) || rawAmount < 50_000 || rawAmount > 5_000_000) {
          return;
        }
        const amount = Math.round(rawAmount);
        const member = room.members.find(
          (m) => m.playerCode === currentMeta.playerCode
        );
        if (!member) return;
        member.contributedCapital += amount;
        room.sharedCapitalPool += amount;
        recomputeMemberShares(room);

        // Apply toward open consortium deal if present
        const openDeal = room.activeDeals.find((d) => d.status === 'acik');
        if (openDeal) {
          openDeal.fundedAmount += amount;
          if (openDeal.fundedAmount >= openDeal.targetCapital) {
            openDeal.status = 'tamamlandi';
            const totalReturn = Math.round(
              openDeal.targetCapital * (1 + openDeal.expectedReturnPct / 100)
            );
            room.totalDistributedProfit += totalReturn - openDeal.targetCapital;
            room.messages.push({
              id: `deal-done-${Date.now()}`,
              senderCode: 'SUNUCU',
              senderBank: 'Sendikasyon Kâr Dağıtımı',
              text: `${openDeal.title} tamamlandı! Ortaklara toplam ₺${totalReturn.toLocaleString('tr-TR')} pay dağıtıldı.`,
              createdAt: new Date().toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            });
            for (const [client, cMeta] of socketMeta.entries()) {
              if (cMeta.roomCode === room.roomCode) {
                const rmMember = room.members.find(
                  (m) => m.playerCode === cMeta.playerCode
                );
                if (rmMember && rmMember.sharePct > 0) {
                  const payout = Math.round((totalReturn * rmMember.sharePct) / 100);
                  sendJson(client, {
                    type: 'room:payout',
                    amount: payout,
                    dealTitle: openDeal.title,
                  });
                }
              }
            }
          }
        }

        room.messages.push({
          id: `cap-${Date.now()}`,
          senderCode: currentMeta.playerCode,
          senderBank: currentMeta.bankName,
          text: `Ortaklık havuzuna ₺${amount.toLocaleString('tr-TR')} sermaye aktardı.`,
          createdAt: new Date().toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
        broadcastRoomState(room.roomCode);
        return;
      }

      if (eventType === 'room:launch_deal' && currentMeta.roomCode) {
        const room = rooms.get(currentMeta.roomCode);
        if (!room) return;
        const title = sanitizeLabel(
          msg.title,
          'Yeni Murabaha Konsorsiyum İhalesi',
          60
        );
        const target = Math.max(
          250_000,
          Math.min(5_000_000, Math.round(Number(msg.targetCapital) || 1_000_000))
        );
        const returnPct = Math.max(
          10,
          Math.min(40, Math.round(Number(msg.expectedReturnPct) || 22))
        );
        room.activeDeals.unshift({
          id: `deal-${Date.now()}`,
          title,
          targetCapital: target,
          fundedAmount: 0,
          expectedReturnPct: returnPct,
          status: 'acik',
          creatorCode: currentMeta.playerCode,
        });
        room.activeDeals = room.activeDeals.slice(0, 6);
        broadcastRoomState(room.roomCode);
        return;
      }

      if (eventType === 'room:chat' && currentMeta.roomCode) {
        const room = rooms.get(currentMeta.roomCode);
        if (!room) return;
        const text = sanitizeLabel(msg.text, '', 220);
        if (!text) return;
        room.messages.push({
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderCode: currentMeta.playerCode,
          senderBank: currentMeta.bankName,
          text,
          createdAt: new Date().toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
        room.messages = room.messages.slice(-40);
        broadcastRoomState(room.roomCode);
        return;
      }

      if (eventType === 'room:leave' && currentMeta.roomCode) {
        const roomCode = currentMeta.roomCode;
        const room = rooms.get(roomCode);
        if (room) {
          room.members = room.members.filter(
            (m) => m.playerCode !== currentMeta.playerCode
          );
          recomputeMemberShares(room);
          if (room.members.length === 0) {
            rooms.delete(roomCode);
          } else {
            broadcastRoomState(roomCode);
          }
        }
        playerToRoom.delete(currentMeta.playerCode);
        currentMeta.roomCode = null;
        sendJson(ws, { type: 'room:left' });
        broadcastServerStats();
      }
    });

    ws.on('close', () => {
      const leaving = socketMeta.get(ws);
      socketMeta.delete(ws);
      if (leaving?.roomCode) {
        const room = rooms.get(leaving.roomCode);
        if (room) {
          const member = room.members.find(
            (m) => m.playerCode === leaving.playerCode
          );
          if (member) member.online = false;
          broadcastRoomState(leaving.roomCode);
        }
      } else {
        broadcastServerStats();
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
