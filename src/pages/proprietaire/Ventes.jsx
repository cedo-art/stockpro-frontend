import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
  { icon: '👥', label: 'Employés', path: '/proprietaire/employes' },
  { icon: '📦', label: 'Produits', path: '/proprietaire/produits' },
  { icon: '🎁', label: 'Kits', path: '/proprietaire/kits' },
  { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks' },
  { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes', actif: true },
];

const MODES_PAIEMENT = {
  especes: { label: 'Espèces', icon: '💵' },
  mobile_money: { label: 'Mobile Money', icon: '📱' },
  credit: { label: 'Crédit', icon: '📋' },
};

export default function VentesProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [etabSelectionne, setEtabSelectionne] = useState(null);
  const [vue, setVue] = useState('historique'); // 'historique' | 'caisse'
  const [ventes, setVentes] = useState([]);
  const [produits, setProduits] = useState([]);
  const [kits, setKits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [rechercheArticle, setRechercheArticle] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('tous');
  const [filtrePeriode, setFiltrePeriode] = useState('mois');
  const [venteDetail, setVenteDetail] = useState(null);
  const [message, setMessage] = useState('');
  const [panier, setPanier] = useState([]);
  const [modePaiement, setModePaiement] = useState('especes');
  const [note, setNote] = useState('');
  const [ongletCaisse, setOngletCaisse] = useState('produits');
  const [chargementVente, setChargementVente] = useState(false);

  const chargerDonnees = async () => {
    try {
      const etabRes = await API.get('/etablissements');
      const etabs = etabRes.data.etablissements || [];
      setEtablissements(etabs);
      if (etabs.length > 0) {
        setEtabSelectionne(etabs[0].id);
        await Promise.all([
          chargerVentes(etabs[0].id),
          chargerProduits(etabs[0].id),
          chargerKits(etabs[0].id),
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const chargerVentes = async (etabId) => {
    try {
      const param = etabId ? '?etablissement_id=' + etabId : '';
      const res = await API.get('/ventes' + param);
      setVentes(res.data.ventes || []);
    } catch (err) { console.error(err); }
  };

  const chargerProduits = async (etabId) => {
    try {
      const res = await API.get('/produits?etablissement_id=' + etabId);
      setProduits(res.data.produits || []);
    } catch (err) { console.error(err); }
  };

  const chargerKits = async (etabId) => {
    try {
      const res = await API.get('/kits?etablissement_id=' + etabId);
      setKits(res.data.kits || []);
    } catch (err) { console.error(err); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const handleSelectEtab = async (etabId) => {
    setEtabSelectionne(etabId);
    setPanier([]);
    await Promise.all([
      chargerVentes(etabId),
      chargerProduits(etabId),
      chargerKits(etabId),
    ]);
  };

  // ── CAISSE ──
  const ajouterAuPanier = (article, type) => {
    const existant = panier.find(p => p.id === article.id && p.type === type);
    if (existant) {
      setPanier(panier.map(p =>
        p.id === article.id && p.type === type
          ? { ...p, quantite: p.quantite + 1 }
          : p
      ));
    } else {
      setPanier([...panier, {
        id: article.id,
        type,
        nom: article.nom,
        prix: parseFloat(article.prix || article.prix_kit),
        quantite: 1,
        unite: article.unite || 'Unité',
        stock: article.quantite
      }]);
    }
  };

  const modifierQte = (id, type, delta) => {
    setPanier(panier.map(p => {
      if (p.id === id && p.type === type) {
        const nouvelleQte = p.quantite + delta;
        if (nouvelleQte <= 0) return null;
        return { ...p, quantite: nouvelleQte };
      }
      return p;
    }).filter(Boolean));
  };

  const retirerDuPanier = (id, type) => {
    setPanier(panier.filter(p => !(p.id === id && p.type === type)));
  };

  const totalPanier = panier.reduce((t, p) => t + p.prix * p.quantite, 0);

const validerVente = async () => {
  if (panier.length === 0) {
    setMessage('❌ Ajoutez au moins un produit ou kit');
    return;
  }
  setChargementVente(true);
  try {
    const produits = panier
      .filter(p => p.type === 'produit')
      .map(p => ({ produit_id: p.id, quantite: p.quantite }));

    const kits = panier
      .filter(p => p.type === 'kit')
      .map(p => ({ kit_id: p.id, quantite: p.quantite }));

    await API.post('/ventes', {
      etablissement_id: etabSelectionne,
      mode_paiement: modePaiement,
      produits,
      kits,
      note
    });

    setMessage('✅ Vente enregistrée avec succès !');
    setPanier([]);
    setNote('');
    setModePaiement('especes');
    chargerVentes(etabSelectionne);
    chargerProduits(etabSelectionne);
    setVue('historique');
    setTimeout(() => setMessage(''), 3000);
  } catch (err) {
    setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
  } finally {
    setChargementVente(false);
  }
};

  const handleAnnuler = async (vente) => {
    const motif = window.prompt('Motif d\'annulation :');
    if (!motif) return;
    try {
      await API.patch('/ventes/' + vente.id + '/annuler', { motif_annulation: motif });
      setMessage('✅ Vente annulée !');
      chargerVentes(etabSelectionne);
      setVenteDetail(null);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  // Filtrage historique
  const maintenant = new Date();
  const ventesFiltrees = ventes.filter(v => {
    const matchRecherche = (v.numero_facture || '').toLowerCase().includes(recherche.toLowerCase()) ||
      (v.serveur_prenom + ' ' + v.serveur_nom).toLowerCase().includes(recherche.toLowerCase());
    const matchStatut = filtreStatut === 'tous' || v.statut === filtreStatut;
    const dateVente = new Date(v.created_at);
    let matchPeriode = true;
    if (filtrePeriode === 'jour') matchPeriode = dateVente.toDateString() === maintenant.toDateString();
    else if (filtrePeriode === 'semaine') { const d = new Date(maintenant); d.setDate(d.getDate() - 7); matchPeriode = dateVente >= d; }
    else if (filtrePeriode === 'mois') matchPeriode = dateVente.getMonth() === maintenant.getMonth() && dateVente.getFullYear() === maintenant.getFullYear();
    return matchRecherche && matchStatut && matchPeriode;
  });

  const totalCA = ventesFiltrees.filter(v => v.statut === 'validee').reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);

  const articlesFiltres = ongletCaisse === 'produits'
    ? produits.filter(p => p.nom.toLowerCase().includes(rechercheArticle.toLowerCase()) && p.quantite > 0)
    : kits.filter(k => k.nom.toLowerCase().includes(rechercheArticle.toLowerCase()) && k.actif);

  const etabActuel = etablissements.find(e => e.id === etabSelectionne);

  if (chargement) return <div style={styles.chargement}>⏳ Chargement...</div>;

  return (
    <div style={styles.container}>

      {/* SIDEBAR */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <span style={{ fontSize: 32 }}>📦</span>
          <div>
            <div style={styles.sidebarLogoText}>StockPro</div>
            <div style={styles.sidebarLogoSub}>Propriétaire</div>
          </div>
        </div>
        <nav style={styles.nav}>
          {NAV_ITEMS.map((item, i) => (
            <div key={i} onClick={() => navigate(item.path)} style={{
              ...styles.navItem,
              background: item.actif ? 'rgba(255,109,0,0.2)' : 'transparent',
              borderLeft: item.actif ? '3px solid #FF6D00' : '3px solid transparent'
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
        <div style={styles.sidebarUser}>
          <div style={styles.sidebarUserInfo}>
            <div style={styles.sidebarUserAvatar}>
              {utilisateur?.prenom?.[0]}{utilisateur?.nom?.[0]}
            </div>
            <div>
              <div style={styles.sidebarUserNom}>{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div style={styles.sidebarUserRole}>🟠 Propriétaire</div>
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
            background: message.startsWith('✅') ? '#E8F5E9' : '#FFEBEE',
            color: message.startsWith('✅') ? '#00C853' : '#D50000'
          }}>{message}</div>
        )}

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>🛒 Ventes</h1>
            <p style={styles.headerSousTitre}>
              {etabActuel?.nom || 'Tous'} • {ventesFiltrees.length} vente(s)
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'historique', label: '📋 Historique' },
              { id: 'caisse', label: '🧾 Nouvelle Vente' },
            ].map(o => (
              <button key={o.id} onClick={() => setVue(o.id)} style={{
                padding: '10px 18px', borderRadius: 10, border: 'none',
                cursor: 'pointer', fontWeight: 'bold', fontSize: 13,
                background: vue === o.id ? '#FF6D00' : '#F5F7FA',
                color: vue === o.id ? 'white' : '#666'
              }}>{o.label}</button>
            ))}
          </div>
        </div>

        {/* SÉLECTEUR ÉTABLISSEMENT */}
        <div style={styles.etabSelector}>
          <div style={styles.etabSelectorTitre}>🏪 Établissement</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {etablissements.map((etab, i) => (
              <div key={i} onClick={() => handleSelectEtab(etab.id)} style={{
                padding: '8px 16px', borderRadius: 10, cursor: 'pointer',
                border: etabSelectionne === etab.id ? '2px solid #FF6D00' : '2px solid #E0E0E0',
                background: etabSelectionne === etab.id ? '#FFF3E0' : 'white',
                fontWeight: 'bold', fontSize: 13
              }}>
                🏪 {etab.nom} {etabSelectionne === etab.id && '✓'}
              </div>
            ))}
          </div>
        </div>

        {/* ── VUE HISTORIQUE ── */}
        {vue === 'historique' && (
          <>
            <div style={styles.statsGrid}>
              {[
                { icon: '💰', label: 'CA validé', valeur: totalCA.toLocaleString() + ' F', couleur: '#FF6D00', bg: '#FFF3E0' },
                { icon: '✅', label: 'Validées', valeur: ventesFiltrees.filter(v => v.statut === 'validee').length, couleur: '#00C853', bg: '#E8F5E9' },
                { icon: '🚫', label: 'Annulées', valeur: ventesFiltrees.filter(v => v.statut === 'annulee').length, couleur: '#D50000', bg: '#FFEBEE' },
                { icon: '📱', label: 'Mobile Money', valeur: ventesFiltrees.filter(v => v.mode_paiement === 'mobile_money').length, couleur: '#7B1FA2', bg: '#F3E5F5' },
              ].map((stat, i) => (
                <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                  <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            <div style={styles.filtres}>
              <input type="text" placeholder="🔍 Facture ou serveur..."
                value={recherche} onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput} />
              <div style={{ display: 'flex', gap: 6 }}>
                {[{ val: 'jour', label: "Auj." }, { val: 'semaine', label: '7j' }, { val: 'mois', label: 'Mois' }, { val: 'tous_temps', label: 'Tout' }].map(f => (
                  <button key={f.val} onClick={() => setFiltrePeriode(f.val)} style={{
                    padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 'bold',
                    background: filtrePeriode === f.val ? '#1A1A2E' : '#F5F7FA',
                    color: filtrePeriode === f.val ? 'white' : '#666'
                  }}>{f.label}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[{ val: 'tous', label: 'Toutes' }, { val: 'validee', label: '✅' }, { val: 'annulee', label: '🚫' }].map(f => (
                  <button key={f.val} onClick={() => setFiltreStatut(f.val)} style={{
                    padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 'bold',
                    background: filtreStatut === f.val ? '#FF6D00' : '#F5F7FA',
                    color: filtreStatut === f.val ? 'white' : '#666'
                  }}>{f.label}</button>
                ))}
              </div>
            </div>

            <div style={styles.section}>
              {ventesFiltrees.length === 0 ? (
                <div style={styles.vide}>
                  <div style={{ fontSize: 48 }}>🛒</div>
                  <p>Aucune vente trouvée</p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['Facture', 'Serveur', 'Établissement', 'Montant', 'Paiement', 'Statut', 'Date', 'Actions'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ventesFiltrees.map((v, i) => (
                      <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                        <td style={styles.td}>
                          <span style={{ fontFamily: 'monospace', color: '#2979FF', fontWeight: 'bold' }}>
                            {v.numero_facture || '#' + v.id}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>
                            {(v.serveur_prenom || '') + ' ' + (v.serveur_nom || '')}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={{ color: '#888', fontSize: 12 }}>{v.etablissement_nom || '—'}</span>
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 'bold', color: v.statut === 'annulee' ? '#D50000' : '#FF6D00', fontSize: 15 }}>
                            {parseInt(v.montant_total).toLocaleString() + ' F'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          {MODES_PAIEMENT[v.mode_paiement]?.icon + ' ' + MODES_PAIEMENT[v.mode_paiement]?.label}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 'bold',
                            background: v.statut === 'validee' ? '#E8F5E9' : '#FFEBEE',
                            color: v.statut === 'validee' ? '#00C853' : '#D50000'
                          }}>
                            {v.statut === 'validee' ? '✅ Validée' : '🚫 Annulée'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ fontSize: 12 }}>{new Date(v.created_at).toLocaleDateString('fr-FR')}</div>
                          <div style={{ color: '#888', fontSize: 11 }}>
                            {new Date(v.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => setVenteDetail(v)} style={styles.btnVoir}>👁️</button>
                            {v.statut === 'validee' && (
                              <button onClick={() => handleAnnuler(v)} style={styles.btnAnnulerBtn}>🚫</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── VUE CAISSE ── */}
        {vue === 'caisse' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>

            {/* CATALOGUE */}
            <div>
              <div style={{ background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {[{ id: 'produits', label: '📦 Produits' }, { id: 'kits', label: '🎁 Kits' }].map(o => (
                    <button key={o.id} onClick={() => setOngletCaisse(o.id)} style={{
                      padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                      fontWeight: 'bold', fontSize: 13,
                      background: ongletCaisse === o.id ? '#FF6D00' : '#F5F7FA',
                      color: ongletCaisse === o.id ? 'white' : '#666'
                    }}>{o.label}</button>
                  ))}
                </div>
                <input type="text"
                  placeholder={'🔍 Rechercher ' + (ongletCaisse === 'produits' ? 'un produit' : 'un kit') + '...'}
                  value={rechercheArticle} onChange={(e) => setRechercheArticle(e.target.value)}
                  style={{ ...styles.rechercheInput, width: '100%', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
               {articlesFiltres.map((article, i) => (
                  <div key={i} onClick={() => ajouterAuPanier(article, ongletCaisse === 'produits' ? 'produit' : 'kit')}
                    style={{
                      background: 'white', borderRadius: 12, padding: 16, cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center',
                      border: '2px solid transparent', transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.border = '2px solid #FF6D00'}
                    onMouseLeave={e => e.currentTarget.style.border = '2px solid transparent'}
                  >
                    <div style={{ marginBottom: 8 }}>
                      {ongletCaisse === 'produits' && article.image_principale ? (
                        <img
                          src={'http://localhost:5000/uploads/produits/' +
                            article.image_principale.replace(/\\/g, '/').split('/').pop()}
                          alt="produit"
                          style={{ width: 80, height: 80, borderRadius: 10, objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{
                          width: 80, height: 80, borderRadius: 10, margin: '0 auto',
                          background: ongletCaisse === 'produits' ? '#FFF3E0' : '#F3E5F5',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36
                        }}>
                          {ongletCaisse === 'produits' ? '📦' : '🎁'}
                        </div>
                      )}
                    </div>
                    <div style={{ fontWeight: 'bold', fontSize: 13, marginBottom: 4 }}>{article.nom}</div>
                    <div style={{ color: '#FF6D00', fontWeight: 'bold', fontSize: 15 }}>
                      {parseInt(article.prix || article.prix_kit).toLocaleString() + ' F'}
                    </div>
                    {ongletCaisse === 'produits' && (
                      <div style={{ color: article.quantite <= article.seuil_alerte ? '#D50000' : '#00C853', fontSize: 11, marginTop: 4 }}>
                        Stock: {article.quantite} {article.unite}
                      </div>
                    )}
                  </div>
                ))}
                {articlesFiltres.length === 0 && (
                  <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: '#888' }}>
                    Aucun article disponible
                  </div>
                )}
              </div>
            </div>

            {/* PANIER */}
            <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', height: 'fit-content', position: 'sticky', top: 24 }}>
              <h3 style={{ margin: '0 0 16px', color: '#1A1A2E' }}>🧾 Panier ({panier.length})</h3>

              {panier.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#888' }}>
                  <div style={{ fontSize: 40 }}>🛒</div>
                  <p style={{ fontSize: 13 }}>Cliquez sur un article pour l'ajouter</p>
                </div>
              ) : (
                <>
                  <div style={{ maxHeight: 280, overflowY: 'auto', marginBottom: 16 }}>
                    {panier.map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #F0F0F0' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>{item.nom}</div>
                          <div style={{ color: '#FF6D00', fontSize: 12 }}>
                            {parseInt(item.prix).toLocaleString() + ' F'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button onClick={() => modifierQte(item.id, item.type, -1)}
                            style={styles.btnQte}>−</button>
                          <span style={{ fontWeight: 'bold', fontSize: 14, minWidth: 20, textAlign: 'center' }}>
                            {item.quantite}
                          </span>
                          <button onClick={() => modifierQte(item.id, item.type, 1)}
                            style={styles.btnQte}>+</button>
                          <button onClick={() => retirerDuPanier(item.id, item.type)}
                            style={{ ...styles.btnQte, background: '#FFEBEE', color: '#D50000' }}>✕</button>
                        </div>
                        <div style={{ fontWeight: 'bold', fontSize: 13, color: '#2979FF', minWidth: 60, textAlign: 'right' }}>
                          {(parseInt(item.prix) * item.quantite).toLocaleString()} F
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ background: '#FFF3E0', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: 18 }}>
                      <span>Total</span>
                      <span style={{ color: '#FF6D00' }}>{totalPanier.toLocaleString() + ' F'}</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 'bold', marginBottom: 8, color: '#444' }}>💳 Mode de paiement</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {Object.entries(MODES_PAIEMENT).map(([key, val]) => (
                        <button key={key} onClick={() => setModePaiement(key)} style={{
                          flex: 1, padding: '8px 4px', borderRadius: 8, border: 'none',
                          cursor: 'pointer', fontSize: 11, fontWeight: 'bold',
                          background: modePaiement === key ? '#1A1A2E' : '#F5F7FA',
                          color: modePaiement === key ? 'white' : '#666'
                        }}>{val.icon} {val.label}</button>
                      ))}
                    </div>
                  </div>

                  <input type="text" value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="📝 Note (optionnel)..."
                    style={{ ...styles.rechercheInput, width: '100%', boxSizing: 'border-box', marginBottom: 12 }} />

                  <button onClick={validerVente} disabled={chargementVente} style={{
                    width: '100%', padding: '14px', border: 'none', borderRadius: 10,
                    background: chargementVente ? '#ccc' : 'linear-gradient(135deg, #FF6D00, #FF8F00)',
                    color: 'white', fontWeight: 'bold', fontSize: 16, cursor: chargementVente ? 'not-allowed' : 'pointer'
                  }}>
                    {chargementVente ? '⏳ En cours...' : '✅ Valider ' + totalPanier.toLocaleString() + ' F'}
                  </button>

                  <button onClick={() => setPanier([])} style={{
                    width: '100%', marginTop: 8, padding: '10px', border: '1px solid #E0E0E0',
                    borderRadius: 10, background: 'white', color: '#D50000',
                    cursor: 'pointer', fontSize: 13
                  }}>🗑️ Vider le panier</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL DÉTAIL VENTE */}
      {venteDetail && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, color: '#1A1A2E' }}>
                🧾 {venteDetail.numero_facture || '#' + venteDetail.id}
              </h3>
              <button onClick={() => setVenteDetail(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Serveur', valeur: (venteDetail.serveur_prenom || '') + ' ' + (venteDetail.serveur_nom || '') },
                { label: 'Établissement', valeur: venteDetail.etablissement_nom || '—' },
                { label: 'Paiement', valeur: MODES_PAIEMENT[venteDetail.mode_paiement]?.icon + ' ' + MODES_PAIEMENT[venteDetail.mode_paiement]?.label },
                { label: 'Statut', valeur: venteDetail.statut === 'validee' ? '✅ Validée' : '🚫 Annulée' },
                { label: 'Date', valeur: new Date(venteDetail.created_at).toLocaleString('fr-FR') },
              ].map((info, i) => (
                <div key={i} style={{ background: '#F8F9FA', borderRadius: 8, padding: '8px 12px' }}>
                  <div style={{ color: '#888', fontSize: 11 }}>{info.label}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 13 }}>{info.valeur}</div>
                </div>
              ))}
            </div>

            {venteDetail.motif_annulation && (
              <div style={{ background: '#FFEBEE', borderRadius: 8, padding: '10px 14px', marginBottom: 12 }}>
                <div style={{ color: '#D50000', fontWeight: 'bold', fontSize: 13 }}>
                  🚫 Motif : {venteDetail.motif_annulation}
                </div>
              </div>
            )}

            <div style={{ borderTop: '2px solid #F0F0F0', paddingTop: 12, marginBottom: 12 }}>
              {(venteDetail.details || []).map((d, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F0F0F0', fontSize: 13 }}>
                  <span>{d.produit_nom || d.kit_nom || '—'} × {d.quantite}</span>
                  <span style={{ fontWeight: 'bold', color: '#2979FF' }}>{parseInt(d.sous_total).toLocaleString()} F</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', background: '#FFF3E0', borderRadius: 10, padding: '12px 16px', fontWeight: 'bold', fontSize: 18, marginBottom: 16 }}>
              <span>Total</span>
              <span style={{ color: '#FF6D00' }}>{parseInt(venteDetail.montant_total).toLocaleString()} FCFA</span>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setVenteDetail(null)} style={styles.btnFermer}>Fermer</button>
              {venteDetail.statut === 'validee' && (
                <button onClick={() => handleAnnuler(venteDetail)} style={styles.btnAnnulerModal}>
                  🚫 Annuler cette vente
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  chargement: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 24, color: '#666' },
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: { width: 240, background: '#1A1A2E', display: 'flex', flexDirection: 'column', padding: '24px 0', position: 'fixed', height: '100vh', overflowY: 'auto' },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)' },
  sidebarLogoText: { color: '#FF6D00', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0', flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', color: 'white', cursor: 'pointer', fontSize: 14 },
  sidebarUser: { padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.1)' },
  sidebarUserInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sidebarUserAvatar: { width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: 13 },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#FF6D00', fontSize: 11 },
  boutonDeconnexion: { width: '100%', padding: '8px', background: 'rgba(213,0,0,0.2)', color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  contenu: { marginLeft: 240, flex: 1, padding: 24, background: '#F5F7FA' },
  messageBox: { padding: '12px 20px', borderRadius: 10, marginBottom: 16, fontWeight: 'bold', fontSize: 14 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, background: 'white', padding: '20px 24px', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  etabSelector: { background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  etabSelectorTitre: { fontSize: 13, fontWeight: 'bold', color: '#666', marginBottom: 10 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 },
  statCard: { padding: 20, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center' },
  filtres: { background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' },
  rechercheInput: { flex: 1, padding: '10px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', minWidth: 150 },
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  btnVoir: { padding: '5px 10px', background: '#E3F2FD', color: '#2979FF', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnAnnulerBtn: { padding: '5px 10px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnQte: { width: 28, height: 28, borderRadius: 6, border: 'none', background: '#F5F7FA', cursor: 'pointer', fontWeight: 'bold', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'white', borderRadius: 16, padding: 28, width: 500, maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' },
  btnFermer: { flex: 1, padding: '10px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  btnAnnulerModal: { flex: 1, padding: '10px', background: 'linear-gradient(135deg, #D50000, #FF6D00)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
};