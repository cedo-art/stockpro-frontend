import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const SECTEURS = {
  boissons: { label: '🍺 Boissons', couleur: '#FF6D00', bg: '#FFF3E0' },
  restaurant: { label: '🍽️ Restaurant', couleur: '#00838F', bg: '#E0F7FA' },
  vetements: { label: '👗 Vêtements', couleur: '#7B1FA2', bg: '#F3E5F5' },
  cosmetiques: { label: '💄 Cosmétiques', couleur: '#D81B60', bg: '#FCE4EC' },
  gaz: { label: '🔥 Gaz Butane', couleur: '#E65100', bg: '#FBE9E7' },
  general: { label: '🏪 Général', couleur: '#455A64', bg: '#ECEFF1' }
};

export default function Stocks() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [stockSelectionne, setStockSelectionne] = useState(null);
  const [stockDetail, setStockDetail] = useState(null);
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);
  const parPage = 6;

  const [form, setForm] = useState({
    nom: '',
    secteur_stock: 'boissons',
    description: '',
    etablissement_ids: []
  });

  useEffect(() => { chargerDonnees(); }, []);

  const chargerDonnees = async () => {
    try {
      const [stocksRes, etabRes] = await Promise.all([
        API.get('/stocks'),
        API.get('/etablissements')
      ]);
      setStocks(stocksRes.data.stocks || []);
      setEtablissements(etabRes.data.etablissements || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

  const voirDetail = async (stock) => {
    try {
      const res = await API.get('/stocks/' + stock.id);
      setStockDetail(res.data);
      setVue('detail');
    } catch (err) {
      setMessage('❌ Erreur chargement détail');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (stockSelectionne) {
        await API.put('/stocks/' + stockSelectionne.id, form);
        setMessage('✅ Stock modifié avec succès !');
      } else {
        await API.post('/stocks', form);
        setMessage('✅ Stock créé avec succès !');
      }
      chargerDonnees();
      setVue('liste');
      setStockSelectionne(null);
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleModifier = (stock) => {
    setStockSelectionne(stock);
    setForm({
      nom: stock.nom || '',
      secteur_stock: stock.secteur_stock || 'boissons',
      description: stock.description || '',
      etablissement_ids: (stock.etablissements || []).map(e => e.id)
    });
    setVue('formulaire');
  };

  const handleDesactiver = async (id) => {
    if (!window.confirm('Désactiver ce stock ?')) return;
    try {
      await API.delete('/stocks/' + id);
      setMessage('✅ Stock désactivé !');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const toggleEtablissement = (id) => {
    const ids = form.etablissement_ids;
    if (ids.includes(id)) {
      setForm({ ...form, etablissement_ids: ids.filter(i => i !== id) });
    } else {
      setForm({ ...form, etablissement_ids: [...ids, id] });
    }
  };

  const resetForm = () => {
    setForm({ nom: '', secteur_stock: 'boissons', description: '', etablissement_ids: [] });
  };

  const getLogoUrl = (logo) => {
    if (!logo) return null;
    return 'http://localhost:5000/uploads/' + logo.replace(/\\/g, '/').split('/').pop();
  };

  const etabCompatibles = etablissements.filter(
    e => e.secteur_stock === form.secteur_stock || e.secteur_stock === 'general'
  );

  const totalPages = Math.ceil(stocks.length / parPage);
  const stocksPage = stocks.slice((page - 1) * parPage, page * parPage);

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
            { icon: '🗄️', label: 'Stocks', path: '/admin/stocks', actif: true },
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
              <div style={styles.sidebarUserNom}>{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div style={styles.sidebarUserRole}>🔴 Administrateur</div>
            </div>
          </div>
          <button onClick={() => { deconnecter(); navigate('/login'); }} style={styles.boutonDeconnexion}>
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
            <h1 style={styles.headerTitre}>🗄️ Gestion des Stocks</h1>
            <p style={styles.headerSousTitre}>
              {stocks.length + ' stock(s) • Valeur totale : ' +
               stocks.reduce((s, st) => s + (st.valeur_totale || 0), 0).toLocaleString() + ' FCFA'}
            </p>
          </div>
          {vue === 'liste' ? (
            <button onClick={() => { resetForm(); setStockSelectionne(null); setVue('formulaire'); }}
              style={styles.boutonAjouter}>
              + Nouveau Stock
            </button>
          ) : (
            <button onClick={() => { setVue('liste'); setStockDetail(null); }} style={styles.boutonRetour}>
              ← Retour à la liste
            </button>
          )}
        </div>

        {/* ── LISTE ── */}
        {vue === 'liste' && (
          <div>
            <div style={styles.section}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    {['Référence', 'Stock', 'Secteur', 'Établissements', 'Produits', 'Valeur estimée', 'Actions'].map((h, i) => (
                      <th key={i} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stocksPage.map((stock, i) => {
                    const secteur = SECTEURS[stock.secteur_stock] || SECTEURS.general;
                    return (
                      <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                        <td style={styles.td}>
                          <span style={styles.refBadge}>{stock.reference}</span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ fontWeight: 'bold', color: '#1A1A2E' }}>{stock.nom}</div>
                          {stock.description && (
                            <div style={{ color: '#888', fontSize: 11, marginTop: 2 }}>
                              {stock.description.substring(0, 40) + '...'}
                            </div>
                          )}
                        </td>
                        <td style={styles.td}>
                          <span style={{
                            padding: '4px 10px', borderRadius: 12,
                            fontSize: 12, fontWeight: 'bold',
                            background: secteur.bg, color: secteur.couleur
                          }}>
                            {secteur.label}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {(stock.etablissements || []).slice(0, 3).map((etab, j) => (
                              <div key={j} style={styles.etabBadge}>
                                {getLogoUrl(etab.logo) ? (
                                  <img src={getLogoUrl(etab.logo)} alt={etab.nom}
                                    style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }} />
                                ) : (
                                  <span style={{ fontSize: 14 }}>🏪</span>
                                )}
                                <span style={{ fontSize: 11 }}>{etab.nom}</span>
                              </div>
                            ))}
                            {(stock.etablissements || []).length > 3 && (
                              <span style={{ fontSize: 11, color: '#888' }}>
                                {'+' + ((stock.etablissements || []).length - 3) + ' autres'}
                              </span>
                            )}
                            {(stock.etablissements || []).length === 0 && (
                              <span style={{ color: '#888', fontSize: 12 }}>Non attribué</span>
                            )}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 'bold', color: '#2979FF', fontSize: 16 }}>
                            {stock.nombre_produits || 0}
                          </span>
                          <span style={{ color: '#888', fontSize: 11 }}> produits</span>
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontWeight: 'bold', color: '#00C853', fontSize: 15 }}>
                            {parseFloat(stock.valeur_totale || 0).toLocaleString()}
                          </span>
                          <span style={{ color: '#888', fontSize: 11 }}> FCFA</span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => voirDetail(stock)} style={styles.btnVoir}>👁️</button>
                            <button onClick={() => handleModifier(stock)} style={styles.btnModifier}>✏️</button>
                            <button onClick={() => handleDesactiver(stock.id)} style={styles.btnDesactiver}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {stocks.length === 0 && (
                <div style={styles.vide}>
                  <div style={{ fontSize: 48 }}>🗄️</div>
                  <p>Aucun stock créé</p>
                  <button onClick={() => setVue('formulaire')} style={styles.boutonAjouter}>
                    + Créer le premier stock
                  </button>
                </div>
              )}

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
            </div>

            {/* RÉSUMÉ PAR SECTEUR */}
            <div style={{ marginTop: 24 }}>
              <h2 style={{ fontSize: 16, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 }}>
                📊 Résumé par Secteur
              </h2>
              <div style={styles.carteGrid}>
                {Object.entries(SECTEURS).map(([secteur, config]) => {
                  const stocksSecteur = stocks.filter(s => s.secteur_stock === secteur);
                  if (stocksSecteur.length === 0) return null;
                  const valeur = stocksSecteur.reduce((s, st) => s + (st.valeur_totale || 0), 0);
                  const produits = stocksSecteur.reduce((s, st) => s + (st.nombre_produits || 0), 0);
                  return (
                    <div key={secteur} style={{ ...styles.carteResume, borderTop: '4px solid ' + config.couleur }}>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>{config.label.split(' ')[0]}</div>
                      <div style={{ fontWeight: 'bold', fontSize: 15, color: '#1A1A2E', marginBottom: 4 }}>
                        {config.label.split(' ').slice(1).join(' ')}
                      </div>
                      <div style={{ color: '#888', fontSize: 12, marginBottom: 12 }}>
                        {stocksSecteur.length + ' stock(s) • ' + produits + ' produits'}
                      </div>
                      <div style={{ fontWeight: 'bold', fontSize: 18, color: config.couleur }}>
                        {valeur.toLocaleString() + ' FCFA'}
                      </div>
                      <div style={{ color: '#888', fontSize: 11 }}>Valeur estimée</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── DÉTAIL STOCK ── */}
        {vue === 'detail' && stockDetail && (
          <div style={styles.detailCard}>
            <div style={styles.detailHeader}>
              <div>
                <span style={styles.refBadge}>{stockDetail.stock.reference}</span>
                <h2 style={{ fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: '8px 0 4px' }}>
                  {stockDetail.stock.nom}
                </h2>
                <span style={{
                  padding: '4px 12px', borderRadius: 12, fontSize: 13, fontWeight: 'bold',
                  background: (SECTEURS[stockDetail.stock.secteur_stock] || SECTEURS.general).bg,
                  color: (SECTEURS[stockDetail.stock.secteur_stock] || SECTEURS.general).couleur
                }}>
                  {(SECTEURS[stockDetail.stock.secteur_stock] || SECTEURS.general).label}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#00C853' }}>
                  {parseFloat(stockDetail.valeur_totale || 0).toLocaleString() + ' FCFA'}
                </div>
                <div style={{ color: '#888', fontSize: 13 }}>Valeur totale estimée</div>
              </div>
            </div>

            {/* ÉTABLISSEMENTS */}
            <div style={styles.sectionDetail}>
              <h3 style={styles.sectionDetailTitre}>
                {'🏪 Établissements liés (' + (stockDetail.stock.etablissements || []).length + ')'}
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {(stockDetail.stock.etablissements || []).map((etab, i) => (
                  <div key={i} style={styles.etabTag}>
                    {getLogoUrl(etab.logo) ? (
                      <img src={getLogoUrl(etab.logo)} alt={etab.nom}
                        style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: 20 }}>🏪</span>
                    )}
                    <span style={{ fontWeight: 'bold', fontSize: 13 }}>{etab.nom}</span>
                    <span style={{ color: '#888', fontSize: 11 }}>{'(' + etab.type + ')'}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* PRODUITS */}
            <div style={styles.sectionDetail}>
              <h3 style={styles.sectionDetailTitre}>
                {'📦 Produits (' + stockDetail.produits.length + ')'}
              </h3>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    {['Établissement', 'Produit', 'Quantité', 'Prix unitaire', 'Valeur'].map((h, i) => (
                      <th key={i} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stockDetail.produits.map((produit, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {getLogoUrl(produit.etablissement_logo) ? (
                            <img src={getLogoUrl(produit.etablissement_logo)} alt={produit.etablissement_nom}
                              style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
                          ) : (
                            <span style={{ fontSize: 18 }}>🏪</span>
                          )}
                          <span style={{ fontSize: 13 }}>{produit.etablissement_nom}</span>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 'bold' }}>{produit.nom}</div>
                        {produit.code_barre && (
                          <div style={{ color: '#888', fontSize: 11 }}>{'📊 ' + produit.code_barre}</div>
                        )}
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          fontWeight: 'bold', fontSize: 15,
                          color: produit.quantite === 0 ? '#D50000'
                            : produit.quantite <= produit.seuil_alerte ? '#FF6D00' : '#00C853'
                        }}>
                          {produit.quantite}
                        </span>
                        <span style={{ color: '#888', fontSize: 11 }}>{' ' + produit.unite}</span>
                      </td>
                      <td style={styles.td}>
                        {parseInt(produit.prix).toLocaleString() + ' FCFA'}
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontWeight: 'bold', color: '#00C853' }}>
                          {parseFloat(produit.valeur || 0).toLocaleString() + ' FCFA'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {stockDetail.produits.length === 0 && (
                <div style={styles.vide}>
                  <p>Aucun produit dans ce stock</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── FORMULAIRE ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>
              {stockSelectionne ? '✏️ Modifier le stock' : '➕ Nouveau Stock'}
            </h2>

            <form onSubmit={handleSubmit}>

              {/* SECTION 1 — INFOS */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🗄️ Informations du Stock</div>
                <div style={styles.formGrid}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📝 Nom du stock *</label>
                    <input
                      type="text"
                      value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      style={styles.input}
                      placeholder="Ex: Stock Boissons Principal"
                      required
                    />
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📦 Secteur de stock *</label>
                    <select
                      value={form.secteur_stock}
                      onChange={(e) => setForm({ ...form, secteur_stock: e.target.value, etablissement_ids: [] })}
                      style={styles.select}
                      disabled={!!stockSelectionne}
                    >
                      {Object.entries(SECTEURS).map(([val, cfg]) => (
                        <option key={val} value={val}>{cfg.label}</option>
                      ))}
                    </select>
                    {stockSelectionne && (
                      <div style={{ color: '#888', fontSize: 11, marginTop: 4 }}>
                        Le secteur ne peut pas être modifié après création
                      </div>
                    )}
                  </div>
                </div>

                <div style={styles.referenceInfo}>
                  {stockSelectionne
                    ? ('🔖 Référence : ' + stockSelectionne.reference)
                    : '🔖 La référence sera générée automatiquement (ex: STK-26-0001)'}
                </div>

                <div style={{ marginTop: 16 }}>
                  <label style={styles.label}>📝 Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    style={{ ...styles.input, height: 80, resize: 'vertical', marginTop: 6 }}
                    placeholder="Description du stock..."
                  />
                </div>
              </div>

              {/* SECTION 2 — ÉTABLISSEMENTS */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>
                  🏪 Attribuer aux Établissements
                  <span style={styles.compteurBadge}>
                    {form.etablissement_ids.length + ' sélectionné(s)'}
                  </span>
                </div>

                {etabCompatibles.length === 0 ? (
                  <div style={{ color: '#888', fontSize: 13 }}>
                    Aucun établissement compatible avec ce secteur.
                  </div>
                ) : (
                  <div style={styles.etabGrid}>
                    {etabCompatibles.map((etab, i) => {
                      const selectionne = form.etablissement_ids.includes(etab.id);
                      return (
                        <div
                          key={i}
                          onClick={() => toggleEtablissement(etab.id)}
                          style={{
                            ...styles.etabChoix,
                            border: selectionne ? '2px solid #00C853' : '2px solid #E0E0E0',
                            background: selectionne ? '#F0FFF4' : 'white'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {getLogoUrl(etab.logo) ? (
                              <img src={getLogoUrl(etab.logo)} alt={etab.nom}
                                style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
                            ) : (
                              <div style={styles.etabChoixAvatar}>{etab.nom[0]}</div>
                            )}
                            <div>
                              <div style={{ fontWeight: 'bold', fontSize: 13 }}>{etab.nom}</div>
                              <div style={{ color: '#888', fontSize: 11 }}>{etab.type}</div>
                            </div>
                          </div>
                          {selectionne && <span style={{ color: '#00C853', fontWeight: 'bold' }}>✅</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ACTIONS */}
              <div style={styles.formActions}>
                <button type="button" onClick={() => setVue('liste')} style={styles.btnAnnuler}>
                  Annuler
                </button>
                <button type="submit" style={styles.btnSauvegarder}>
                  {stockSelectionne ? '✅ Sauvegarder' : '🚀 Créer le stock'}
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
    color: 'white', cursor: 'pointer', fontSize: 14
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
    border: '1px solid rgba(213,0,0,0.3)', borderRadius: 8,
    cursor: 'pointer', fontSize: 13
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
  section: {
    background: 'white', borderRadius: 12,
    padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflowX: 'auto'
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  refBadge: {
    background: '#E3F2FD', color: '#2979FF',
    padding: '4px 10px', borderRadius: 8,
    fontSize: 12, fontWeight: 'bold', fontFamily: 'monospace'
  },
  etabBadge: {
    display: 'flex', alignItems: 'center',
    gap: 4, background: '#F5F7FA', padding: '3px 8px', borderRadius: 8
  },
  btnVoir: {
    padding: '5px 10px', background: '#E8F5E9',
    color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14
  },
  btnModifier: {
    padding: '5px 10px', background: '#E3F2FD',
    color: '#2979FF', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14
  },
  btnDesactiver: {
    padding: '5px 10px', background: '#FFEBEE',
    color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14
  },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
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
  carteGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16
  },
  carteResume: {
    background: 'white', borderRadius: 12,
    padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center'
  },
  detailCard: {
    background: 'white', borderRadius: 16,
    padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  detailHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 24,
    paddingBottom: 20, borderBottom: '1px solid #F0F0F0'
  },
  sectionDetail: {
    marginBottom: 24, padding: 20,
    background: '#F8F9FA', borderRadius: 12, border: '1px solid #E8ECEF'
  },
  sectionDetailTitre: { fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  etabTag: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'white', padding: '8px 14px',
    borderRadius: 10, border: '1px solid #E0E0E0'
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
  referenceInfo: {
    marginTop: 12, padding: '10px 14px',
    background: '#E3F2FD', borderRadius: 8, color: '#2979FF', fontSize: 13
  },
  compteurBadge: {
    background: '#E3F2FD', color: '#2979FF',
    padding: '2px 10px', borderRadius: 12,
    fontSize: 12, fontWeight: 'bold', marginLeft: 8
  },
  etabGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  etabChoix: {
    padding: '12px 16px', borderRadius: 10, cursor: 'pointer',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
  },
  etabChoixAvatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, #2979FF, #00B0FF)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 'bold', fontSize: 16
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