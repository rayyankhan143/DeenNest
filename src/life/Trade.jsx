// The caravan: trade with other towns (worker/life.js /market, /trip, /trade).
// Pick a town, send your caravan there (1 energy), then buy what it makes
// cheaply and sell what it needs. Prices come from the server; rules.js
// explains how they are worked out.
import { useEffect, useState } from "react";
import { GOODS, GOOD_KEYS, TRIP_ENERGY } from "./rules.js";
import { lifeMarket } from "./api.js";

const list = (keys) => keys.map((g) => `${GOODS[g].emoji} ${GOODS[g].label}`).join(", ");

export default function Trade({ game, act, busy, err, setErr, onClose, Modal }) {
  const [market, setMarket] = useState(null);
  const [pick, setPick] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    lifeMarket().then((d) => setMarket(d.market)).catch((e) => setLoadErr(e.message));
  }, []);
  const towns = market?.towns || [];
  const town = towns.find((t) => t.id === pick) || towns.find((t) => t.here) || towns[0];
  const store = game.store || {};
  const used = GOOD_KEYS.reduce((a, g) => a + (store[g] || 0), 0);
  const run = async (path, body) => {
    setNote("");
    const d = await act(path, body);
    if (d?.market) setMarket(d.market);
    if (d?.total) setNote(`${body.side === "sell" ? "Sold for" : "Paid"} ${d.total} 🪙`);
  };
  return (
    <Modal wide onClose={onClose}>
      <div className="lf-trade">
        <h2>🐪 The caravan</h2>
        <p className="small muted">Send your caravan to a town (⚡{TRIP_ENERGY}), then buy and sell there for the rest of today. Each town sells what it makes cheaply and pays well for what it needs. The more you sell of one thing, the less they pay.</p>
        <div className="lf-store" aria-label="Your storeroom">
          <b>Your storeroom {used}/{game.storeCap}</b>
          {GOOD_KEYS.map((g) => <span key={g} className={"lf-good" + (store[g] ? "" : " none")}>{GOODS[g].emoji} {store[g] || 0}</span>)}
          <span className="lf-good gold">🪙 {game.coins}</span>
          <span className="lf-good">⚡ {game.energy.left}</span>
        </div>
        {loadErr && <p className="lf-err">{loadErr}</p>}
        {!market && !loadErr && <p className="muted">The caravan master is checking the roads…</p>}
        {market && (
          <>
            <div className="lf-towns" role="tablist">
              {towns.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={town?.id === t.id} className={"lf-town" + (town?.id === t.id ? " on" : "")} onClick={() => { setPick(t.id); setNote(""); setErr(""); }}>
                  <span aria-hidden="true">{t.emoji}</span>{t.name}{t.here && <i>✓ here</i>}
                </button>
              ))}
            </div>
            {town && (
              <div className="lf-town-card">
                <p className="lf-town-blurb"><b>{town.emoji} {town.name}</b> {town.blurb}</p>
                <p className="small"><b>Makes:</b> {town.makes.length ? list(town.makes) : "nothing much yet"} · <b>Needs:</b> {list(town.wants)}</p>
                {!town.here && (
                  <button type="button" className="btn btn-primary" disabled={busy || game.energy.left < TRIP_ENERGY} onClick={() => run("trip", { town: town.id })}>
                    🐪 Send the caravan to {town.name} (⚡{TRIP_ENERGY})
                  </button>
                )}
                {!town.here && game.energy.left < TRIP_ENERGY && <p className="lf-err">No energy left today for a trip.</p>}
                <table className="lf-prices">
                  <thead><tr><th>Good</th><th>You have</th><th>They sell at</th><th>They buy at</th></tr></thead>
                  <tbody>
                    {GOOD_KEYS.map((g) => {
                      const p = town.prices[g];
                      const have = store[g] || 0;
                      const tag = town.makes.includes(g) ? "cheap" : town.wants.includes(g) ? "wanted" : "";
                      return (
                        <tr key={g} className={tag}>
                          <td>{GOODS[g].emoji} {GOODS[g].label}{tag && <small> {tag === "cheap" ? "· cheap here" : "· wanted here"}</small>}</td>
                          <td>{have}</td>
                          <td>
                            <span className="lf-price">{p.buy} 🪙</span>
                            {town.here && <span className="lf-btns">
                              <button type="button" disabled={busy || game.coins < p.buy || used >= game.storeCap} onClick={() => run("trade", { town: town.id, good: g, side: "buy", qty: 1 })}>Buy 1</button>
                              <button type="button" disabled={busy || game.coins < p.buy * 5 || used + 5 > game.storeCap} onClick={() => run("trade", { town: town.id, good: g, side: "buy", qty: 5 })}>Buy 5</button>
                            </span>}
                          </td>
                          <td>
                            <span className="lf-price">{p.sell} 🪙</span>
                            {town.here && <span className="lf-btns">
                              <button type="button" disabled={busy || have < 1} onClick={() => run("trade", { town: town.id, good: g, side: "sell", qty: 1 })}>Sell 1</button>
                              <button type="button" disabled={busy || have < 2} onClick={() => run("trade", { town: town.id, good: g, side: "sell", qty: Math.min(20, have) })}>Sell {Math.min(20, have) || "all"}</button>
                            </span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {note && <p className="lf-trade-note" aria-live="polite">{note}</p>}
                {err && <p className="lf-err">{err}</p>}
              </div>
            )}
            <p className="small muted">Friends' and family's villages show up here too. Their prices depend on what they have built. Trading never takes anything from them.</p>
          </>
        )}
      </div>
    </Modal>
  );
}
