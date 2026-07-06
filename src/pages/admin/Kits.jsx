import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

export default function Kits() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [kits, setKits] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [produits, setProduits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [kitSelectionne, setKitSelectionne] = useState(null);
  const [message, setMessage] = useState('');
  const [recherche, setRecherche] = useState('');
  const [filtreEtab, setFiltreEtab] = useState('tous');
  const [page, setPage] = useState(1);
  const parPage = 8;

  const [form, setForm] = useState({
    nom: '',
    description: '',
    prix_kit: '',
    etablissement_id: '',
    produits: [] // [{ produit_id, quantite }]
  });

  useEffect(() => { chargerDonnees(); }, []);

  useEffect(() => {
    if (form.etablissement_id) {
      chargerProduits(form.etablissement_id);
    } else {
      setProduits([]);
    }
  }, [form.etablissement_id]);

  const chargerDonnees = async () => {
    try {
      const [kitsRes, etabRes] = await Promise.all([
        API.get('/kits'),
        API.get('/etablissements')
      ]);
      setKits(kitsRes.data.kits || []);
      setEtablissements(etabRes.data.etablissements || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const chargerProduits = async (etabId) => {
    try {
      const res = await API.get('/produits?etablissement_id=' + etabId);
      setProduits((res.data.produits || []).filter(p => p.etablissement_id === parseInt(etabId)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.produits.length === 0) {
      setMessage('❌ Ajoutez au moins un produit au kit');
      return;
    }
    try {
      if (kitSelectionne) {
        await API.put('/kits/' + kitSelectionne.id, form);
        setMessage('✅ Kit modifié avec succès !');
      } else {
        await API.post('/kits', form);
        setMessage('✅ Kit créé avec succès !');
      }
      chargerDonnees();
      setVue('liste');
      setKitSelectionne(null);
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleModifier = async (kit) => {
    setKitSelectionne(kit);
    await chargerProduits(kit.etablissement_id);
    setForm({
      nom: kit.nom || '',
      description: kit.description || '',
      prix_kit: kit.prix_kit || '',
      etablissement_id: kit.etablissement_id || '',
      produits: (kit.produits || []).map(p => ({
        produit_id: p.produit_id,
        quantite: p.quantite
      }))
    });
    setVue('formulaire');
  };

  const handleDesactiver = async (id) => {
    if (!window.confirm('Désactiver ce kit ?')) return;
    try {
      await API.delete('/kits/' + id);
      setMessage('✅ Kit désactivé !');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const ajouterProduit = (produitId) => {
    const existe = form.produits.find(p => p.produit_id === parseInt(produitId));
    if (existe) return;
    setForm({
      ...form,
      produits: [...form.produits, { produit_id: parseInt(produitId), quantite: 1 }]
    });
  };

  const modifierQuantite = (produitId, quantite) => {
    setForm({
      ...form,
      produits: form.produits.map(p =>
        p.produit_id === produitId ? { ...p, quantite: parseInt(quantite) || 1 } : p
      )
    });
  };

  const retirerProduit = (produitId) => {
    setForm({
      ...form,
      produits: form.produits.filter(p => p.produit_id !== produitId)
    });
  };

  // Calcul prix automatique
  const prixCalcule = form.produits.reduce((total, item) => {
    const produit = produits.find(p => p.id === item.produit_id);
    return total + (produit ? parseFloat(produit.prix) * item.quantite : 0);
  }, 0);

  const resetForm = () => {
    setForm({ nom: '', description: '', prix_kit: '', etablissement_id: '', produits: [] });
    setProduits([]);
  };

  const kitsFiltres = kits.filter(k => {
    const matchRecherche = k.nom.toLowerCase().includes(recherche.toLowerCase());
    const matchEtab = filtreEtab === 'tous' || k.etablissement_id === parseInt(filtreEtab);
    return matchRecherche && matchEtab;
  });

  const totalPages = Math.ceil(kitsFiltres.length / parPage);
  const kitsPage = kitsFiltres.slice((page - 1) * parPage, page * parPage);

  const typeIcons = { bar: '🍺', boutique: '🛍️', cave: '🍷', maquis: '🍽️' };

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
            { icon: '🎁', label: 'Kits', path: '/admin/kits', actif: true },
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
              <div style={styles.sidebarUserNom}>{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div style={styles.sidebarUserRole}>🔴 Administrateur</div>
            </div>
          </div>
          <button onClick={() => { deconnecter(); navigate('/login'); }}
            style={styles.boutonDeconnexion}>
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
          }}>{message}</div>
        )}

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>🎁 Kits</h1>
            <p style={styles.headerSousTitre}>
              {kits.length + ' kit(s) créé(s)'}
            </p>
          </div>
          {vue === 'liste' ? (
            <button
              onClick={() => { resetForm(); setKitSelectionne(null); setVue('formulaire'); }}
              style={styles.boutonAjouter}
            >
              + Nouveau Kit
            </button>
          ) : (
            <button onClick={() => setVue('liste')} style={styles.boutonRetour}>
              ← Retour à la liste
            </button>
          )}
        </div>

        {/* ── LISTE ── */}
        {vue === 'liste' && (
          <>
            <div style={styles.filtres}>
              <input
                type="text"
                placeholder="🔍 Rechercher un kit..."
                value={recherche}
                onChange={(e) => { setRecherche(e.target.value); setPage(1); }}
                style={styles.rechercheInput}
              />
              <select
                value={filtreEtab}
                onChange={(e) => { setFiltreEtab(e.target.value); setPage(1); }}
                style={styles.filtreSelect}
              >
                <option value="tous">🏪 Tous les établissements</option>
                {etablissements.map(e => (
                  <option key={e.id} value={e.id}>{e.nom}</option>
                ))}
              </select>
            </div>

            <div style={styles.grille}>
              {kitsPage.map((kit, i) => (
                <div key={i} style={styles.kitCard}>
                  <div style={styles.kitCardHeader}>
                    <span style={{ fontSize: 32 }}>🎁</span>
                    <span style={{
                      padding: '3px 10px', borderRadius: 20,
                      fontSize: 11, fontWeight: 'bold',
                      background: kit.actif ? '#E8F5E9' : '#FFEBEE',
                      color: kit.actif ? '#00C853' : '#D50000'
                    }}>
                      {kit.actif ? '✅ Actif' : '❌ Inactif'}
                    </span>
                  </div>

                  <div style={styles.kitNom}>{kit.nom}</div>
                  <div style={styles.kitEtab}>
                    {typeIcons[kit.etablissement_type] || '🏪'} {kit.etablissement_nom}
                  </div>

                  {kit.description && (
                    <div style={styles.kitDesc}>{kit.description}</div>
                  )}

                  {/* PRODUITS DU KIT */}
                  <div style={styles.kitProduits}>
                    {(kit.produits || []).slice(0, 3).map((p, j) => (
                      <div key={j} style={styles.kitProduitItem}>
                        <span style={{ fontSize: 11 }}>{'📦 ' + p.produit_nom}</span>
                        <span style={styles.kitProduitQte}>{'x' + p.quantite}</span>
                      </div>
                    ))}
                    {(kit.produits || []).length > 3 && (
                      <div style={{ color: '#888', fontSize: 11 }}>
                        {'+' + ((kit.produits || []).length - 3) + ' autres produits'}
                      </div>
                    )}
                  </div>

                  <div style={styles.kitPrix}>
                    {parseInt(kit.prix_kit).toLocaleString() + ' FCFA'}
                  </div>

                  <div style={styles.kitActions}>
                    <button onClick={() => handleModifier(kit)} style={styles.btnModifier}>
                      ✏️ Modifier
                    </button>
                    <button onClick={() => handleDesactiver(kit.id)} style={styles.btnDesactiver}>
                      🗑️
                    </button>
                  </div>
                </div>
              ))}

              {kitsFiltres.length === 0 && (
                <div style={styles.vide}>
                  <div style={{ fontSize: 48 }}>🎁</div>
                  <p>Aucun kit trouvé</p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div style={styles.pagination}>
                <button onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{ ...styles.pagBtn, opacity: page === 1 ? 0.4 : 1 }}>←</button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)} style={{
                    ...styles.pagNum,
                    background: page === i + 1 ? '#1A1A2E' : '#F5F7FA',
                    color: page === i + 1 ? 'white' : '#666'
                  }}>{i + 1}</button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{ ...styles.pagBtn, opacity: page === totalPages ? 0.4 : 1 }}>→</button>
              </div>
            )}
          </>
        )}

        {/* ── FORMULAIRE ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>
              {kitSelectionne ? '✏️ Modifier le kit' : '➕ Nouveau Kit'}
            </h2>

            <form onSubmit={handleSubmit}>

              {/* SECTION 1 — INFOS */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🎁 Informations du Kit</div>
                <div style={styles.formGrid}>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Nom du kit *</label>
                    <input
                      type="text"
                      value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: Kit Anniversaire, Menu Complet..."
                      required
                    />
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🏪 Établissement *</label>
                    <select
                      value={form.etablissement_id}
                      onChange={(e) => setForm({ ...form, etablissement_id: e.target.value, produits: [] })}
                      style={styles.select}
                      required
                    >
                      <option value="">Sélectionnez un établissement</option>
                      {etablissements.map(e => (
                        <option key={e.id} value={e.id}>
                          {(typeIcons[e.type] || '🏪') + ' ' + e.nom}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>💰 Prix du kit (FCFA) *</label>
                    <input
                      type="number" min="0"
                      value={form.prix_kit}
                      onChange={(e) => setForm({ ...form, prix_kit: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: 5000"
                      required
                    />
                    {prixCalcule > 0 && (
                      <div style={styles.prixCalculeInfo}>
                        {'💡 Prix total des produits : ' + prixCalcule.toLocaleString() + ' FCFA'}
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, prix_kit: prixCalcule.toString() })}
                          style={styles.btnUtiliserPrix}
                        >
                          Utiliser ce prix
                        </button>
                      </div>
                    )}
                  </div>

                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📝 Description</label>
                    <input
                      type="text"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: Kit pour 2 personnes..."
                    />
                  </div>

                </div>
              </div>

              {/* SECTION 2 — PRODUITS DU KIT */}
              {form.etablissement_id && (
                <div style={styles.sectionForm}>
                  <div style={styles.sectionFormTitre}>
                    📦 Composition du Kit
                    <span style={styles.compteurBadge}>
                      {form.produits.length + ' produit(s)'}
                    </span>
                  </div>

                  {/* AJOUTER UN PRODUIT */}
                  <div style={styles.ajouterProduitBox}>
                    <select
                      onChange={(e) => { if (e.target.value) ajouterProduit(e.target.value); e.target.value = ''; }}
                      style={styles.select}
                      defaultValue=""
                    >
                      <option value="">➕ Sélectionnez un produit à ajouter...</option>
                      {produits
                        .filter(p => !form.produits.find(fp => fp.produit_id === p.id))
                        .map(p => (
                          <option key={p.id} value={p.id}>
                            {p.nom + ' — ' + parseInt(p.prix).toLocaleString() + ' FCFA (stock: ' + p.quantite + ')'}
                          </option>
                        ))
                      }
                    </select>
                  </div>

                  {/* LISTE DES PRODUITS AJOUTÉS */}
                  {form.produits.length === 0 ? (
                    <div style={{ color: '#888', fontSize: 13, textAlign: 'center', padding: 20 }}>
                      Aucun produit ajouté. Sélectionnez des produits ci-dessus.
                    </div>
                  ) : (
                    <div style={styles.produitsList}>
                      {form.produits.map((item, i) => {
                        const produit = produits.find(p => p.id === item.produit_id);
                        if (!produit) return null;
                        return (
                          <div key={i} style={styles.produitItem}>
                            <div style={styles.produitItemInfo}>
                              {produit.image_principale ? (
                                <img
                                  src={'http://localhost:5000/uploads/produits/' + produit.image_principale.replace(/\\/g, '/').split('/').pop()}
                                  alt={produit.nom}
                                  style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }}
                                />
                              ) : (
                                <div style={styles.produitItemAvatar}>📦</div>
                              )}
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: 13 }}>{produit.nom}</div>
                                <div style={{ color: '#888', fontSize: 11 }}>
                                  {parseInt(produit.prix).toLocaleString() + ' FCFA • Stock: ' + produit.quantite}
                                </div>
                              </div>
                            </div>
                            <div style={styles.produitItemActions}>
                              <div style={styles.quantiteControl}>
                                <button
                                  type="button"
                                  onClick={() => modifierQuantite(item.produit_id, Math.max(1, item.quantite - 1))}
                                  style={styles.btnQte}
                                >
                                  −
                                </button>
                                <span style={styles.quantiteVal}>{item.quantite}</span>
                                <button
                                  type="button"
                                  onClick={() => modifierQuantite(item.produit_id, item.quantite + 1)}
                                  style={styles.btnQte}
                                >
                                  +
                                </button>
                              </div>
                              <span style={styles.sousTotal}>
                                {(parseInt(produit.prix) * item.quantite).toLocaleString() + ' FCFA'}
                              </span>
                              <button
                                type="button"
                                onClick={() => retirerProduit(item.produit_id)}
                                style={styles.btnRetirer}
                              >
                                ✖️
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {/* TOTAL */}
                      <div style={styles.totalKit}>
                        <span style={{ fontWeight: 'bold', color: '#1A1A2E' }}>
                          Total produits
                        </span>
                        <span style={{ fontWeight: 'bold', color: '#00C853', fontSize: 16 }}>
                          {prixCalcule.toLocaleString() + ' FCFA'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ACTIONS */}
              <div style={styles.formActions}>
                <button type="button" onClick={() => setVue('liste')} style={styles.btnAnnuler}>
                  Annuler
                </button>
                <button type="submit" style={styles.btnSauvegarder}>
                  {kitSelectionne ? '✅ Sauvegarder' : '🚀 Créer le kit'}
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
  container: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif" },
  sidebar: {
    width: 260, background: '#1A1A2E',
    display: 'flex', flexDirection: 'column',
    padding: '24px 0', position: 'fixed',
    height: '100vh', overflowY: 'auto'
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
    padding: '12px 24px', color: 'white',
    cursor: 'pointer', fontSize: 14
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
    width: '100%', padding: '8px',
    background: 'rgba(213,0,0,0.2)', color: '#FF5252',
    border: '1px solid rgba(213,0,0,0.3)',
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
  boutonRetour: {
    padding: '10px 20px', background: '#F5F7FA',
    color: '#666', border: '1px solid #E0E0E0',
    borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  filtres: {
    background: 'white', borderRadius: 12,
    padding: '16px 20px', marginBottom: 16,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    display: 'flex', gap: 12
  },
  rechercheInput: {
    flex: 1, padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14, outline: 'none'
  },
  filtreSelect: {
    padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14,
    outline: 'none', background: 'white', minWidth: 200
  },
  grille: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 16
  },
  kitCard: {
    background: 'white', borderRadius: 14,
    padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    borderTop: '4px solid #00C853'
  },
  kitCardHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10
  },
  kitNom: { fontWeight: 'bold', fontSize: 16, color: '#1A1A2E', marginBottom: 4 },
  kitEtab: { color: '#666', fontSize: 12, marginBottom: 8 },
  kitDesc: { color: '#888', fontSize: 12, marginBottom: 10, fontStyle: 'italic' },
  kitProduits: {
    background: '#F8F9FA', borderRadius: 8,
    padding: '8px 12px', marginBottom: 12
  },
  kitProduitItem: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 4
  },
  kitProduitQte: {
    background: '#E3F2FD', color: '#2979FF',
    padding: '1px 8px', borderRadius: 10,
    fontSize: 11, fontWeight: 'bold'
  },
  kitPrix: {
    fontWeight: 'bold', fontSize: 20,
    color: '#00C853', marginBottom: 12, textAlign: 'center'
  },
  kitActions: { display: 'flex', gap: 8 },
  btnModifier: {
    flex: 1, padding: '8px',
    background: '#E3F2FD', color: '#2979FF',
    border: 'none', borderRadius: 8,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 13
  },
  btnDesactiver: {
    padding: '8px 12px', background: '#FFEBEE',
    color: '#D50000', border: 'none',
    borderRadius: 8, cursor: 'pointer', fontSize: 14
  },
  vide: { gridColumn: '1 / -1', textAlign: 'center', padding: 40, color: '#888' },
  pagination: {
    display: 'flex', justifyContent: 'center',
    alignItems: 'center', gap: 6, marginTop: 16
  },
  pagBtn: {
    padding: '6px 12px', background: '#F5F7FA',
    border: '1px solid #E0E0E0', borderRadius: 8,
    cursor: 'pointer', fontSize: 14, fontWeight: 'bold'
  },
  pagNum: {
    width: 30, height: 30, borderRadius: 8,
    border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: 13
  },
  formCard: {
    background: 'white', borderRadius: 16,
    padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  formTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 24 },
  sectionForm: {
    marginBottom: 24, padding: 20,
    background: '#F8F9FA', borderRadius: 12, border: '1px solid #E8ECEF'
  },
  sectionFormTitre: {
    fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16,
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
  prixCalculeInfo: {
    marginTop: 6, padding: '8px 12px',
    background: '#E8F5E9', borderRadius: 8,
    fontSize: 12, color: '#00C853',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
  },
  btnUtiliserPrix: {
    background: '#00C853', color: 'white',
    border: 'none', borderRadius: 6,
    padding: '3px 10px', cursor: 'pointer', fontSize: 11
  },
  compteurBadge: {
    background: '#E3F2FD', color: '#2979FF',
    padding: '2px 10px', borderRadius: 12,
    fontSize: 12, fontWeight: 'bold', marginLeft: 8
  },
  ajouterProduitBox: { marginBottom: 16 },
  produitsList: {
    border: '1px solid #E0E0E0', borderRadius: 10, overflow: 'hidden'
  },
  produitItem: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '12px 16px',
    borderBottom: '1px solid #F0F0F0', background: 'white'
  },
  produitItemInfo: { display: 'flex', alignItems: 'center', gap: 10 },
  produitItemAvatar: {
    width: 36, height: 36, borderRadius: 8,
    background: '#F5F7FA', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontSize: 18
  },
  produitItemActions: { display: 'flex', alignItems: 'center', gap: 12 },
  quantiteControl: { display: 'flex', alignItems: 'center', gap: 8 },
  btnQte: {
    width: 28, height: 28, borderRadius: '50%',
    background: '#E3F2FD', color: '#2979FF',
    border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: 16,
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  },
  quantiteVal: { fontWeight: 'bold', fontSize: 15, minWidth: 24, textAlign: 'center' },
  sousTotal: { fontWeight: 'bold', color: '#2979FF', fontSize: 13, minWidth: 80, textAlign: 'right' },
  btnRetirer: {
    background: 'none', border: 'none',
    cursor: 'pointer', fontSize: 14, color: '#D50000'
  },
  totalKit: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '14px 16px',
    background: '#F0FFF4', borderTop: '2px solid #00C853'
  },
  formActions: { display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 16 },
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