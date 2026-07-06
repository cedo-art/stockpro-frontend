import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
  { icon: '👥', label: 'Employés', path: '/proprietaire/employes' },
  { icon: '📦', label: 'Produits', path: '/proprietaire/produits' },
  { icon: '🎁', label: 'Kits', path: '/proprietaire/kits' },
  { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks', actif: true },
  { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes' },
];

const SECTEURS = {
  boissons: { label: '🍺 Boissons', couleur: '#FF6D00', bg: '#FFF3E0' },
  restaurant: { label: '🍽️ Restaurant', couleur: '#00838F', bg: '#E0F7FA' },
  vetements: { label: '👗 Vêtements', couleur: '#7B1FA2', bg: '#F3E5F5' },
  cosmetiques: { label: '💄 Cosmétiques', couleur: '#D81B60', bg: '#FCE4EC' },
  gaz: { label: '🔥 Gaz Butane', couleur: '#E65100', bg: '#FBE9E7' },
  general: { label: '🏪 Général', couleur: '#455A64', bg: '#ECEFF1' },
};

export default function StocksProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [etabSelectionne, setEtabSelectionne] = useState(null);
  const [produits, setProduits] = useState([]);
  const [alertes, setAlertes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('tous');

  useEffect(() => { chargerDonnees(); }, []);

  const chargerDonnees = async () => {
    try {
      const [etabRes, alertesRes] = await Promise.all([
        API.get('/etablissements'),
        API.get('/rapports/stock')
      ]);
      const etabs = etabRes.data.etablissements || [];
      setEtablissements(etabs);
      setAlertes(alertesRes.data.produits || []);
      if (etabs.length > 0) {
        await chargerProduits(etabs[0].id);
        setEtabSelectionne(etabs[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const chargerProduits = async (etabId) => {
    try {
      const res = await API.get('/produits?etablissement_id=' + etabId);
      setProduits(res.data.produits || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectEtab = (etabId) => {
    setEtabSelectionne(etabId);
    chargerProduits(etabId);
  };

  const produitsFiltres = produits.filter(p => {
    const matchRecherche = p.nom.toLowerCase().includes(recherche.toLowerCase());
    const matchStatut =
      filtreStatut === 'tous' ? true :
      filtreStatut === 'rupture' ? p.quantite === 0 :
      filtreStatut === 'alerte' ? p.quantite > 0 && p.quantite <= p.seuil_alerte :
      filtreStatut === 'normal' ? p.quantite > p.seuil_alerte : true;
    return matchRecherche && matchStatut;
  });

  const etabActuel = etablissements.find(e => e.id === etabSelectionne);
  const alertesEtab = alertes.filter(a => a.etablissement_id === etabSelectionne);
  const valeurStock = produits.reduce((t, p) =>
    t + parseFloat(p.prix || 0) * parseInt(p.quantite || 0), 0
  );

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
              {item.label === 'Stocks' && alertes.length > 0 && (
                <span style={styles.alerteBadge}>{alertes.length}</span>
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
            <h1 style={styles.headerTitre}>🗄️ Gestion des Stocks</h1>
            <p style={styles.headerSousTitre}>
              {etablissements.length + ' établissement(s) • ' +
               alertes.length + ' alerte(s) au total'}
            </p>
          </div>
        </div>

        {/* SÉLECTEUR ÉTABLISSEMENT */}
        <div style={styles.etabSelector}>
          <div style={styles.etabSelectorTitre}>🏪 Sélectionner un établissement</div>
          <div style={styles.etabSelectorListe}>
            {etablissements.map((etab, i) => {
              const secteur = SECTEURS[etab.secteur_stock] || SECTEURS.general;
              const alertesEtabCount = alertes.filter(a => a.etablissement_id === etab.id).length;
              return (
                <div key={i} onClick={() => handleSelectEtab(etab.id)} style={{
                  ...styles.etabCard,
                  border: etabSelectionne === etab.id
                    ? '2px solid #FF6D00' : '2px solid #E0E0E0',
                  background: etabSelectionne === etab.id ? '#FFF3E0' : 'white',
                  cursor: 'pointer'
                }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 10,
                    background: secteur.bg, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 22
                  }}>
                    {secteur.label.split(' ')[0]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: 14, color: '#1A1A2E' }}>
                      {etab.nom}
                    </div>
                    <div style={{ color: '#888', fontSize: 11 }}>{secteur.label}</div>
                    {alertesEtabCount > 0 && (
                      <div style={{ color: '#D50000', fontSize: 11, fontWeight: 'bold' }}>
                        ⚠️ {alertesEtabCount} alerte(s)
                      </div>
                    )}
                  </div>
                  {etabSelectionne === etab.id && (
                    <span style={{ color: '#FF6D00', fontSize: 18 }}>✓</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* STATS ÉTABLISSEMENT SÉLECTIONNÉ */}
        {etabActuel && (
          <>
            <div style={styles.statsGrid}>
              {[
                { icon: '📦', label: 'Total produits', valeur: produits.length, couleur: '#2979FF', bg: '#E3F2FD' },
                { icon: '💰', label: 'Valeur stock', valeur: valeurStock.toLocaleString() + ' F', couleur: '#00C853', bg: '#E8F5E9' },
                { icon: '🔴', label: 'Ruptures', valeur: produits.filter(p => p.quantite === 0).length, couleur: '#D50000', bg: '#FFEBEE' },
                { icon: '🟠', label: 'Alertes', valeur: alertesEtab.length, couleur: '#FF6D00', bg: '#FFF3E0' },
              ].map((stat, i) => (
                <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{stat.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 20, color: stat.couleur }}>{stat.valeur}</div>
                  <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            {/* FILTRES */}
            <div style={styles.filtres}>
              <input
                type="text"
                placeholder="🔍 Rechercher un produit..."
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput}
              />
              <div style={styles.filtreBtns}>
                {[
                  { val: 'tous', label: 'Tous', count: produits.length },
                  { val: 'normal', label: '🟢 Normal', count: produits.filter(p => p.quantite > p.seuil_alerte).length },
                  { val: 'alerte', label: '🟠 Alerte', count: alertesEtab.length },
                  { val: 'rupture', label: '🔴 Rupture', count: produits.filter(p => p.quantite === 0).length },
                ].map(f => (
                  <button key={f.val} onClick={() => setFiltreStatut(f.val)} style={{
                    padding: '8px 14px', borderRadius: 8, border: 'none',
                    cursor: 'pointer', fontWeight: 'bold', fontSize: 12,
                    background: filtreStatut === f.val ? '#1A1A2E' : '#F5F7FA',
                    color: filtreStatut === f.val ? 'white' : '#666'
                  }}>
                    {f.label} ({f.count})
                  </button>
                ))}
              </div>
            </div>

            {/* TABLEAU PRODUITS */}
            <div style={styles.section}>
              <h2 style={styles.sectionTitre}>
                {'📦 Stock de ' + etabActuel.nom + ' — ' + produitsFiltres.length + ' produit(s)'}
              </h2>
              {produitsFiltres.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                  <div style={{ fontSize: 48 }}>📦</div>
                  <p>Aucun produit trouvé</p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['Produit', 'Prix unitaire', 'Quantité', 'Seuil alerte', 'Valeur stock', 'Statut'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {produitsFiltres.map((p, i) => {
                      const statut = p.quantite === 0 ? 'rupture'
                        : p.quantite <= p.seuil_alerte ? 'alerte' : 'normal';
                      const statutConfig = {
                        rupture: { label: '🔴 Rupture', couleur: '#D50000', bg: '#FFEBEE' },
                        alerte: { label: '🟠 Alerte', couleur: '#FF6D00', bg: '#FFF3E0' },
                        normal: { label: '🟢 Normal', couleur: '#00C853', bg: '#E8F5E9' },
                      };
                      return (
                        <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                          <td style={styles.td}>
                            <div style={{ fontWeight: 'bold' }}>{p.nom}</div>
                            <div style={{ color: '#888', fontSize: 11 }}>{p.unite}</div>
                          </td>
                          <td style={styles.td}>
                            {parseInt(p.prix).toLocaleString() + ' FCFA'}
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              fontWeight: 'bold', fontSize: 18,
                              color: statut === 'rupture' ? '#D50000'
                                : statut === 'alerte' ? '#FF6D00' : '#00C853'
                            }}>
                              {p.quantite}
                            </span>
                            <span style={{ color: '#888', fontSize: 11 }}>
                              {' ' + p.unite}
                            </span>
                          </td>
                          <td style={styles.td}>{p.seuil_alerte}</td>
                          <td style={styles.td}>
                            <span style={{ fontWeight: 'bold', color: '#2979FF' }}>
                              {(parseInt(p.prix) * parseInt(p.quantite)).toLocaleString() + ' F'}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              padding: '4px 10px', borderRadius: 12,
                              fontSize: 12, fontWeight: 'bold',
                              background: statutConfig[statut].bg,
                              color: statutConfig[statut].couleur
                            }}>
                              {statutConfig[statut].label}
                            </span>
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
      </div>
    </div>
  );
}

const styles = {
  chargement: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 24, color: '#666' },
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: {
    width: 240, background: '#1A1A2E', display: 'flex', flexDirection: 'column',
    padding: '24px 0', position: 'fixed', height: '100vh', overflowY: 'auto'
  },
  sidebarLogo: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '0 24px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)'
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
  contenu: { marginLeft: 240, flex: 1, padding: 24, background: '#F5F7FA' },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20, background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  etabSelector: {
    background: 'white', borderRadius: 12, padding: '16px 20px',
    marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  etabSelectorTitre: { fontSize: 13, fontWeight: 'bold', color: '#666', marginBottom: 12 },
  etabSelectorListe: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  etabCard: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '12px 16px', borderRadius: 10, minWidth: 180, maxWidth: 220
  },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 },
  statCard: { padding: 20, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center' },
  filtres: {
    background: 'white', borderRadius: 12, padding: '16px 20px',
    marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center'
  },
  rechercheInput: {
    flex: 1, padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', minWidth: 200
  },
  filtreBtns: { display: 'flex', gap: 8 },
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  sectionTitre: { fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
};