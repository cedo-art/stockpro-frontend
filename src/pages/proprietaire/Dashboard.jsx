
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../../api/axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';

const COULEURS = ['#FF6D00', '#2979FF', '#00C853', '#7B1FA2', '#00838F', '#D50000'];

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
  { icon: '👥', label: 'Employés', path: '/proprietaire/employes' },
  { icon: '📦', label: 'Produits', path: '/proprietaire/produits' },
  { icon: '🎁', label: 'Kits', path: '/proprietaire/kits' },
  { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks' },
  { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes' },
];

const COULEURS_ETAB = [
  ['#FF6D00', '#FF8F00'], ['#2979FF', '#1565C0'],
  ['#00C853', '#00838F'], ['#7B1FA2', '#4A148C'],
  ['#D50000', '#B71C1C'], ['#00838F', '#006064'],
];

const LogoEtab = ({ etab, size = 40, fontSize = 14 }) => {
  const initiales = etab.nom.split(' ').map(m => m[0]).join('').substring(0, 2).toUpperCase();
  const [c1, c2] = COULEURS_ETAB[etab.id % COULEURS_ETAB.length];
  if (etab.logo) {
    return (
      <img
        src={'http://localhost:5000/uploads/' + etab.logo.replace(/\\/g, '/').split('/').pop()}
        alt={etab.nom}
        style={{ width: size, height: size, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
      />
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: 10, flexShrink: 0,
      background: `linear-gradient(135deg, ${c1}, ${c2})`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'white', fontWeight: 'bold', fontSize, letterSpacing: 1
    }}>
      {initiales}
    </div>
  );
};

export default function DashboardProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [etabFiltre, setEtabFiltre] = useState(null);
  const [stats, setStats] = useState({});
  const [caData, setCaData] = useState([]);
  const [serveurs, setServeurs] = useState([]);
  const [alertes, setAlertes] = useState([]);
  const [topProduits, setTopProduits] = useState([]);
  const [ventesAnnulees, setVentesAnnulees] = useState([]);
  const [employes, setEmployes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [chargementStats, setChargementStats] = useState(false);
  const [onglet, setOnglet] = useState('dashboard');

  const chargerDonnees = async () => {
    try {
      const etabRes = await API.get('/etablissements');
      const etabs = etabRes.data.etablissements || [];
      setEtablissements(etabs);
      await chargerStats(null);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const chargerStats = async (etabId) => {
    setChargementStats(true);
    try {
      const param = etabId ? '&etablissement_id=' + etabId : '';
      const paramVentes = etabId ? '?etablissement_id=' + etabId : '';
      const [caRes, serveursRes, alertesRes, topRes, ventesRes, employesRes] = await Promise.all([
        API.get('/rapports/chiffre-affaires?periode=mois' + param),
        API.get('/rapports/serveurs?periode=mois' + param),
        API.get('/rapports/stock'),
        API.get('/rapports/top-produits?periode=mois' + param),
        API.get('/ventes' + paramVentes),
        API.get('/utilisateurs')
      ]);

      setStats(caRes.data.resume || {});
      setCaData(caRes.data.data || []);
      setServeurs(serveursRes.data.serveurs || []);

      const toutesAlertes = alertesRes.data.produits || [];
      setAlertes(etabId
        ? toutesAlertes.filter(p => p.etablissement_id === etabId)
        : toutesAlertes
      );

      setTopProduits(topRes.data.produits || []);

      const toutesVentes = ventesRes.data.ventes || [];
      setVentesAnnulees(toutesVentes.filter(v => v.statut === 'annulee'));

      const tousEmployes = employesRes.data.utilisateurs || [];
      setEmployes(tousEmployes.filter(u =>
        ['gerant', 'serveur', 'caissier'].includes(u.role)
      ));

    } catch (err) {
      console.error(err);
    } finally {
      setChargementStats(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const handleFiltreEtab = (etabId) => {
    setEtabFiltre(etabId);
    chargerStats(etabId);
  };

  const analyseServeurs = () => {
    const map = {};
    ventesAnnulees.forEach(v => {
      const nom = (v.serveur_prenom || '') + ' ' + (v.serveur_nom || '');
      if (!map[nom]) map[nom] = { nom, annulations: 0, montant_annule: 0 };
      map[nom].annulations++;
      map[nom].montant_annule += parseFloat(v.montant_total || 0);
    });
    return Object.values(map).sort((a, b) => b.annulations - a.annulations);
  };

  const comportementsSuspects = analyseServeurs();
  const etabActuel = etablissements.find(e => e.id === etabFiltre);
  const titreFiltre = etabFiltre ? etabActuel?.nom : 'Tous mes établissements';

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
              background: item.path === '/proprietaire' ? 'rgba(255,109,0,0.2)' : 'transparent',
              borderLeft: item.path === '/proprietaire' ? '3px solid #FF6D00' : '3px solid transparent'
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span>{item.label}</span>
              {item.label === 'Employés' && comportementsSuspects.length > 0 && (
                <span style={styles.alerteBadge}>{comportementsSuspects.length}</span>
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
              <div style={styles.sidebarUserRole}>🟠 Propriétaire</div>
            </div>
          </div>
          <button onClick={() => { deconnecter(); navigate('/login'); }}
            style={styles.boutonDeconnexion}>🚪 Déconnexion</button>
        </div>
      </div>

      {/* CONTENU */}
      <div style={styles.contenu}>

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>
              {etabFiltre ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <LogoEtab etab={etabActuel} size={32} fontSize={12} />
                  {etabActuel?.nom}
                </span>
              ) : '📊 Tableau de Bord Global'}
            </h1>
            <p style={styles.headerSousTitre}>
              {etabFiltre
                ? etabActuel?.type + ' • ' + (etabActuel?.adresse || 'Adresse non renseignée')
                : etablissements.length + ' établissement(s) • ' +
                  etablissements.filter(e => e.actif).length + ' actifs'
              }
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {etabFiltre && (
              <button onClick={() => handleFiltreEtab(null)} style={styles.boutonRetour}>
                🌐 Vue globale
              </button>
            )}
            {[
              { id: 'dashboard', label: '📊 Dashboard' },
              { id: 'suspects', label: '🔍 Suspects' },
            ].map(o => (
              <button key={o.id} onClick={() => setOnglet(o.id)} style={{
                padding: '8px 16px', borderRadius: 8, border: 'none',
                cursor: 'pointer', fontWeight: 'bold', fontSize: 13,
                background: onglet === o.id ? '#1A1A2E' : '#F5F7FA',
                color: onglet === o.id ? 'white' : '#666',
                display: 'flex', alignItems: 'center', gap: 6
              }}>
                {o.label}
                {o.id === 'suspects' && comportementsSuspects.length > 0 && (
                  <span style={{
                    background: '#D50000', color: 'white', borderRadius: '50%',
                    width: 18, height: 18, display: 'inline-flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 10
                  }}>{comportementsSuspects.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* SÉLECTEUR ÉTABLISSEMENTS */}
        <div style={styles.resumeGlobal}>
          <div style={styles.resumeGlobalTitre}>
            🏪 {etabFiltre
              ? 'Cliquez sur un autre établissement ou sur "Tous"'
              : 'Cliquez sur un établissement pour filtrer'}
          </div>
          <div style={styles.resumeGlobalStats}>

            {/* CARTE TOUS */}
            <div onClick={() => handleFiltreEtab(null)} style={{
              ...styles.etabCard,
              border: etabFiltre === null ? '2px solid #FF6D00' : '2px solid #E0E0E0',
              background: etabFiltre === null ? '#FFF3E0' : '#F5F7FA',
              cursor: 'pointer'
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 10, flexShrink: 0,
                background: 'linear-gradient(135deg, #1A1A2E, #455A64)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontWeight: 'bold', fontSize: 20
              }}>🌐</div>
              <div>
                <div style={styles.etabCardNom}>Tous</div>
                <div style={styles.etabCardType}>{etablissements.length + ' établissements'}</div>
                {etabFiltre === null && (
                  <div style={{ color: '#FF6D00', fontSize: 10, fontWeight: 'bold', marginTop: 2 }}>
                    ✅ Sélectionné
                  </div>
                )}
              </div>
            </div>

            {/* CARTES ÉTABLISSEMENTS */}
            {etablissements.map((etab, i) => (
              <div key={i} onClick={() => handleFiltreEtab(etab.id)} style={{
                ...styles.etabCard,
                border: etabFiltre === etab.id ? '2px solid #FF6D00' : '2px solid #E0E0E0',
                background: etabFiltre === etab.id ? '#FFF3E0' : '#F5F7FA',
                cursor: 'pointer', transition: 'all 0.2s'
              }}>
                <LogoEtab etab={etab} size={48} fontSize={16} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.etabCardNom}>{etab.nom}</div>
                  <div style={styles.etabCardType}>{etab.type}</div>
                  <div style={{
                    fontSize: 11, marginTop: 2, fontWeight: 'bold',
                    color: etab.actif ? '#00C853' : '#FF5252'
                  }}>
                    {etab.actif ? '✅ Actif' : '❌ Inactif'}
                  </div>
                  {etabFiltre === etab.id && (
                    <div style={{ color: '#FF6D00', fontSize: 10, fontWeight: 'bold' }}>
                      🔍 Sélectionné
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {chargementStats ? (
          <div style={styles.chargementStats}>⏳ Chargement des données pour {titreFiltre}...</div>
        ) : (
          <>
            {/* ── DASHBOARD ── */}
            {onglet === 'dashboard' && (
              <>
                {/* STATS — 7 cartes sur 4 colonnes */}
                <div style={{ ...styles.statsGrid, gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  {[
                    { icon: '💰', label: 'CA (mois)', valeur: parseInt(stats?.ca_total || 0).toLocaleString() + ' F', couleur: '#FF6D00', bg: '#FFF3E0' },
                    { icon: '🛒', label: 'Nb Ventes', valeur: stats?.nombre_ventes || 0, couleur: '#2979FF', bg: '#E3F2FD' },
                    { icon: '🔴', label: 'Ruptures', valeur: alertes.filter(p => p.quantite === 0).length, couleur: '#D50000', bg: '#FFEBEE' },
                    { icon: '🟠', label: 'Alertes Stock', valeur: alertes.filter(p => p.quantite > 0 && p.quantite <= p.seuil_alerte).length, couleur: '#FF6D00', bg: '#FFF8E1' },
                    { icon: '🚫', label: 'Annulées', valeur: ventesAnnulees.length, couleur: '#7B1FA2', bg: '#F3E5F5' },
                    { icon: '👔', label: 'Gérants', valeur: employes.filter(e => e.role === 'gerant').length, couleur: '#1565C0', bg: '#E3F2FD' },
                    { icon: '🍽️', label: 'Serveurs', valeur: employes.filter(e => e.role === 'serveur').length, couleur: '#00838F', bg: '#E0F7FA' },
                    { icon: '💰', label: 'Caissiers', valeur: employes.filter(e => e.role === 'caissier').length, couleur: '#00C853', bg: '#E8F5E9' },
                  ].map((stat, i) => (
                    <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                      <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                      <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                      <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                    </div>
                  ))}
                </div>

                {/* CA */}
                <div style={styles.section}>
                  <h2 style={styles.sectionTitre}>{'💰 Évolution du CA — ' + titreFiltre}</h2>
                  {caData.length === 0 ? (
                    <p style={styles.vide}>Aucune vente ce mois</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={caData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                        <YAxis tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                        <Line type="monotone" dataKey="ca" stroke="#FF6D00" strokeWidth={3}
                          dot={{ fill: '#FF6D00', r: 5 }} name="CA" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div style={styles.deuxColonnes}>
                  {/* TOP PRODUITS */}
                  <div style={styles.section}>
                    <h2 style={styles.sectionTitre}>{'🏆 Top Produits — ' + titreFiltre}</h2>
                    {topProduits.length === 0 ? (
                      <p style={styles.vide}>Aucune vente enregistrée</p>
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={topProduits} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                          <XAxis type="number" tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 10 }} />
                          <YAxis type="category" dataKey="nom" tick={{ fontSize: 11 }} width={100} />
                          <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                          <Bar dataKey="ca" radius={[0, 4, 4, 0]}>
                            {topProduits.map((_, i) => (
                              <Cell key={i} fill={COULEURS[i % COULEURS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* PERFORMANCE SERVEURS */}
                  <div style={styles.section}>
                    <h2 style={styles.sectionTitre}>{'👥 Performance Serveurs — ' + titreFiltre}</h2>
                    {serveurs.length === 0 ? (
                      <p style={styles.vide}>Aucune vente ce mois</p>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height={160}>
                          <PieChart>
                            <Pie data={serveurs} dataKey="ca" nameKey="nom"
                              cx="50%" cy="50%" outerRadius={70}
                              label={({ nom, percent }) => nom + ' ' + (percent * 100).toFixed(0) + '%'}
                            >
                              {serveurs.map((_, i) => (
                                <Cell key={i} fill={COULEURS[i % COULEURS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                          </PieChart>
                        </ResponsiveContainer>
                        {serveurs.map((s, i) => (
                          <div key={i} style={styles.serveurRow}>
                            <div style={{ ...styles.serveurDot, background: COULEURS[i % COULEURS.length] }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold', fontSize: 13 }}>{s.nom}</div>
                              <div style={{ color: '#888', fontSize: 11 }}>
                                {s.nombre_ventes + ' ventes • ' +
                                 parseInt(s.ca || 0).toLocaleString() + ' FCFA'}
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>

                {/* ALERTES STOCK */}
                {alertes.length > 0 && (
                  <div style={styles.section}>
                    <h2 style={styles.sectionTitre}>{'⚠️ Alertes Stock — ' + titreFiltre}</h2>
                    <div style={styles.alertesGrid}>
                      {alertes.map((p, i) => (
                        <div key={i} style={{
                          ...styles.alerteCard,
                          borderLeft: '4px solid ' + (p.quantite === 0 ? '#D50000' : '#FF6D00')
                        }}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>{p.nom}</div>
                          {!etabFiltre && (
                            <div style={{ color: '#2979FF', fontSize: 11, marginBottom: 4 }}>
                              🏪 {p.etablissement_nom}
                            </div>
                          )}
                          <div style={{ color: '#888', fontSize: 11, marginBottom: 6 }}>
                            {'Seuil: ' + p.seuil_alerte + ' ' + p.unite}
                          </div>
                          <span style={{
                            fontWeight: 'bold', fontSize: 15,
                            color: p.quantite === 0 ? '#D50000' : '#FF6D00'
                          }}>
                            {p.quantite === 0 ? '🔴 Rupture' : '🟠 ' + p.quantite + ' restants'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ── SUSPECTS ── */}
            {onglet === 'suspects' && (
              <>
                <div style={{
                  background: '#FFEBEE', borderRadius: 12, padding: '16px 20px',
                  marginBottom: 20, border: '1px solid #FFCDD2'
                }}>
                  <div style={{ fontWeight: 'bold', color: '#D50000', fontSize: 15, marginBottom: 4 }}>
                    {'🔍 Comportements suspects — ' + titreFiltre}
                  </div>
                  <div style={{ color: '#666', fontSize: 13 }}>
                    Les annulations répétées peuvent indiquer des fraudes ou des erreurs.
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 20 }}>
                  {[
                    { label: 'Ventes annulées', valeur: ventesAnnulees.length, couleur: '#D50000', bg: '#FFEBEE', icon: '🚫' },
                    { label: 'Montant annulé', valeur: ventesAnnulees.reduce((t, v) => t + parseFloat(v.montant_total || 0), 0).toLocaleString() + ' FCFA', couleur: '#FF6D00', bg: '#FFF3E0', icon: '💸' },
                    { label: 'Employés concernés', valeur: comportementsSuspects.length, couleur: '#7B1FA2', bg: '#F3E5F5', icon: '👤' },
                  ].map((s, i) => (
                    <div key={i} style={{ ...styles.statCard, background: s.bg, textAlign: 'center' }}>
                      <div style={{ fontSize: 28, marginBottom: 6 }}>{s.icon}</div>
                      <div style={{ fontWeight: 'bold', fontSize: 20, color: s.couleur }}>{s.valeur}</div>
                      <div style={{ color: '#666', fontSize: 12 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                <div style={styles.section}>
                  <h2 style={styles.sectionTitre}>👤 Employés avec annulations</h2>
                  {comportementsSuspects.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: '#00C853' }}>
                      <div style={{ fontSize: 48 }}>✅</div>
                      <p>Aucun comportement suspect détecté !</p>
                    </div>
                  ) : (
                    <table style={styles.table}>
                      <thead>
                        <tr style={styles.tableHeader}>
                          {['Employé', 'Nb Annulations', 'Montant Annulé', 'Niveau Risque'].map((h, i) => (
                            <th key={i} style={styles.th}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {comportementsSuspects.map((s, i) => {
                          const risque = s.annulations >= 5 ? 'Élevé'
                            : s.annulations >= 3 ? 'Moyen' : 'Faible';
                          const risqueCouleur = s.annulations >= 5 ? '#D50000'
                            : s.annulations >= 3 ? '#FF6D00' : '#00C853';
                          const risqueBg = s.annulations >= 5 ? '#FFEBEE'
                            : s.annulations >= 3 ? '#FFF3E0' : '#E8F5E9';
                          return (
                            <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                              <td style={styles.td}>
                                <div style={{ fontWeight: 'bold' }}>{s.nom}</div>
                              </td>
                              <td style={styles.td}>
                                <span style={{ fontWeight: 'bold', fontSize: 18, color: '#D50000' }}>
                                  {s.annulations}
                                </span>
                              </td>
                              <td style={styles.td}>
                                <span style={{ fontWeight: 'bold', color: '#FF6D00' }}>
                                  {parseInt(s.montant_annule).toLocaleString() + ' FCFA'}
                                </span>
                              </td>
                              <td style={styles.td}>
                                <span style={{
                                  padding: '4px 12px', borderRadius: 12,
                                  fontSize: 12, fontWeight: 'bold',
                                  background: risqueBg, color: risqueCouleur
                                }}>
                                  {risque === 'Élevé' ? '🔴 ' : risque === 'Moyen' ? '🟠 ' : '🟢 '}{risque}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                <div style={styles.section}>
                  <h2 style={styles.sectionTitre}>🚫 Détail des Ventes Annulées</h2>
                  {ventesAnnulees.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: '#00C853' }}>
                      <p>✅ Aucune vente annulée</p>
                    </div>
                  ) : (
                    <table style={styles.table}>
                      <thead>
                        <tr style={styles.tableHeader}>
                          {['#', 'Serveur', 'Établissement', 'Montant', 'Motif', 'Date'].map((h, i) => (
                            <th key={i} style={styles.th}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {ventesAnnulees.slice(0, 20).map((v, i) => (
                          <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                            <td style={styles.td}>
                              <span style={{ fontFamily: 'monospace', color: '#D50000' }}>
                                {'#' + v.id}
                              </span>
                            </td>
                            <td style={styles.td}>
                              {(v.serveur_prenom || '') + ' ' + (v.serveur_nom || '')}
                            </td>
                            <td style={styles.td}>
                              <span style={{ color: '#2979FF', fontSize: 12 }}>
                                {v.etablissement_nom || '—'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontWeight: 'bold', color: '#D50000' }}>
                                {parseInt(v.montant_total).toLocaleString() + ' FCFA'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ color: '#666', fontSize: 12, fontStyle: 'italic' }}>
                                {v.motif_annulation || '—'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <div style={{ fontSize: 12 }}>
                                {new Date(v.created_at).toLocaleDateString('fr-FR')}
                              </div>
                              <div style={{ color: '#888', fontSize: 11 }}>
                                {new Date(v.created_at).toLocaleTimeString('fr-FR', {
                                  hour: '2-digit', minute: '2-digit'
                                })}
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
          </>
        )}
      </div>
    </div>
  );
}

const styles = {
  chargement: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 24, color: '#666' },
  chargementStats: { textAlign: 'center', padding: 40, color: '#666', fontSize: 18 },
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: {
    width: 260, background: '#1A1A2E', display: 'flex', flexDirection: 'column',
    padding: '24px 0', position: 'fixed', height: '100vh', overflowY: 'auto'
  },
  sidebarLogo: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '0 24px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  sidebarLogoText: { color: '#FF6D00', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0', flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', color: 'white', cursor: 'pointer', fontSize: 14 },
  alerteBadge: {
    marginLeft: 'auto', background: '#D50000', color: 'white', borderRadius: '50%',
    width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 11, fontWeight: 'bold'
  },
  sidebarUser: { padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.1)' },
  sidebarUserInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sidebarUserAvatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, #FF6D00, #FF8F00)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 'bold', fontSize: 13
  },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#FF6D00', fontSize: 11 },
  boutonDeconnexion: {
    width: '100%', padding: '8px', background: 'rgba(213,0,0,0.2)',
    color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)',
    borderRadius: 8, cursor: 'pointer', fontSize: 13
  },
  boutonRetour: {
    padding: '8px 16px', background: '#F5F7FA', color: '#666',
    border: '1px solid #E0E0E0', borderRadius: 8, cursor: 'pointer', fontSize: 13
  },
  contenu: { marginLeft: 260, flex: 1, padding: 24, background: '#F5F7FA' },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16, background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  resumeGlobal: {
    background: 'white', borderRadius: 12, padding: '16px 20px',
    marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  resumeGlobalTitre: { fontSize: 13, fontWeight: 'bold', color: '#666', marginBottom: 12 },
  resumeGlobalStats: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  etabCard: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '12px 16px', borderRadius: 10,
    minWidth: 180, maxWidth: 220, transition: 'all 0.2s'
  },
  etabCardNom: { fontWeight: 'bold', color: '#1A1A2E', fontSize: 13 },
  etabCardType: { color: '#888', fontSize: 11, marginTop: 2 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 },
  statCard: { padding: 20, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  deuxColonnes: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 },
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: 20 },
  sectionTitre: { fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  vide: { color: '#888', fontSize: 14 },
  alertesGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 },
  alerteCard: { background: '#FFF8E1', borderRadius: 10, padding: 14, border: '1px solid #FFE082' },
  serveurRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 },
  serveurDot: { width: 12, height: 12, borderRadius: '50%', flexShrink: 0 },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
};