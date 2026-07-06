import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

export default function Ventes() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [ventes, setVentes] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [produits, setProduits] = useState([]);
  const [kits, setKits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [venteDetail, setVenteDetail] = useState(null);
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);
  const parPage = 10;

  const [filtreEtab, setFiltreEtab] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');

  const [form, setForm] = useState({
    etablissement_id: '',
    mode_paiement: 'especes',
    note: '',
    produits: [],
    kits: []
  });

  const [modalAnnulation, setModalAnnulation] = useState(null);
  const [motifAnnulation, setMotifAnnulation] = useState('');

  useEffect(() => { chargerDonnees(); }, []);

  useEffect(() => {
    if (form.etablissement_id) {
      chargerProduitsKits(form.etablissement_id);
    } else {
      setProduits([]);
      setKits([]);
    }
  }, [form.etablissement_id]);

  const chargerDonnees = async () => {
    try {
      const [ventesRes, etabRes] = await Promise.all([
        API.get('/ventes'),
        API.get('/etablissements')
      ]);
      setVentes(ventesRes.data.ventes || []);
      setEtablissements(etabRes.data.etablissements || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChargement(false);
    }
  };

 const chargerProduitsKits = async (etabId) => {
  try {
    const [produitsRes, kitsRes] = await Promise.all([
      API.get('/produits'),
      API.get('/kits')
    ]);

    // Produits disponibles (stock > 0)
    const produitsDisponibles = (produitsRes.data.produits || []).filter(
      p => p.etablissement_id === parseInt(etabId) && p.quantite > 0
    );
    setProduits(produitsDisponibles);

    // Kits disponibles — vérifier que tous les produits ont assez de stock
    const tousLesProduits = produitsRes.data.produits || [];
    const kitsDisponibles = (kitsRes.data.kits || []).filter(k => {
      if (k.etablissement_id !== parseInt(etabId) || !k.actif) return false;
      // Vérifier chaque produit du kit
      if (!k.produits || k.produits.length === 0) return false;
      return k.produits.every(kp => {
        const produit = tousLesProduits.find(p => p.id === kp.produit_id);
        return produit && produit.quantite >= kp.quantite;
      });
    });
    setKits(kitsDisponibles);

  } catch (err) {
    console.error(err);
  }
};

  const voirDetail = async (vente) => {
    try {
      const res = await API.get('/ventes/' + vente.id);
      setVenteDetail(res.data);
      setVue('detail');
    } catch (err) {
      setMessage('❌ Erreur chargement détail');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.produits.length === 0 && form.kits.length === 0) {
      setMessage('❌ Ajoutez au moins un produit ou kit');
      return;
    }
    try {
      await API.post('/ventes', form);
      setMessage('✅ Vente enregistrée avec succès !');
      chargerDonnees();
      setVue('liste');
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleAnnuler = async () => {
    if (!motifAnnulation) {
      setMessage('❌ Le motif est obligatoire');
      return;
    }
    try {
      await API.patch('/ventes/' + modalAnnulation + '/annuler', {
        motif_annulation: motifAnnulation
      });
      setMessage('✅ Vente annulée !');
      setModalAnnulation(null);
      setMotifAnnulation('');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const ajouterProduit = (produitId) => {
    const id = parseInt(produitId);
    if (form.produits.find(p => p.produit_id === id)) return;
    setForm({ ...form, produits: [...form.produits, { produit_id: id, quantite: 1 }] });
  };

  const modifierQteProduit = (produitId, quantite) => {
    setForm({
      ...form,
      produits: form.produits.map(p =>
        p.produit_id === produitId ? { ...p, quantite: Math.max(1, parseInt(quantite) || 1) } : p
      )
    });
  };

  const retirerProduit = (produitId) => {
    setForm({ ...form, produits: form.produits.filter(p => p.produit_id !== produitId) });
  };

  const ajouterKit = (kitId) => {
    const id = parseInt(kitId);
    if (form.kits.find(k => k.kit_id === id)) return;
    setForm({ ...form, kits: [...form.kits, { kit_id: id, quantite: 1 }] });
  };

  const modifierQteKit = (kitId, quantite) => {
    setForm({
      ...form,
      kits: form.kits.map(k =>
        k.kit_id === kitId ? { ...k, quantite: Math.max(1, parseInt(quantite) || 1) } : k
      )
    });
  };

  const retirerKit = (kitId) => {
    setForm({ ...form, kits: form.kits.filter(k => k.kit_id !== kitId) });
  };

  const totalProduits = form.produits.reduce((t, item) => {
    const p = produits.find(p => p.id === item.produit_id);
    return t + (p ? parseFloat(p.prix) * item.quantite : 0);
  }, 0);

  const totalKits = form.kits.reduce((t, item) => {
    const k = kits.find(k => k.id === item.kit_id);
    return t + (k ? parseFloat(k.prix_kit) * item.quantite : 0);
  }, 0);

  const totalGeneral = totalProduits + totalKits;

  const resetForm = () => {
    setForm({ etablissement_id: '', mode_paiement: 'especes', note: '', produits: [], kits: [] });
    setProduits([]);
    setKits([]);
  };

  const ventesFiltrees = ventes.filter(v => {
    const matchEtab = !filtreEtab || v.etablissement_id === parseInt(filtreEtab);
    const matchStatut = !filtreStatut || v.statut === filtreStatut;
    return matchEtab && matchStatut;
  });

  const totalPages = Math.ceil(ventesFiltrees.length / parPage);
  const ventesPage = ventesFiltrees.slice((page - 1) * parPage, page * parPage);

  const aujourd_hui = new Date().toDateString();
  const ventesJour = ventes.filter(v =>
    new Date(v.created_at).toDateString() === aujourd_hui && v.statut === 'validee'
  );
  const caJour = ventesJour.reduce((t, v) => t + parseFloat(v.montant_total || 0), 0);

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
            { icon: '🛒', label: 'Ventes', path: '/admin/ventes', actif: true },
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

        {/* MODAL ANNULATION */}
        {modalAnnulation && (
          <div style={styles.modalOverlay}>
            <div style={styles.modal}>
              <h3 style={{ margin: '0 0 16px', color: '#D50000' }}>🚫 Annuler la vente</h3>
              <p style={{ color: '#666', fontSize: 13, marginBottom: 12 }}>
                Le stock sera automatiquement remis à jour.
              </p>
              <label style={styles.label}>Motif d'annulation *</label>
              <textarea
                value={motifAnnulation}
                onChange={(e) => setMotifAnnulation(e.target.value)}
                style={{ ...styles.input, height: 80, resize: 'vertical', marginTop: 6, marginBottom: 16 }}
                placeholder="Ex: Erreur de commande, client insatisfait..."
              />
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button onClick={() => { setModalAnnulation(null); setMotifAnnulation(''); }}
                  style={styles.btnAnnuler}>Annuler</button>
                <button onClick={handleAnnuler} style={styles.btnConfirmerAnnulation}>
                  ✅ Confirmer l'annulation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HEADER */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.headerTitre}>🛒 Ventes</h1>
            <p style={styles.headerSousTitre}>
              {"Aujourd'hui : " + ventesJour.length + ' vente(s) • ' +
               caJour.toLocaleString() + ' FCFA'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {vue === 'liste' ? (
              <button onClick={() => { resetForm(); setVue('nouvelle'); }}
                style={styles.boutonAjouter}>
                + Nouvelle Vente
              </button>
            ) : (
              <button onClick={() => setVue('liste')} style={styles.boutonRetour}>
                ← Retour à la liste
              </button>
            )}
          </div>
        </div>

        {/* STATS RAPIDES */}
        {vue === 'liste' && (
          <div style={styles.statsGrid}>
            {[
              {
                icon: '🛒', label: "Ventes aujourd'hui",
                valeur: ventesJour.length, couleur: '#2979FF', bg: '#E3F2FD'
              },
              {
                icon: '💰', label: "CA aujourd'hui",
                valeur: caJour.toLocaleString() + ' FCFA',
                couleur: '#00C853', bg: '#E8F5E9'
              },
              {
                icon: '💵', label: 'Espèces',
                valeur: ventesJour.filter(v => v.mode_paiement === 'especes')
                  .reduce((t, v) => t + parseFloat(v.montant_total || 0), 0)
                  .toLocaleString() + ' FCFA',
                couleur: '#FF6D00', bg: '#FFF3E0'
              },
              {
                icon: '📱', label: 'Mobile Money',
                valeur: ventesJour.filter(v => v.mode_paiement === 'mobile_money')
                  .reduce((t, v) => t + parseFloat(v.montant_total || 0), 0)
                  .toLocaleString() + ' FCFA',
                couleur: '#7B1FA2', bg: '#F3E5F5'
              },
            ].map((stat, i) => (
              <div key={i} style={{ ...styles.statCard, background: stat.bg }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{stat.icon}</div>
                <div style={{ fontWeight: 'bold', fontSize: 18, color: stat.couleur }}>
                  {stat.valeur}
                </div>
                <div style={{ color: '#666', fontSize: 12 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── LISTE ── */}
        {vue === 'liste' && (
          <>
            <div style={styles.filtres}>
              <select
                value={filtreEtab}
                onChange={(e) => { setFiltreEtab(e.target.value); setPage(1); }}
                style={styles.filtreSelect}
              >
                <option value="">🏪 Tous les établissements</option>
                {etablissements.map(e => (
                  <option key={e.id} value={e.id}>{e.nom}</option>
                ))}
              </select>
              <select
                value={filtreStatut}
                onChange={(e) => { setFiltreStatut(e.target.value); setPage(1); }}
                style={styles.filtreSelect}
              >
                <option value="">📋 Tous les statuts</option>
                <option value="validee">✅ Validées</option>
                <option value="annulee">🚫 Annulées</option>
              </select>
              <input type="date" value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)} style={styles.filtreDate} />
              <input type="date" value={dateFin}
                onChange={(e) => setDateFin(e.target.value)} style={styles.filtreDate} />
            </div>

            <div style={styles.section}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    {['#', 'Facture', 'Date & Heure', 'Établissement', 'Serveur',
                      'Articles', 'Paiement', 'Montant', 'Statut', 'Actions'].map((h, i) => (
                      <th key={i} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ventesPage.map((vente, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                      <td style={styles.td}>
                        <span style={styles.ventId}>{'#' + vente.id}</span>
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#2979FF' }}>
                          {vente.numero_facture || '—'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ fontSize: 13 }}>
                          {new Date(vente.created_at).toLocaleDateString('fr-FR')}
                        </div>
                        <div style={{ color: '#888', fontSize: 11 }}>
                          {new Date(vente.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </div>
                      </td>
                      <td style={styles.td}>{vente.etablissement_nom}</td>
                      <td style={styles.td}>
                        {vente.serveur_prenom + ' ' + vente.serveur_nom}
                      </td>
                      <td style={styles.td}>
                        <span style={styles.articlesCount}>
                          {vente.nombre_articles + ' article(s)'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          padding: '3px 8px', borderRadius: 8, fontSize: 11,
                          background: vente.mode_paiement === 'especes' ? '#FFF3E0' : '#F3E5F5',
                          color: vente.mode_paiement === 'especes' ? '#FF6D00' : '#7B1FA2',
                          fontWeight: 'bold'
                        }}>
                          {vente.mode_paiement === 'especes' ? '💵 Espèces' : '📱 Mobile Money'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontWeight: 'bold', color: '#00C853' }}>
                          {parseInt(vente.montant_total).toLocaleString() + ' FCFA'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          padding: '3px 10px', borderRadius: 12, fontSize: 11,
                          fontWeight: 'bold',
                          background: vente.statut === 'validee' ? '#E8F5E9' : '#FFEBEE',
                          color: vente.statut === 'validee' ? '#00C853' : '#D50000'
                        }}>
                          {vente.statut === 'validee' ? '✅ Validée' : '🚫 Annulée'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => voirDetail(vente)} style={styles.btnVoir}>
                            👁️
                          </button>
                          {vente.statut === 'validee' &&
                           ['admin', 'gerant'].includes(utilisateur?.role) && (
                            <button onClick={() => setModalAnnulation(vente.id)}
                              style={styles.btnAnnulerVente}>
                              🚫
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {ventesFiltrees.length === 0 && (
                <div style={styles.vide}>
                  <div style={{ fontSize: 48 }}>🛒</div>
                  <p>Aucune vente trouvée</p>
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
          </>
        )}

        {/* ── DÉTAIL VENTE ── */}
        {vue === 'detail' && venteDetail && (
          <div style={styles.detailCard}>
            <div style={styles.detailHeader}>
              <div>
                <span style={styles.ventId}>{'#' + venteDetail.vente.id}</span>
                {venteDetail.vente.numero_facture && (
                  <span style={{ ...styles.ventId, marginLeft: 8, background: '#E8F5E9', color: '#00C853' }}>
                    {'🧾 ' + venteDetail.vente.numero_facture}
                  </span>
                )}
                <h2 style={{ fontSize: 20, fontWeight: 'bold', color: '#1A1A2E', margin: '8px 0 4px' }}>
                  {'Vente — ' + venteDetail.vente.etablissement_nom}
                </h2>
                <div style={{ color: '#888', fontSize: 13 }}>
                  {'👤 ' + venteDetail.vente.serveur_prenom + ' ' + venteDetail.vente.serveur_nom +
                   ' • ' + new Date(venteDetail.vente.created_at).toLocaleString('fr-FR')}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 28, fontWeight: 'bold', color: '#00C853' }}>
                  {parseInt(venteDetail.vente.montant_total).toLocaleString() + ' FCFA'}
                </div>
                <span style={{
                  padding: '4px 12px', borderRadius: 12, fontSize: 13, fontWeight: 'bold',
                  background: venteDetail.vente.statut === 'validee' ? '#E8F5E9' : '#FFEBEE',
                  color: venteDetail.vente.statut === 'validee' ? '#00C853' : '#D50000'
                }}>
                  {venteDetail.vente.statut === 'validee' ? '✅ Validée' : '🚫 Annulée'}
                </span>
              </div>
            </div>

            {venteDetail.vente.motif_annulation && (
              <div style={styles.motifAnnulation}>
                {'🚫 Motif annulation : ' + venteDetail.vente.motif_annulation}
              </div>
            )}

            <div style={styles.sectionDetail}>
              <h3 style={styles.sectionDetailTitre}>
                {'📦 Articles (' + venteDetail.details.length + ')'}
              </h3>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    {['Article', 'Type', 'Quantité', 'Prix unitaire', 'Sous-total'].map((h, i) => (
                      <th key={i} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {venteDetail.details.map((detail, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                      <td style={styles.td}>
                        <span style={{ fontWeight: 'bold' }}>
                          {detail.produit_nom || detail.kit_nom}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 8, fontSize: 11,
                          background: detail.produit_id ? '#E3F2FD' : '#E8F5E9',
                          color: detail.produit_id ? '#2979FF' : '#00C853', fontWeight: 'bold'
                        }}>
                          {detail.produit_id ? '📦 Produit' : '🎁 Kit'}
                        </span>
                      </td>
                      <td style={styles.td}>{detail.quantite}</td>
                      <td style={styles.td}>
                        {parseInt(detail.prix_unitaire).toLocaleString() + ' FCFA'}
                      </td>
                      <td style={styles.td}>
                        <span style={{ fontWeight: 'bold', color: '#00C853' }}>
                          {parseInt(detail.sous_total).toLocaleString() + ' FCFA'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={styles.detailFooter}>
              <div style={styles.detailPaiement}>
                <span style={{ color: '#666' }}>Mode de paiement :</span>
                <span style={{ fontWeight: 'bold', marginLeft: 8 }}>
                  {venteDetail.vente.mode_paiement === 'especes' ? '💵 Espèces' : '📱 Mobile Money'}
                </span>
              </div>
              <div style={styles.detailTotal}>
                <span style={{ color: '#666' }}>Total :</span>
                <span style={{ fontWeight: 'bold', fontSize: 20, color: '#00C853', marginLeft: 12 }}>
                  {parseInt(venteDetail.vente.montant_total).toLocaleString() + ' FCFA'}
                </span>
              </div>
            </div>

            {venteDetail.vente.statut === 'validee' &&
             ['admin', 'gerant'].includes(utilisateur?.role) && (
              <div style={{ marginTop: 16, textAlign: 'right' }}>
                <button onClick={() => setModalAnnulation(venteDetail.vente.id)}
                  style={styles.btnConfirmerAnnulation}>
                  🚫 Annuler cette vente
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── NOUVELLE VENTE ── */}
        {vue === 'nouvelle' && (
          <div style={styles.venteLayout}>

            {/* PANNEAU GAUCHE — CATALOGUE */}
            <div style={styles.catalogue}>
              <div style={styles.catalogueTitre}>🏪 Établissement & Catalogue</div>

              <select
                value={form.etablissement_id}
                onChange={(e) => setForm({ ...form, etablissement_id: e.target.value, produits: [], kits: [] })}
                style={{ ...styles.select, marginBottom: 16 }}
              >
                <option value="">Sélectionnez un établissement</option>
                {etablissements.map(e => (
                  <option key={e.id} value={e.id}>{e.nom}</option>
                ))}
              </select>

              {form.etablissement_id && (
                <>
                  {produits.length > 0 && (
                    <>
                      <div style={styles.catalogueSousTitre}>📦 Produits</div>
                      <div style={styles.catalogueItems}>
                        {produits.map((p, i) => (
                          <div key={i} onClick={() => ajouterProduit(p.id)}
                            style={{
                              ...styles.catalogueItem,
                              opacity: form.produits.find(fp => fp.produit_id === p.id) ? 0.5 : 1
                            }}
                          >
                            {p.image_principale ? (
                              <img
                                src={'http://localhost:5000/uploads/produits/' +
                                  p.image_principale.replace(/\\/g, '/').split('/').pop()}
                                alt={p.nom}
                                style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }}
                              />
                            ) : (
                              <div style={styles.itemAvatar}>📦</div>
                            )}
                           <div style={{
                            fontSize: 11,
                            color: p.quantite <= p.seuil_alerte ? '#FF6D00' : '#888',
                            fontWeight: p.quantite <= p.seuil_alerte ? 'bold' : 'normal'
                          }}>
                            {p.unite === 'bouteille_gaz'
                              ? ('🔥 Stock: ' + p.quantite + ' bouteille(s)')
                              : p.quantite <= p.seuil_alerte
                                ? ('⚠️ Stock faible : ' + p.quantite + ' ' + p.unite)
                                : ('Stock: ' + p.quantite + ' ' + p.unite)}
                          </div>
                            <div style={{ fontWeight: 'bold', color: '#2979FF', fontSize: 13 }}>
                              {parseInt(p.prix).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {kits.length > 0 && (
                    <>
                      <div style={{ ...styles.catalogueSousTitre, marginTop: 12 }}>🎁 Kits</div>
                      <div style={styles.catalogueItems}>
                        {kits.map((k, i) => (
                          <div key={i} onClick={() => ajouterKit(k.id)}
                            style={{
                              ...styles.catalogueItem, background: '#F0FFF4',
                              opacity: form.kits.find(fk => fk.kit_id === k.id) ? 0.5 : 1
                            }}
                          >
                            <div style={{ ...styles.itemAvatar, background: '#E8F5E9', color: '#00C853' }}>
                              🎁
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold', fontSize: 13 }}>{k.nom}</div>
                              <div style={{ color: '#888', fontSize: 11 }}>
                                {(k.produits || []).length + ' produits'}
                              </div>
                            </div>
                            <div style={{ fontWeight: 'bold', color: '#00C853', fontSize: 13 }}>
                              {parseInt(k.prix_kit).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {produits.length === 0 && kits.length === 0 && (
                    <div style={{ color: '#888', textAlign: 'center', padding: 20, fontSize: 13 }}>
                      Aucun produit disponible pour cet établissement
                    </div>
                  )}
                </>
              )}
            </div>

            {/* PANNEAU DROIT — PANIER */}
            <div style={styles.panier}>
              <div style={styles.panierTitre}>🛒 Panier</div>

              {form.produits.length === 0 && form.kits.length === 0 ? (
                <div style={styles.panierVide}>
                  <div style={{ fontSize: 40 }}>🛒</div>
                  <p>Panier vide</p>
                  <p style={{ fontSize: 12 }}>Cliquez sur un produit ou kit pour l'ajouter</p>
                </div>
              ) : (
                <div style={styles.panierItems}>
                  {form.produits.map((item, i) => {
                    const p = produits.find(p => p.id === item.produit_id);
                    if (!p) return null;
                    return (
                      <div key={i} style={styles.panierItem}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>{p.nom}</div>
                          <div style={{ color: '#888', fontSize: 11 }}>
                            {parseInt(p.prix).toLocaleString() + ' FCFA/unité'}
                          </div>
                        </div>
                        <div style={styles.panierItemControls}>
                          <button onClick={() => modifierQteProduit(item.produit_id, item.quantite - 1)}
                            style={styles.btnQte}>−</button>
                          <span style={styles.qteVal}>{item.quantite}</span>
                          <button onClick={() => modifierQteProduit(item.produit_id, item.quantite + 1)}
                            style={styles.btnQte}>+</button>
                          <span style={styles.itemSousTotal}>
                            {(parseInt(p.prix) * item.quantite).toLocaleString()}
                          </span>
                          <button onClick={() => retirerProduit(item.produit_id)}
                            style={styles.btnRetirer}>✖</button>
                        </div>
                      </div>
                    );
                  })}

                  {form.kits.map((item, i) => {
                    const k = kits.find(k => k.id === item.kit_id);
                    if (!k) return null;
                    return (
                      <div key={i} style={{ ...styles.panierItem, background: '#F0FFF4' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: 13 }}>{'🎁 ' + k.nom}</div>
                          <div style={{ color: '#888', fontSize: 11 }}>
                            {parseInt(k.prix_kit).toLocaleString() + ' FCFA/kit'}
                          </div>
                        </div>
                        <div style={styles.panierItemControls}>
                          <button onClick={() => modifierQteKit(item.kit_id, item.quantite - 1)}
                            style={styles.btnQte}>−</button>
                          <span style={styles.qteVal}>{item.quantite}</span>
                          <button onClick={() => modifierQteKit(item.kit_id, item.quantite + 1)}
                            style={styles.btnQte}>+</button>
                          <span style={styles.itemSousTotal}>
                            {(parseInt(k.prix_kit) * item.quantite).toLocaleString()}
                          </span>
                          <button onClick={() => retirerKit(item.kit_id)}
                            style={styles.btnRetirer}>✖</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* INFOS PAIEMENT */}
              <div style={styles.panierInfos}>
                <div style={styles.champGroupe}>
                  <label style={styles.label}>💳 Mode de paiement</label>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    {[
                      { val: 'especes', label: '💵 Espèces' },
                      { val: 'mobile_money', label: '📱 Mobile Money' }
                    ].map(mode => (
                      <button key={mode.val} type="button"
                        onClick={() => setForm({ ...form, mode_paiement: mode.val })}
                        style={{
                          flex: 1, padding: '10px',
                          border: '2px solid ' + (form.mode_paiement === mode.val ? '#00C853' : '#E0E0E0'),
                          borderRadius: 10, cursor: 'pointer', fontWeight: 'bold',
                          background: form.mode_paiement === mode.val ? '#E8F5E9' : 'white',
                          color: form.mode_paiement === mode.val ? '#00C853' : '#666', fontSize: 13
                        }}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>📝 Note</label>
                    <input
                      type="text"
                      value={form.note}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                      style={styles.input}
                      placeholder="Note optionnelle..."
                    />
                  </div>
                </div>

                <div style={{ marginTop: 8 }}>
                  <label style={styles.label}>🧾 N° Facture</label>
                  <input
                    type="text"
                    style={{ ...styles.input, background: '#F5F7FA', color: '#888', marginTop: 6 }}
                    placeholder="Généré automatiquement"
                    disabled
                  />
                </div>
              </div>

              {/* TOTAL & VALIDER */}
              <div style={styles.panierTotal}>
                <div style={styles.totalLigne}>
                  <span style={{ color: '#666' }}>Sous-total produits</span>
                  <span>{totalProduits.toLocaleString() + ' FCFA'}</span>
                </div>
                {totalKits > 0 && (
                  <div style={styles.totalLigne}>
                    <span style={{ color: '#666' }}>Sous-total kits</span>
                    <span>{totalKits.toLocaleString() + ' FCFA'}</span>
                  </div>
                )}
                <div style={{ ...styles.totalLigne, ...styles.totalFinal }}>
                  <span>TOTAL</span>
                  <span>{totalGeneral.toLocaleString() + ' FCFA'}</span>
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={!form.etablissement_id ||
                    (form.produits.length === 0 && form.kits.length === 0)}
                  style={{
                    ...styles.btnValiderVente,
                    opacity: (!form.etablissement_id ||
                      (form.produits.length === 0 && form.kits.length === 0)) ? 0.5 : 1
                  }}
                >
                  {'✅ Valider la vente — ' + totalGeneral.toLocaleString() + ' FCFA'}
                </button>
              </div>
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
  modalOverlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
  },
  modal: {
    background: 'white', borderRadius: 16, padding: 32,
    width: 480, boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20, background: 'white', padding: '20px 24px',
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
  statsGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16, marginBottom: 20
  },
  statCard: {
    padding: '16px', borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center'
  },
  filtres: {
    background: 'white', borderRadius: 12, padding: '16px 20px',
    marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    display: 'flex', gap: 12, flexWrap: 'wrap'
  },
  filtreSelect: {
    padding: '10px 14px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 13,
    outline: 'none', background: 'white', minWidth: 180
  },
  filtreDate: {
    padding: '10px 14px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 13, outline: 'none'
  },
  section: {
    background: 'white', borderRadius: 12, padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflowX: 'auto'
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  ventId: {
    background: '#E3F2FD', color: '#2979FF',
    padding: '3px 8px', borderRadius: 6,
    fontSize: 12, fontWeight: 'bold', fontFamily: 'monospace'
  },
  articlesCount: {
    background: '#F5F7FA', color: '#666',
    padding: '3px 8px', borderRadius: 8, fontSize: 11
  },
  btnVoir: {
    padding: '5px 10px', background: '#E8F5E9',
    color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14
  },
  btnAnnulerVente: {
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
  detailCard: {
    background: 'white', borderRadius: 16,
    padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  detailHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 24,
    paddingBottom: 20, borderBottom: '1px solid #F0F0F0'
  },
  motifAnnulation: {
    background: '#FFEBEE', color: '#D50000',
    padding: '10px 16px', borderRadius: 8, fontSize: 13, marginBottom: 20
  },
  sectionDetail: {
    marginBottom: 24, padding: 20,
    background: '#F8F9FA', borderRadius: 12, border: '1px solid #E8ECEF'
  },
  sectionDetailTitre: { fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  detailFooter: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '16px 20px',
    background: '#F8F9FA', borderRadius: 12
  },
  detailPaiement: { fontSize: 14, color: '#333' },
  detailTotal: { fontSize: 14, color: '#333' },
  venteLayout: {
    display: 'grid', gridTemplateColumns: '1fr 380px',
    gap: 20, alignItems: 'start'
  },
  catalogue: {
    background: 'white', borderRadius: 14, padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    maxHeight: 'calc(100vh - 180px)', overflowY: 'auto'
  },
  catalogueTitre: { fontWeight: 'bold', fontSize: 16, color: '#1A1A2E', marginBottom: 16 },
  catalogueSousTitre: {
    fontWeight: 'bold', fontSize: 13, color: '#666',
    marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1
  },
  catalogueItems: { display: 'flex', flexDirection: 'column', gap: 8 },
  catalogueItem: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 12px', background: '#F5F7FA',
    borderRadius: 10, cursor: 'pointer',
    border: '2px solid transparent', transition: 'all 0.2s'
  },
  itemAvatar: {
    width: 40, height: 40, borderRadius: 8,
    background: '#E3F2FD', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontSize: 20
  },
  panier: {
    background: 'white', borderRadius: 14, padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    position: 'sticky', top: 20,
    maxHeight: 'calc(100vh - 180px)', overflowY: 'auto'
  },
  panierTitre: { fontWeight: 'bold', fontSize: 16, color: '#1A1A2E', marginBottom: 16 },
  panierVide: { textAlign: 'center', padding: '30px 20px', color: '#888', fontSize: 13 },
  panierItems: { marginBottom: 16 },
  panierItem: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '10px 12px', background: '#F5F7FA',
    borderRadius: 10, marginBottom: 8
  },
  panierItemControls: { display: 'flex', alignItems: 'center', gap: 6 },
  btnQte: {
    width: 26, height: 26, borderRadius: '50%',
    background: '#E3F2FD', color: '#2979FF', border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: 14,
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  },
  qteVal: { fontWeight: 'bold', fontSize: 14, minWidth: 20, textAlign: 'center' },
  itemSousTotal: { fontWeight: 'bold', color: '#2979FF', fontSize: 12, minWidth: 60, textAlign: 'right' },
  btnRetirer: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#D50000' },
  panierInfos: { borderTop: '1px solid #F0F0F0', paddingTop: 16, marginBottom: 16 },
  panierTotal: { borderTop: '2px solid #F0F0F0', paddingTop: 16 },
  totalLigne: {
    display: 'flex', justifyContent: 'space-between',
    fontSize: 13, marginBottom: 8, color: '#333'
  },
  totalFinal: {
    fontWeight: 'bold', fontSize: 16, color: '#1A1A2E',
    paddingTop: 8, borderTop: '1px solid #E0E0E0', marginBottom: 16
  },
  btnValiderVente: {
    width: '100%', padding: '14px',
    background: 'linear-gradient(135deg, #00C853, #2979FF)',
    color: 'white', border: 'none', borderRadius: 12,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 15
  },
  champGroupe: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#444' },
  input: {
    padding: '10px 14px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 13,
    outline: 'none', width: '100%', boxSizing: 'border-box'
  },
  select: {
    padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14,
    outline: 'none', width: '100%', background: 'white'
  },
  btnAnnuler: {
    padding: '10px 20px', background: '#F5F7FA',
    color: '#666', border: '1px solid #E0E0E0',
    borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  btnConfirmerAnnulation: {
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #D50000, #FF5252)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14
  }
};