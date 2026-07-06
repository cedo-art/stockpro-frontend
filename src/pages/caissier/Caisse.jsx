import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../../api/axios';

const MODES_PAIEMENT = [
  { id: 'especes', label: 'Espèces', icon: '💵' },
  { id: 'mobile_money', label: 'Mobile Money', icon: '📱' },
  { id: 'credit', label: 'Crédit', icon: '📋' },
];

export default function CaisseCaissier() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissement, setEtablissement] = useState(null);
  const [produits, setProduits] = useState([]);
  const [kits, setKits] = useState([]);
  const [panier, setPanier] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [ongletProduit, setOngletProduit] = useState('produits');
  const [modePaiement, setModePaiement] = useState('especes');
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState('');
  const [onglet, setOnglet] = useState('caisse');
  const [ventes, setVentes] = useState([]);
  const [chargementVente, setChargementVente] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const chargerDonnees = async () => {
    try {
      const etabRes = await API.get('/etablissements/' + utilisateur?.etablissement_id);
            setEtablissement(etabRes.data.etablissement);
      const [produitsRes, kitsRes, ventesRes] = await Promise.all([
        API.get('/produits'),
        API.get('/kits'),
        API.get('/ventes'),
      ]);
      setProduits(produitsRes.data.produits || []);
      setKits(kitsRes.data.kits || []);
      setVentes(ventesRes.data.ventes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const ajouterAuPanier = (item, type) => {
    const existe = panier.find(p => p.id === item.id && p.type === type);
    if (existe) {
      setPanier(panier.map(p =>
        p.id === item.id && p.type === type ? { ...p, quantite: p.quantite + 1 } : p
      ));
    } else {
      setPanier([...panier, {
        id: item.id, type,
        nom: item.nom,
        prix: parseFloat(type === 'produit' ? item.prix : item.prix_kit),
        quantite: 1,
        stock: type === 'produit' ? item.quantite : 999,
        image: item.image_principale || null,
        unite: item.unite || ''
      }]);
    }
  };

  const modifierQuantite = (id, type, delta) => {
    setPanier(panier.map(p => {
      if (p.id === id && p.type === type) {
        const nq = p.quantite + delta;
        if (nq <= 0) return null;
        if (nq > p.stock) {
          showMessage('⚠️ Stock insuffisant pour "' + p.nom + '"');
          return p;
        }
        return { ...p, quantite: nq };
      }
      return p;
    }).filter(Boolean));
  };

  const total = panier.reduce((s, p) => s + parseFloat(p.prix) * p.quantite, 0);

  const validerVente = async () => {
    if (panier.length === 0) {
      showMessage('⚠️ Le panier est vide !');
      return;
    }
    setChargementVente(true);
    try {
      const produits_v = panier.filter(p => p.type === 'produit').map(p => ({ produit_id: p.id, quantite: p.quantite }));
      const kits_v = panier.filter(p => p.type === 'kit').map(p => ({ kit_id: p.id, quantite: p.quantite }));
      await API.post('/ventes', {
        etablissement_id: utilisateur.etablissement_id,
        mode_paiement: modePaiement,
        produits: produits_v,
        kits: kits_v,
      });
      showMessage('✅ Vente enregistrée avec succès !');
      setPanier([]);
      chargerDonnees();
    } catch (err) {
      showMessage('❌ ' + (err.response?.data?.message || 'Erreur lors de la vente'));
    } finally {
      setChargementVente(false);
    }
  };

  // Stats aujourd'hui
  const ventesJour = ventes.filter(v =>
    new Date(v.created_at).toDateString() === new Date().toDateString() &&
    v.statut === 'validee'
  );
  const caJour = ventesJour.reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);
  const especesJour = ventesJour.filter(v => v.mode_paiement === 'especes').reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);
  const mobileJour = ventesJour.filter(v => v.mode_paiement === 'mobile_money').reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);

  const produitsFiltres = produits.filter(p =>
    p.nom.toLowerCase().includes(recherche.toLowerCase()) ||
    (p.code_barre && p.code_barre.includes(recherche))
  );

  const kitsFiltres = kits.filter(k =>
    k.nom.toLowerCase().includes(recherche.toLowerCase()) && k.actif
  );

  if (chargement) return <div style={styles.chargement}>⏳ Chargement...</div>;

  return (
    <div style={styles.container}>

      {/* SIDEBAR */}
      <div style={styles.sidebar}>
       <div style={styles.sidebarLogo}>
  {etablissement ? (
    <div style={{
      width: 42, height: 42, borderRadius: 10, flexShrink: 0,
      background: 'linear-gradient(135deg, #7B1FA2, #4A148C)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'white', fontWeight: 'bold', fontSize: 14
    }}>
      {etablissement.nom.split(' ').map(m => m[0]).join('').substring(0, 2).toUpperCase()}
    </div>
  ) : (
    <span style={{ fontSize: 28 }}>📦</span>
  )}
  <div style={{ flex: 1, minWidth: 0 }}>
    <div style={{ ...styles.sidebarLogoText, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {etablissement?.nom || 'StockPro'}
    </div>
    <div style={styles.sidebarLogoSub}>
      {etablissement ? etablissement.type + ' • ' + (etablissement.adresse || '') : 'Caissier'}
    </div>
  </div>
</div>

        <nav style={styles.nav}>
          {[
            { icon: '🛒', label: 'Caisse', id: 'caisse' },
            { icon: '📋', label: 'Mes ventes', id: 'ventes' },
          ].map((item, i) => (
            <div key={i} onClick={() => setOnglet(item.id)} style={{
              ...styles.navItem,
              background: onglet === item.id ? 'rgba(0,200,83,0.2)' : 'transparent',
              borderLeft: onglet === item.id ? '3px solid #00C853' : '3px solid transparent'
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>

        {/* RÉSUMÉ DU JOUR */}
        <div style={styles.resumeJour}>
          <div style={styles.resumeJourTitre}>📊 Aujourd'hui</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: 'white', fontWeight: 'bold', fontSize: 20 }}>{ventesJour.length}</div>
              <div style={{ color: '#888', fontSize: 11 }}>ventes</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#00C853', fontWeight: 'bold', fontSize: 16 }}>{parseInt(caJour).toLocaleString()}</div>
              <div style={{ color: '#888', fontSize: 11 }}>FCFA</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#888', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8 }}>
            <span>💵 {parseInt(especesJour).toLocaleString()} F</span>
            <span>📱 {parseInt(mobileJour).toLocaleString()} F</span>
          </div>
        </div>

        <div style={styles.sidebarUser}>
          <div style={styles.sidebarUserInfo}>
            <div style={styles.sidebarUserAvatar}>
              {utilisateur?.prenom?.[0]}{utilisateur?.nom?.[0]}
            </div>
            <div>
              <div style={styles.sidebarUserNom}>{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div style={styles.sidebarUserRole}>🔵 Caissier</div>
            </div>
          </div>
          <button onClick={() => { deconnecter(); navigate('/login'); }}
            style={styles.boutonDeconnexion}>🚪 Déconnexion</button>
        </div>
      </div>

      {/* CONTENU */}
      <div style={styles.contenu}>

        {message && (
          <div style={{
            ...styles.messageBox,
            background: message.startsWith('✅') ? '#E8F5E9' : message.startsWith('⚠️') ? '#FFF3E0' : '#FFEBEE',
            color: message.startsWith('✅') ? '#00C853' : message.startsWith('⚠️') ? '#FF6D00' : '#D50000'
          }}>{message}</div>
        )}

        {/* ── CAISSE ── */}
        {onglet === 'caisse' && (
          <div style={styles.caisseLayout}>

            {/* GAUCHE — PRODUITS */}
            <div style={styles.caisseGauche}>
              <input type="text"
                placeholder="🔍 Rechercher un produit ou scanner un code..."
                value={recherche} onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput}
              />

              <div style={styles.onglets}>
                {[
                  { id: 'produits', label: '📦 Produits (' + produitsFiltres.length + ')' },
                  { id: 'kits', label: '🎁 Kits (' + kitsFiltres.length + ')' },
                ].map(o => (
                  <button key={o.id} onClick={() => setOngletProduit(o.id)} style={{
                    ...styles.ongletBtn,
                    background: ongletProduit === o.id ? '#1A1A2E' : '#F5F7FA',
                    color: ongletProduit === o.id ? 'white' : '#666'
                  }}>{o.label}</button>
                ))}
              </div>

              {/* GRILLE PRODUITS */}
              {ongletProduit === 'produits' && (
                <div style={styles.grilleProduits}>
                  {produitsFiltres.length === 0 ? (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: '#888' }}>
                      <div style={{ fontSize: 40 }}>📦</div>
                      <p>Aucun produit trouvé</p>
                    </div>
                  ) : (
                    produitsFiltres.map((p, i) => (
                      <div key={i}
                        onClick={() => p.quantite > 0 ? ajouterAuPanier(p, 'produit') : null}
                        style={{
                          ...styles.produitCard,
                          opacity: p.quantite === 0 ? 0.5 : 1,
                          cursor: p.quantite === 0 ? 'not-allowed' : 'pointer',
                        }}
                        onMouseEnter={e => { if (p.quantite > 0) e.currentTarget.style.transform = 'scale(1.02)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        {p.image_principale ? (
                          <img src={'http://localhost:5000/uploads/produits/' + p.image_principale.replace(/\\/g, '/').split('/').pop()}
                            alt="produit" style={{ width: 70, height: 70, borderRadius: 10, objectFit: 'cover', marginBottom: 8 }} />
                        ) : (
                          <div style={{ fontSize: 36, marginBottom: 8 }}>🍺</div>
                        )}
                        <div style={styles.produitNom}>{p.nom}</div>
                        <div style={styles.produitPrix}>{parseInt(p.prix).toLocaleString()} FCFA</div>
                        <div style={{
                          fontSize: 11, marginTop: 4, fontWeight: 'bold',
                          color: p.quantite === 0 ? '#D50000' : p.quantite <= p.seuil_alerte ? '#FF6D00' : '#00C853'
                        }}>
                          {p.quantite === 0 ? '🔴 Rupture' : 'Stock: ' + p.quantite + ' ' + p.unite}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* GRILLE KITS */}
              {ongletProduit === 'kits' && (
                <div style={styles.grilleProduits}>
                  {kitsFiltres.length === 0 ? (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: '#888' }}>
                      <div style={{ fontSize: 40 }}>🎁</div>
                      <p>Aucun kit trouvé</p>
                    </div>
                  ) : (
                    kitsFiltres.map((kit, i) => (
                      <div key={i} onClick={() => ajouterAuPanier(kit, 'kit')}
                        style={styles.produitCard}
                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        <div style={{ fontSize: 36, marginBottom: 8 }}>🎁</div>
                        <div style={styles.produitNom}>{kit.nom}</div>
                        <div style={styles.produitPrix}>{parseInt(kit.prix_kit).toLocaleString()} FCFA</div>
                        <div style={{ color: '#888', fontSize: 11, marginTop: 4 }}>
                          {(kit.produits || []).length} produit(s)
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* DROITE — PANIER */}
            <div style={styles.caisseDroite}>
              <h2 style={styles.panierTitre}>
                🧾 Panier ({panier.length} article{panier.length > 1 ? 's' : ''})
              </h2>

              {panier.length === 0 ? (
                <div style={styles.panierVide}>
                  <div style={{ fontSize: 56 }}>🛒</div>
                  <p style={{ color: '#888', fontSize: 14, marginTop: 12 }}>Cliquez sur un produit pour l'ajouter</p>
                </div>
              ) : (
                <>
                  <div style={styles.panierListe}>
                    {panier.map((item, i) => (
                      <div key={i} style={styles.panierItem}>
                        <div style={{ flex: 1 }}>
                          <div style={styles.panierItemNom}>
                            {item.type === 'kit' ? '🎁 ' : '📦 '}{item.nom}
                          </div>
                          <div style={{ color: '#888', fontSize: 11 }}>
                            {parseInt(item.prix).toLocaleString()} F/unité
                          </div>
                        </div>
                        <div style={styles.panierItemControles}>
                          <button onClick={() => modifierQuantite(item.id, item.type, -1)} style={styles.btnQte}>−</button>
                          <span style={styles.panierItemQte}>{item.quantite}</span>
                          <button onClick={() => modifierQuantite(item.id, item.type, 1)} style={styles.btnQte}>+</button>
                        </div>
                        <div style={{ fontWeight: 'bold', color: '#00C853', fontSize: 13, minWidth: 65, textAlign: 'right' }}>
                          {parseInt(item.prix * item.quantite).toLocaleString()} F
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={styles.panierTotal}>
                    <span>TOTAL</span>
                    <span style={{ color: '#00C853', fontSize: 22, fontWeight: 'bold' }}>
                      {parseInt(total).toLocaleString()} FCFA
                    </span>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontWeight: 'bold', color: '#333', fontSize: 13, marginBottom: 8 }}>
                      💳 Mode de paiement
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {MODES_PAIEMENT.map(mode => (
                        <button key={mode.id} onClick={() => setModePaiement(mode.id)} style={{
                          flex: 1, padding: '8px 4px', borderRadius: 8, cursor: 'pointer',
                          fontWeight: 'bold', fontSize: 11,
                          background: modePaiement === mode.id ? '#1A1A2E' : '#F5F7FA',
                          color: modePaiement === mode.id ? 'white' : '#666',
                          border: modePaiement === mode.id ? '2px solid #00C853' : '2px solid transparent'
                        }}>{mode.icon} {mode.label}</button>
                      ))}
                    </div>
                  </div>

                  <button onClick={validerVente} disabled={chargementVente} style={{
                    width: '100%', padding: '14px',
                    background: chargementVente ? '#ccc' : 'linear-gradient(135deg, #00C853, #00E676)',
                    color: 'white', border: 'none', borderRadius: 12,
                    cursor: chargementVente ? 'not-allowed' : 'pointer',
                    fontWeight: 'bold', fontSize: 14, marginBottom: 8
                  }}>
                    {chargementVente ? '⏳ En cours...' : '✅ VALIDER LA VENTE — ' + parseInt(total).toLocaleString() + ' FCFA'}
                  </button>

                  <button onClick={() => setPanier([])} style={{
                    width: '100%', padding: '10px', background: '#FFEBEE',
                    color: '#D50000', border: 'none', borderRadius: 12, cursor: 'pointer', fontSize: 13
                  }}>🗑️ Vider le panier</button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── MES VENTES ── */}
        {onglet === 'ventes' && (
          <div style={{ padding: 24 }}>
            {/* STATS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
              {[
                { icon: '💰', label: 'CA aujourd\'hui', valeur: parseInt(caJour).toLocaleString() + ' F', couleur: '#00C853', bg: '#E8F5E9' },
                { icon: '🛒', label: 'Nb ventes', valeur: ventesJour.length, couleur: '#2979FF', bg: '#E3F2FD' },
                { icon: '💵', label: 'Espèces', valeur: parseInt(especesJour).toLocaleString() + ' F', couleur: '#FF6D00', bg: '#FFF3E0' },
                { icon: '📱', label: 'Mobile Money', valeur: parseInt(mobileJour).toLocaleString() + ' F', couleur: '#7B1FA2', bg: '#F3E5F5' },
              ].map((stat, i) => (
                <div key={i} style={{ background: stat.bg, borderRadius: 12, padding: 20, textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                  <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            {/* TABLEAU VENTES */}
            <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <h2 style={{ fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 }}>
                📋 Mes ventes du jour ({ventesJour.length})
              </h2>
              {ventes.filter(v => new Date(v.created_at).toDateString() === new Date().toDateString()).length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                  <div style={{ fontSize: 48 }}>🛒</div>
                  <p>Aucune vente aujourd'hui</p>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#1A1A2E' }}>
                      {['Facture', 'Montant', 'Paiement', 'Statut', 'Heure'].map((h, i) => (
                        <th key={i} style={{ padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ventes
                      .filter(v => new Date(v.created_at).toDateString() === new Date().toDateString())
                      .map((v, i) => (
                        <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                          <td style={{ padding: '10px 14px', fontSize: 13 }}>
                            <span style={{ fontFamily: 'monospace', color: '#2979FF', fontWeight: 'bold' }}>
                              {v.numero_facture || '#' + v.id}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', fontSize: 13 }}>
                            <span style={{ fontWeight: 'bold', color: '#00C853', fontSize: 15 }}>
                              {parseInt(v.montant_total).toLocaleString() + ' F'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', fontSize: 13 }}>
                            {v.mode_paiement === 'especes' ? '💵 Espèces' : v.mode_paiement === 'mobile_money' ? '📱 Mobile Money' : '📋 Crédit'}
                          </td>
                          <td style={{ padding: '10px 14px', fontSize: 13 }}>
                            <span style={{
                              padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 'bold',
                              background: v.statut === 'validee' ? '#E8F5E9' : '#FFEBEE',
                              color: v.statut === 'validee' ? '#00C853' : '#D50000'
                            }}>
                              {v.statut === 'validee' ? '✅ Validée' : '🚫 Annulée'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', fontSize: 12, color: '#888' }}>
                            {new Date(v.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  chargement: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 24, color: '#666' },
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: { width: 240, background: '#1A1A2E', display: 'flex', flexDirection: 'column', padding: '24px 0', position: 'fixed', height: '100vh', overflowY: 'auto' },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' },
  sidebarLogoText: { color: '#00C853', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0' },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', color: 'white', cursor: 'pointer', fontSize: 14 },
  resumeJour: { margin: '16px', padding: '14px', background: 'rgba(0,200,83,0.1)', borderRadius: 10, border: '1px solid rgba(0,200,83,0.3)' },
  resumeJourTitre: { color: '#00C853', fontSize: 12, fontWeight: 'bold', marginBottom: 10 },
  sidebarUser: { padding: '16px 20px', marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)' },
  sidebarUserInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sidebarUserAvatar: { width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #00C853, #00E676)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: 13 },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#00838F ', fontSize: 11 },
  boutonDeconnexion: { width: '100%', padding: '8px', background: 'rgba(213,0,0,0.2)', color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  contenu: { marginLeft: 240, flex: 1, background: '#F5F7FA', minHeight: '100vh' },
  messageBox: { padding: '14px 20px', fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  caisseLayout: { display: 'flex', height: '100vh' },
  caisseGauche: { flex: 1, padding: 20, overflowY: 'auto', background: '#F5F7FA' },
  caisseDroite: { width: 340, background: 'white', padding: 20, display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 12px rgba(0,0,0,0.08)', overflowY: 'auto' },
  rechercheInput: { width: '100%', padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 16 },
  onglets: { display: 'flex', gap: 8, marginBottom: 16 },
  ongletBtn: { flex: 1, padding: '10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: 13 },
  grilleProduits: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 },
  produitCard: { background: 'white', borderRadius: 12, padding: 14, textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', transition: 'transform 0.15s', cursor: 'pointer' },
  produitNom: { fontWeight: 'bold', color: '#1A1A2E', fontSize: 13, marginBottom: 4 },
  produitPrix: { color: '#00C853', fontWeight: 'bold', fontSize: 14 },
  panierTitre: { fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16, paddingBottom: 12, borderBottom: '2px solid #F0F0F0' },
  panierVide: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  panierListe: { flex: 1, overflowY: 'auto', marginBottom: 12 },
  panierItem: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', borderBottom: '1px solid #F0F0F0' },
  panierItemNom: { fontWeight: 'bold', color: '#1A1A2E', fontSize: 13 },
  panierItemControles: { display: 'flex', alignItems: 'center', gap: 6 },
  btnQte: { width: 26, height: 26, borderRadius: '50%', border: 'none', background: '#F0F0F0', cursor: 'pointer', fontWeight: 'bold', fontSize: 16 },
  panierItemQte: { fontWeight: 'bold', fontSize: 15, minWidth: 20, textAlign: 'center' },
  panierTotal: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderTop: '2px solid #F0F0F0', fontWeight: 'bold', fontSize: 16, marginBottom: 14 },
};