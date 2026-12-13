const { AccessToken, RoomServiceClient } = require('livekit-server-sdk');

module.exports = async (req, res) => {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  const stanza = String(req.query.stanza || '');
  if (!url || !key || !secret) return res.status(500).json({ errore: 'Chiavi mancanti su Vercel' });
  if (!/^[a-z0-9-]{8,40}$/.test(stanza)) return res.status(400).json({ errore: 'Stanza non valida' });
  try {
    await new RoomServiceClient(url.replace('wss://', 'https://'), key, secret)
      .createRoom({ name: stanza, maxParticipants: 2 });
    const t = new AccessToken(key, secret, { identity: crypto.randomUUID(), ttl: '2h' });
    t.addGrant({ roomJoin: true, room: stanza });
    res.status(200).json({ url, token: await t.toJwt() });
  } catch (e) {
    res.status(500).json({ errore: 'LiveKit non risponde: controlla le chiavi' });
  }
};
