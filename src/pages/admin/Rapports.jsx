import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COULEURS = ['#00C853', '#2979FF', '#FF6D00', '#D81B60', '#7B1FA2', '#00838F', '#E65100', '#455A64', '#F9A825', '#C62828'];

export default function Rapports() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [chargement, setChargement] = useState(true);
  const [periode, setPeriode] = useState('mois');
  const [etablissementId, setEtablissementId] = useState('');
  const [etablissements, setEtablissements] = useState([]);

  // Données
  const [caData, setCaData] = useState([]);
  const [topProduits, setTopProduits] = useState([]);
  const [ventesServeur, setVentesServeur] = useState([]);
  const [ventesEtab, setVentesEtab] = useState([]);
  const [stockAlertes, setStockAlertes] = useState([]);
  const [resume, setResume] = useState({
    ca_total: 0, nombre_ventes: 0,
    panier_moyen: 0, produits_en_alerte: 0
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    chargerEtablissements();
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    chargerRapports();
  }, [periode, etablissementId]);

  const chargerEtablissements = async () => {
    try {
      const res = await API.get('/etablissements');
      setEtablissements(res.data.etablissements || []);
    } catch (err) {
      console.error(err);
    }
  };

  const chargerRapports = async () => {
    setChargement(true);
    try {
      const params = '?periode=' + periode + (etablissementId ? '&etablissement_id=' + etablissementId : '');

      const [caRes, produitsRes, serveurRes, etabRes, alertesRes] = await Promise.all([
        API.get('/rapports/chiffre-affaires' + params),
        API.get('/rapports/top-produits' + params),
        API.get('/rapports/serveurs' + params),
        API.get('/rapports/etablissements' + params),
        API.get('/rapports/stock')
      ]);

      setCaData(caRes.data.data || []);
      setTopProduits(produitsRes.data.produits || []);
      setVentesServeur(serveurRes.data.serveurs || []);
      setVentesEtab(etabRes.data.etablissements || []);
      setStockAlertes(alertesRes.data.produits || []);
      setResume(caRes.data.resume || {
        ca_total: 0, nombre_ventes: 0,
        panier_moyen: 0, produits_en_alerte: 0
      });
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const formatMontant = (v) => parseInt(v || 0).toLocaleString() + ' F';

  return (
    <div style={styles.container}>

      {/* SIDEBAR */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <span style={{ fontSize: 32 }}>📦</span>
          <div>
            <div style={styles.sidebarLogoText}>StockPro</div>
            <div style={styles.sidebarLogoSub}>Manager</div>
          </div>
        </div>
        <nav style={styles.nav}>
          {[
            { icon: '📊', label: 'Dashboard', path: '/admin' },
            { icon: '🏪', label: 'Établissements', path: '/admin/etablissements' },
            { icon: '👥', label: 'Utilisateurs', path: '/admin/utilisateurs' },
            { icon: '📦', label: 'Produits', path: '/admin/produits' },
            { icon: '🗄️', label: 'Stocks', path: '/admin/stocks' },
            { icon: '🎁', label: 'Kits', path: '/admin/kits' },
            { icon: '🛒', label: 'Ventes', path: '/admin/ventes' },
            { icon: '📈', label: 'Rapports', path: '/admin/rapports', actif: true },
            { icon: '💳', label: 'Abonnements', path: '/admin/abonnements' },
          ].map((item, i) => (
            <div key={i} onClick={() => navigate(item.path)} style={{
              ...styles.navItem,
              background: item.actif ? 'rgba(0,200,83,0.2)' : 'transparent',
              borderLeft: item.actif ? '3px solid #00C853' : '3px solid transparent'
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
              <div style={styles.sidebarUserRole}>🔴 Administrateur</div>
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
            <h1 style={styles.headerTitre}>📈 Rapports</h1>
            <p style={styles.headerSousTitre}>Analyse des performances</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {/* FILTRE ÉTABLISSEMENT */}
            <select
              value={etablissementId}
              onChange={(e) => setEtablissementId(e.target.value)}
              style={styles.filtreSelect}
            >
              <option value="">🏪 Tous les établissements</option>
              {etablissements.map(e => (
                <option key={e.id} value={e.id}>{e.nom}</option>
              ))}
            </select>

            {/* FILTRE PÉRIODE */}
            <div style={styles.periodeBtns}>
              {[
                { val: 'jour', label: 'Jour' },
                { val: 'semaine', label: 'Semaine' },
                { val: 'mois', label: 'Mois' },
                { val: 'annee', label: 'Année' },
              ].map(p => (
                <button
                  key={p.val}
                  onClick={() => setPeriode(p.val)}
                  style={{
                    ...styles.periodeBtn,
                    background: periode === p.val ? '#1A1A2E' : 'white',
                    color: periode === p.val ? 'white' : '#666'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {chargement ? (
          <div style={styles.chargementInline}>⏳ Chargement des données...</div>
        ) : (
          <>
            {/* CARDS RÉSUMÉ */}
            <div style={styles.resumeGrid}>
              {[
                { icon: '💰', label: 'CA Total', valeur: formatMontant(resume.ca_total), couleur: '#00C853', bg: '#E8F5E9' },
                { icon: '🛒', label: 'Nb Ventes', valeur: resume.nombre_ventes || 0, couleur: '#2979FF', bg: '#E3F2FD' },
                { icon: '🧾', label: 'Panier Moyen', valeur: formatMontant(resume.panier_moyen), couleur: '#FF6D00', bg: '#FFF3E0' },
                { icon: '🔴', label: 'Alertes Stock', valeur: stockAlertes.length, couleur: '#D50000', bg: '#FFEBEE' },
              ].map((card, i) => (
                <div key={i} style={{ ...styles.resumeCard, background: card.bg }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{card.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 22, color: card.couleur }}>
                    {card.valeur}
                  </div>
                  <div style={{ color: '#666', fontSize: 13 }}>{card.label}</div>
                </div>
              ))}
            </div>

            {/* GRAPHIQUE CA */}
            <div style={styles.graphCard}>
              <h2 style={styles.graphTitre}>💰 Chiffre d'Affaires</h2>
              {caData.length === 0 ? (
                <div style={styles.vide}>Aucune donnée pour cette période</div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>

                  <LineChart data={caData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 11 }} />
                    
                    <Tooltip
                      formatter={(value, name) => {
                        if (name === 'Nb Ventes') return [value, 'Nb Ventes'];
                        return [parseInt(value).toLocaleString() + ' FCFA', 'CA'];
                      }}
                    />

                    <Legend />
                    <Line type="monotone" dataKey="ca" stroke="#00C853" strokeWidth={3}
                      dot={{ fill: '#00C853', r: 5 }} name="CA (FCFA)" />
                    <Line type="monotone" dataKey="nombre_ventes" stroke="#2979FF"
                      strokeWidth={2} dot={{ fill: '#2979FF', r: 4 }} name="Nb Ventes" />
                  </LineChart>
                  
                </ResponsiveContainer>
              )}
            </div>

            {/* LIGNE 2 : TOP PRODUITS + VENTES PAR SERVEUR */}
            <div style={styles.deuxColonnes}>

              {/* TOP 10 PRODUITS */}
              <div style={styles.graphCard}>
                <h2 style={styles.graphTitre}>📦 Top 10 Produits</h2>
                {topProduits.length === 0 ? (
                  <div style={styles.vide}>Aucune donnée</div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={topProduits} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                      <XAxis type="number" tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="nom" tick={{ fontSize: 11 }} width={100} />
                      <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                      <Bar dataKey="ca" name="CA" radius={[0, 4, 4, 0]}>
                        {topProduits.map((_, i) => (
                          <Cell key={i} fill={COULEURS[i % COULEURS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* VENTES PAR SERVEUR */}
              <div style={styles.graphCard}>
                <h2 style={styles.graphTitre}>👤 Ventes par Serveur</h2>
                {ventesServeur.length === 0 ? (
                  <div style={styles.vide}>Aucune donnée</div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={ventesServeur}
                        dataKey="ca"
                        nameKey="nom"
                        cx="50%" cy="50%"
                        outerRadius={100}
                        label={({ nom, percent }) =>
                          nom + ' ' + (percent * 100).toFixed(0) + '%'
                        }
                      >
                        {ventesServeur.map((_, i) => (
                          <Cell key={i} fill={COULEURS[i % COULEURS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* VENTES PAR ÉTABLISSEMENT */}
            <div style={styles.graphCard}>
              <h2 style={styles.graphTitre}>🏪 Ventes par Établissement</h2>
              {ventesEtab.length === 0 ? (
                <div style={styles.vide}>Aucune donnée</div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ventesEtab}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                    <XAxis dataKey="nom" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={v => parseInt(v).toLocaleString()} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [parseInt(v).toLocaleString() + ' FCFA', 'CA']} />
                    <Legend />
                    <Bar dataKey="ca" name="CA (FCFA)" radius={[4, 4, 0, 0]}>
                      {ventesEtab.map((_, i) => (
                        <Cell key={i} fill={COULEURS[i % COULEURS.length]} />
                      ))}
                    </Bar>
                    <Bar dataKey="nombre_ventes" name="Nb Ventes" fill="#E0E0E0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* STOCK EN ALERTE */}
            <div style={styles.graphCard}>
              <h2 style={styles.graphTitre}>🔴 Stock en Alerte</h2>
              {stockAlertes.length === 0 ? (
                <div style={{ ...styles.vide, color: '#00C853' }}>
                  ✅ Aucun produit en alerte !
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['Produit', 'Établissement', 'Stock actuel', 'Seuil alerte', 'Statut'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stockAlertes.map((p, i) => (
                      <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 'bold' }}>{p.nom}</span>
                        </td>
                        <td style={styles.td}>{p.etablissement_nom}</td>
                        <td style={styles.td}>
                          <span style={{
                            fontWeight: 'bold', fontSize: 16,
                            color: p.quantite === 0 ? '#D50000' : '#FF6D00'
                          }}>
                            {p.quantite}
                          </span>
                          <span style={{ color: '#888', fontSize: 11 }}>{' ' + p.unite}</span>
                        </td>
                        <td style={styles.td}>{p.seuil_alerte}</td>
                        <td style={styles.td}>
                          <span style={{
                            padding: '3px 10px', borderRadius: 12,
                            fontSize: 12, fontWeight: 'bold',
                            background: p.quantite === 0 ? '#FFEBEE' : '#FFF3E0',
                            color: p.quantite === 0 ? '#D50000' : '#FF6D00'
                          }}>
                            {p.quantite === 0 ? '🔴 Rupture' : '🟠 Alerte'}
                          </span>
                        </td>
                      </tr>
                    ))}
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
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: {
    width: 260, background: '#1A1A2E', display: 'flex',
    flexDirection: 'column', padding: '24px 0',
    position: 'fixed', height: '100vh', overflowY: 'auto'
  },
  sidebarLogo: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '0 24px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  sidebarLogoText: { color: '#00C853', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0', flex: 1 },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '12px 24px', color: 'white', cursor: 'pointer', fontSize: 14
  },
  sidebarUser: { padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.1)' },
  sidebarUserInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sidebarUserAvatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 'bold', fontSize: 13
  },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#888', fontSize: 11 },
  boutonDeconnexion: {
    width: '100%', padding: '8px', background: 'rgba(213,0,0,0.2)',
    color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)',
    borderRadius: 8, cursor: 'pointer', fontSize: 13
  },
  contenu: { marginLeft: 260, flex: 1, padding: 24, background: '#F5F7FA' },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 24, background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  filtreSelect: {
    padding: '10px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 13,
    outline: 'none', background: 'white', minWidth: 200
  },
  periodeBtns: {
    display: 'flex', background: '#F5F7FA',
    borderRadius: 10, padding: 4, gap: 2
  },
  periodeBtn: {
    padding: '8px 16px', borderRadius: 8,
    border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: 13
  },
  chargementInline: {
    textAlign: 'center', padding: 60,
    fontSize: 18, color: '#888'
  },
  resumeGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16, marginBottom: 24
  },
  resumeCard: {
    padding: 20, borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center'
  },
  graphCard: {
    background: 'white', borderRadius: 12,
    padding: 24, marginBottom: 24,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  graphTitre: { fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 20 },
  deuxColonnes: {
    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 0
  },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
};