import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
  { icon: '👥', label: 'Employés', path: '/proprietaire/employes' },
  { icon: '📦', label: 'Produits', path: '/proprietaire/produits', actif: true },
  { icon: '🎁', label: 'Kits', path: '/proprietaire/kits' },
  { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks' },
  { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes' },
];

const CONFIGS = {
  boissons: {
    icon: '🍺', label: 'Boissons', couleur: '#FF6D00', bg: '#FFF3E0',
    categories: ['Bières', 'Vins', 'Spiritueux', 'Softs', 'Eaux', 'Jus', 'Champagnes', 'Autres'],
    unites: ['Bouteille', 'Cannette', 'Casier', 'Carton', 'Litre', 'Pack'],
    champs: [
      { nom: 'Volume', placeholder: '33cl, 50cl, 1L...', icon: '📏' },
      { nom: 'Température', placeholder: 'Frais, Ambiant...', icon: '🌡️' },
      { nom: 'Contenant', placeholder: 'Verre, Plastique...', icon: '🫙' },
    ]
  },
  restaurant: {
    icon: '🍽️', label: 'Restaurant', couleur: '#00838F', bg: '#E0F7FA',
    categories: ['Entrées', 'Plats principaux', 'Desserts', 'Boissons', 'Accompagnements', 'Autres'],
    unites: ['Portion', 'Plat', 'Unité', 'Kg'],
    champs: [
      { nom: 'Temps préparation', placeholder: '15 min, 30 min...', icon: '⏱️' },
      { nom: 'Ingrédients', placeholder: 'Poulet, tomates...', icon: '🥘' },
      { nom: 'Disponibilité', placeholder: 'Midi, Soir, Toujours...', icon: '🕐' },
    ]
  },
  vetements: {
    icon: '👗', label: 'Vêtements', couleur: '#7B1FA2', bg: '#F3E5F5',
    categories: ['Hauts', 'Bas', 'Robes', 'Chaussures', 'Accessoires', 'Autres'],
    unites: ['Pièce', 'Lot', 'Paire', 'Set'],
    champs: [
      { nom: 'Taille', placeholder: 'S, M, L, XL, 38, 40...', icon: '📐' },
      { nom: 'Couleur', placeholder: 'Rouge, Bleu, Noir...', icon: '🎨' },
      { nom: 'Matière', placeholder: 'Coton, Polyester...', icon: '🧵' },
      { nom: 'Genre', placeholder: 'Homme, Femme, Mixte...', icon: '👤' },
    ]
  },
  cosmetiques: {
    icon: '💄', label: 'Cosmétiques', couleur: '#D81B60', bg: '#FCE4EC',
    categories: ['Soins visage', 'Soins corps', 'Maquillage', 'Parfums', 'Cheveux', 'Autres'],
    unites: ['Flacon', 'Tube', 'Pot', 'Unité', 'Kit'],
    champs: [
      { nom: 'Marque', placeholder: "L'Oréal, Nivea...", icon: '🏷️' },
      { nom: 'Type peau', placeholder: 'Sèche, Grasse, Mixte...', icon: '✨' },
      { nom: 'Contenance', placeholder: '200ml, 50g...', icon: '📦' },
    ]
  },
  gaz: {
    icon: '🔥', label: 'Gaz Butane', couleur: '#E65100', bg: '#FBE9E7',
    categories: ['Bouteille 6kg', 'Bouteille 12kg', 'Bouteille 25kg', 'Détendeur', 'Tuyau', 'Accessoires'],
    unites: ['Bouteille', 'Pièce', 'Unité'],
    champs: [
      { nom: 'Poids', placeholder: '6kg, 12kg, 25kg...', icon: '⚖️' },
      { nom: 'Marque', placeholder: 'SIR GAZ, TOTAL GAZ...', icon: '🏷️' },
      { nom: 'État', placeholder: 'Pleine, Vide, Consignée...', icon: '🔄' },
      { nom: 'Consigne', placeholder: 'Oui, Non...', icon: '💰' },
    ]
  },
  general: {
    icon: '🏪', label: 'Général', couleur: '#455A64', bg: '#ECEFF1',
    categories: ['Alimentation', 'Électronique', 'Papeterie', 'Ménager', 'Autres'],
    unites: ['Unité', 'Pièce', 'Lot', 'Carton', 'Kg'],
    champs: []
  }
};

export default function ProduitsProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [etablissements, setEtablissements] = useState([]);
  const [etabSelectionne, setEtabSelectionne] = useState(null);
  const [secteurStock, setSecteurStock] = useState('general');
  const [produits, setProduits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [produitSelectionne, setProduitSelectionne] = useState(null);
  const [message, setMessage] = useState('');
  const [recherche, setRecherche] = useState('');
  const [modalAppro, setModalAppro] = useState(null);
  const [modalPerte, setModalPerte] = useState(null);
  const [qteAppro, setQteAppro] = useState('');
  const [motifAppro, setMotifAppro] = useState('');
  const [qtePerte, setQtePerte] = useState('');
  const [motifPerte, setMotifPerte] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFichier, setImageFichier] = useState(null);
  const [champsExtra, setChampsExtra] = useState({});
  const [etape, setEtape] = useState(1);

  const [form, setForm] = useState({
    nom: '', description: '', prix: '',
    quantite: '', seuil_alerte: '',
    unite: '', categorie: ''
  });

  const chargerDonnees = async () => {
    try {
      const etabRes = await API.get('/etablissements');
      const etabs = etabRes.data.etablissements || [];
      setEtablissements(etabs);
      if (etabs.length > 0) {
        const premier = etabs[0];
        setEtabSelectionne(premier.id);
        setSecteurStock(premier.secteur_stock || 'general');
        await chargerProduits(premier.id);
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const config = CONFIGS[secteurStock] || CONFIGS.general;

  const handleSelectEtab = (etab) => {
    setEtabSelectionne(etab.id);
    setSecteurStock(etab.secteur_stock || 'general');
    chargerProduits(etab.id);
    setVue('liste');
    resetForm();
  };

  const resetForm = () => {
    const cfg = CONFIGS[secteurStock] || CONFIGS.general;
    setForm({ nom: '', description: '', prix: '', quantite: '', seuil_alerte: '5', unite: cfg.unites[0], categorie: '' });
    setImagePreview(null);
    setImageFichier(null);
    setProduitSelectionne(null);
    setChampsExtra({});
    setEtape(1);
  };

  const handleModifier = (produit) => {
    setProduitSelectionne(produit);
    setForm({
      nom: produit.nom || '',
      description: produit.description || '',
      prix: produit.prix || '',
      quantite: produit.quantite || '',
      seuil_alerte: produit.seuil_alerte || '5',
      unite: produit.unite || config.unites[0],
      categorie: produit.categorie || ''
    });
    if (produit.image_principale) {
      setImagePreview('http://localhost:5000/uploads/produits/' +
        produit.image_principale.replace(/\\/g, '/').split('/').pop());
    }
    setChampsExtra({});
    setEtape(1);
    setVue('formulaire');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...form, etablissement_id: etabSelectionne, ...champsExtra };
      const formData = new FormData();
      Object.keys(data).forEach(key => { if (data[key] !== '') formData.append(key, data[key]); });
      if (imageFichier) formData.append('image_principale', imageFichier);

      if (produitSelectionne) {
        await API.put('/produits/' + produitSelectionne.id, Object.fromEntries(formData));
        setMessage('✅ Produit modifié !');
      } else {
        await API.post('/produits', formData);
        setMessage('✅ Produit créé !');
      }
      chargerProduits(etabSelectionne);
      setVue('liste');
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleApprovisionner = async () => {
    if (!qteAppro || qteAppro <= 0) return;
    try {
      await API.post('/produits/' + modalAppro.id + '/approvisionner', {
        quantite: parseInt(qteAppro), motif: motifAppro
      });
      setMessage('✅ Stock approvisionné !');
      setModalAppro(null); setQteAppro(''); setMotifAppro('');
      chargerProduits(etabSelectionne);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handlePerte = async () => {
    if (!qtePerte || qtePerte <= 0) return;
    try {
      await API.post('/produits/' + modalPerte.id + '/perte', {
        quantite: parseInt(qtePerte), motif: motifPerte
      });
      setMessage('✅ Perte enregistrée !');
      setModalPerte(null); setQtePerte(''); setMotifPerte('');
      chargerProduits(etabSelectionne);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const etabActuel = etablissements.find(e => e.id === etabSelectionne);
  const produitsFiltres = produits.filter(p =>
    p.nom.toLowerCase().includes(recherche.toLowerCase())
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
            <h1 style={styles.headerTitre}>📦 Mes Produits</h1>
            <p style={styles.headerSousTitre}>
              {etabActuel
                ? etabActuel.nom + ' • ' + config.icon + ' ' + config.label + ' • ' + produits.length + ' produit(s)'
                : 'Sélectionnez un établissement'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {vue !== 'liste' && (
              <button onClick={() => { setVue('liste'); resetForm(); }} style={styles.boutonRetour}>← Retour</button>
            )}
            {vue === 'liste' && etabSelectionne && (
              <button onClick={() => { resetForm(); setVue('formulaire'); }} style={styles.boutonAjouter}>
                + Nouveau Produit
              </button>
            )}
          </div>
        </div>

        {/* SÉLECTEUR ÉTABLISSEMENT */}
        <div style={styles.etabSelector}>
          <div style={styles.etabSelectorTitre}>🏪 Établissement</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {etablissements.map((etab, i) => {
              const cfg = CONFIGS[etab.secteur_stock] || CONFIGS.general;
              return (
                <div key={i} onClick={() => handleSelectEtab(etab)} style={{
                  padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                  border: etabSelectionne === etab.id ? '2px solid #FF6D00' : '2px solid #E0E0E0',
                  background: etabSelectionne === etab.id ? '#FFF3E0' : 'white',
                  display: 'flex', alignItems: 'center', gap: 8
                }}>
                  <span style={{ fontSize: 22 }}>{cfg.icon}</span>
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: 13 }}>{etab.nom}</div>
                    <div style={{ color: '#888', fontSize: 11 }}>{cfg.label}</div>
                  </div>
                  {etabSelectionne === etab.id && <span style={{ color: '#FF6D00' }}>✓</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── LISTE ── */}
        {vue === 'liste' && etabSelectionne && (
          <>
            <div style={styles.filtres}>
              <input
                type="text" placeholder={'🔍 Rechercher dans ' + config.label + '...'}
                value={recherche} onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput}
              />
              <span style={{ color: '#888', fontSize: 13 }}>{produitsFiltres.length + ' produit(s)'}</span>
            </div>

            <div style={styles.section}>
              {produitsFiltres.length === 0 ? (
                <div style={styles.vide}>
                  <div style={{ fontSize: 60 }}>{config.icon}</div>
                  <p style={{ fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>Aucun produit</p>
                  <p style={{ color: '#aaa', fontSize: 13 }}>Cliquez sur "+ Nouveau Produit" pour commencer</p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['', 'Produit', 'Catégorie', 'Prix', 'Stock', 'Seuil', 'Statut', 'Actions'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {produitsFiltres.map((p, i) => {
                      const statut = p.quantite === 0 ? 'rupture' : p.quantite <= p.seuil_alerte ? 'alerte' : 'normal';
                      const sc = {
                        rupture: { label: '🔴 Rupture', couleur: '#D50000', bg: '#FFEBEE' },
                        alerte: { label: '🟠 Alerte', couleur: '#FF6D00', bg: '#FFF3E0' },
                        normal: { label: '🟢 Normal', couleur: '#00C853', bg: '#E8F5E9' },
                      };
                      return (
                        <tr key={i} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                          <td style={styles.td}>
                            {p.image_principale ? (
                              <img src={'http://localhost:5000/uploads/produits/' +
                                p.image_principale.replace(/\\/g, '/').split('/').pop()}
                                alt="produit"
                                style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />
                            ) : (
                              <div style={{
                                width: 44, height: 44, borderRadius: 8, background: config.bg,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22
                              }}>{config.icon}</div>
                            )}
                          </td>
                          <td style={styles.td}>
                            <div style={{ fontWeight: 'bold' }}>{p.nom}</div>
                            <div style={{ color: '#888', fontSize: 11 }}>{p.unite}</div>
                          </td>
                          <td style={styles.td}>
                            {p.categorie ? (
                              <span style={{
                                padding: '3px 8px', borderRadius: 6, fontSize: 11,
                                background: config.bg, color: config.couleur, fontWeight: 'bold'
                              }}>{p.categorie}</span>
                            ) : '—'}
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontWeight: 'bold', color: '#2979FF' }}>
                              {parseInt(p.prix).toLocaleString() + ' F'}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              fontWeight: 'bold', fontSize: 18,
                              color: statut === 'rupture' ? '#D50000' : statut === 'alerte' ? '#FF6D00' : '#00C853'
                            }}>{p.quantite}</span>
                            <span style={{ color: '#888', fontSize: 11 }}>{' ' + p.unite}</span>
                          </td>
                          <td style={styles.td}>{p.seuil_alerte}</td>
                          <td style={styles.td}>
                            <span style={{
                              padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 'bold',
                              background: sc[statut].bg, color: sc[statut].couleur
                            }}>{sc[statut].label}</span>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => handleModifier(p)} style={styles.btnModifier} title="Modifier">✏️</button>
                              <button onClick={() => { setModalAppro(p); setQteAppro(''); setMotifAppro(''); }}
                                style={styles.btnAppro} title="Approvisionner">➕</button>
                              <button onClick={() => { setModalPerte(p); setQtePerte(''); setMotifPerte(''); }}
                                style={styles.btnPerte} title="Perte">➖</button>
                            </div>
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

        {/* ── FORMULAIRE INTELLIGENT EN ÉTAPES ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>

            {/* BADGE SECTEUR */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '8px 16px', borderRadius: 20, marginBottom: 20,
              background: config.bg, color: config.couleur, fontWeight: 'bold', fontSize: 14
            }}>
              {config.icon} {config.label} — {etabActuel?.nom}
            </div>

            <h2 style={styles.formTitre}>
              {produitSelectionne ? '✏️ Modifier : ' + produitSelectionne.nom : '➕ Nouveau Produit'}
            </h2>

            {/* INDICATEUR ÉTAPES */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {['📋 Infos', config.icon + ' Détails', '📸 Image'].map((e, i) => (
                <div key={i} onClick={() => setEtape(i + 1)} style={{
                  flex: 1, padding: '8px', borderRadius: 8, textAlign: 'center',
                  cursor: 'pointer', fontSize: 13, fontWeight: 'bold',
                  background: etape === i + 1 ? config.couleur : '#F5F7FA',
                  color: etape === i + 1 ? 'white' : '#888',
                  border: etape === i + 1 ? 'none' : '1px solid #E0E0E0'
                }}>{i + 1}. {e}</div>
              ))}
            </div>

            <form onSubmit={handleSubmit}>

              {/* ÉTAPE 1 — INFOS DE BASE */}
              {etape === 1 && (
                <div>
                  <div style={styles.champGros}>
                    <label style={styles.labelGros}>Nom du produit *</label>
                    <input type="text" value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      style={styles.inputGros}
                      placeholder={'Ex: ' + config.categories[0]} required />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                    <div style={styles.champGros}>
                      <label style={styles.labelGros}>💰 Prix (FCFA) *</label>
                      <input type="number" min="0" value={form.prix}
                        onChange={(e) => setForm({ ...form, prix: e.target.value })}
                        style={styles.inputGros} placeholder="Ex: 500" required />
                    </div>
                    <div style={styles.champGros}>
                      <label style={styles.labelGros}>📦 Catégorie</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                        {config.categories.map(c => (
                          <button key={c} type="button"
                            onClick={() => setForm({ ...form, categorie: c })}
                            style={{
                              padding: '6px 12px', borderRadius: 20, border: 'none',
                              cursor: 'pointer', fontSize: 12, fontWeight: 'bold',
                              background: form.categorie === c ? config.couleur : '#F5F7FA',
                              color: form.categorie === c ? 'white' : '#666'
                            }}>{c}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
                    <div style={styles.champGros}>
                      <label style={styles.labelGros}>📏 Unité</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {config.unites.map(u => (
                          <button key={u} type="button"
                            onClick={() => setForm({ ...form, unite: u })}
                            style={{
                              padding: '6px 12px', borderRadius: 20, border: 'none',
                              cursor: 'pointer', fontSize: 12, fontWeight: 'bold',
                              background: form.unite === u ? '#1A1A2E' : '#F5F7FA',
                              color: form.unite === u ? 'white' : '#666'
                            }}>{u}</button>
                        ))}
                      </div>
                    </div>
                    <div style={styles.champGros}>
                      <label style={styles.labelGros}>📦 Quantité {!produitSelectionne ? '*' : ''}</label>
                      <input type="number" min="0" value={form.quantite}
                        onChange={(e) => setForm({ ...form, quantite: e.target.value })}
                        style={styles.inputGros} placeholder="Ex: 100"
                        required={!produitSelectionne} />
                      {produitSelectionne && (
                        <div style={{ color: '#2979FF', fontSize: 11, marginTop: 4 }}>
                          💡 Utilisez ➕ ou ➖ depuis la liste
                        </div>
                      )}
                    </div>
                    <div style={styles.champGros}>
                      <label style={styles.labelGros}>⚠️ Seuil alerte *</label>
                      <input type="number" min="0" value={form.seuil_alerte}
                        onChange={(e) => setForm({ ...form, seuil_alerte: e.target.value })}
                        style={styles.inputGros} placeholder="Ex: 10" required />
                    </div>
                  </div>

                  <div style={styles.champGros}>
                    <label style={styles.labelGros}>📝 Description (optionnel)</label>
                    <textarea value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      style={{ ...styles.inputGros, height: 70, resize: 'none' }}
                      placeholder="Description courte..." />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                    <button type="button" onClick={() => setEtape(2)} style={styles.btnSuivant}>
                      Suivant → {config.icon} Détails
                    </button>
                  </div>
                </div>
              )}

              {/* ÉTAPE 2 — DÉTAILS SPÉCIFIQUES */}
              {etape === 2 && (
                <div>
                  {config.champs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                      <div style={{ fontSize: 48 }}>{config.icon}</div>
                      <p style={{ marginTop: 12 }}>Aucun champ spécifique pour ce secteur</p>
                      <p style={{ fontSize: 13, color: '#aaa' }}>Passez directement à l'image</p>
                    </div>
                  ) : (
                    <>
                      <div style={{
                        background: config.bg, borderRadius: 12, padding: '12px 16px',
                        marginBottom: 20, color: config.couleur, fontWeight: 'bold'
                      }}>
                        {config.icon} Caractéristiques spécifiques {config.label}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        {config.champs.map((champ, i) => (
                          <div key={i} style={styles.champGros}>
                            <label style={styles.labelGros}>
                              {champ.icon} {champ.nom}
                            </label>
                            <input type="text"
                              value={champsExtra[champ.nom] || ''}
                              onChange={(e) => setChampsExtra({ ...champsExtra, [champ.nom]: e.target.value })}
                              style={styles.inputGros}
                              placeholder={champ.placeholder} />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                    <button type="button" onClick={() => setEtape(1)} style={styles.btnPrecedent}>
                      ← Retour
                    </button>
                    <button type="button" onClick={() => setEtape(3)} style={styles.btnSuivant}>
                      Suivant → 📸 Image
                    </button>
                  </div>
                </div>
              )}

              {/* ÉTAPE 3 — IMAGE + VALIDATION */}
              {etape === 3 && (
                <div>
                  <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div style={styles.imageBoxGrande}>
                      {imagePreview ? (
                        <img src={imagePreview} alt="produit"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 16 }} />
                      ) : (
                        <div style={{ color: '#888' }}>
                          <div style={{ fontSize: 60 }}>{config.icon}</div>
                          <p style={{ marginTop: 8, fontSize: 14 }}>Cliquer pour ajouter une photo</p>
                          <p style={{ fontSize: 12, color: '#aaa' }}>JPG, PNG — Max 2 MB</p>
                        </div>
                      )}
                      <input type="file" accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files[0];
                          if (f) { setImageFichier(f); setImagePreview(URL.createObjectURL(f)); }
                        }}
                        style={styles.photoInput} />
                    </div>
                    {imagePreview && (
                      <button type="button"
                        onClick={() => { setImagePreview(null); setImageFichier(null); }}
                        style={{ marginTop: 8, background: 'none', border: 'none', color: '#D50000', cursor: 'pointer', fontSize: 13 }}>
                        🗑️ Supprimer l'image
                      </button>
                    )}
                  </div>

                  {/* RÉCAPITULATIF */}
                  <div style={{ background: config.bg, borderRadius: 12, padding: 16, marginBottom: 20 }}>
                    <div style={{ fontWeight: 'bold', color: config.couleur, marginBottom: 8 }}>
                      ✅ Récapitulatif
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                      <div><span style={{ color: '#888' }}>Nom : </span><strong>{form.nom || '—'}</strong></div>
                      <div><span style={{ color: '#888' }}>Prix : </span><strong>{form.prix ? parseInt(form.prix).toLocaleString() + ' F' : '—'}</strong></div>
                      <div><span style={{ color: '#888' }}>Catégorie : </span><strong>{form.categorie || '—'}</strong></div>
                      <div><span style={{ color: '#888' }}>Unité : </span><strong>{form.unite || '—'}</strong></div>
                      {!produitSelectionne && (
                        <div><span style={{ color: '#888' }}>Quantité : </span><strong>{form.quantite || '0'}</strong></div>
                      )}
                      <div><span style={{ color: '#888' }}>Seuil alerte : </span><strong>{form.seuil_alerte || '5'}</strong></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button type="button" onClick={() => setEtape(2)} style={styles.btnPrecedent}>
                      ← Retour
                    </button>
                    <button type="submit" style={styles.btnValider}>
                      {produitSelectionne ? '✅ Sauvegarder les modifications' : '🚀 Créer le produit'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* MODAL APPRO */}
        {modalAppro && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <h3 style={{ color: '#00C853', marginBottom: 8 }}>➕ Approvisionner</h3>
              <p style={{ fontWeight: 'bold', marginBottom: 4 }}>{modalAppro.nom}</p>
              <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
                Stock actuel : <strong style={{ color: '#00C853' }}>{modalAppro.quantite} {modalAppro.unite}</strong>
              </p>
              <div style={styles.champGros}>
                <label style={styles.labelGros}>Quantité à ajouter *</label>
                <input type="number" min="1" value={qteAppro}
                  onChange={(e) => setQteAppro(e.target.value)}
                  style={styles.inputGros} placeholder="Ex: 50" />
              </div>
              <div style={{ ...styles.champGros, marginTop: 12 }}>
                <label style={styles.labelGros}>Motif</label>
                <input type="text" value={motifAppro}
                  onChange={(e) => setMotifAppro(e.target.value)}
                  style={styles.inputGros} placeholder="Livraison fournisseur..." />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button onClick={() => setModalAppro(null)} style={styles.btnPrecedent}>Annuler</button>
                <button onClick={handleApprovisionner} style={{
                  ...styles.btnValider, background: 'linear-gradient(135deg, #00C853, #00838F)'
                }}>➕ Confirmer</button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL PERTE */}
        {modalPerte && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <h3 style={{ color: '#D50000', marginBottom: 8 }}>➖ Enregistrer une Perte</h3>
              <p style={{ fontWeight: 'bold', marginBottom: 4 }}>{modalPerte.nom}</p>
              <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
                Stock actuel : <strong style={{ color: '#D50000' }}>{modalPerte.quantite} {modalPerte.unite}</strong>
              </p>
              <div style={styles.champGros}>
                <label style={styles.labelGros}>Quantité perdue *</label>
                <input type="number" min="1" max={modalPerte.quantite} value={qtePerte}
                  onChange={(e) => setQtePerte(e.target.value)}
                  style={styles.inputGros} placeholder="Ex: 5" />
              </div>
              <div style={{ ...styles.champGros, marginTop: 12 }}>
                <label style={styles.labelGros}>Motif *</label>
                <input type="text" value={motifPerte}
                  onChange={(e) => setMotifPerte(e.target.value)}
                  style={styles.inputGros} placeholder="Produit périmé, casse..." />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button onClick={() => setModalPerte(null)} style={styles.btnPrecedent}>Annuler</button>
                <button onClick={handlePerte} style={{
                  ...styles.btnValider, background: 'linear-gradient(135deg, #D50000, #FF6D00)'
                }}>➖ Confirmer</button>
              </div>
            </div>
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
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  btnModifier: { padding: '5px 10px', background: '#E3F2FD', color: '#2979FF', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnAppro: { padding: '5px 10px', background: '#E8F5E9', color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnPerte: { padding: '5px 10px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  formCard: { background: 'white', borderRadius: 16, padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  formTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 20 },
  champGros: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 },
  labelGros: { fontSize: 14, fontWeight: '700', color: '#333' },
  inputGros: { padding: '14px 16px', borderRadius: 12, border: '2px solid #E0E0E0', fontSize: 15, outline: 'none', width: '100%', boxSizing: 'border-box', transition: 'border 0.2s' },
  imageBoxGrande: { width: 200, height: 200, borderRadius: 16, border: '3px dashed #E0E0E0', overflow: 'hidden', cursor: 'pointer', position: 'relative', background: '#F8F9FA', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' },
  photoInput: { position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' },
  btnSuivant: { padding: '12px 24px', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 },
  btnPrecedent: { padding: '12px 24px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  btnValider: { padding: '14px 32px', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 'bold', fontSize: 15 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'white', borderRadius: 16, padding: 32, width: 420, boxShadow: '0 8px 32px rgba(0,0,0,0.2)' },
};