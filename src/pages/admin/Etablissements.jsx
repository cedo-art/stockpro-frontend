import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

// ── COMPOSANT BADGE ABONNEMENT ───────────────────────────
function AbonnementBadge({ etablissementId }) {
  const [abo, setAbo] = useState(null);

  useEffect(() => {
    API.get('/abonnements/' + etablissementId)
      .then(res => setAbo(res.data.abonnement))
      .catch(() => {});
  }, [etablissementId]);

  if (!abo) return null;

  const joursRestants = Math.ceil(
    (new Date(abo.date_fin) - new Date()) / (1000 * 60 * 60 * 24)
  );

  const couleur = joursRestants <= 0 ? '#D50000'
    : joursRestants <= 7 ? '#FF6D00'
    : abo.statut === 'gratuit' ? '#2979FF'
    : '#00C853';

  const bg = joursRestants <= 0 ? '#FFEBEE'
    : joursRestants <= 7 ? '#FFF3E0'
    : abo.statut === 'gratuit' ? '#E3F2FD'
    : '#E8F5E9';

  return (
    <div style={{
      padding: '10px 12px', borderRadius: 10,
      background: bg, marginBottom: 12,
      border: '1px solid ' + couleur + '40'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontWeight: 'bold', color: couleur, fontSize: 13 }}>
            {'💳 ' + abo.plan_nom + (abo.statut === 'gratuit' ? ' 🎁' : '')}
          </span>
          <div style={{ color: '#888', fontSize: 11, marginTop: 2 }}>
            {parseInt(abo.prix_mensuel || 0).toLocaleString() + ' FCFA/mois'}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 'bold', color: couleur, fontSize: 14 }}>
            {joursRestants <= 0 ? '🔴 Expiré'
              : joursRestants <= 7 ? ('⚠️ ' + joursRestants + 'j')
              : ('✅ ' + joursRestants + 'j')}
          </div>
          <div style={{ color: '#888', fontSize: 10 }}>restants</div>
        </div>
      </div>
    </div>
  );
}

// ── COMPOSANT PRINCIPAL ──────────────────────────────────
export default function Etablissements() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [plans, setPlans] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [vue, setVue] = useState('liste');
  const [etabSelectionne, setEtabSelectionne] = useState(null);
  const [message, setMessage] = useState('');
  const [localisation, setLocalisation] = useState(false);
  const [page, setPage] = useState(1);
  const parPage = 2; // nombre de propriétaires par page

  const [form, setForm] = useState({
    nom: '', type: 'bar', telephone: '',
    adresse: '', latitude: '', longitude: '',
    secteur_activite: '', description: '',
    nom_responsable: '', proprietaire_id: '', horaire_ouverture: '',
    horaire_fermeture: '', plan_id: '1',
    secteur_stock: 'general'
  });

  useEffect(() => { chargerDonnees(); }, []);

 const chargerDonnees = async () => {
  try {
    const [etabRes, plansRes, usersRes] = await Promise.all([
      API.get('/etablissements'),
      API.get('/abonnements/plans'),
      API.get('/utilisateurs')
    ]);
    setEtablissements(etabRes.data.etablissements || []);
    setPlans(plansRes.data.plans || []);
    setUtilisateurs(usersRes.data.utilisateurs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  // ── REGROUPEMENT PAR PROPRIÉTAIRE ────────────────────
  const grouperParProprietaire = () => {
    const groupes = {};
    etablissements.forEach(etab => {
      const proprietaire = etab.nom_responsable || 'Sans propriétaire';
      if (!groupes[proprietaire]) groupes[proprietaire] = [];
      groupes[proprietaire].push(etab);
    });
    return Object.entries(groupes).sort((a, b) => a[0].localeCompare(b[0]));
  };

  const groupes = grouperParProprietaire();
  const totalPages = Math.ceil(groupes.length / parPage);
  const groupesPage = groupes.slice((page - 1) * parPage, page * parPage);

  const obtenirLocalisation = () => {
    setLocalisation(true);
    if (!navigator.geolocation) {
      setMessage('❌ Géolocalisation non supportée');
      setLocalisation(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm(f => ({
          ...f,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6)
        }));
        setLocalisation(false);
        setMessage('✅ Position détectée !');
        setTimeout(() => setMessage(''), 3000);
      },
      (err) => {
        setMessage('❌ Position introuvable : ' + err.message);
        setLocalisation(false);
        setTimeout(() => setMessage(''), 4000);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (etabSelectionne) {
        await API.put('/etablissements/' + etabSelectionne.id, form);
        setMessage('✅ Établissement modifié avec succès !');
      } else {
        await API.post('/etablissements', form);
        setMessage('✅ Établissement créé ! 2 mois gratuits activés 🎁');
      }
      chargerDonnees();
      setVue('liste');
      setEtabSelectionne(null);
      resetForm();
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleToggleActif = async (etab) => {
    const action = etab.actif ? 'désactiver' : 'activer';
    if (!window.confirm('Voulez-vous ' + action + ' cet établissement ?')) return;
    try {
      await API.put('/etablissements/' + etab.id, { actif: !etab.actif });
      setMessage('✅ Établissement ' + (etab.actif ? 'désactivé' : 'activé') + ' !');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleModifier = (etab) => {
    setEtabSelectionne(etab);
    setForm({
      nom: etab.nom || '',
      type: etab.type || 'bar',
      telephone: etab.telephone || '',
      adresse: etab.adresse || '',
      latitude: etab.latitude || '',
      longitude: etab.longitude || '',
      secteur_activite: etab.secteur_activite || '',
      description: etab.description || '',
      nom_responsable: etab.nom_responsable || '',
      proprietaire_id: etab.proprietaire_id || '',
      horaire_ouverture: etab.horaire_ouverture || '',
      horaire_fermeture: etab.horaire_fermeture || '',
      plan_id: '1',
      secteur_stock: etab.secteur_stock || 'general'
    });
    setVue('formulaire');
  };

  const resetForm = () => {
    setForm({
      nom: '', type: 'bar', telephone: '',
      adresse: '', latitude: '', longitude: '',
      secteur_activite: '', description: '',
      nom_responsable: '',proprietaire_id: '', horaire_ouverture: '',
      horaire_fermeture: '', plan_id: '1',
      secteur_stock: 'general'
    });
  };

 const typeIcons = { bar: '🍺', boutique: '🛍️', cave: '🍷', maquis: '🍽️', depot: '📦' };

  const secteurStockLabels = {
  boissons: '🍺 Boissons',
  restaurant: '🍽️ Restaurant',
  vetements: '👗 Vêtements',
  cosmetiques: '💄 Cosmétiques',
  general: '🏪 Général',
  gaz: '🔥 Gaz Butane'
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
          { icon: '🏪', label: 'Établissements', path: '/admin/etablissements', actif: true },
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
          <button
            onClick={() => { deconnecter(); navigate('/login'); }}
            style={styles.boutonDeconnexion}
          >
            🚪 Déconnexion
          </button>
        </div>
      </div>

      {/* CONTENU */}
      <div style={styles.contenu}>

        {message && (
          <div style={{
            ...styles.messageBox,
            background: message.startsWith('✅') ? '#E8F5E9' : '#FFEBEE',
            color: message.startsWith('✅') ? '#00C853' : '#D50000'
          }}>
            {message}
          </div>
        )}

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>🏪 Établissements</h1>
            <p style={styles.headerSousTitre}>
              {etablissements.length + ' établissement(s) • ' +
               etablissements.filter(e => e.actif).length + ' actif(s) • ' +
               groupes.length + ' propriétaire(s)'}
            </p>
          </div>
          {vue === 'liste' ? (
            <button
              onClick={() => { resetForm(); setEtabSelectionne(null); setVue('formulaire'); }}
              style={styles.boutonAjouter}
            >
              + Nouvel Établissement
            </button>
          ) : (
            <button onClick={() => setVue('liste')} style={styles.boutonRetour}>
              ← Retour à la liste
            </button>
          )}
        </div>

        {/* ── LISTE GROUPÉE ── */}
        {vue === 'liste' && (
          <>
            {etablissements.length === 0 ? (
              <div style={styles.vide}>
                <div style={{ fontSize: 64 }}>🏪</div>
                <p style={{ fontSize: 18, marginBottom: 16 }}>Aucun établissement créé</p>
                <button onClick={() => setVue('formulaire')} style={styles.boutonAjouter}>
                  + Créer le premier établissement
                </button>
              </div>
            ) : (
              <>
                {groupesPage.map(([proprietaire, etabs], gi) => (
                  <div key={gi} style={styles.groupeSection}>

                    {/* EN-TÊTE PROPRIÉTAIRE */}
                    <div style={styles.groupeHeader}>
                      <div style={styles.groupeAvatar}>
                        {proprietaire[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <div style={styles.groupeNom}>{'👤 ' + proprietaire}</div>
                        <div style={styles.groupeStats}>
                          {etabs.length + ' établissement(s) • ' +
                           etabs.filter(e => e.actif).length + ' actif(s)'}
                        </div>
                      </div>
                    </div>

                    {/* CARTES DES ÉTABLISSEMENTS */}
                    <div style={styles.grille}>
                      {etabs.map((etab, i) => (
                        <div key={i} style={{
                          ...styles.etabCard,
                          opacity: etab.actif ? 1 : 0.7,
                          borderTop: '4px solid ' + (etab.actif ? '#00C853' : '#D50000')
                        }}>
                          <div style={styles.etabCardHeader}>
                            <span style={{ fontSize: 36 }}>
                              {typeIcons[etab.type] || '🏪'}
                            </span>
                            <div style={{
                              ...styles.etabStatut,
                              background: etab.actif ? '#E8F5E9' : '#FFEBEE',
                              color: etab.actif ? '#00C853' : '#D50000'
                            }}>
                              {etab.actif ? '✅ Actif' : '❌ Inactif'}
                            </div>
                          </div>

                          <div style={styles.etabCardNom}>{etab.nom}</div>
                          <div style={styles.etabCardType}>
                            {etab.type + ' • ' + (etab.secteur_activite || 'N/A')}
                          </div>

                          {etab.secteur_stock && etab.secteur_stock !== 'general' && (
                            <div style={styles.secteurStockBadge}>
                              {secteurStockLabels[etab.secteur_stock] || '🏪 Général'}
                            </div>
                          )}

                          {etab.telephone && (
                            <div style={styles.etabCardInfo}>{'📞 ' + etab.telephone}</div>
                          )}
                          {etab.adresse && (
                            <div style={styles.etabCardInfo}>{'📍 ' + etab.adresse}</div>
                          )}
                          {etab.latitude && (
                            <div style={styles.etabCardInfo}>
                              {'🌍 ' + parseFloat(etab.latitude).toFixed(4) +
                               ', ' + parseFloat(etab.longitude).toFixed(4)}
                            </div>
                          )}

                          <AbonnementBadge etablissementId={etab.id} />

                          <div style={styles.etabCardStats}>
                            <div style={styles.etabCardStat}>
                              <span style={styles.etabCardStatVal}>{etab.nombre_employes || 0}</span>
                              <span style={styles.etabCardStatLabel}>Employés</span>
                            </div>
                            <div style={styles.etabCardStat}>
                              <span style={styles.etabCardStatVal}>{etab.nombre_produits || 0}</span>
                              <span style={styles.etabCardStatLabel}>Produits</span>
                            </div>
                          </div>

                          <div style={styles.etabCardActions}>
                            <button onClick={() => handleModifier(etab)} style={styles.btnModifier}>
                              ✏️ Modifier
                            </button>
                            <button
                              onClick={() => handleToggleActif(etab)}
                              style={{
                                ...styles.btnToggle,
                                background: etab.actif ? '#FFEBEE' : '#E8F5E9',
                                color: etab.actif ? '#D50000' : '#00C853'
                              }}
                            >
                              {etab.actif ? '🚫 Désactiver' : '✅ Activer'}
                            </button>
                          </div>
                        </div>
                      ))}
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
                      ← Précédent
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button key={i} onClick={() => setPage(i + 1)} style={{
                        ...styles.pagNum,
                        background: page === i + 1 ? '#1A1A2E' : '#F5F7FA',
                        color: page === i + 1 ? 'white' : '#666'
                      }}>
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      style={{ ...styles.pagBtn, opacity: page === totalPages ? 0.4 : 1 }}
                    >
                      Suivant →
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ── FORMULAIRE ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>
              {etabSelectionne ? '✏️ Modifier l\'établissement' : '➕ Nouvel Établissement'}
            </h2>

            <form onSubmit={handleSubmit}>

              {/* SECTION 1 — INFOS GÉNÉRALES */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>📋 Informations Générales</div>
                <div style={styles.formGrid}>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🏪 Nom de l'établissement *</label>
                    <input
                      type="text"
                      value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: Bar Le Phare"
                      required
                    />
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📂 Type d'établissement *</label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      style={styles.select}
                    >
                      <option value="bar">🍺 Bar</option>
                      <option value="boutique">🛍️ Boutique</option>
                      <option value="cave">🍷 Cave</option>
                      <option value="maquis">🍽️ Maquis</option>
                       <option value="depot">📦 Dépôt</option>  
                    </select>
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>👤 Nom du propriétaire</label>
                    <input
                      type="text"
                      value={form.nom_responsable}
                      onChange={(e) => {
                        const valeur = e.target.value;
                        setForm({ ...form, nom_responsable: valeur });
                        // Récupérer l'id du propriétaire si le nom correspond
                        const userTrouve = utilisateurs.find(
                          u => (u.prenom + ' ' + u.nom) === valeur
                        );
                        if (userTrouve) {
                          setForm({ ...form, nom_responsable: valeur, proprietaire_id: userTrouve.id });
                        }
                      }}
                      style={styles.input}
                      placeholder="Ex: Jean Kouassi"
                      list="liste-proprietaires"
                    />
                    <datalist id="liste-proprietaires">
                      {utilisateurs
                        .filter(u => u.role === 'proprietaire' || u.role === 'admin')
                        .map((u, i) => (
                          <option key={i} value={u.prenom + ' ' + u.nom} />
                        ))
                      }
                    </datalist>
                    {form.proprietaire_id && (
                      <div style={{ color: '#00C853', fontSize: 11, marginTop: 4 }}>
                        {'✅ Propriétaire lié — ID : ' + form.proprietaire_id}
                      </div>
                    )}
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📞 Téléphone</label>
                    <input
                      type="tel"
                      value={form.telephone}
                      onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                      style={styles.input}
                      placeholder="07 00 00 00 00"
                    />
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🏢 Secteur d'activité</label>
                    <input
                      type="text"
                      value={form.secteur_activite}
                      onChange={(e) => setForm({ ...form, secteur_activite: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: Boissons et cocktails"
                    />
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📦 Secteur de stock</label>
                   <select
                    value={form.secteur_stock}
                    onChange={(e) => setForm({ ...form, secteur_stock: e.target.value })}
                    style={styles.select}
                  >
                    <option value="general">🏪 Général</option>
                    <option value="boissons">🍺 Boissons (Bar/Cave/Lounge)</option>
                    <option value="restaurant">🍽️ Restaurant/Maquis</option>
                    <option value="vetements">👗 Vêtements</option>
                    <option value="cosmetiques">💄 Cosmétiques</option>
                    <option value="gaz">🔥 Gaz Butane Domestique</option>
                  </select>
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🖼️ Logo de l'établissement</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setForm({ ...form, logo: e.target.files[0] })}
                          style={styles.input}
                        />
                    {etabSelectionne?.logo && (
                      <img
                        src={'http://localhost:5000/' + etabSelectionne.logo}
                        alt="Logo actuel"
                        style={{ width: 80, height: 80, borderRadius: 8, marginTop: 6, objectFit: 'cover' }}
                      />
                    )}
                  </div>

                </div>
              </div>

              {/* SECTION 2 — HORAIRES */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🕐 Horaires d'ouverture</div>
                <div style={styles.formGrid}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🌅 Heure d'ouverture</label>
                    <input
                      type="time"
                      value={form.horaire_ouverture}
                      onChange={(e) => setForm({ ...form, horaire_ouverture: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🌙 Heure de fermeture</label>
                    <input
                      type="time"
                      value={form.horaire_fermeture}
                      onChange={(e) => setForm({ ...form, horaire_fermeture: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3 — LOCALISATION */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>📍 Localisation</div>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>🏙️ Adresse complète</label>
                  <input
                    type="text"
                    value={form.adresse}
                    onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                    style={{ ...styles.input, marginBottom: 12 }}
                    placeholder="Ex: Cocody, Abidjan, Côte d'Ivoire"
                  />
                </div>
                <div style={styles.localisationBox}>
                  <div style={styles.formGrid}>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>🌍 Latitude</label>
                      <input
                        type="number" step="any"
                        value={form.latitude}
                        onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                        style={styles.input}
                        placeholder="Ex: 5.360000"
                      />
                    </div>
                    <div style={styles.champGroupe}>
                      <label style={styles.label}>🌍 Longitude</label>
                      <input
                        type="number" step="any"
                        value={form.longitude}
                        onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                        style={styles.input}
                        placeholder="Ex: -4.008300"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={obtenirLocalisation}
                    disabled={localisation}
                    style={styles.boutonGeo}
                  >
                    {localisation ? '⏳ Détection en cours...' : '📡 Détecter ma position automatiquement'}
                  </button>
                {form.latitude && form.longitude && (
                    <div style={styles.coordonnees}>
                        <span>
                        {'✅ Position : ' + parseFloat(form.latitude).toFixed(4) + ', ' + parseFloat(form.longitude).toFixed(4)}
                      </span>
                      <a href={'https://maps.google.com/?q=' + form.latitude + ',' + form.longitude} target="_blank" rel="noreferrer" style={styles.voirCarte}>
                        {'🗺️ Voir sur la carte'}
                      </a>
                    
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 4 — ABONNEMENT */}
              {!etabSelectionne && (
                <div style={styles.sectionForm}>
                  <div style={styles.sectionFormTitre}>
                    💳 Plan d'abonnement
                    <span style={styles.gratuitBadge}>🎁 2 mois gratuits !</span>
                  </div>
                  <div style={styles.plansGrid}>
                    {plans.map((plan) => (
                      <div
                        key={plan.id}
                        onClick={() => setForm({ ...form, plan_id: plan.id.toString() })}
                        style={{
                          ...styles.planCard,
                          border: form.plan_id === plan.id.toString()
                            ? '2px solid #00C853' : '2px solid #E0E0E0',
                          background: form.plan_id === plan.id.toString()
                            ? '#F0FFF4' : 'white'
                        }}
                      >
                        <div style={styles.planNom}>{plan.nom}</div>
                        <div style={styles.planPrix}>
                          {parseInt(plan.prix_mensuel).toLocaleString()}
                          <span style={{ fontSize: 12, color: '#888' }}> FCFA/mois</span>
                        </div>
                        <div style={styles.planLimites}>
                          <div>{'📦 ' + (plan.max_produits || '∞') + ' produits'}</div>
                          <div>{'👥 ' + (plan.max_utilisateurs || '∞') + ' utilisateurs'}</div>
                        </div>
                        <div style={styles.planDesc}>{plan.description}</div>
                        {form.plan_id === plan.id.toString() && (
                          <div style={styles.planSelectionne}>✅ Sélectionné</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 5 — DESCRIPTION */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>📝 Description</div>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ ...styles.input, height: 100, resize: 'vertical' }}
                  placeholder="Description de l'établissement..."
                />
              </div>

              {/* ACTIONS */}
              <div style={styles.formActions}>
                <button type="button" onClick={() => setVue('liste')} style={styles.btnAnnuler}>
                  Annuler
                </button>
                <button type="submit" style={styles.btnSauvegarder}>
                  {etabSelectionne ? '✅ Sauvegarder les modifications' : '🚀 Créer l\'établissement'}
                </button>
              </div>

            </form>
          </div>
        )}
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
  messageBox: {
    padding: '12px 20px', borderRadius: 10,
    marginBottom: 16, fontWeight: 'bold', fontSize: 14
  },
  header: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24,
    background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  boutonAjouter: {
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', border: 'none',
    borderRadius: 10, cursor: 'pointer',
    fontWeight: 'bold', fontSize: 14
  },
  boutonRetour: {
    padding: '10px 20px', background: '#F5F7FA',
    color: '#666', border: '1px solid #E0E0E0',
    borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  groupeSection: {
    marginBottom: 32
  },
  groupeHeader: {
    display: 'flex', alignItems: 'center',
    gap: 14, marginBottom: 16,
    background: 'white', padding: '16px 20px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    borderLeft: '4px solid #2979FF'
  },
  groupeAvatar: {
    width: 44, height: 44, borderRadius: '50%',
    background: 'linear-gradient(135deg, #2979FF, #00B0FF)',
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', color: 'white',
    fontWeight: 'bold', fontSize: 18, flexShrink: 0
  },
  groupeNom: { fontWeight: 'bold', fontSize: 16, color: '#1A1A2E' },
  groupeStats: { color: '#888', fontSize: 12, marginTop: 2 },
  grille: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 16
  },
  etabCard: {
    background: 'white', borderRadius: 16,
    padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  etabCardHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12
  },
  etabStatut: {
    padding: '4px 12px', borderRadius: 20,
    fontSize: 12, fontWeight: 'bold'
  },
  etabCardNom: { fontSize: 17, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 4 },
  etabCardType: { color: '#666', fontSize: 13, marginBottom: 4 },
  secteurStockBadge: {
    display: 'inline-block', marginBottom: 8,
    padding: '3px 10px', borderRadius: 20,
    background: '#E3F2FD', color: '#2979FF',
    fontSize: 11, fontWeight: 'bold'
  },
  etabCardInfo: { color: '#888', fontSize: 12, marginBottom: 4 },
  etabCardStats: {
    display: 'flex', gap: 16,
    padding: '12px 0', margin: '8px 0',
    borderTop: '1px solid #F0F0F0',
    borderBottom: '1px solid #F0F0F0'
  },
  etabCardStat: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  etabCardStatVal: { fontWeight: 'bold', fontSize: 18, color: '#1A1A2E' },
  etabCardStatLabel: { color: '#888', fontSize: 11 },
  etabCardActions: { display: 'flex', gap: 8, marginTop: 12 },
  btnModifier: {
    flex: 1, padding: '8px',
    background: '#E3F2FD', color: '#2979FF',
    border: 'none', borderRadius: 8,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 13
  },
  btnToggle: {
    flex: 1, padding: '8px',
    border: 'none', borderRadius: 8,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 13
  },
  vide: {
    textAlign: 'center', padding: 60, color: '#888'
  },
  pagination: {
    display: 'flex', justifyContent: 'center',
    alignItems: 'center', gap: 8, marginTop: 24,
    background: 'white', padding: '16px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  pagBtn: {
    padding: '8px 16px', background: '#F5F7FA',
    border: '1px solid #E0E0E0', borderRadius: 8,
    cursor: 'pointer', fontSize: 13, fontWeight: 'bold'
  },
  pagNum: {
    width: 32, height: 32, borderRadius: 8,
    border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: 13
  },
  formCard: {
    background: 'white', borderRadius: 16,
    padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  formTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 24 },
  sectionForm: {
    marginBottom: 28, padding: 20,
    background: '#F8F9FA', borderRadius: 12,
    border: '1px solid #E8ECEF'
  },
  sectionFormTitre: {
    fontSize: 15, fontWeight: 'bold',
    color: '#1A1A2E', marginBottom: 16,
    display: 'flex', alignItems: 'center', gap: 8
  },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  champGroupe: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#444' },
  input: {
    padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14,
    outline: 'none', width: '100%', boxSizing: 'border-box'
  },
  select: {
    padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14,
    outline: 'none', width: '100%', background: 'white'
  },
  localisationBox: {
    background: '#E3F2FD', borderRadius: 10,
    padding: 16, marginTop: 8
  },
  boutonGeo: {
    width: '100%', padding: '12px',
    background: 'linear-gradient(135deg, #2979FF, #00B0FF)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14,
    marginTop: 12, marginBottom: 8
  },
  coordonnees: {
    background: '#E8F5E9', color: '#00C853',
    padding: '10px 14px', borderRadius: 8,
    fontSize: 13, fontWeight: 'bold',
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between'
  },
  voirCarte: {
    color: '#2979FF', fontSize: 12,
    textDecoration: 'none', fontWeight: 'bold'
  },
  gratuitBadge: {
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', padding: '3px 10px',
    borderRadius: 20, fontSize: 12,
    fontWeight: 'bold', marginLeft: 8
  },
  plansGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16
  },
  planCard: {
    padding: 16, borderRadius: 12,
    cursor: 'pointer', textAlign: 'center',
    transition: 'all 0.2s'
  },
  planNom: { fontWeight: 'bold', fontSize: 16, marginBottom: 8 },
  planPrix: { fontSize: 22, fontWeight: 'bold', color: '#00C853', marginBottom: 8 },
  planLimites: { color: '#666', fontSize: 12, lineHeight: 1.8, marginBottom: 6 },
  planDesc: { color: '#888', fontSize: 12 },
  planSelectionne: { marginTop: 8, color: '#00C853', fontWeight: 'bold', fontSize: 13 },
  formActions: {
    display: 'flex', gap: 12,
    justifyContent: 'flex-end', marginTop: 16
  },
  btnAnnuler: {
    padding: '12px 24px', background: '#F5F7FA',
    color: '#666', border: '1px solid #E0E0E0',
    borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  btnSauvegarder: {
    padding: '12px 28px',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14
  }
};