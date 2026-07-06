import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';

const ROLES = {
  gerant: { label: 'Gérant', icon: '👔', couleur: '#1565C0', bg: '#E3F2FD' },
  serveur: { label: 'Serveur', icon: '🍽️', couleur: '#FF6D00', bg: '#FFF3E0' },
  caissier: { label: 'Caissier', icon: '💰', couleur: '#00838F', bg: '#E0F7FA' },
};

export default function EmployesProprietaire() {
  const { utilisateur, deconnecter } = useAuth();
  const navigate = useNavigate();
  const [employes, setEmployes] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [vue, setVue] = useState('liste');
  const [employeSelectionne, setEmployeSelectionne] = useState(null);
  const [message, setMessage] = useState('');
  const [recherche, setRecherche] = useState('');
  const [filtreEtab, setFiltreEtab] = useState('tous');
  const [filtreRole, setFiltreRole] = useState('tous');
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false);
  const [form, setForm] = useState({
    nom: '', prenom: '', telephone: '',
    mot_de_passe: '', role: 'serveur',
    etablissement_id: '',
    numero_piece_identite: '',
    type_piece_identite: 'CNI',
    contact_urgence_nom: '',
    contact_urgence_tel: ''
  });
  const [photoFichier, setPhotoFichier] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const chargerDonnees = async () => {
    try {
      const [usersRes, etabRes] = await Promise.all([
        API.get('/utilisateurs'),
        API.get('/etablissements')
      ]);
      const tousUsers = usersRes.data.utilisateurs || [];
      console.log('Tous users:', tousUsers);
      const employes = tousUsers.filter(u =>
        ['gerant', 'serveur', 'caissier'].includes(u.role)
      );
      console.log('Employés filtrés:', employes);
      setEmployes(employes);
      setEtablissements(etabRes.data.etablissements || []);
    } catch (err) {
      console.error('Erreur chargement:', err);
    } finally {
      setChargement(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { chargerDonnees(); }, []);

  const handlePhoto = (e) => {
    const fichier = e.target.files[0];
    if (fichier) {
      setPhotoFichier(fichier);
      setPhotoPreview(URL.createObjectURL(fichier));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.keys(form).forEach(key => {
        if (form[key]) formData.append(key, form[key]);
      });
      if (photoFichier) formData.append('photo_profil', photoFichier);

      if (employeSelectionne) {
        const data = Object.fromEntries(formData);
        if (!data.mot_de_passe) delete data.mot_de_passe;
        await API.put('/utilisateurs/' + employeSelectionne.id, data);
        setMessage('✅ Employé modifié avec succès !');
      } else {
        await API.post('/utilisateurs', formData);
        setMessage('✅ Employé créé avec succès !');
      }
      chargerDonnees();
      setVue('liste');
      setEmployeSelectionne(null);
      resetForm();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const handleModifier = (employe) => {
    setEmployeSelectionne(employe);
    setForm({
      nom: employe.nom || '',
      prenom: employe.prenom || '',
      telephone: employe.telephone || '',
      mot_de_passe: '',
      role: employe.role || 'serveur',
      etablissement_id: employe.etablissement_id || '',
      numero_piece_identite: employe.numero_piece_identite || '',
      type_piece_identite: employe.type_piece_identite || 'CNI',
      contact_urgence_nom: employe.contact_urgence_nom || '',
      contact_urgence_tel: employe.contact_urgence_tel || ''
    });
    if (employe.photo_profil) {
      setPhotoPreview('http://localhost:5000/uploads/' +
        employe.photo_profil.replace(/\\/g, '/').split('/').pop());
    }
    setVue('formulaire');
  };

  const handleToggle = async (id, actif) => {
    if (!window.confirm(actif ? 'Désactiver cet employé ?' : 'Réactiver cet employé ?')) return;
    try {
      await API.patch('/utilisateurs/' + id + '/toggle');
      setMessage(actif ? '✅ Employé désactivé !' : '✅ Employé réactivé !');
      chargerDonnees();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Erreur'));
    }
  };

  const resetForm = () => {
    setForm({
      nom: '', prenom: '', telephone: '',
      mot_de_passe: '', role: 'serveur',
      etablissement_id: '',
      numero_piece_identite: '',
      type_piece_identite: 'CNI',
      contact_urgence_nom: '',
      contact_urgence_tel: ''
    });
    setPhotoFichier(null);
    setPhotoPreview(null);
    setAfficherMotDePasse(false);
  };

  const getEtabNom = (id) => {
    const etab = etablissements.find(e => e.id === id);
    return etab ? etab.nom : '—';
  };

  const employesFiltres = employes.filter(e => {
    const matchRecherche = (e.nom + ' ' + e.prenom).toLowerCase()
      .includes(recherche.toLowerCase()) ||
      (e.telephone || '').includes(recherche);
    const matchEtab = filtreEtab === 'tous' ||
      e.etablissement_id === parseInt(filtreEtab);
    const matchRole = filtreRole === 'tous' || e.role === filtreRole;
    return matchRecherche && matchEtab && matchRole;
  });

  const navItems = [
    { icon: '📊', label: 'Dashboard', path: '/proprietaire' },
    { icon: '👥', label: 'Employés', path: '/proprietaire/employes', actif: true },
    { icon: '📦', label: 'Produits', path: '/proprietaire/produits' },
    { icon: '🎁', label: 'Kits', path: '/proprietaire/kits' },
    { icon: '🗄️', label: 'Stocks', path: '/proprietaire/stocks' },
    { icon: '🛒', label: 'Ventes', path: '/proprietaire/ventes' },
  ];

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
          {navItems.map((item, i) => (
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
              <div style={styles.sidebarUserRole}>🏠 Propriétaire</div>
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
            <h1 style={styles.headerTitre}>👥 Mes Employés</h1>
            <p style={styles.headerSousTitre}>
              {employes.length + ' employé(s) • ' +
               employes.filter(e => e.actif).length + ' actifs'}
            </p>
          </div>
          {vue === 'liste' ? (
            <button
              onClick={() => { resetForm(); setEmployeSelectionne(null); setVue('formulaire'); }}
              style={styles.boutonAjouter}>
              + Nouvel Employé
            </button>
          ) : (
            <button onClick={() => setVue('liste')} style={styles.boutonRetour}>
              ← Retour
            </button>
          )}
        </div>

        {/* STATS PAR RÔLE */}
        {vue === 'liste' && (
          <div style={styles.statsGrid}>
            {Object.entries(ROLES).map(([role, config]) => {
              const count = employes.filter(e => e.role === role).length;
              return (
                <div key={role} style={{ ...styles.statCard, background: config.bg }}>
                  <div style={{ fontSize: 24 }}>{config.icon}</div>
                  <div style={{ fontWeight: 'bold', fontSize: 22, color: config.couleur }}>{count}</div>
                  <div style={{ color: '#666', fontSize: 13 }}>{config.label}s</div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── LISTE ── */}
        {vue === 'liste' && (
          <>
            <div style={styles.filtres}>
              <input
                type="text"
                placeholder="🔍 Rechercher par nom ou téléphone..."
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                style={styles.rechercheInput}
              />
              <select
                value={filtreRole}
                onChange={(e) => setFiltreRole(e.target.value)}
                style={styles.filtreSelect}
              >
                <option value="tous">👥 Tous les rôles</option>
                {Object.entries(ROLES).map(([role, config]) => (
                  <option key={role} value={role}>{config.icon + ' ' + config.label}</option>
                ))}
              </select>
              <select
                value={filtreEtab}
                onChange={(e) => setFiltreEtab(e.target.value)}
                style={styles.filtreSelect}
              >
                <option value="tous">🏪 Tous les établissements</option>
                {etablissements.map(e => (
                  <option key={e.id} value={e.id}>{e.nom}</option>
                ))}
              </select>
            </div>

            <div style={styles.section}>
              {employes.length === 0 ? (
                <div style={styles.vide}>
                  <div style={{ fontSize: 48 }}>👥</div>
                  <p style={{ fontWeight: 'bold', fontSize: 16 }}>Aucun employé trouvé</p>
                  <p style={{ color: '#aaa', fontSize: 13 }}>
                    Créez votre premier employé en cliquant sur "+ Nouvel Employé"
                  </p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      {['Photo', 'Employé', 'Rôle', 'Établissement',
                        'Téléphone', 'Statut', 'Actions'].map((h, i) => (
                        <th key={i} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {employesFiltres.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#888' }}>
                          Aucun résultat pour cette recherche
                        </td>
                      </tr>
                    ) : (
                      employesFiltres.map((emp, i) => {
                        const role = ROLES[emp.role] || ROLES.serveur;
                        return (
                          <tr key={emp.id} style={{ background: i % 2 === 0 ? '#F5F7FA' : 'white' }}>
                            <td style={styles.td}>
                              {emp.photo_profil ? (
                                <img
                                  src={'http://localhost:5000/uploads/' +
                                    emp.photo_profil.replace(/\\/g, '/').split('/').pop()}
                                  alt="profil"
                                  style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
                                />
                              ) : (
                                <div style={styles.avatarPlaceholder}>
                                  {(emp.prenom || '?')[0]}{(emp.nom || '?')[0]}
                                </div>
                              )}
                            </td>
                            <td style={styles.td}>
                              <div style={{ fontWeight: 'bold' }}>
                                {emp.prenom + ' ' + emp.nom}
                              </div>
                              {emp.contact_urgence_nom && (
                                <div style={{ color: '#888', fontSize: 11 }}>
                                  {'🆘 ' + emp.contact_urgence_nom}
                                </div>
                              )}
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                padding: '3px 10px', borderRadius: 12,
                                fontSize: 12, fontWeight: 'bold',
                                background: role.bg, color: role.couleur
                              }}>
                                {role.icon + ' ' + role.label}
                              </span>
                            </td>
                            <td style={styles.td}>{getEtabNom(emp.etablissement_id)}</td>
                            <td style={styles.td}>
                              <span style={{ fontFamily: 'monospace' }}>{emp.telephone}</span>
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                padding: '3px 10px', borderRadius: 12,
                                fontSize: 12, fontWeight: 'bold',
                                background: emp.actif ? '#E8F5E9' : '#FFEBEE',
                                color: emp.actif ? '#00C853' : '#D50000'
                              }}>
                                {emp.actif ? '✅ Actif' : '❌ Inactif'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button onClick={() => handleModifier(emp)} style={styles.btnModifier}>
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleToggle(emp.id, emp.actif)}
                                  style={emp.actif ? styles.btnDesactiver : styles.btnActiver}
                                >
                                  {emp.actif ? '🔒' : '🔓'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── FORMULAIRE ── */}
        {vue === 'formulaire' && (
          <div style={styles.formCard}>
            <h2 style={styles.formTitre}>
              {employeSelectionne ? '✏️ Modifier l\'employé' : '➕ Nouvel Employé'}
            </h2>
            <form onSubmit={handleSubmit}>

              {/* IDENTITÉ */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>👤 Identité</div>
                <div style={styles.photoSection}>
                  <div style={styles.photoBox}>
                    {photoPreview ? (
                      <img src={photoPreview} alt="profil"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                    ) : (
                      <div style={styles.photoPlaceholderRond}>
                        <span style={{ fontSize: 36 }}>👤</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={handlePhoto} style={styles.photoInput} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={styles.formGrid}>
                      <div style={styles.champGroupe}>
                        <label style={styles.label}>Prénom *</label>
                        <input type="text" value={form.prenom}
                          onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                          style={styles.input} placeholder="Ex: Moussa" required />
                      </div>
                      <div style={styles.champGroupe}>
                        <label style={styles.label}>Nom *</label>
                        <input type="text" value={form.nom}
                          onChange={(e) => setForm({ ...form, nom: e.target.value })}
                          style={styles.input} placeholder="Ex: Koné" required />
                      </div>
                      <div style={styles.champGroupe}>
                        <label style={styles.label}>📱 Téléphone *</label>
                        <input type="text" value={form.telephone}
                          onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                          style={styles.input} placeholder="+225 07 00 00 00" required />
                      </div>
                      <div style={styles.champGroupe}>
                        <label style={styles.label}>
                          🔑 {employeSelectionne ? 'Nouveau mot de passe' : 'Mot de passe *'}
                        </label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type={afficherMotDePasse ? 'text' : 'password'}
                            value={form.mot_de_passe}
                            onChange={(e) => setForm({ ...form, mot_de_passe: e.target.value })}
                            style={{ ...styles.input, paddingRight: 44 }}
                            placeholder={employeSelectionne ? 'Laisser vide = inchangé' : 'Mot de passe...'}
                            required={!employeSelectionne}
                          />
                          <button type="button"
                            onClick={() => setAfficherMotDePasse(!afficherMotDePasse)}
                            style={styles.btnOeil}>
                            {afficherMotDePasse ? '🙈' : '👁️'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RÔLE & ÉTABLISSEMENT */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🏪 Rôle & Établissement</div>
                <div style={styles.formGrid}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Rôle *</label>
                    <select value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      style={styles.select} required>
                      {Object.entries(ROLES).map(([role, config]) => (
                        <option key={role} value={role}>
                          {config.icon + ' ' + config.label}
                        </option>
                      ))}
                    </select>
                    <div style={{
                      marginTop: 6, padding: '6px 12px',
                      background: ROLES[form.role]?.bg,
                      color: ROLES[form.role]?.couleur,
                      borderRadius: 8, fontSize: 12
                    }}>
                      {form.role === 'gerant' && '👔 Gère produits + stocks + ventes'}
                      {form.role === 'serveur' && '🍽️ Effectue des ventes uniquement'}
                      {form.role === 'caissier' && '💰 Effectue des ventes uniquement'}
                    </div>
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>🏪 Établissement *</label>
                    <select value={form.etablissement_id}
                      onChange={(e) => setForm({ ...form, etablissement_id: e.target.value })}
                      style={styles.select} required>
                      <option value="">Sélectionnez un établissement</option>
                      {etablissements.map(e => (
                        <option key={e.id} value={e.id}>{e.nom}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* PIÈCE D'IDENTITÉ */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🪪 Pièce d'identité</div>
                <div style={styles.formGrid}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Type de pièce</label>
                    <select value={form.type_piece_identite}
                      onChange={(e) => setForm({ ...form, type_piece_identite: e.target.value })}
                      style={styles.select}>
                      <option value="CNI">CNI</option>
                      <option value="Passeport">Passeport</option>
                      <option value="Permis">Permis de conduire</option>
                      <option value="Carte_sejour">Carte de séjour</option>
                    </select>
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Numéro</label>
                    <input type="text" value={form.numero_piece_identite}
                      onChange={(e) => setForm({ ...form, numero_piece_identite: e.target.value })}
                      style={styles.input} placeholder="Ex: CI0123456789" />
                  </div>
                </div>
              </div>

              {/* CONTACT D'URGENCE */}
              <div style={styles.sectionForm}>
                <div style={styles.sectionFormTitre}>🆘 Contact d'urgence</div>
                <div style={styles.formGrid}>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Nom du contact</label>
                    <input type="text" value={form.contact_urgence_nom}
                      onChange={(e) => setForm({ ...form, contact_urgence_nom: e.target.value })}
                      style={styles.input} placeholder="Ex: Marie Koné" />
                  </div>
                  <div style={styles.champGroupe}>
                    <label style={styles.label}>Téléphone</label>
                    <input type="text" value={form.contact_urgence_tel}
                      onChange={(e) => setForm({ ...form, contact_urgence_tel: e.target.value })}
                      style={styles.input} placeholder="+225 07 00 00 00" />
                  </div>
                </div>
              </div>

              <div style={styles.formActions}>
                <button type="button" onClick={() => setVue('liste')} style={styles.btnAnnuler}>
                  Annuler
                </button>
                <button type="submit" style={styles.btnSauvegarder}>
                  {employeSelectionne ? '✅ Sauvegarder' : '🚀 Créer l\'employé'}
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
  sidebar: {
    width: 240, background: '#1A1A2E', display: 'flex',
    flexDirection: 'column', padding: '24px 0',
    position: 'fixed', height: '100vh', overflowY: 'auto'
  },
  sidebarLogo: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '0 24px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  sidebarLogoText: { color: '#FF6D00', fontWeight: 'bold', fontSize: 20 },
  sidebarLogoSub: { color: '#888', fontSize: 12 },
  nav: { padding: '16px 0', flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', color: 'white', cursor: 'pointer', fontSize: 14 },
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
  messageBox: { padding: '12px 20px', borderRadius: 10, marginBottom: 16, fontWeight: 'bold', fontSize: 14 },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20, background: 'white', padding: '20px 24px',
    borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  headerTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', margin: 0 },
  headerSousTitre: { color: '#888', fontSize: 13, margin: '4px 0 0' },
  boutonAjouter: {
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #FF6D00, #FF8F00)',
    color: 'white', border: 'none', borderRadius: 10,
    cursor: 'pointer', fontWeight: 'bold', fontSize: 14
  },
  boutonRetour: {
    padding: '10px 20px', background: '#F5F7FA', color: '#666',
    border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14
  },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 },
  statCard: { padding: 16, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center' },
  filtres: {
    background: 'white', borderRadius: 12, padding: '16px 20px',
    marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    display: 'flex', gap: 12, flexWrap: 'wrap'
  },
  rechercheInput: {
    flex: 1, padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', minWidth: 200
  },
  filtreSelect: {
    padding: '12px 16px', borderRadius: 10,
    border: '2px solid #E0E0E0', fontSize: 13,
    outline: 'none', background: 'white', minWidth: 160
  },
  section: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#1A1A2E' },
  th: { padding: '10px 14px', color: 'white', fontSize: 13, textAlign: 'left', fontWeight: '600' },
  td: { padding: '10px 14px', fontSize: 13, color: '#333', borderBottom: '1px solid #F0F0F0' },
  avatarPlaceholder: {
    width: 40, height: 40, borderRadius: '50%',
    background: 'linear-gradient(135deg, #FF6D00, #FF8F00)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 'bold', fontSize: 14
  },
  btnModifier: { padding: '5px 10px', background: '#E3F2FD', color: '#2979FF', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnDesactiver: { padding: '5px 10px', background: '#FFEBEE', color: '#D50000', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  btnActiver: { padding: '5px 10px', background: '#E8F5E9', color: '#00C853', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 },
  vide: { textAlign: 'center', padding: 40, color: '#888' },
  formCard: { background: 'white', borderRadius: 16, padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  formTitre: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 24 },
  sectionForm: { marginBottom: 24, padding: 20, background: '#F8F9FA', borderRadius: 12, border: '1px solid #E8ECEF' },
  sectionFormTitre: { fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 16 },
  photoSection: { display: 'flex', gap: 20, alignItems: 'flex-start' },
  photoBox: {
    width: 120, height: 120, borderRadius: '50%',
    border: '2px dashed #E0E0E0', overflow: 'hidden',
    cursor: 'pointer', position: 'relative', flexShrink: 0, background: '#F5F7FA'
  },
  photoPlaceholderRond: { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  photoInput: { position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  champGroupe: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#444' },
  input: { padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box' },
  select: { padding: '12px 16px', borderRadius: 10, border: '2px solid #E0E0E0', fontSize: 14, outline: 'none', width: '100%', background: 'white' },
  btnOeil: { position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 },
  formActions: { display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 16 },
  btnAnnuler: { padding: '12px 24px', background: '#F5F7FA', color: '#666', border: '1px solid #E0E0E0', borderRadius: 10, cursor: 'pointer', fontSize: 14 },
  btnSauvegarder: { padding: '12px 28px', background: 'linear-gradient(135deg, #FF6D00, #FF8F00)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 'bold', fontSize: 14 }
};