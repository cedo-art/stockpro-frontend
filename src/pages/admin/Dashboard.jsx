import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../../api/axios';

export default function DashboardAdmin() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [alertes, setAlertes] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [suspects, setSuspects] = useState(null);
  const [abonnements, setAbonnements] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [page, setPage] = useState(1);
  const parPage = 4;

  useEffect(() => { chargerDonnees(); }, []);

  const chargerDonnees = async () => {
    try {
      const [rapportRes, alertesRes, etablissementsRes, suspectsRes, abosRes] = await Promise.all([
        API.get('/rapports/chiffre-affaires?date_debut=2026-01-01&date_fin=2026-12-31'),
        API.get('/produits/alertes'),
        API.get('/etablissements'),
        API.get('/rapports/suspects'),
        API.get('/abonnements')
      ]);
      setStats(rapportRes.data.totaux);
      setAlertes(alertesRes.data.produits || []);
      setEtablissements(etablissementsRes.data.etablissements || []);
      setSuspects(suspectsRes.data);
      setAbonnements(abosRes.data);
    } catch (err) {
      console.error('Erreur chargement:', err);
    } finally {
      setChargement(false);
    }
  };

  const handleDeconnexion = () => { deconnecter(); navigate('/login'); };

  const etabTries = [...etablissements].sort((a, b) =>
    new Date(b.created_at) - new Date(a.created_at)
  );
  const totalPages = Math.ceil(etabTries.length / parPage);
  const etabPage = etabTries.slice((page - 1) * parPage, page * parPage);

  if (chargement) {
    return <div style={styles.chargement}>⏳ Chargement du dashboard...</div>;
  }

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
          { icon: '📊', label: 'Dashboard', path: '/admin', actif: true },
          { icon: '🏪', label: 'Établissements', path: '/admin/etablissements' },
          { icon: '👥', label: 'Utilisateurs', path: '/admin/utilisateurs' },
          { icon: '📦', label: 'Produits', path: '/admin/produits' },
          { icon: '🗄️', label: 'Stocks', path: '/admin/stocks' },
          { icon: '🎁', label: 'Kits', path: '/admin/kits' },
          { icon: '🛒', label: 'Ventes', path: '/admin/ventes' },
          { icon: '📈', label: 'Rapports', path: '/admin/rapports' },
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
              <div style={styles.sidebarUserNom}>
                {utilisateur?.prenom} {utilisateur?.nom}
              </div>
              <div style={styles.sidebarUserRole}>🔴 Administrateur</div>
            </div>
          </div>
          <button onClick={handleDeconnexion} style={styles.boutonDeconnexion}>
            🚪 Déconnexion
          </button>
        </div>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div style={styles.contenu}>

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>Dashboard Admin</h1>
            <p style={styles.headerSousTitre}>
              {'Bienvenue, ' + utilisateur?.prenom + ' ! Voici la vue globale de tous les établissements.'}
            </p>
          </div>
          <div style={styles.headerDate}>
            {'📅 ' + new Date().toLocaleDateString('fr-FR', {
              weekday: 'long', day: 'numeric',
              month: 'long', year: 'numeric'
            })}
          </div>
        </div>

        {/* CARTES STATS */}
        <div style={styles.statsGrid}>
          {[
            {
              icon: '💰', label: "Chiffre d'affaires",
              valeur: parseInt(stats?.total_general || 0).toLocaleString() + ' FCFA',
              couleur: '#00C853', bg: '#E8F5E9'
            },
            {
              icon: '🛒', label: 'Total ventes',
              valeur: stats?.nombre_ventes || 0,
              couleur: '#2979FF', bg: '#E3F2FD'
            },
            {
              icon: '💵', label: 'Espèces',
              valeur: parseInt(stats?.total_especes || 0).toLocaleString() + ' FCFA',
              couleur: '#FF6D00', bg: '#FFF3E0'
            },
            {
              icon: '📱', label: 'Mobile Money',
              valeur: parseInt(stats?.total_mobile_money || 0).toLocaleString() + ' FCFA',
              couleur: '#7B1FA2', bg: '#F3E5F5'
            },
            {
              icon: '🏪', label: 'Établissements',
              valeur: etablissements.length,
              couleur: '#00838F', bg: '#E0F7FA'
            },
            {
              icon: '⚠️', label: 'Alertes stock',
              valeur: alertes.length,
              couleur: '#D50000', bg: '#FFEBEE'
            },
            {
              icon: '🚨', label: 'Comportements suspects',
              valeur: suspects?.total || 0,
              couleur: '#B71C1C', bg: '#FFEBEE'
            },
            {
              icon: '💳', label: 'Abonnements actifs',
              valeur: abonnements?.resume?.actifs || 0,
              couleur: '#00C853', bg: '#E8F5E9'
            },
            {
              icon: '⏰', label: 'Expirent bientôt',
              valeur: abonnements?.resume?.expire_bientot || 0,
              couleur: '#FF6D00', bg: '#FFF3E0'
            },
            {
              icon: '🔴', label: 'Abonnements expirés',
              valeur: abonnements?.resume?.expires || 0,
              couleur: '#D50000', bg: '#FFEBEE'
            },
          ].map((stat, i) => (
            <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
              <div style={{ ...styles.statIcon, color: stat.couleur }}>{stat.icon}</div>
              <div style={{ ...styles.statValeur, color: stat.couleur }}>{stat.valeur}</div>
              <div style={styles.statLabel}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* CONTENU BAS */}
        <div style={styles.bas}>

          {/* ÉTABLISSEMENTS */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitre}>🏪 Établissements</h2>
            {etablissements.length === 0 ? (
              <p style={styles.vide}>Aucun établissement créé</p>
            ) : (
              <>
                {etabPage.map((etab, i) => (
                  <div key={i} style={styles.etabCard}>
                    <div style={styles.etabInfo}>
                      <div style={styles.etabNom}>{etab.nom}</div>
                      <div style={styles.etabType}>
                        {etab.type + ' • ' + (etab.secteur_activite || 'N/A')}
                      </div>
                      <div style={styles.etabAdresse}>
                        {'📍 ' + (etab.adresse || 'Adresse non renseignée')}
                      </div>
                    </div>
                    <div style={{
                      ...styles.etabStatut,
                      background: etab.actif ? '#E8F5E9' : '#FFEBEE',
                      color: etab.actif ? '#00C853' : '#D50000'
                    }}>
                      {etab.actif ? '✅ Actif' : '❌ Inactif'}
                    </div>
                  </div>
                ))}

                {/* PAGINATION */}
                {totalPages > 1 && (
                  <div style={styles.pagination}>
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      style={{ ...styles.pagBtn, opacity: page === 1 ? 0.4 : 1 }}
                    >
                      ←
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button
                        key={i}
                        onClick={() => setPage(i + 1)}
                        style={{
                          ...styles.pagNum,
                          background: page === i + 1 ? '#1A1A2E' : '#F5F7FA',
                          color: page === i + 1 ? 'white' : '#666'
                        }}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      style={{ ...styles.pagBtn, opacity: page === totalPages ? 0.4 : 1 }}
                    >
                      →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ALERTES STOCK */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitre}>⚠️ Alertes Stock</h2>
            {alertes.length === 0 ? (
              <p style={{ ...styles.vide, color: '#00C853' }}>
                ✅ Tous les stocks sont normaux
              </p>
            ) : (
              alertes.slice(0, 8).map((produit, i) => (
                <div key={i} style={styles.alerteCard}>
                  <div>
                    <div style={styles.alerteNom}>{produit.nom}</div>
                    <div style={styles.alerteEtab}>{produit.etablissement_nom}</div>
                  </div>
                  <div style={styles.alerteStock}>
                    <span style={{
                      color: produit.quantite === 0 ? '#D50000' : '#FF6D00',
                      fontWeight: 'bold'
                    }}>
                      {produit.quantite === 0
                        ? '🔴 Rupture'
                        : ('🟠 ' + produit.quantite + ' restants')}
                    </span>
                    <div style={styles.alerteSeuil}>
                      {'Seuil : ' + produit.seuil_alerte}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* COMPORTEMENTS SUSPECTS */}
          <div style={{ ...styles.section, gridColumn: '1 / -1' }}>
            <h2 style={styles.sectionTitre}>🚨 Derniers Comportements Suspects</h2>
            <div style={styles.suspectsGrid}>
              {[
                { label: 'Annulations (24h)', valeur: suspects?.stats?.annulations_jour || 0, couleur: '#FF6D00' },
                { label: 'Pertes stock (24h)', valeur: suspects?.stats?.pertes_jour || 0, couleur: '#D50000' },
                { label: 'Désactivations (24h)', valeur: suspects?.stats?.desactivations_jour || 0, couleur: '#7B1FA2' },
                { label: 'Connexions (1h)', valeur: suspects?.stats?.connexions_recentes || 0, couleur: '#0277BD' },
                { label: 'Modifs produits (1h)', valeur: suspects?.stats?.modifs_recentes || 0, couleur: '#558B2F' },
              ].map((item, i) => (
                <div key={i} style={styles.suspectStatCard}>
                  <div style={{ ...styles.suspectStatValeur, color: item.couleur }}>
                    {item.valeur}
                  </div>
                  <div style={styles.suspectStatLabel}>{item.label}</div>
                </div>
              ))}
            </div>

            {!suspects?.derniers_actes?.length ? (
              <p style={{ ...styles.vide, color: '#00C853', marginTop: 16 }}>
                ✅ Aucun comportement suspect détecté
              </p>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    <th style={styles.th}>Date & Heure</th>
                    <th style={styles.th}>Utilisateur</th>
                    <th style={styles.th}>Action</th>
                    <th style={styles.th}>Détails</th>
                  </tr>
                </thead>
                <tbody>
                  {suspects.derniers_actes.map((acte, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#FFF8E1' : 'white' }}>
                      <td style={styles.td}>
                        {new Date(acte.created_at).toLocaleString('fr-FR')}
                      </td>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 'bold' }}>
                          {acte.prenom + ' ' + acte.nom}
                        </div>
                        <div style={{ color: '#888', fontSize: 11 }}>
                          {acte.telephone}
                        </div>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.badgeAction}>
                          {acte.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{ color: '#555', fontSize: 12 }}>
                          {acte.details}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

const styles = {
  chargement: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', height: '100vh',
    fontSize: 24, color: '#666'
  },
  container: {
    display: 'flex', minHeight: '100vh',
    fontFamily: "'Segoe UI', sans-serif"
  },
  sidebar: {
    width: 260, background: '#1A1A2E',
    display: 'flex', flexDirection: 'column',
    padding: '24px 0', position: 'fixed',
    height: '100vh', overflowY: 'auto'
  },
  sidebarLogo: {
    display: 'flex', alignItems: 'center',
    gap: 12, padding: '0 24px 24px',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  sidebarLogoText: { color: '#00C853', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0', flex: 1 },
  navItem: {
    display: 'flex', alignItems: 'center',
    gap: 12, padding: '12px 24px',
    color: 'white', cursor: 'pointer',
    fontSize: 14, transition: 'all 0.2s'
  },
  sidebarUser: {
    padding: '16px 24px',
    borderTop: '1px solid rgba(255,255,255,0.1)'
  },
  sidebarUserInfo: {
    display: 'flex', alignItems: 'center',
    gap: 10, marginBottom: 12
  },
  sidebarUserAvatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', color: 'white',
    fontWeight: 'bold', fontSize: 13
  },
  sidebarUserNom: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  sidebarUserRole: { color: '#888', fontSize: 11 },
  boutonDeconnexion: {
    width: '100%', padding: '8px',
    background: 'rgba(213,0,0,0.2)',
    color: '#FF5252', border: '1px solid rgba(213,0,0,0.3)',
    borderRadius: 8, cursor: 'pointer', fontSize: 13
  },
  contenu: {
    marginLeft: 260, flex: 1,
    padding: 24, background: '#F5F7FA'
  },
  header: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24,
    background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  headerDate: {
    color: '#666', fontSize: 13,
    background: '#F5F7FA', padding: '8px 16px', borderRadius: 8
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: 12, marginBottom: 24
  },
  statCard: {
    padding: '16px', borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  statIcon: { fontSize: 24, marginBottom: 6 },
  statValeur: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  statLabel: { color: '#666', fontSize: 11 },
  bas: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16
  },
  section: {
    background: 'white', borderRadius: 12,
    padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  sectionTitre: {
    fontSize: 16, fontWeight: 'bold',
    color: '#1A1A2E', marginBottom: 16
  },
  vide: { color: '#888', fontSize: 14 },
  etabCard: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '12px',
    borderRadius: 8, marginBottom: 8, background: '#F5F7FA'
  },
  etabInfo: { flex: 1 },
  etabNom: { fontWeight: 'bold', color: '#1A1A2E', fontSize: 14 },
  etabType: { color: '#666', fontSize: 12, marginTop: 2 },
  etabAdresse: { color: '#888', fontSize: 11, marginTop: 2 },
  etabStatut: {
    padding: '4px 10px', borderRadius: 20,
    fontSize: 12, fontWeight: 'bold'
  },
  pagination: {
    display: 'flex', justifyContent: 'center',
    alignItems: 'center', gap: 6, marginTop: 12
  },
  pagBtn: {
    padding: '6px 12px', background: '#F5F7FA',
    border: '1px solid #E0E0E0', borderRadius: 8,
    cursor: 'pointer', fontSize: 14, fontWeight: 'bold'
  },
  pagNum: {
    width: 30, height: 30, borderRadius: 8,
    border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: 13
  },
  alerteCard: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '10px 12px',
    borderRadius: 8, marginBottom: 8,
    background: '#FFF8E1', border: '1px solid #FFE082'
  },
  alerteNom: { fontWeight: 'bold', color: '#1A1A2E', fontSize: 13 },
  alerteEtab: { color: '#888', fontSize: 11 },
  alerteStock: { textAlign: 'right' },
  alerteSeuil: { color: '#888', fontSize: 11 },
  suspectsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: 12, marginBottom: 20
  },
  suspectStatCard: {
    background: '#F5F7FA', borderRadius: 10,
    padding: '14px', textAlign: 'center'
  },
  suspectStatValeur: { fontSize: 26, fontWeight: 'bold', marginBottom: 4 },
  suspectStatLabel: { color: '#666', fontSize: 12 },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: {
    padding: '10px 14px', color: 'white',
    fontSize: 13, textAlign: 'left', fontWeight: '600'
  },
  td: {
    padding: '10px 14px', fontSize: 13,
    color: '#333', borderBottom: '1px solid #F0F0F0'
  },
  badgeAction: {
    background: '#FFEBEE', color: '#B71C1C',
    padding: '3px 8px', borderRadius: 12,
    fontSize: 12, fontWeight: 'bold'
  }
};