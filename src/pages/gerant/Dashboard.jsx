import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../../api/axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line, Cell
} from 'recharts';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', id: 'dashboard' },
  { icon: '📦', label: 'Produits', id: 'produits' },
  { icon: '🎁', label: 'Kits', id: 'kits' },
  { icon: '🛒', label: 'Ventes', id: 'ventes' },
  { icon: '👥', label: 'Équipe', id: 'equipe' },
];

const COULEURS_SERVEURS = ['#2979FF', '#FF6D00', '#00C853', '#7B1FA2', '#00838F', '#D50000'];

const MODES_PAIEMENT = {
  especes: { label: 'Espèces', icon: '💵' },
  mobile_money: { label: 'Mobile Money', icon: '📱' },
  credit: { label: 'Crédit', icon: '📋' },
};

const PAR_PAGE = 10;

export default function DashboardGerant() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState('dashboard');
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState('');
  const [etablissement, setEtablissement] = useState(null);
  const [chargementDetail, setChargementDetail] = useState(false);

  const [caData, setCaData] = useState([]);
  const [serveurs, setServeurs] = useState([]);
  const [produits, setProduits] = useState([]);
  const [alertes, setAlertes] = useState([]);
  const [kits, setKits] = useState([]);
  const [ventes, setVentes] = useState([]);
  const [venteDetail, setVenteDetail] = useState(null);
  const [filtreStatut, setFiltreStatut] = useState('tous');
  const [rechercheVente, setRechercheVente] = useState('');
  const [pageVente, setPageVente] = useState(1);

  const [vueCaisse, setVueCaisse] = useState('historique');
  const [panier, setPanier] = useState([]);
  const [modePaiement, setModePaiement] = useState('especes');
  const [note, setNote] = useState('');
  const [ongletCaisse, setOngletCaisse] = useState('produits');
  const [rechercheArticle, setRechercheArticle] = useState('');
  const [chargementVente, setChargementVente] = useState(false);

  const [modalAppro, setModalAppro] = useState(null);
  const [modalPerte, setModalPerte] = useState(null);
  const [qteAppro, setQteAppro] = useState('');
  const [motifAppro, setMotifAppro] = useState('');
  const [qtePerte, setQtePerte] = useState('');
  const [motifPerte, setMotifPerte] = useState('');
  const [rechercheProduit, setRechercheProduit] = useState('');

  const chargerDonnees = async () => {
    try {
      const etabId = utilisateur?.etablissement_id;
      const param = etabId ? '&etablissement_id=' + etabId : '';
      const [etabRes, caRes, serveursRes, alertesRes, produitsRes, ventesRes, kitsRes] = await Promise.all([
        API.get('/etablissements/' + etabId),
        API.get('/rapports/chiffre-affaires?periode=mois' + param),
        API.get('/rapports/serveurs?periode=mois' + param),
        API.get('/rapports/stock'),
        API.get('/produits'),
        API.get('/ventes'),
        API.get('/kits'),
      ]);
      setEtablissement(etabRes.data.etablissement);
      setCaData(caRes.data.data || []);
      setServeurs(serveursRes.data.serveurs || []);
      setAlertes(alertesRes.data.produits || []);
      setProduits(produitsRes.data.produits || []);
      setVentes(ventesRes.data.ventes || []);
      setKits(kitsRes.data.kits || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const caAujourdhui = ventes
    .filter(v => v.statut === 'validee' &&
      new Date(v.created_at).toDateString() === new Date().toDateString())
    .reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);

  const handleApprovisionner = async () => {
    if (!qteAppro || qteAppro <= 0) return;
    try {
      await API.post('/produits/' + modalAppro.id + '/approvisionner', {
        quantite: parseInt(qteAppro), motif: motifAppro
      });
      showMessage('✅ Stock approvisionné !');
      setModalAppro(null); setQteAppro(''); setMotifAppro('');
      chargerDonnees();
    } catch (err) {
      showMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handlePerte = async () => {
    if (!qtePerte || qtePerte <= 0) return;
    try {
      await API.post('/produits/' + modalPerte.id + '/perte', {
        quantite: parseInt(qtePerte), motif: motifPerte
      });
      showMessage('✅ Perte enregistrée !');
      setModalPerte(null); setQtePerte(''); setMotifPerte('');
      chargerDonnees();
    } catch (err) {
      showMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const ajouterAuPanier = (article, type) => {
    const existant = panier.find(p => p.id === article.id && p.type === type);
    if (existant) {
      setPanier(panier.map(p =>
        p.id === article.id && p.type === type ? { ...p, quantite: p.quantite + 1 } : p
      ));
    } else {
      setPanier([...panier, {
        id: article.id, type, nom: article.nom,
        prix: parseFloat(article.prix || article.prix_kit),
        quantite: 1, unite: article.unite || 'Unité'
      }]);
    }
  };

  const modifierQte = (id, type, delta) => {
    setPanier(panier.map(p => {
      if (p.id === id && p.type === type) {
        const nq = p.quantite + delta;
        if (nq <= 0) return null;
        return { ...p, quantite: nq };
      }
      return p;
    }).filter(Boolean));
  };

  const totalPanier = panier.reduce((t, p) => t + p.prix * p.quantite, 0);

  const validerVente = async () => {
    if (panier.length === 0) return;
    setChargementVente(true);
    try {
      const prods = panier.filter(p => p.type === 'produit').map(p => ({ produit_id: p.id, quantite: p.quantite }));
      const kitsV = panier.filter(p => p.type === 'kit').map(p => ({ kit_id: p.id, quantite: p.quantite }));
      await API.post('/ventes', {
        etablissement_id: utilisateur?.etablissement_id,
        mode_paiement: modePaiement,
        produits: prods, kits: kitsV, note
      });
      showMessage('✅ Vente enregistrée !');
      setPanier([]); setNote(''); setModePaiement('especes');
      setVueCaisse('historique');
      chargerDonnees();
    } catch (err) {
      showMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    } finally {
      setChargementVente(false);
    }
  };

  const handleAnnulerVente = async (vente) => {
    if (!window.confirm('Confirmer l\'annulation de cette vente ?')) return;
    try {
      await API.patch('/ventes/' + vente.id + '/annuler', {
        motif_annulation: 'Annulée par le gérant'
      });
      showMessage('✅ Vente annulée !');
      setVenteDetail(null);
      setVentes(prev => prev.filter(v => v.id !== vente.id));
    } catch (err) {
      showMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  // Ouvrir détail avec chargement des articles
  const ouvrirDetailVente = async (vente) => {
    setVenteDetail(vente);
    setChargementDetail(true);
    try {
      const res = await API.get('/ventes/' + vente.id);
      setVenteDetail({ ...vente, details: res.data.details || [] });
    } catch (err) {
      console.error(err);
    } finally {
      setChargementDetail(false);
    }
  };

  const ventesVisibles = ventes.filter(v => {
    const matchStatut = filtreStatut === 'tous'
      ? v.statut !== 'annulee'
      : v.statut === filtreStatut;
    const matchRecherche =
      (v.numero_facture || '').toLowerCase().includes(rechercheVente.toLowerCase()) ||
      ((v.serveur_prenom || '') + ' ' + (v.serveur_nom || '')).toLowerCase().includes(rechercheVente.toLowerCase());
    return matchStatut && matchRecherche;
  });

  const totalPages = Math.ceil(ventesVisibles.length / PAR_PAGE);
  const ventesPage = ventesVisibles.slice((pageVente - 1) * PAR_PAGE, pageVente * PAR_PAGE);

  const totalCA = ventesVisibles.filter(v => v.statut === 'validee')
    .reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);

  const articlesFiltres = ongletCaisse === 'produits'
    ? produits.filter(p => p.nom.toLowerCase().includes(rechercheArticle.toLowerCase()) && p.quantite > 0)
    : kits.filter(k => k.nom.toLowerCase().includes(rechercheArticle.toLowerCase()) && k.actif);

  const produitsFiltres = produits.filter(p =>
    p.nom.toLowerCase().includes(rechercheProduit.toLowerCase())
  );

  const initialesEtab = etablissement?.nom
    ? etablissement.nom.split(' ').map(m => m[0]).join('').substring(0, 2).toUpperCase()
    : 'ST';

  if (chargement) return <div style={styles.chargement}>⏳ Chargement...</div>;

  return (
    <div style={styles.container}>

      {/* SIDEBAR */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <div style={{
            width: 42, height: 42, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, #7B1FA2, #4A148C)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontWeight: 'bold', fontSize: 14
          }}>{initialesEtab}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={styles.sidebarLogoText}>{etablissement?.nom || 'StockPro'}</div>
            <div style={styles.sidebarLogoSub}>
              {etablissement ? etablissement.type + ' • ' + (etablissement.adresse || '') : 'Gérant'}
            </div>
          </div>
        </div>
        <nav style={styles.nav}>
          {NAV_ITEMS.map((item, i) => (
            <div key={i} onClick={() => setOnglet(item.id)} style={{
              ...styles.navItem,
              background: onglet === item.id ? 'rgba(41,121,255,0.2)' : 'transparent',
              borderLeft: onglet === item.id ? '3px solid #2979FF' : '3px solid transparent'
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span>{item.label}</span>
              {item.id === 'produits' && alertes.length > 0 && (
                <span style={styles.badge}>{alertes.length}</span>
              )}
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
              <div style={styles.sidebarUserRole}>🔵 Gérant</div>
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
            <h1 style={styles.headerTitre}>
              {NAV_ITEMS.find(n => n.id === onglet)?.icon} {NAV_ITEMS.find(n => n.id === onglet)?.label}
            </h1>
            <p style={styles.headerSousTitre}>
              Bienvenue, {utilisateur?.prenom} ! • {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          {onglet === 'ventes' && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setVueCaisse('historique')} style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 'bold', fontSize: 13,
                background: vueCaisse === 'historique' ? '#2979FF' : '#F5F7FA',
                color: vueCaisse === 'historique' ? 'white' : '#666'
              }}>📋 Historique</button>
              <button onClick={() => setVueCaisse('caisse')} style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 'bold', fontSize: 13,
                background: vueCaisse === 'caisse' ? '#2979FF' : '#F5F7FA',
                color: vueCaisse === 'caisse' ? 'white' : '#666'
              }}>🧾 Nouvelle Vente</button>
            </div>
          )}
        </div>

        {/* ── DASHBOARD ── */}
        {onglet === 'dashboard' && (
          <>
            <div style={styles.statsGrid}>
              {[
                { icon: '💰', label: "Somme Total", valeur: parseInt(caAujourdhui).toLocaleString() + ' F', couleur: '#2979FF', bg: '#E3F2FD' },
                { icon: '💵', label: 'Montant en espèces', valeur: parseInt(ventes.filter(v => v.mode_paiement === 'especes' && v.statut === 'validee' && new Date(v.created_at).toDateString() === new Date().toDateString()).reduce((t, v) => t + parseFloat(v.montant_total || 0), 0)).toLocaleString() + ' F', couleur: '#00C853', bg: '#E8F5E9' },
                { icon: '📱', label: 'Montant Mobile Money', valeur: parseInt(ventes.filter(v => v.mode_paiement === 'mobile_money' && v.statut === 'validee' && new Date(v.created_at).toDateString() === new Date().toDateString()).reduce((t, v) => t + parseFloat(v.montant_total || 0), 0)).toLocaleString() + ' F', couleur: '#7B1FA2', bg: '#F3E5F5' },
                { icon: '📦', label: 'Produits en stock', valeur: produits.length, couleur: '#00838F', bg: '#E0F7FA' },
                { icon: '⚠️', label: 'Alertes stock', valeur: alertes.length, couleur: '#D50000', bg: '#FFEBEE' },
                { icon: '👥', label: 'Serveurs', valeur: serveurs.length, couleur: '#FF6D00', bg: '#FFF3E0' },
              ].map((stat, i) => (
                <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                  <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            <div style={styles.section}>
              <h2 style={styles.sectionTitre}>💰 Évolution du CA ce mois</h2>
              {caData.length === 0 ? <p style={styles.vide}>Aucune vente ce mois</p> : (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={caData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                    <Line type="monotone" dataKey="ca" stroke="#2979FF" strokeWidth={3} dot={{ fill: '#2979FF', r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
              <div style={styles.section}>
                <h2 style={styles.sectionTitre}>👥 Performance Serveurs</h2>
                {serveurs.length === 0 ? <p style={styles.vide}>Aucune vente ce mois</p> : (
                  <>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={serveurs}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                        <XAxis dataKey="nom" tick={{ fontSize: 11 }} />
                        <YAxis tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                        <Bar dataKey="ca" radius={[4, 4, 0, 0]}>
                          {serveurs.map((_, i) => (
                            <Cell key={i} fill={COULEURS_SERVEURS[i % COULEURS_SERVEURS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                      {serveurs.map((s, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: COULEURS_SERVEURS[i % COULEURS_SERVEURS.length], flexShrink: 0 }} />
                          <span style={{ color: '#555' }}>{s.nom} — <strong>{parseInt(s.ca || 0).toLocaleString()} F</strong></span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div style={styles.section}>
                <h2 style={styles.sectionTitre}>⚠️ Alertes Stock</h2>
                {alertes.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 30, color: '#00C853' }}>
                    <div style={{ fontSize: 40 }}>✅</div>
                    <p>Tous les stocks sont OK !</p>
                  </div>
                ) : (
                  alertes.slice(0, 6).map((p, i) => (
                    <div key={i} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '10px 12px', borderRadius: 8, marginBottom: 6,
                      background: p.quantite === 0 ? '#FFEBEE' : '#FFF3E0',
                      borderLeft: '3px solid ' + (p.quantite === 0 ? '#D50000' : '#FF6D00')
                    }}>
                      <div style={{ fontWeight: 'bold', fontSize: 13 }}>{p.nom}</div>
                      <span style={{ fontWeight: 'bold', color: p.quantite === 0 ? '#D50000' : '#FF6D00' }}>
                        {p.quantite === 0 ? '🔴 Rupture' : '🟠 ' + p.quantite + ' ' + p.unite}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {/* ── PRODUITS ── */}
        {onglet === 'produits' && (
          <>
            <div style={{ background: '#E3F2FD', borderRadius: 10, padding: '10px 16px', marginBottom: 16, color: '#1565C0', fontSize: 13, fontWeight: 'bold' }}>
              ℹ️ En tant que gérant, vous pouvez gérer les stocks mais pas modifier les prix.
            </div>
            <div style={styles.filtres}>
              <input type="text" placeholder="🔍 Rechercher un produit..."
                value={rechercheProduit} onChange={(e) => setRechercheProduit(e.target.value)}
                style={styles.rechercheInput} />
              <span style={{ color: '#888', fontSize: 13 }}>{produitsFiltres.length} produit(s)</span>
            </div>
            <div style={styles.section}>
              {produitsFiltres.length === 0 ? (
                <div style={styles.vide}><div style={{ fontSize: 48 }}>📦</div><p>Aucun produit trouvé</p></div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['Image', 'Produit', 'Prix', 'Stock', 'Seuil', 'Statut', 'Actions'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {produitsFiltres.map((p, i) => {
                      const statut = p.quantite === 0 ? 'rupture' : p.quantite <= p.seuil_alerte ? 'alerte' : 'normal';
                      const sc = {
                        rupture: { label: '🔴 Rupture', couleur: '#D50000', bg: '#FFEBEE' },
                        alerte: { label: '🟠 Alerte', couleur: '#FF6D00', bg: '#FFF3E0' },
                        normal: { label: '🟢 Normal', couleur: '#00C853', bg: '#E8F5E9' },
                      };
                      return (
                        <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                          <td style={styles.td}>
                            {p.image_principale ? (
                              <img src={'http://localhost:5000/uploads/produits/' + p.image_principale.replace(/\\/g, '/').split('/').pop()}
                                alt="produit" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#E3F2FD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📦</div>
                            )}
                          </td>
                          <td style={styles.td}>
                            <div style={{ fontWeight: 'bold' }}>{p.nom}</div>
                            <div style={{ color: '#888', fontSize: 11 }}>{p.unite}</div>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontWeight: 'bold', color: '#888' }}>{parseInt(p.prix).toLocaleString() + ' F'}</span>
                            <div style={{ color: '#aaa', fontSize: 10 }}>Non modifiable</div>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontWeight: 'bold', fontSize: 18, color: sc[statut].couleur }}>{p.quantite}</span>
                            <span style={{ color: '#888', fontSize: 11 }}>{' ' + p.unite}</span>
                          </td>
                          <td style={styles.td}>{p.seuil_alerte}</td>
                          <td style={styles.td}>
                            <span style={{ padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 'bold', background: sc[statut].bg, color: sc[statut].couleur }}>
                              {sc[statut].label}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => { setModalAppro(p); setQteAppro(''); setMotifAppro(''); }} style={styles.btnAppro}>➕</button>
                              <button onClick={() => { setModalPerte(p); setQtePerte(''); setMotifPerte(''); }} style={styles.btnPerte}>➖</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── KITS ── */}
        {onglet === 'kits' && (
          <>
            <div style={{ background: '#E3F2FD', borderRadius: 10, padding: '10px 16px', marginBottom: 16, color: '#1565C0', fontSize: 13, fontWeight: 'bold' }}>
              ℹ️ En tant que gérant, vous pouvez voir les kits mais pas modifier les prix.
            </div>
            {kits.length === 0 ? (
              <div style={{ ...styles.section, textAlign: 'center', padding: 60 }}>
                <div style={{ fontSize: 60 }}>🎁</div>
                <p style={{ fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>Aucun kit</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {kits.map((kit, i) => (
                  <div key={i} style={{ background: 'white', borderRadius: 16, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', opacity: kit.actif ? 1 : 0.6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ width: 48, height: 48, borderRadius: 12, background: '#FFF3E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>🎁</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', fontSize: 15 }}>{kit.nom}</div>
                        <div style={{ fontWeight: 'bold', fontSize: 16, color: '#2979FF' }}>{parseInt(kit.prix_kit).toLocaleString() + ' FCFA'}</div>
                      </div>
                      {!kit.actif && <span style={{ fontSize: 11, color: '#888', background: '#F5F5F5', padding: '3px 8px', borderRadius: 12 }}>Inactif</span>}
                    </div>
                    {kit.description && <p style={{ color: '#888', fontSize: 13, marginBottom: 12, fontStyle: 'italic' }}>{kit.description}</p>}
                    <div style={{ background: '#F8F9FA', borderRadius: 10, padding: 12 }}>
                      <div style={{ color: '#888', fontSize: 11, marginBottom: 6 }}>📦 Composition</div>
                      {(kit.produits || []).map((p, j) => (
                        <div key={j} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12, borderBottom: '1px solid #EFEFEF' }}>
                          <span>{p.nom}</span>
                          <span style={{ background: '#E3F2FD', color: '#2979FF', padding: '1px 8px', borderRadius: 10, fontWeight: 'bold' }}>x{p.qte_kit || p.quantite || 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── VENTES HISTORIQUE ── */}
        {onglet === 'ventes' && vueCaisse === 'historique' && (
          <>
            <div style={styles.statsGrid}>
              {[
                { icon: '💰', label: 'CA validé', valeur: totalCA.toLocaleString() + ' F', couleur: '#2979FF', bg: '#E3F2FD' },
                { icon: '✅', label: 'Validées', valeur: ventes.filter(v => v.statut === 'validee').length, couleur: '#00C853', bg: '#E8F5E9' },
              
                { icon: '📱', label: 'Mobile Money', valeur: ventes.filter(v => v.mode_paiement === 'mobile_money' && v.statut === 'validee').length, couleur: '#7B1FA2', bg: '#F3E5F5' },
              ].map((stat, i) => (
                <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                  <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            <div style={styles.filtres}>
              <input type="text"
                placeholder="🔍 Rechercher par facture ou serveur..."
                value={rechercheVente}
                onChange={(e) => { setRechercheVente(e.target.value); setPageVente(1); }}
                style={styles.rechercheInput}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { val: 'tous', label: 'Validées' },
                  { val: 'annulee', label: '🚫 Annulées' }
                ].map(f => (
                  <button key={f.val} onClick={() => { setFiltreStatut(f.val); setPageVente(1); }} style={{
                    padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    fontWeight: 'bold', fontSize: 12,
                    background: filtreStatut === f.val ? '#2979FF' : '#F5F7FA',
                    color: filtreStatut === f.val ? 'white' : '#666'
                  }}>{f.label}</button>
                ))}
              </div>
              <span style={{ color: '#888', fontSize: 13 }}>{ventesVisibles.length} résultat(s)</span>
            </div>

            <div style={styles.section}>
              {ventesPage.length === 0 ? (
                <div style={styles.vide}><div style={{ fontSize: 48 }}>🛒</div><p>Aucune vente</p></div>
              ) : (
                <>
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.tableHeader}>
                        {['Facture', 'Serveur', 'Montant', 'Paiement', 'Statut', 'Date', 'Actions'].map((h, i) => (
                          <th key={i} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ventesPage.map((v, i) => (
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
                            <span style={{ fontWeight: 'bold', color: '#2979FF', fontSize: 15 }}>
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
                              <button onClick={() => ouvrirDetailVente(v)} style={styles.btnVoir}>👁️</button>
                              {v.statut === 'validee' && (
                                <button onClick={() => handleAnnulerVente(v)} style={styles.btnAnnulerBtn}>🚫</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* PAGINATION */}
                  {totalPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 20 }}>
                      <button onClick={() => setPageVente(p => Math.max(1, p - 1))} disabled={pageVente === 1} style={{
                        padding: '8px 14px', borderRadius: 8, border: 'none',
                        cursor: pageVente === 1 ? 'not-allowed' : 'pointer',
                        background: pageVente === 1 ? '#F5F7FA' : '#2979FF',
                        color: pageVente === 1 ? '#aaa' : 'white', fontWeight: 'bold'
                      }}>← Préc.</button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - pageVente) <= 1)
                        .map((p, i, arr) => (
                          <span key={p} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {i > 0 && arr[i - 1] !== p - 1 && <span style={{ color: '#888' }}>...</span>}
                            <button onClick={() => setPageVente(p)} style={{
                              padding: '8px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
                              background: pageVente === p ? '#2979FF' : '#F5F7FA',
                              color: pageVente === p ? 'white' : '#666', fontWeight: 'bold', minWidth: 36
                            }}>{p}</button>
                          </span>
                        ))}

                      <button onClick={() => setPageVente(p => Math.min(totalPages, p + 1))} disabled={pageVente === totalPages} style={{
                        padding: '8px 14px', borderRadius: 8, border: 'none',
                        cursor: pageVente === totalPages ? 'not-allowed' : 'pointer',
                        background: pageVente === totalPages ? '#F5F7FA' : '#2979FF',
                        color: pageVente === totalPages ? '#aaa' : 'white', fontWeight: 'bold'
                      }}>Suiv. →</button>

                      <span style={{ color: '#888', fontSize: 13 }}>Page {pageVente}/{totalPages}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* ── CAISSE GÉRANT ── */}
        {onglet === 'ventes' && vueCaisse === 'caisse' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
            <div>
              <div style={{ background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {[{ id: 'produits', label: '📦 Produits' }, { id: 'kits', label: '🎁 Kits' }].map(o => (
                    <button key={o.id} onClick={() => setOngletCaisse(o.id)} style={{
                      padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                      fontWeight: 'bold', fontSize: 13,
                      background: ongletCaisse === o.id ? '#2979FF' : '#F5F7FA',
                      color: ongletCaisse === o.id ? 'white' : '#666'
                    }}>{o.label}</button>
                  ))}
                </div>
                <input type="text"
                  placeholder={'🔍 Rechercher ' + (ongletCaisse === 'produits' ? 'un produit' : 'un kit') + '...'}
                  value={rechercheArticle} onChange={(e) => setRechercheArticle(e.target.value)}
                  style={{ ...styles.rechercheInput, width: '100%', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
                {articlesFiltres.map((article, i) => (
                  <div key={i} onClick={() => ajouterAuPanier(article, ongletCaisse === 'produits' ? 'produit' : 'kit')}
                    style={{ background: 'white', borderRadius: 12, padding: 14, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center', border: '2px solid transparent' }}
                    onMouseEnter={e => e.currentTarget.style.border = '2px solid #2979FF'}
                    onMouseLeave={e => e.currentTarget.style.border = '2px solid transparent'}
                  >
                    <div style={{ marginBottom: 8 }}>
                      {ongletCaisse === 'produits' && article.image_principale ? (
                        <img src={'http://localhost:5000/uploads/produits/' + article.image_principale.replace(/\\/g, '/').split('/').pop()}
                          alt="produit" style={{ width: 70, height: 70, borderRadius: 8, objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: 70, height: 70, borderRadius: 8, margin: '0 auto', background: '#E3F2FD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                          {ongletCaisse === 'produits' ? '📦' : '🎁'}
                        </div>
                      )}
                    </div>
                    <div style={{ fontWeight: 'bold', fontSize: 12, marginBottom: 4 }}>{article.nom}</div>
                    <div style={{ color: '#2979FF', fontWeight: 'bold', fontSize: 14 }}>
                      {parseInt(article.prix || article.prix_kit).toLocaleString() + ' F'}
                    </div>
                    {ongletCaisse === 'produits' && (
                      <div style={{ color: article.quantite <= article.seuil_alerte ? '#D50000' : '#00C853', fontSize: 10, marginTop: 2 }}>
                        Stock: {article.quantite}
                      </div>
                    )}
                  </div>
                ))}
                {articlesFiltres.length === 0 && (
                  <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: '#888' }}>Aucun article disponible</div>
                )}
              </div>
            </div>

            <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', height: 'fit-content', position: 'sticky', top: 24 }}>
              <h3 style={{ margin: '0 0 16px', color: '#1A1A2E' }}>🧾 Panier ({panier.length})</h3>
              {panier.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#888' }}>
                  <div style={{ fontSize: 40 }}>🛒</div>
                  <p style={{ fontSize: 13 }}>Cliquez sur un article</p>
                </div>
              ) : (
                <>
                  <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 16 }}>
                    {panier.map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #F0F0F0' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>{item.nom}</div>
                          <div style={{ color: '#2979FF', fontSize: 12 }}>{parseInt(item.prix).toLocaleString() + ' F'}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <button onClick={() => modifierQte(item.id, item.type, -1)} style={styles.btnQte}>−</button>
                          <span style={{ fontWeight: 'bold', fontSize: 14, minWidth: 20, textAlign: 'center' }}>{item.quantite}</span>
                          <button onClick={() => modifierQte(item.id, item.type, 1)} style={styles.btnQte}>+</button>
                          <button onClick={() => setPanier(panier.filter(p => !(p.id === item.id && p.type === item.type)))}
                            style={{ ...styles.btnQte, background: '#FFEBEE', color: '#D50000' }}>✕</button>
                        </div>
                        <div style={{ fontWeight: 'bold', fontSize: 12, color: '#2979FF', minWidth: 55, textAlign: 'right' }}>
                          {(parseInt(item.prix) * item.quantite).toLocaleString()} F
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: '#E3F2FD', borderRadius: 10, padding: '12px 16px', marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: 18 }}>
                      <span>Total</span>
                      <span style={{ color: '#2979FF' }}>{totalPanier.toLocaleString() + ' F'}</span>
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 13, fontWeight: 'bold', marginBottom: 8, color: '#444' }}>💳 Paiement</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {Object.entries(MODES_PAIEMENT).map(([key, val]) => (
                        <button key={key} onClick={() => setModePaiement(key)} style={{
                          flex: 1, padding: '7px 4px', borderRadius: 8, border: 'none',
                          cursor: 'pointer', fontSize: 11, fontWeight: 'bold',
                          background: modePaiement === key ? '#1A1A2E' : '#F5F7FA',
                          color: modePaiement === key ? 'white' : '#666'
                        }}>{val.icon} {val.label}</button>
                      ))}
                    </div>
                  </div>
                  <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
                    placeholder="📝 Note..." style={{ ...styles.rechercheInput, width: '100%', boxSizing: 'border-box', marginBottom: 10 }} />
                  <button onClick={validerVente} disabled={chargementVente} style={{
                    width: '100%', padding: '14px', border: 'none', borderRadius: 10,
                    background: chargementVente ? '#ccc' : 'linear-gradient(135deg, #2979FF, #00C853)',
                    color: 'white', fontWeight: 'bold', fontSize: 15, cursor: chargementVente ? 'not-allowed' : 'pointer'
                  }}>
                    {chargementVente ? '⏳...' : '✅ Valider ' + totalPanier.toLocaleString() + ' F'}
                  </button>
                  <button onClick={() => setPanier([])} style={{
                    width: '100%', marginTop: 8, padding: '9px', border: '1px solid #E0E0E0',
                    borderRadius: 10, background: 'white', color: '#D50000', cursor: 'pointer', fontSize: 13
                  }}>🗑️ Vider</button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── ÉQUIPE ── */}
        {onglet === 'equipe' && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitre}>👥 Mon Équipe ({serveurs.length} serveur(s))</h2>
            {serveurs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                <div style={{ fontSize: 48 }}>👥</div>
                <p>Aucun serveur ce mois</p>
              </div>
            ) : (
              serveurs.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 16, borderRadius: 12, marginBottom: 12, background: '#F8F9FA', border: '1px solid #E8ECEF' }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%',
                    background: COULEURS_SERVEURS[i % COULEURS_SERVEURS.length],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontWeight: 'bold', fontSize: 16
                  }}>{(s.nom || '?')[0]}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: 15 }}>{s.nom}</div>
                    <div style={{ color: '#888', fontSize: 12 }}>
                      {s.nombre_ventes + ' ventes • ' + parseInt(s.ca || 0).toLocaleString() + ' FCFA ce mois'}
                    </div>
                    <div style={{ height: 6, background: '#E0E0E0', borderRadius: 3, marginTop: 8 }}>
                      <div style={{
                        height: '100%', borderRadius: 3,
                        background: COULEURS_SERVEURS[i % COULEURS_SERVEURS.length],
                        width: Math.min((parseFloat(s.ca || 0) / Math.max(...serveurs.map(sv => parseFloat(sv.ca || 1)))) * 100, 100) + '%'
                      }} />
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontWeight: 'bold', color: COULEURS_SERVEURS[i % COULEURS_SERVEURS.length], fontSize: 16 }}>
                      {s.nombre_ventes > 0 ? parseInt(s.ca / s.nombre_ventes).toLocaleString() : '0'} F
                    </div>
                    <div style={{ color: '#888', fontSize: 11 }}>panier moy.</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* MODAL APPRO */}
      {modalAppro && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={{ color: '#00C853', marginBottom: 8 }}>➕ Approvisionner</h3>
            <p style={{ fontWeight: 'bold', marginBottom: 4 }}>{modalAppro.nom}</p>
            <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
              Stock actuel : <strong style={{ color: '#00C853' }}>{modalAppro.quantite} {modalAppro.unite}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input type="number" min="1" value={qteAppro} onChange={(e) => setQteAppro(e.target.value)} style={styles.inputModal} placeholder="Quantité à ajouter *" />
              <input type="text" value={motifAppro} onChange={(e) => setMotifAppro(e.target.value)} style={styles.inputModal} placeholder="Motif (livraison...)" />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={() => setModalAppro(null)} style={styles.btnAnnuler}>Annuler</button>
              <button onClick={handleApprovisionner} style={{ ...styles.btnValider, background: 'linear-gradient(135deg, #00C853, #00838F)' }}>➕ Confirmer</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERTE */}
      {modalPerte && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={{ color: '#D50000', marginBottom: 8 }}>➖ Enregistrer une Perte</h3>
            <p style={{ fontWeight: 'bold', marginBottom: 4 }}>{modalPerte.nom}</p>
            <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
              Stock actuel : <strong style={{ color: '#D50000' }}>{modalPerte.quantite} {modalPerte.unite}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input type="number" min="1" max={modalPerte.quantite} value={qtePerte} onChange={(e) => setQtePerte(e.target.value)} style={styles.inputModal} placeholder="Quantité perdue *" />
              <input type="text" value={motifPerte} onChange={(e) => setMotifPerte(e.target.value)} style={styles.inputModal} placeholder="Motif * (périmé, casse...)" />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={() => setModalPerte(null)} style={styles.btnAnnuler}>Annuler</button>
              <button onClick={handlePerte} style={{ ...styles.btnValider, background: 'linear-gradient(135deg, #D50000, #FF6D00)' }}>➖ Confirmer</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DÉTAIL VENTE */}
      {venteDetail && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, color: '#1A1A2E' }}>🧾 {venteDetail.numero_facture || '#' + venteDetail.id}</h3>
              <button onClick={() => setVenteDetail(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            {/* INFOS */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                { label: 'Serveur', valeur: (venteDetail.serveur_prenom || '') + ' ' + (venteDetail.serveur_nom || '') },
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

            {/* DÉTAILS ARTICLES */}
            <div style={{ borderTop: '1px solid #F0F0F0', paddingTop: 12, marginBottom: 14 }}>
              <div style={{ fontWeight: 'bold', fontSize: 14, color: '#1A1A2E', marginBottom: 8 }}>
                📦 Articles
              </div>
              {chargementDetail ? (
                <div style={{ textAlign: 'center', padding: 16, color: '#888' }}>⏳ Chargement...</div>
              ) : (venteDetail.details || []).length === 0 ? (
                <div style={{ color: '#aaa', fontSize: 13, textAlign: 'center', padding: 12 }}>
                  Aucun détail disponible
                </div>
              ) : (
                (venteDetail.details || []).map((d, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 0', borderBottom: '1px solid #F0F0F0', fontSize: 13
                  }}>
                    <div>
                      <div style={{ fontWeight: 'bold' }}>{d.produit_nom || d.kit_nom || '—'}</div>
                      <div style={{ color: '#888', fontSize: 11 }}>
                        {parseInt(d.prix_unitaire).toLocaleString() + ' F × ' + d.quantite}
                      </div>
                    </div>
                    <span style={{ fontWeight: 'bold', color: '#2979FF' }}>
                      {parseInt(d.sous_total).toLocaleString() + ' F'}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* TOTAL */}
            <div style={{ background: '#E3F2FD', borderRadius: 10, padding: '12px 16px', fontWeight: 'bold', fontSize: 18, display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span>Total</span>
              <span style={{ color: '#2979FF' }}>{parseInt(venteDetail.montant_total).toLocaleString()} FCFA</span>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setVenteDetail(null)} style={styles.btnAnnuler}>Fermer</button>
              {venteDetail.statut === 'validee' && (
                <button onClick={() => handleAnnulerVente(venteDetail)} style={{ ...styles.btnValider, background: 'linear-gradient(135deg, #D50000, #FF6D00)' }}>
                  🚫 Annuler la vente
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
  sidebarLogoText: { color: '#2979FF', fontWeight: 'bold', fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sidebarLogoSub: { color: '#888', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  nav: { padding: '16px 0', flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', color: 'white', cursor: 'pointer', fontSize: 14 },
  badge: { marginLeft: 'auto', background: '#D50000', color: 'white', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 'bold' },
  sidebarUser: { padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.1)' },
  sidebarUserInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sidebarUserAvatar: { width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #2979FF, #00C853)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: 13 },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#2979FF', fontSize: 11 },
  boutonDeconnexion: { width: '100%', padding: '8px', background: 'rgba(213,0,0,0.2)', color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  contenu: { marginLeft: 240, flex: 1, padding: 24, background: '#F5F7FA' },
  messageBox: { padding: '12px 20px', borderRadius: 10, marginBottom: 16, fontWeight: 'bold', fontSize: 14 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, background: 'white', padding: '20px 24px', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 },
  statCard: { padding: 20, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center' },
  filtres: { background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  rechercheInput: { flex: 1, padding: '10px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', minWidth: 150 },
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: 20 },
  sectionTitre: { fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  btnAppro: { padding: '5px 10px', background: '#E8F5E9', color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnPerte: { padding: '5px 10px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnVoir: { padding: '5px 10px', background: '#E3F2FD', color: '#2979FF', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnAnnulerBtn: { padding: '5px 10px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnQte: { width: 26, height: 26, borderRadius: 6, border: 'none', background: '#F5F7FA', cursor: 'pointer', fontWeight: 'bold', fontSize: 15 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'white', borderRadius: 16, padding: 28, width: 460, maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' },
  inputModal: { padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box' },
  btnAnnuler: { flex: 1, padding: '10px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  btnValider: { flex: 1, padding: '10px', background: 'linear-gradient(135deg, #2979FF, #00C853)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
};