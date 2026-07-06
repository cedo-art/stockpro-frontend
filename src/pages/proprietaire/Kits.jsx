import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
  { icon: '👥', label: 'Employés', path: '/proprietaire/employes' },
  { icon: '📦', label: 'Produits', path: '/proprietaire/produits' },
  { icon: '🎁', label: 'Kits', path: '/proprietaire/kits', actif: true },
  { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks' },
  { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes' },
];

export default function KitsProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [etabSelectionne, setEtabSelectionne] = useState(null);
  const [kits, setKits] = useState([]);
  const [produits, setProduits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [kitSelectionne, setKitSelectionne] = useState(null);
  const [message, setMessage] = useState('');
  const [recherche, setRecherche] = useState('');

  const [form, setForm] = useState({
    nom: '', description: '', prix_kit: ''
  });
  const [composants, setComposants] = useState([]);
  const [produitAjoute, setProduitAjoute] = useState('');
  const [qteAjoutee, setQteAjoutee] = useState(1);

  const chargerDonnees = async () => {
    try {
      const etabRes = await API.get('/etablissements');
      const etabs = etabRes.data.etablissements || [];
      setEtablissements(etabs);
      if (etabs.length > 0) {
        setEtabSelectionne(etabs[0].id);
        await chargerKits(etabs[0].id);
        await chargerProduits(etabs[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const chargerKits = async (etabId) => {
    try {
      const res = await API.get('/kits?etablissement_id=' + etabId);
      setKits(res.data.kits || []);
    } catch (err) {
      console.error(err);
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const handleSelectEtab = async (etabId) => {
    setEtabSelectionne(etabId);
    await chargerKits(etabId);
    await chargerProduits(etabId);
    setVue('liste');
    resetForm();
  };

  const resetForm = () => {
    setForm({ nom: '', description: '', prix_kit: '' });
    setComposants([]);
    setProduitAjoute('');
    setQteAjoutee(1);
    setKitSelectionne(null);
  };

  const ajouterComposant = () => {
    if (!produitAjoute) return;
    const produit = produits.find(p => p.id === parseInt(produitAjoute));
    if (!produit) return;
    const existe = composants.find(c => c.produit_id === parseInt(produitAjoute));
    if (existe) {
      setComposants(composants.map(c =>
        c.produit_id === parseInt(produitAjoute)
          ? { ...c, quantite: c.quantite + parseInt(qteAjoutee) }
          : c
      ));
    } else {
      setComposants([...composants, {
        produit_id: parseInt(produitAjoute),
        nom: produit.nom,
        prix: produit.prix,
        unite: produit.unite,
        quantite: parseInt(qteAjoutee)
      }]);
    }
    setProduitAjoute('');
    setQteAjoutee(1);
  };

  const retirerComposant = (produitId) => {
    setComposants(composants.filter(c => c.produit_id !== produitId));
  };

  const prixCalcule = composants.reduce((t, c) =>
    t + parseFloat(c.prix) * c.quantite, 0
  );

  const handleModifier = (kit) => {
    setKitSelectionne(kit);
    setForm({
      nom: kit.nom || '',
      description: kit.description || '',
      prix_kit: kit.prix_kit || ''
    });
    setComposants((kit.produits || []).map(p => ({
      produit_id: p.id,
      nom: p.nom,
      prix: p.prix,
      unite: p.unite,
      quantite: p.qte_kit || 1
    })));
    setVue('formulaire');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (composants.length === 0) {
      setMessage('❌ Ajoutez au moins un produit au kit');
      return;
    }
    try {
      const data = {
        ...form,
        etablissement_id: etabSelectionne,
        produits: composants.map(c => ({
          produit_id: c.produit_id,
          quantite: c.quantite
        }))
      };

      if (kitSelectionne) {
        await API.put('/kits/' + kitSelectionne.id, data);
        setMessage('✅ Kit modifié avec succès !');
      } else {
        await API.post('/kits', data);
        setMessage('✅ Kit créé avec succès !');
      }
      chargerKits(etabSelectionne);
      setVue('liste');
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

 const handleToggle = async (kit) => {
  if (!window.confirm(kit.actif ? 'Désactiver ce kit ?' : 'Réactiver ce kit ?')) return;
  try {
    await API.patch('/kits/' + kit.id + '/toggle');
    setMessage(kit.actif ? '✅ Kit désactivé !' : '✅ Kit réactivé !');
    chargerKits(etabSelectionne);
    setTimeout(() => setMessage(''), 3000);
  } catch (err) {
    setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
  }
};

const handleSupprimer = async (kit) => {
  if (!window.confirm('Supprimer définitivement "' + kit.nom + '" ?')) return;
  try {
    await API.delete('/kits/' + kit.id);
    setMessage('✅ Kit supprimé !');
    chargerKits(etabSelectionne);
    setTimeout(() => setMessage(''), 3000);
  } catch (err) {
    setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
  }
};

  const kitsFiltres = kits.filter(k =>
    k.nom.toLowerCase().includes(recherche.toLowerCase())
  );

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
            <h1 style={styles.headerTitre}>🎁 Mes Kits</h1>
            <p style={styles.headerSousTitre}>
              {etabActuel?.nom + ' • ' + kits.length + ' kit(s)'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {vue !== 'liste' && (
              <button onClick={() => { setVue('liste'); resetForm(); }} style={styles.boutonRetour}>
                ← Retour
              </button>
            )}
            {vue === 'liste' && (
              <button onClick={() => { resetForm(); setVue('formulaire'); }} style={styles.boutonAjouter}>
                + Nouveau Kit
              </button>
            )}
          </div>
        </div>

        {/* SÉLECTEUR ÉTABLISSEMENT */}
        <div style={styles.etabSelector}>
          <div style={styles.etabSelectorTitre}>🏪 Établissement</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {etablissements.map((etab, i) => (
              <div key={i} onClick={() => handleSelectEtab(etab.id)} style={{
                padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                border: etabSelectionne === etab.id ? '2px solid #FF6D00' : '2px solid #E0E0E0',
                background: etabSelectionne === etab.id ? '#FFF3E0' : 'white',
                fontWeight: 'bold', fontSize: 13, color: '#1A1A2E',
                display: 'flex', alignItems: 'center', gap: 6
              }}>
                🏪 {etab.nom}
                {etabSelectionne === etab.id && <span style={{ color: '#FF6D00' }}>✓</span>}
              </div>
            ))}
          </div>
        </div>

        {/* ── LISTE ── */}
        {vue === 'liste' && (
          <>
            <div style={styles.filtres}>
              <input
                type="text" placeholder="🔍 Rechercher un kit..."
                value={recherche} onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput}
              />
              <span style={{ color: '#888', fontSize: 13 }}>{kitsFiltres.length + ' kit(s)'}</span>
            </div>

            {kitsFiltres.length === 0 ? (
              <div style={styles.vide}>
                <div style={{ fontSize: 60 }}>🎁</div>
                <p style={{ fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>Aucun kit</p>
                <p style={{ color: '#aaa', fontSize: 13 }}>Créez des kits pour regrouper vos produits</p>
              </div>
            ) : (
              <div style={styles.kitsGrid}>
                {kitsFiltres.map((kit, i) => (
                  <div key={i} style={{
                    ...styles.kitCard,
                    opacity: kit.actif ? 1 : 0.6
                  }}>
                    <div style={styles.kitHeader}>
                      <div style={styles.kitIcon}>🎁</div>
                      <div style={{ flex: 1 }}>
                        <div style={styles.kitNom}>{kit.nom}</div>
                        <div style={styles.kitPrix}>
                          {parseInt(kit.prix_kit).toLocaleString() + ' FCFA'}
                        </div>
                      </div>
                      {!kit.actif && (
                        <span style={{
                          padding: '3px 8px', borderRadius: 12, fontSize: 11,
                          background: '#F5F5F5', color: '#888'
                        }}>Inactif</span>
                      )}
                    </div>

                    {kit.description && (
                      <p style={styles.kitDesc}>{kit.description}</p>
                    )}

                    <div style={styles.kitProduits}>
                      <div style={{ color: '#888', fontSize: 11, marginBottom: 6 }}>
                        📦 Composition ({(kit.produits || []).length} produit(s))
                      </div>
                      {(kit.produits || []).map((p, j) => (
                        <div key={j} style={styles.kitProduitRow}>
                          <span style={{ fontSize: 12 }}>{p.nom}</span>
                          <span style={{
                            background: '#E3F2FD', color: '#2979FF',
                            padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 'bold'
                          }}>
                            x{p.qte_kit || 1}
                          </span>
                        </div>
                      ))}
                    </div>

                   <div style={styles.kitActions}>
                      <button onClick={() => handleModifier(kit)} style={styles.btnModifier}>
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => handleToggle(kit)}
                        style={kit.actif ? styles.btnDesactiver : styles.btnActiver}>
                        {kit.actif ? '🔒' : '🔓'}
                      </button>
                      <button onClick={() => handleSupprimer(kit)} style={styles.btnSupprimer}>
                        🗑️
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── FORMULAIRE ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>
              {kitSelectionne ? '✏️ Modifier : ' + kitSelectionne.nom : '➕ Nouveau Kit'}
            </h2>

            <form onSubmit={handleSubmit}>

              {/* INFOS KIT */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🎁 Informations du kit</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ ...styles.champGroupe, gridColumn: '1 / -1' }}>
                    <label style={styles.label}>Nom du kit *</label>
                    <input type="text" value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      style={styles.input} placeholder="Ex: Pack Barbecue, Menu Complet..."
                      required />
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>💰 Prix du kit (FCFA) *</label>
                    <input type="number" min="0" value={form.prix_kit}
                      onChange={(e) => setForm({ ...form, prix_kit: e.target.value })}
                      style={styles.input} placeholder="Ex: 5000" required />
                    {prixCalcule > 0 && (
                      <div style={{ color: '#888', fontSize: 11, marginTop: 4 }}>
                        💡 Coût des produits : {prixCalcule.toLocaleString()} FCFA
                        {form.prix_kit && (
                          <span style={{
                            marginLeft: 8, color: parseInt(form.prix_kit) < prixCalcule ? '#D50000' : '#00C853',
                            fontWeight: 'bold'
                          }}>
                            {parseInt(form.prix_kit) < prixCalcule ? '⚠️ Sous le coût !' : '✅ Marge positive'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📝 Description</label>
                    <input type="text" value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      style={styles.input} placeholder="Description optionnelle..." />
                  </div>
                </div>
              </div>

              {/* COMPOSITION */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>📦 Composition du kit</div>

                {/* AJOUTER PRODUIT */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'flex-end' }}>
                  <div style={{ flex: 2 }}>
                    <label style={styles.label}>Produit</label>
                    <select value={produitAjoute}
                      onChange={(e) => setProduitAjoute(e.target.value)}
                      style={styles.select}>
                      <option value="">Sélectionner un produit...</option>
                      {produits.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.nom} — {parseInt(p.prix).toLocaleString()} F/{p.unite}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Quantité</label>
                    <input type="number" min="1" value={qteAjoutee}
                      onChange={(e) => setQteAjoutee(e.target.value)}
                      style={styles.input} />
                  </div>
                  <button type="button" onClick={ajouterComposant}
                    style={styles.btnAjouter}>
                    ➕ Ajouter
                  </button>
                </div>

                {/* LISTE COMPOSANTS */}
                {composants.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#888', background: '#F5F7FA', borderRadius: 10 }}>
                    📦 Ajoutez des produits au kit
                  </div>
                ) : (
                  <div>
                    {composants.map((c, i) => (
                      <div key={i} style={styles.composantRow}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: 14 }}>{c.nom}</div>
                          <div style={{ color: '#888', fontSize: 12 }}>
                            {parseInt(c.prix).toLocaleString() + ' F/' + c.unite + ' × ' + c.quantite + ' = ' +
                             (parseInt(c.prix) * c.quantite).toLocaleString() + ' F'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <input type="number" min="1" value={c.quantite}
                            onChange={(e) => setComposants(composants.map((comp, j) =>
                              j === i ? { ...comp, quantite: parseInt(e.target.value) || 1 } : comp
                            ))}
                            style={{ ...styles.input, width: 70, padding: '6px 10px' }} />
                          <button type="button" onClick={() => retirerComposant(c.produit_id)}
                            style={{ background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      padding: '12px 16px', background: '#F0FFF4',
                      borderRadius: 10, marginTop: 10, fontWeight: 'bold'
                    }}>
                      <span>💰 Coût total des produits</span>
                      <span style={{ color: '#00C853', fontSize: 16 }}>
                        {prixCalcule.toLocaleString() + ' FCFA'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div style={styles.formActions}>
                <button type="button" onClick={() => { setVue('liste'); resetForm(); }}
                  style={styles.btnAnnuler}>Annuler</button>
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
  boutonAjouter: { padding: '10px 20px', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
  boutonRetour: { padding: '10px 20px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  etabSelector: { background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  etabSelectorTitre: { fontSize: 13, fontWeight: 'bold', color: '#666', marginBottom: 10 },
  filtres: { background: 'white', borderRadius: 12, padding: '16px 20px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', gap: 12, alignItems: 'center' },
  rechercheInput: { flex: 1, padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none' },
  vide: { textAlign: 'center', padding: 60, color: '#888', background: 'white', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  kitsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 },
  kitCard: { background: 'white', borderRadius: 16, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  kitHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 },
  kitIcon: { width: 48, height: 48, borderRadius: 12, background: '#FFF3E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 },
  kitNom: { fontWeight: 'bold', fontSize: 16, color: '#1A1A2E' },
  kitPrix: { fontWeight: 'bold', fontSize: 18, color: '#FF6D00' },
  kitDesc: { color: '#888', fontSize: 13, marginBottom: 12, fontStyle: 'italic' },
  kitProduits: { background: '#F8F9FA', borderRadius: 10, padding: 12, marginBottom: 12 },
  kitProduitRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: '1px solid #EFEFEF' },
  kitActions: { display: 'flex', gap: 8 },
  btnModifier: { flex: 1, padding: '8px', background: '#E3F2FD', color: '#2979FF', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 13 },
  btnDesactiver: { flex: 1, padding: '8px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 13 },
  btnActiver: { flex: 1, padding: '8px', background: '#E8F5E9', color: '#00C853', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 13 },
  formCard: { background: 'white', borderRadius: 16, padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  formTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 24 },
  sectionForm: { marginBottom: 24, padding: 20, background: '#F8F9FA', borderRadius: 12, border: '1px solid #E8ECEF' },
  sectionFormTitre: { fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  champGroupe: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#444' },
  input: { padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box' },
  select: { padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', width: '100%', background: 'white' },
  btnAjouter: { padding: '12px 20px', background: 'linear-gradient(135deg, #00C853, #00838F)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14, whiteSpace: 'nowrap' },
  composantRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'white', borderRadius: 10, marginBottom: 8, border: '1px solid #E8ECEF' },
  formActions: { display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 },
  btnAnnuler: { padding: '12px 24px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  btnSauvegarder: { padding: '12px 28px', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
  btnSupprimer: { padding: '8px 12px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', fontSize: 13 },
};