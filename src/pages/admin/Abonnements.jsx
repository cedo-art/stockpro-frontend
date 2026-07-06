import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

export default function Abonnements() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [abonnements, setAbonnements] = useState([]);
  const [plans, setPlans] = useState([]);
  const [resume, setResume] = useState(null);
  const [vue, setVue] = useState('liste');
  const [message, setMessage] = useState('');
  const [chargement, setChargement] = useState(true);

  const [formPaiement, setFormPaiement] = useState({
    etablissement_id: '', montant: '',
    mode_paiement: 'especes', reference: '',
    mois_payes: '1', note: ''
  });

  const [planEdite, setPlanEdite] = useState(null);
  const [formPlan, setFormPlan] = useState({
    nom: '', prix_mensuel: '', max_produits: '',
    max_utilisateurs: '', description: ''
  });

  useEffect(() => { chargerDonnees(); }, []);

  const chargerDonnees = async () => {
    try {
      const [abosRes, plansRes] = await Promise.all([
        API.get('/abonnements'),
        API.get('/abonnements/plans')
      ]);
      setAbonnements(abosRes.data.abonnements || []);
      setResume(abosRes.data.resume);
      setPlans(plansRes.data.plans || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const handlePaiement = async (e) => {
    e.preventDefault();
    try {
      await API.post('/abonnements/paiement', {
        ...formPaiement,
        montant: parseFloat(formPaiement.montant),
        mois_payes: parseInt(formPaiement.mois_payes)
      });
      setMessage('✅ Paiement enregistré avec succès !');
      chargerDonnees();
      setVue('liste');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleCreerPlan = async (e) => {
    e.preventDefault();
    try {
      await API.post('/abonnements/plans', formPlan);
      setMessage('✅ Plan créé avec succès !');
      chargerDonnees();
      setPlanEdite(null);
      setFormPlan({ nom: '', prix_mensuel: '', max_produits: '', max_utilisateurs: '', description: '' });
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleModifierPlan = async (e) => {
    e.preventDefault();
    try {
      await API.put('/abonnements/plans/' + planEdite.id, formPlan);
      setMessage('✅ Plan modifié avec succès !');
      chargerDonnees();
      setPlanEdite(null);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleSuspendre = async (etablissement_id) => {
    if (!window.confirm('Voulez-vous suspendre cet abonnement ?')) return;
    try {
      await API.patch('/abonnements/' + etablissement_id + '/suspendre');
      setMessage('✅ Abonnement suspendu !');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const statutConfig = {
    actif: { color: '#00C853', bg: '#E8F5E9', label: '✅ Actif' },
    expire_bientot: { color: '#FF6D00', bg: '#FFF3E0', label: '⚠️ Expire bientôt' },
    expire: { color: '#D50000', bg: '#FFEBEE', label: '🔴 Expiré' },
    gratuit: { color: '#2979FF', bg: '#E3F2FD', label: '🎁 Gratuit' },
    suspendu: { color: '#666', bg: '#F5F5F5', label: '⏸️ Suspendu' }
  };

  if (chargement) return <div style={styles.chargement}>⏳ Chargement...</div>;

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
            { icon: '📈', label: 'Rapports', path: '/admin/rapports' },
            { icon: '💳', label: 'Abonnements', path: '/admin/abonnements', actif: true },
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
            <h1 style={styles.headerTitre}>💳 Gestion des Abonnements</h1>
            <p style={styles.headerSousTitre}>
              {resume?.actifs || 0} actifs • {resume?.expire_bientot || 0} expirent bientôt • {resume?.expires || 0} expirés
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => { setPlanEdite(null); setVue('plans'); }} style={styles.boutonSecondaire}>
              ⚙️ Gérer les Plans
            </button>
            <button onClick={() => setVue('paiement')} style={styles.boutonAjouter}>
              + Enregistrer un Paiement
            </button>
            {vue !== 'liste' && (
              <button onClick={() => setVue('liste')} style={styles.boutonRetour}>← Retour</button>
            )}
          </div>
        </div>

        {/* ── LISTE DES ABONNEMENTS ── */}
        {vue === 'liste' && (
          <>
            <div style={styles.resumeGrid}>
              {[
                { label: '✅ Actifs', valeur: resume?.actifs || 0, couleur: '#00C853', bg: '#E8F5E9' },
                { label: '⚠️ Expirent bientôt', valeur: resume?.expire_bientot || 0, couleur: '#FF6D00', bg: '#FFF3E0' },
                { label: '🔴 Expirés', valeur: resume?.expires || 0, couleur: '#D50000', bg: '#FFEBEE' },
              ].map((item, i) => (
                <div key={i} style={{ ...styles.resumeCard, background: item.bg }}>
                  <div style={{ ...styles.resumeValeur, color: item.couleur }}>{item.valeur}</div>
                  <div style={styles.resumeLabel}>{item.label}</div>
                </div>
              ))}
            </div>

            <div style={styles.section}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    {['Établissement', 'Plan', 'Date fin', 'Jours restants', 'Statut', 'Actions'].map((h, i) => (
                      <th key={i} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {abonnements.map((abo, i) => {
                    const config = statutConfig[abo.statut_reel] || statutConfig.actif;
                    return (
                      <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                        <td style={styles.td}>
                          <div style={{ fontWeight: 'bold' }}>{abo.etablissement_nom}</div>
                          <div style={{ color: '#888', fontSize: 11 }}>{abo.etablissement_type}</div>
                        </td>
                        <td style={styles.td}>
                          <span style={styles.badgePlan}>{abo.plan_nom}</span>
                          <div style={{ color: '#888', fontSize: 11 }}>
                            {parseInt(abo.prix_mensuel).toLocaleString()} FCFA/mois
                          </div>
                        </td>
                        <td style={styles.td}>
                          {new Date(abo.date_fin).toLocaleDateString('fr-FR')}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            fontWeight: 'bold',
                            color: parseInt(abo.jours_restants) <= 0 ? '#D50000'
                              : parseInt(abo.jours_restants) <= 7 ? '#FF6D00' : '#00C853'
                          }}>
                            {parseInt(abo.jours_restants) <= 0
                              ? 'Expiré' : parseInt(abo.jours_restants) + ' jours'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            padding: '4px 10px', borderRadius: 12,
                            fontSize: 12, fontWeight: 'bold',
                            background: config.bg, color: config.color
                          }}>
                            {config.label}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => {
                                setFormPaiement({ ...formPaiement, etablissement_id: abo.etablissement_id });
                                setVue('paiement');
                              }}
                              style={styles.btnAction}
                            >
                              💰 Payer
                            </button>
                            <button
                              onClick={() => handleSuspendre(abo.etablissement_id)}
                              style={{ ...styles.btnAction, background: '#FFEBEE', color: '#D50000' }}
                            >
                              ⏸️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {abonnements.length === 0 && (
                <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                  Aucun abonnement trouvé
                </div>
              )}
            </div>
          </>
        )}

        {/* ── ENREGISTRER UN PAIEMENT ── */}
        {vue === 'paiement' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>💰 Enregistrer un Paiement</h2>
            <form onSubmit={handlePaiement}>
              <div style={styles.formGrid}>
                <div style={{ ...styles.champGroupe, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>🏪 Établissement *</label>
                  <select
                    value={formPaiement.etablissement_id}
                    onChange={(e) => setFormPaiement({ ...formPaiement, etablissement_id: e.target.value })}
                    style={styles.select}
                    required
                  >
                    <option value="">Sélectionnez un établissement</option>
                    {abonnements.map((abo) => (
                      <option key={abo.etablissement_id} value={abo.etablissement_id}>
                        {abo.etablissement_nom} — Plan {abo.plan_nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>💵 Montant (FCFA) *</label>
                  <input type="number" min="0"
                    value={formPaiement.montant}
                    onChange={(e) => setFormPaiement({ ...formPaiement, montant: e.target.value })}
                    style={styles.input} placeholder="Ex: 30000" required />
                </div>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>📅 Nombre de mois *</label>
                  <input type="number" min="1" max="12"
                    value={formPaiement.mois_payes}
                    onChange={(e) => setFormPaiement({ ...formPaiement, mois_payes: e.target.value })}
                    style={styles.input} required />
                </div>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>💳 Mode de paiement</label>
                  <select
                    value={formPaiement.mode_paiement}
                    onChange={(e) => setFormPaiement({ ...formPaiement, mode_paiement: e.target.value })}
                    style={styles.select}
                  >
                    <option value="especes">💵 Espèces</option>
                    <option value="mobile_money">📱 Mobile Money</option>
                    <option value="virement">🏦 Virement</option>
                  </select>
                </div>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>🔖 Référence</label>
                  <input type="text"
                    value={formPaiement.reference}
                    onChange={(e) => setFormPaiement({ ...formPaiement, reference: e.target.value })}
                    style={styles.input} placeholder="Ex: REF-2026-001" />
                </div>
                <div style={{ ...styles.champGroupe, gridColumn: '1 / -1' }}>
                  <label style={styles.label}>📝 Note</label>
                  <input type="text"
                    value={formPaiement.note}
                    onChange={(e) => setFormPaiement({ ...formPaiement, note: e.target.value })}
                    style={styles.input} placeholder="Note optionnelle..." />
                </div>
              </div>
              <div style={styles.formActions}>
                <button type="button" onClick={() => setVue('liste')} style={styles.btnAnnuler}>Annuler</button>
                <button type="submit" style={styles.btnSauvegarder}>✅ Enregistrer le paiement</button>
              </div>
            </form>
          </div>
        )}

        {/* ── GÉRER LES PLANS ── */}
        {vue === 'plans' && (
          <div>

            {/* BOUTON CRÉER */}
            <div style={{ marginBottom: 20, textAlign: 'right' }}>
              <button
                onClick={() => {
                  setPlanEdite({ id: 'nouveau' });
                  setFormPlan({ nom: '', prix_mensuel: '', max_produits: '', max_utilisateurs: '', description: '' });
                }}
                style={styles.boutonAjouter}
              >
                + Créer un nouveau plan
              </button>
            </div>

            {/* FORMULAIRE CRÉATION */}
            {planEdite?.id === 'nouveau' && (
              <div style={{ ...styles.formCard, marginBottom: 24, maxWidth: '100%' }}>
                <h2 style={styles.formTitre}>➕ Nouveau Plan</h2>
                <form onSubmit={handleCreerPlan}>
                  <div style={styles.formGrid}>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>📋 Nom du plan *</label>
                      <input type="text" placeholder="Ex: Premium"
                        value={formPlan.nom || ''}
                        onChange={(e) => setFormPlan({ ...formPlan, nom: e.target.value })}
                        style={styles.input} required />
                    </div>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>💰 Prix/mois (FCFA) *</label>
                      <input type="number" min="0" placeholder="Ex: 50000"
                        value={formPlan.prix_mensuel}
                        onChange={(e) => setFormPlan({ ...formPlan, prix_mensuel: e.target.value })}
                        style={styles.input} required />
                    </div>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>📦 Max produits</label>
                      <input type="number" min="0" placeholder="Laisser vide = illimité"
                        value={formPlan.max_produits}
                        onChange={(e) => setFormPlan({ ...formPlan, max_produits: e.target.value })}
                        style={styles.input} />
                    </div>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>👥 Max utilisateurs</label>
                      <input type="number" min="0" placeholder="Laisser vide = illimité"
                        value={formPlan.max_utilisateurs}
                        onChange={(e) => setFormPlan({ ...formPlan, max_utilisateurs: e.target.value })}
                        style={styles.input} />
                    </div>
                    <div style={{ ...styles.champGroupe, gridColumn: '1 / -1' }}>
                      <label style={styles.label}>📝 Description</label>
                      <input type="text" placeholder="Ex: Pour les grandes entreprises"
                        value={formPlan.description}
                        onChange={(e) => setFormPlan({ ...formPlan, description: e.target.value })}
                        style={styles.input} />
                    </div>
                  </div>
                  <div style={styles.formActions}>
                    <button type="button" onClick={() => setPlanEdite(null)} style={styles.btnAnnuler}>
                      Annuler
                    </button>
                    <button type="submit" style={styles.btnSauvegarder}>
                      🚀 Créer le plan
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* CARTES PLANS EXISTANTS */}
            <div style={styles.plansGrid}>
              {plans.map((plan, i) => (
                <div key={i} style={styles.planCard}>
                  <div style={styles.planNom}>{plan.nom}</div>
                  <div style={styles.planPrix}>
                    {parseInt(plan.prix_mensuel).toLocaleString()}
                    <span style={styles.planPrixUnite}> FCFA/mois</span>
                  </div>
                  <div style={styles.planLimites}>
                    <div>📦 {plan.max_produits || 'Illimité'} produits</div>
                    <div>👥 {plan.max_utilisateurs || 'Illimité'} utilisateurs</div>
                  </div>
                  <p style={styles.planDesc}>{plan.description}</p>

                  {planEdite?.id === plan.id ? (
                    <form onSubmit={handleModifierPlan} style={styles.planForm}>
                      <input type="number" placeholder="Prix/mois"
                        value={formPlan.prix_mensuel}
                        onChange={(e) => setFormPlan({ ...formPlan, prix_mensuel: e.target.value })}
                        style={styles.input} />
                      <input type="number" placeholder="Max produits"
                        value={formPlan.max_produits}
                        onChange={(e) => setFormPlan({ ...formPlan, max_produits: e.target.value })}
                        style={styles.input} />
                      <input type="number" placeholder="Max utilisateurs"
                        value={formPlan.max_utilisateurs}
                        onChange={(e) => setFormPlan({ ...formPlan, max_utilisateurs: e.target.value })}
                        style={styles.input} />
                      <input type="text" placeholder="Description"
                        value={formPlan.description}
                        onChange={(e) => setFormPlan({ ...formPlan, description: e.target.value })}
                        style={styles.input} />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="submit" style={styles.btnSauvegarder}>✅ Sauvegarder</button>
                        <button type="button" onClick={() => setPlanEdite(null)} style={styles.btnAnnuler}>
                          Annuler
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => {
                        setPlanEdite(plan);
                        setFormPlan({
                          prix_mensuel: plan.prix_mensuel,
                          max_produits: plan.max_produits || '',
                          max_utilisateurs: plan.max_utilisateurs || '',
                          description: plan.description || ''
                        });
                      }}
                      style={styles.btnModifierPlan}
                    >
                      ✏️ Modifier ce plan
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  chargement: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', height: '100vh', fontSize: 24, color: '#666'
  },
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
  messageBox: { padding: '12px 20px', borderRadius: 10, marginBottom: 16, fontWeight: 'bold', fontSize: 14 },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 24, background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  boutonAjouter: {
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14
  },
  boutonSecondaire: {
    padding: '10px 20px', background: '#F5F7FA', color: '#333',
    border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  boutonRetour: {
    padding: '10px 20px', background: '#F5F7FA', color: '#666',
    border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  resumeGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16, marginBottom: 24
  },
  resumeCard: {
    padding: '20px 24px', borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center'
  },
  resumeValeur: { fontSize: 32, fontWeight: 'bold', marginBottom: 4 },
  resumeLabel: { color: '#666', fontSize: 14 },
  section: {
    background: 'white', borderRadius: 12, padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflowX: 'auto'
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  badgePlan: {
    padding: '3px 8px', borderRadius: 6,
    background: '#E3F2FD', color: '#2979FF', fontSize: 12, fontWeight: 'bold'
  },
  btnAction: {
    padding: '5px 10px', background: '#E8F5E9',
    color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12
  },
  formCard: {
    background: 'white', borderRadius: 16, padding: 32,
    maxWidth: 700, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  formTitre: { fontSize: 20, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 24 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  champGroupe: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: '#333' },
  input: {
    padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0',
    fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box', marginBottom: 8
  },
  select: {
    padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0',
    fontSize: 14, outline: 'none', width: '100%', background: 'white'
  },
  formActions: { display: 'flex', gap: 12, justifyContent: 'flex-end' },
  btnAnnuler: {
    padding: '12px 24px', background: '#F5F7FA', color: '#666',
    border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  btnSauvegarder: {
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14
  },
  plansGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 },
  planCard: {
    background: 'white', borderRadius: 16, padding: 24,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center'
  },
  planNom: { fontSize: 20, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 8 },
  planPrix: { fontSize: 28, fontWeight: 'bold', color: '#00C853', marginBottom: 16 },
  planPrixUnite: { fontSize: 14, color: '#888' },
  planLimites: { color: '#666', fontSize: 14, marginBottom: 12, lineHeight: 2 },
  planDesc: { color: '#888', fontSize: 13, marginBottom: 16 },
  planForm: { textAlign: 'left' },
  btnModifierPlan: {
    width: '100%', padding: '10px', background: '#E3F2FD', color: '#2979FF',
    border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 13
  }
};