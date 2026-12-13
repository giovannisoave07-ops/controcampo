const { AccessToken, RoomServiceClient } = require('livekit-server-sdk');

const utente = require('./_utente');

module.exports = async (req, res) => {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  const stanza = String(req.query.stanza || '');
  if (!url || !key || !secret) return res.status(500).json({ errore: 'Chiavi mancanti su Vercel' });
  if (!/^[a-z0-9-]{8,40}$/.test(stanza)) return res.status(400).json({ errore: 'Stanza non valida' });
  try {
    const u = await utente(req);
    if (!u) return res.status(401).json({ errore: 'Devi accedere' });
    if (stanza.startsWith('app-')) {
      const id = Number(stanza.slice(4));
      if (!Number.isInteger(id)) return res.status(400).json({ errore: 'Stanza non valida' });
      const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/appuntamenti?select=id&id=eq.${id}&or=(autore.eq.${u.id},spalla.eq.${u.id})`,
        { headers: { apikey: process.env.SUPABASE_KEY, Authorization: req.headers.authorization } });
      if (!r.ok || !(await r.json()).length) return res.status(403).json({ errore: 'Non è il tuo appuntamento' });
    }
    await new RoomServiceClient(url.replace('wss://', 'https://'), key, secret)
      .createRoom({ name: stanza, maxParticipants: 2 });
    const t = new AccessToken(key, secret, { identity: u.id, ttl: '2h' });
    t.addGrant({ roomJoin: true, room: stanza });
    res.status(200).json({ url, token: await t.toJwt() });
  } catch (e) {
    res.status(500).json({ errore: 'LiveKit non risponde: controlla le chiavi' });
  }
};
