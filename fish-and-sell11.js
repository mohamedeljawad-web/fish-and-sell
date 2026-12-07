// ==========================================================
//  FISH AND SELL — jeu de pêche 3D en ligne (par Dylan)
//  Un seul fichier : serveur Node (sans dépendances) + page du jeu
//  Lancer : node "fish-and-sell.js"   (Render : PORT automatique)
// ==========================================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'fishandsell-data.json');

// ---------------- DONNÉES DU JEU ----------------
const RARETES = [
  { nom: 'Commun', coul: '#c9c9c9', xp: 5, diff: 1.0 },
  { nom: 'Peu commun', coul: '#5fd35f', xp: 10, diff: 1.3 },
  { nom: 'Rare', coul: '#4aa3ff', xp: 20, diff: 1.7 },
  { nom: 'Épique', coul: '#b45cff', xp: 45, diff: 2.1 },
  { nom: 'Légendaire', coul: '#ffb020', xp: 100, diff: 2.6 },
  { nom: 'Mythique', coul: '#ff4d6d', xp: 250, diff: 3.1 },
  { nom: 'Secret', coul: '#00ffd5', xp: 600, diff: 3.6 }
];
const CHANCES = [50, 25, 13, 7, 3.5, 1.2, 0.3];

// zone : etang / cote / large — moment : jour / nuit / tous — meteo : null ou soleil/nuageux/pluie/brouillard
const POISSONS = [
  // ÉTANG
  { id: 'carpe', nom: 'Carpe Boueuse', r: 0, zone: 'etang', moment: 'tous', meteo: null, kg: [1, 6], prix: 4, coul: '#8a7a4a', taille: 1.0 },
  { id: 'perche', nom: 'Perche Verte', r: 0, zone: 'etang', moment: 'jour', meteo: null, kg: [0.3, 1.5], prix: 12, coul: '#6a9a3a', taille: 0.7 },
  { id: 'gardon', nom: 'Gardon Doré', r: 1, zone: 'etang', moment: 'tous', meteo: null, kg: [0.2, 1], prix: 60, coul: '#d8b040', taille: 0.6 },
  { id: 'brochet', nom: 'Brochet Ronce', r: 2, zone: 'etang', moment: 'tous', meteo: null, kg: [2, 8], prix: 24, coul: '#4a6a3a', taille: 1.3 },
  { id: 'axolotl', nom: 'Axolotl Rose', r: 2, zone: 'etang', moment: 'nuit', meteo: null, kg: [0.1, 0.4], prix: 480, coul: '#f4a0c0', taille: 0.5 },
  { id: 'silure', nom: 'Silure Grognon', r: 3, zone: 'etang', moment: 'nuit', meteo: null, kg: [10, 40], prix: 16, coul: '#5a5040', taille: 1.8 },
  { id: 'koi', nom: 'Carpe Koï Impériale', r: 4, zone: 'etang', moment: 'jour', meteo: 'soleil', kg: [3, 12], prix: 160, coul: '#ff7a30', taille: 1.2 },
  { id: 'esprit', nom: "Esprit de l'Étang", r: 6, zone: 'etang', moment: 'nuit', meteo: 'brouillard', kg: [5, 10], prix: 2700, coul: '#a0f0ff', taille: 1.4 },
  // CÔTE
  { id: 'sardine', nom: 'Sardine Bleue', r: 0, zone: 'cote', moment: 'tous', meteo: null, kg: [0.05, 0.3], prix: 60, coul: '#5a8ad0', taille: 0.5 },
  { id: 'gobie', nom: 'Gobie des Sables', r: 0, zone: 'cote', moment: 'jour', meteo: null, kg: [0.1, 0.5], prix: 30, coul: '#d0b080', taille: 0.5 },
  { id: 'crabe', nom: 'Crabe Corail', r: 1, zone: 'cote', moment: 'tous', meteo: null, kg: [0.3, 2], prix: 30, coul: '#e05030', taille: 0.7 },
  { id: 'bar', nom: 'Bar Argenté', r: 1, zone: 'cote', moment: 'tous', meteo: null, kg: [1, 5], prix: 12, coul: '#c0c8d0', taille: 1.0 },
  { id: 'anchois', nom: 'Anchois de Minuit', r: 1, zone: 'cote', moment: 'nuit', meteo: null, kg: [0.02, 0.1], prix: 600, coul: '#303a70', taille: 0.4 },
  { id: 'raie', nom: 'Raie Tachetée', r: 2, zone: 'cote', moment: 'tous', meteo: null, kg: [4, 15], prix: 13, coul: '#8a7060', taille: 1.4 },
  { id: 'clown', nom: 'Poisson-Clown Rayé', r: 2, zone: 'cote', moment: 'jour', meteo: null, kg: [0.1, 0.3], prix: 600, coul: '#ff8a20', taille: 0.5 },
  { id: 'murene', nom: 'Murène Électrique', r: 3, zone: 'cote', moment: 'tous', meteo: 'pluie', kg: [3, 12], prix: 53, coul: '#d0e030', taille: 1.5 },
  { id: 'poulpe', nom: 'Poulpe Saphir', r: 3, zone: 'cote', moment: 'nuit', meteo: null, kg: [2, 9], prix: 73, coul: '#3050d0', taille: 1.1 },
  { id: 'barracuda', nom: 'Barracuda Fantôme', r: 4, zone: 'cote', moment: 'tous', meteo: 'brouillard', kg: [8, 25], prix: 73, coul: '#d0e0e8', taille: 1.7 },
  { id: 'hippocampe', nom: 'Hippocampe Royal', r: 5, zone: 'cote', moment: 'nuit', meteo: null, kg: [0.1, 0.4], prix: 16000, coul: '#ffd040', taille: 0.6 },
  // LARGE
  { id: 'maquereau', nom: 'Maquereau Rayé', r: 0, zone: 'large', moment: 'tous', meteo: null, kg: [0.3, 2], prix: 8, coul: '#3a7a8a', taille: 0.8 },
  { id: 'thon', nom: 'Petit Thon', r: 0, zone: 'large', moment: 'jour', meteo: null, kg: [2, 8], prix: 3, coul: '#405a90', taille: 1.1 },
  { id: 'lune', nom: 'Poisson-Lune Pâle', r: 1, zone: 'large', moment: 'tous', meteo: null, kg: [5, 30], prix: 2, coul: '#d8d0b0', taille: 1.5 },
  { id: 'espadon', nom: 'Espadon Rouge', r: 2, zone: 'large', moment: 'tous', meteo: null, kg: [20, 80], prix: 2.4, coul: '#c03040', taille: 2.0 },
  { id: 'merou', nom: 'Mérou Grognon', r: 2, zone: 'large', moment: 'tous', meteo: null, kg: [8, 40], prix: 5, coul: '#7a5a3a', taille: 1.6 },
  { id: 'lanterne', nom: 'Poisson-Lanterne', r: 2, zone: 'large', moment: 'nuit', meteo: null, kg: [0.5, 3], prix: 70, coul: '#40e0c0', taille: 0.8 },
  { id: 'thondore', nom: 'Thon Doré', r: 3, zone: 'large', moment: 'jour', meteo: 'soleil', kg: [20, 90], prix: 7.3, coul: '#f0c030', taille: 1.9 },
  { id: 'anguille', nom: 'Anguille Tempête', r: 4, zone: 'large', moment: 'tous', meteo: 'pluie', kg: [5, 20], prix: 96, coul: '#6050a0', taille: 1.7 },
  { id: 'requin', nom: 'Requin-Marteau Royal', r: 4, zone: 'large', moment: 'tous', meteo: null, kg: [80, 300], prix: 6.3, coul: '#708090', taille: 2.6 },
  { id: 'calmar', nom: 'Calmar des Abysses', r: 5, zone: 'large', moment: 'nuit', meteo: null, kg: [30, 120], prix: 53, coul: '#802050', taille: 2.2 },
  { id: 'dragon', nom: 'Dragon de Mer Corail', r: 5, zone: 'large', moment: 'tous', meteo: 'nuageux', kg: [10, 40], prix: 160, coul: '#ff5070', taille: 1.8 },
  { id: 'roi', nom: 'Le Roi des Marées', r: 6, zone: 'large', moment: 'tous', meteo: 'pluie', kg: [200, 600], prix: 50, coul: '#2040a0', taille: 3.0 },
  { id: 'baleine', nom: 'Baleine Étoilée', r: 6, zone: 'large', moment: 'nuit', meteo: null, kg: [500, 1500], prix: 20, coul: '#203060', taille: 3.4 },
  // ÎLE BRAISE (volcan)
  { id: 'cendre', nom: 'Poisson-Cendre', r: 0, zone: 'braise', moment: 'tous', meteo: null, kg: [0.3, 2], prix: 14, coul: '#5a5a5a', taille: 0.7 },
  { id: 'truitebraise', nom: 'Truite de Braise', r: 0, zone: 'braise', moment: 'jour', meteo: null, kg: [0.5, 3], prix: 9, coul: '#d0602a', taille: 0.8 },
  { id: 'carpemagma', nom: 'Carpe Magma', r: 1, zone: 'braise', moment: 'tous', meteo: null, kg: [2, 8], prix: 8, coul: '#ff4a1a', taille: 1.0 },
  { id: 'obsidienne', nom: "Raie d'Obsidienne", r: 2, zone: 'braise', moment: 'tous', meteo: null, kg: [5, 20], prix: 10, coul: '#202028', taille: 1.4 },
  { id: 'salamandre', nom: 'Anguille Salamandre', r: 3, zone: 'braise', moment: 'nuit', meteo: null, kg: [3, 10], prix: 65, coul: '#ff7a00', taille: 1.5 },
  { id: 'phenix', nom: 'Poisson-Phénix', r: 4, zone: 'braise', moment: 'jour', meteo: 'soleil', kg: [4, 12], prix: 150, coul: '#ffb030', taille: 1.2 },
  { id: 'cracheur', nom: 'Dragon Cracheur de Lave', r: 5, zone: 'braise', moment: 'tous', meteo: null, kg: [40, 120], prix: 48, coul: '#c02000', taille: 2.2 },
  { id: 'coeurvolcan', nom: 'Cœur du Volcan', r: 6, zone: 'braise', moment: 'nuit', meteo: null, kg: [20, 60], prix: 600, coul: '#ff2a00', taille: 1.8 },
  // ÎLE GIVRE (glace)
  { id: 'morue', nom: 'Morue des Glaces', r: 0, zone: 'givre', moment: 'tous', meteo: null, kg: [1, 6], prix: 4, coul: '#a0b8c8', taille: 0.9 },
  { id: 'hareng', nom: 'Hareng Gelé', r: 0, zone: 'givre', moment: 'tous', meteo: null, kg: [0.2, 1], prix: 20, coul: '#c8d8e8', taille: 0.6 },
  { id: 'saumon', nom: 'Saumon Polaire', r: 1, zone: 'givre', moment: 'tous', meteo: null, kg: [3, 10], prix: 6, coul: '#f08070', taille: 1.1 },
  { id: 'narval', nom: 'Petit Narval', r: 2, zone: 'givre', moment: 'tous', meteo: null, kg: [20, 60], prix: 3, coul: '#d0d8e0', taille: 1.9 },
  { id: 'cristal', nom: 'Poisson-Cristal', r: 3, zone: 'givre', moment: 'nuit', meteo: null, kg: [0.5, 2], prix: 320, coul: '#a0f0ff', taille: 0.7 },
  { id: 'orque', nom: 'Bébé Orque', r: 4, zone: 'givre', moment: 'tous', meteo: null, kg: [100, 300], prix: 6, coul: '#202028', taille: 2.4 },
  { id: 'aurore', nom: 'Poisson-Aurore', r: 5, zone: 'givre', moment: 'nuit', meteo: null, kg: [2, 6], prix: 1200, coul: '#60ffb0', taille: 1.0 },
  { id: 'leviathan', nom: 'Léviathan des Neiges', r: 6, zone: 'givre', moment: 'tous', meteo: 'brouillard', kg: [300, 800], prix: 32, coul: '#e8f4ff', taille: 3.2 },
  // MARAIS BRUMEUX
  { id: 'chatvase', nom: 'Poisson-Chat Vaseux', r: 0, zone: 'marais', moment: 'tous', meteo: null, kg: [1, 5], prix: 4, coul: '#6a6040', taille: 1.0 },
  { id: 'tetard', nom: 'Têtard Géant', r: 0, zone: 'marais', moment: 'tous', meteo: null, kg: [0.1, 0.6], prix: 30, coul: '#4a5a30', taille: 0.5 },
  { id: 'brocroco', nom: 'Brochet-Crocodile', r: 1, zone: 'marais', moment: 'tous', meteo: null, kg: [3, 12], prix: 5, coul: '#5a6a40', taille: 1.4 },
  { id: 'luciole', nom: 'Poisson-Luciole', r: 2, zone: 'marais', moment: 'nuit', meteo: null, kg: [0.2, 0.8], prix: 220, coul: '#d0ff40', taille: 0.5 },
  { id: 'serpent', nom: 'Serpent des Marais', r: 3, zone: 'marais', moment: 'tous', meteo: 'pluie', kg: [5, 15], prix: 38, coul: '#3a5a20', taille: 1.7 },
  { id: 'sorciere', nom: 'Poisson-Sorcière', r: 4, zone: 'marais', moment: 'tous', meteo: 'brouillard', kg: [2, 8], prix: 240, coul: '#8040a0', taille: 1.0 },
  { id: 'hydre', nom: 'Hydre Moussue', r: 5, zone: 'marais', moment: 'nuit', meteo: null, kg: [30, 90], prix: 65, coul: '#2a6a3a', taille: 2.2 },
  { id: 'roifantome', nom: 'Roi Fantôme du Marais', r: 6, zone: 'marais', moment: 'nuit', meteo: 'brouillard', kg: [50, 150], prix: 200, coul: '#c0ffd0', taille: 2.4 },
  // RÉCIF PERDU
  { id: 'demoiselle', nom: 'Demoiselle Bleue', r: 0, zone: 'recif', moment: 'tous', meteo: null, kg: [0.05, 0.2], prix: 70, coul: '#3080ff', taille: 0.4 },
  { id: 'perroquet', nom: 'Poisson-Perroquet', r: 1, zone: 'recif', moment: 'tous', meteo: null, kg: [1, 4], prix: 14, coul: '#30d0a0', taille: 0.9 },
  { id: 'tortue', nom: 'Tortue Corail', r: 2, zone: 'recif', moment: 'tous', meteo: null, kg: [10, 40], prix: 5, coul: '#609040', taille: 1.3 },
  { id: 'mantaroyale', nom: 'Manta Royale', r: 3, zone: 'recif', moment: 'tous', meteo: null, kg: [80, 250], prix: 2.5, coul: '#304060', taille: 2.2 },
  { id: 'requintigre', nom: 'Requin-Tigre', r: 4, zone: 'recif', moment: 'tous', meteo: null, kg: [150, 400], prix: 4.5, coul: '#808870', taille: 2.6 },
  { id: 'huitre', nom: 'Huître Perle-Lune', r: 5, zone: 'recif', moment: 'nuit', meteo: null, kg: [1, 3], prix: 2000, coul: '#f0f0ff', taille: 0.6 },
  { id: 'kraken', nom: 'Le Petit Kraken', r: 6, zone: 'recif', moment: 'tous', meteo: 'pluie', kg: [300, 900], prix: 28, coul: '#602040', taille: 3.0 },
  // ÎLE PRÉHISTORIQUE
  { id: 'trilobite', nom: 'Trilobite Géant', r: 0, zone: 'prehisto', moment: 'tous', meteo: null, kg: [0.5, 3], prix: 9, coul: '#8a7050', taille: 0.7 },
  { id: 'fossile', nom: 'Poisson-Fossile', r: 0, zone: 'prehisto', moment: 'tous', meteo: null, kg: [1, 5], prix: 5, coul: '#a89a80', taille: 0.9 },
  { id: 'ammonite', nom: 'Ammonite Spirale', r: 1, zone: 'prehisto', moment: 'tous', meteo: null, kg: [1, 6], prix: 9, coul: '#c8a070', taille: 0.8 },
  { id: 'coelacanthe', nom: 'Cœlacanthe Ancien', r: 2, zone: 'prehisto', moment: 'tous', meteo: null, kg: [20, 80], prix: 2.5, coul: '#3a4a7a', taille: 1.8 },
  { id: 'anomalo', nom: 'Anomalocaris', r: 3, zone: 'prehisto', moment: 'nuit', meteo: null, kg: [5, 20], prix: 30, coul: '#c05a3a', taille: 1.5 },
  { id: 'dunkleo', nom: 'Dunkléostée Cuirassé', r: 4, zone: 'prehisto', moment: 'tous', meteo: null, kg: [300, 900], prix: 2, coul: '#5a5a50', taille: 2.8 },
  { id: 'plesio', nom: 'Bébé Plésiosaure', r: 5, zone: 'prehisto', moment: 'tous', meteo: 'pluie', kg: [80, 250], prix: 25, coul: '#4a7a6a', taille: 2.6 },
  { id: 'megalodon', nom: 'Mégalodon', r: 6, zone: 'mega', moment: 'tous', meteo: null, kg: [2000, 6000], prix: 8, coul: '#59646f', taille: 4.0, evenement: 'mega' },
  { id: 'megaancien', nom: 'Mégalodon Ancien', r: 6, zone: 'mega', moment: 'tous', meteo: null, kg: [5000, 12000], prix: 10, coul: '#2a3f8a', taille: 4.6, evenement: 'mega' },
  { id: 'megafantome', nom: 'Mégalodon Fantôme', r: 6, zone: 'mega', moment: 'tous', meteo: null, kg: [3000, 9000], prix: 30, coul: '#cfeff8', taille: 4.3, evenement: 'mega' },
  // ROCHER DES ABYSSES
  { id: 'grenadier', nom: 'Grenadier des Profondeurs', r: 0, zone: 'abysses', moment: 'tous', meteo: null, kg: [1, 4], prix: 7, coul: '#4a4a5a', taille: 0.9 },
  { id: 'isopode', nom: 'Isopode Géant', r: 1, zone: 'abysses', moment: 'tous', meteo: null, kg: [1, 3], prix: 18, coul: '#b0a090', taille: 0.8 },
  { id: 'vipere', nom: 'Poisson-Vipère', r: 2, zone: 'abysses', moment: 'nuit', meteo: null, kg: [0.3, 1.5], prix: 140, coul: '#2a2a3a', taille: 0.8 },
  { id: 'baudroie', nom: 'Baudroie Lumineuse', r: 3, zone: 'abysses', moment: 'tous', meteo: null, kg: [5, 25], prix: 27, coul: '#3a3040', taille: 1.3 },
  { id: 'lutin', nom: 'Requin Lutin', r: 4, zone: 'abysses', moment: 'nuit', meteo: null, kg: [100, 300], prix: 6, coul: '#d8a8b0', taille: 2.4 },
  // GOUFFRE DU KRAKEN (débloqué par les épreuves)
  { id: 'crevetteab', nom: 'Crevette Abyssale', r: 0, zone: 'gouffre', moment: 'tous', meteo: null, kg: [0.05, 0.3], prix: 120, coul: '#e05a5a', taille: 0.4 },
  { id: 'ombre', nom: 'Poisson-Ombre', r: 2, zone: 'gouffre', moment: 'tous', meteo: null, kg: [2, 8], prix: 30, coul: '#1a1a2a', taille: 1.1 },
  { id: 'anguillegouffre', nom: 'Anguille du Gouffre', r: 3, zone: 'gouffre', moment: 'tous', meteo: null, kg: [10, 30], prix: 22, coul: '#3a1a4a', taille: 1.8 },
  { id: 'colossal', nom: 'Calmar Colossal', r: 5, zone: 'gouffre', moment: 'tous', meteo: null, kg: [200, 500], prix: 18, coul: '#a03040', taille: 3.0 },
  { id: 'grandkraken', nom: 'Le Kraken', r: 6, zone: 'gouffre', moment: 'tous', meteo: null, kg: [5000, 12000], prix: 6, coul: '#4a1a5a', taille: 4.5, evenement: 'kraken' },
  { id: 'krakenancien', nom: 'Kraken Ancien', r: 6, zone: 'gouffre', moment: 'tous', meteo: null, kg: [15000, 30000], prix: 9, coul: '#2a4a2a', taille: 5.0, evenement: 'kraken' },
  // CASIERS (crustacés)
  { id: 'crabevert', nom: 'Crabe Vert', r: 0, zone: 'casier', moment: 'tous', meteo: null, kg: [0.2, 1], prix: 25, coul: '#5a8a3a', taille: 0.6 },
  { id: 'crevettetigre', nom: 'Crevette Tigrée', r: 0, zone: 'casier', moment: 'tous', meteo: null, kg: [0.05, 0.2], prix: 90, coul: '#e8904a', taille: 0.4 },
  { id: 'ecrevisse', nom: 'Écrevisse Rouge', r: 1, zone: 'casier', moment: 'tous', meteo: null, kg: [0.1, 0.5], prix: 90, coul: '#c83a2a', taille: 0.5 },
  { id: 'homardbleu', nom: 'Homard Bleu', r: 2, zone: 'casier', moment: 'tous', meteo: null, kg: [1, 5], prix: 45, coul: '#2a5ac8', taille: 0.9 },
  { id: 'araignee', nom: 'Crabe Araignée', r: 3, zone: 'casier', moment: 'tous', meteo: null, kg: [3, 12], prix: 40, coul: '#c87a4a', taille: 1.2 },
  { id: 'langouste', nom: 'Langouste Royale', r: 4, zone: 'casier', moment: 'tous', meteo: null, kg: [2, 8], prix: 180, coul: '#d8502a', taille: 1.0 },
  { id: 'crabeancien', nom: 'Crabe Doré Ancien', r: 5, zone: 'casier', moment: 'tous', meteo: null, kg: [5, 15], prix: 300, coul: '#ffc83a', taille: 1.2 },
  { id: 'homardfantome', nom: 'Homard Fantôme', r: 6, zone: 'casier', moment: 'nuit', meteo: null, kg: [5, 20], prix: 1200, coul: '#c8f0ff', taille: 1.3 },
  // POISSONS ERRANTS (harpon, sous l'eau)
  { id: 'thonerrant', nom: 'Thon Errant', r: 1, zone: 'errant', moment: 'tous', meteo: null, kg: [5, 20], prix: 3, coul: '#3a5a9a', taille: 1.2 },
  { id: 'merouvagabond', nom: 'Mérou Vagabond', r: 2, zone: 'errant', moment: 'tous', meteo: null, kg: [10, 40], prix: 4, coul: '#8a6a4a', taille: 1.5 },
  { id: 'espadonnomade', nom: 'Espadon Nomade', r: 3, zone: 'errant', moment: 'tous', meteo: null, kg: [30, 90], prix: 6, coul: '#5a6a9a', taille: 2.0 },
  { id: 'raiespectrale', nom: 'Raie Spectrale', r: 4, zone: 'errant', moment: 'tous', meteo: null, kg: [20, 70], prix: 20, coul: '#a0c0ff', taille: 1.8 },
  { id: 'baleineerrante', nom: 'Baleine Voyageuse', r: 5, zone: 'errant', moment: 'tous', meteo: null, kg: [800, 2000], prix: 3, coul: '#3a4a6a', taille: 3.2 }
];
const OBJETS = [
  { id: 'casier', nom: 'Casier à crabes', prix: 60, desc: 'Pose-le dans l\'eau (touche 7), reviens dans 3 minutes et relève-le pour attraper des crustacés.', stack: true },
  { id: 'planeur', nom: 'Planeur', prix: 3000, desc: 'Saute puis appuie ENCORE sur ESPACE en l\'air : le planeur s\'ouvre tout de suite ! (rappuie pour le fermer)' },
  { id: 'plongee', nom: 'Équipement de plongée', prix: 2500, desc: 'Quand tu nages, appuie sur G pour plonger sous l\'eau (attention à l\'oxygène !).' },
  { id: 'harpon', nom: 'Harpon', prix: 6000, desc: 'Sous l\'eau, vise un poisson errant et clique pour le harponner.' },
  { id: 'radar', nom: 'Radar à poissons', prix: 8000, desc: 'Dessine les zones de pêche autour de toi sur l\'eau, avec les poissons les plus rares de chaque zone et où les attraper (touche 9).' }
];
const OMAP = Object.fromEntries(OBJETS.map(o => [o.id, o]));
const QUETES_MODELES = [
  { type: 'zone', zones: ['cote', 'etang', 'large'], n: [4, 7], gain: 150, txt: z => 'Attrape {n} poissons : ' + NOMS_ZONES[z] },
  { type: 'zone', zones: ['braise', 'givre', 'marais', 'recif', 'prehisto'], n: [3, 5], gain: 600, txt: z => 'Attrape {n} poissons : ' + NOMS_ZONES[z] },
  { type: 'rarete', r: 2, n: [1, 3], gain: 400, txt: () => 'Attrape {n} poisson(s) Rare ou mieux' },
  { type: 'rarete', r: 3, n: [1, 1], gain: 1200, txt: () => 'Attrape un poisson Épique ou mieux' },
  { type: 'nuit', n: [3, 5], gain: 300, txt: () => 'Attrape {n} poissons pendant la nuit' },
  { type: 'vendre', n: [500, 3000], gain: 250, txt: () => 'Vends pour {n} $ de poissons' },
  { type: 'casier', n: [2, 4], gain: 300, txt: () => 'Relève {n} casiers à crabes' },
  { type: 'mutation', n: [1, 1], gain: 900, txt: () => 'Attrape un poisson avec une mutation ou Brillant' }
];
const NOMS_ZONES = { etang: "l'Étang", cote: 'la Côte', large: 'la pleine mer', braise: "l'Île Braise", givre: "l'Île Givre", marais: 'le Marais Brumeux', recif: 'le Récif Perdu', prehisto: "l'Île Préhistorique" };
const ZONES = ['etang', 'cote', 'large', 'braise', 'givre', 'marais', 'recif', 'prehisto', 'mega', 'abysses', 'gouffre'];
const VARIANTES = [{ id: 'scint', nom: 'Scintillant', chance: 0.015, mult: 3 }, { id: 'brillant', nom: 'Brillant', chance: 0.045, mult: 1.8 }];
const PMAP = Object.fromEntries(POISSONS.map(p => [p.id, p]));

// lure = vitesse pour que ça morde, control = taille de la barre, resil = résistance, chance = poissons rares
const CANNES = [
  { id: 'bambou', nom: 'Canne en Bambou', prix: 0, niv: 1, lure: 1.0, control: 0.20, resil: 0, chance: 0, coul: '#c8a060', lieu: 'depart' },
  { id: 'pecheur', nom: 'Canne du Pêcheur', prix: 300, niv: 1, lure: 1.15, control: 0.23, resil: 5, chance: 10, coul: '#9a6a3a', lieu: 'depart' },
  { id: 'carbone', nom: 'Canne Carbone', prix: 1500, niv: 3, lure: 1.3, control: 0.26, resil: 10, chance: 25, coul: '#333840', lieu: 'depart' },
  { id: 'corail', nom: 'Canne Corail', prix: 5000, niv: 6, lure: 1.45, control: 0.28, resil: 15, chance: 45, coul: '#ff6f61', lieu: 'depart' },
  { id: 'magma', nom: 'Canne Magma', prix: 9000, niv: 8, lure: 1.5, control: 0.29, resil: 30, chance: 55, coul: '#ff5a1a', lieu: 'braise' },
  { id: 'givre', nom: 'Canne de Givre', prix: 12000, niv: 9, lure: 1.7, control: 0.27, resil: 18, chance: 60, coul: '#9fe0ff', lieu: 'givre' },
  { id: 'tempete', nom: 'Canne Tempête', prix: 15000, niv: 10, lure: 1.6, control: 0.30, resil: 20, chance: 70, coul: '#7a6cff', lieu: 'depart' },
  { id: 'marecage', nom: 'Canne des Marais', prix: 25000, niv: 12, lure: 1.65, control: 0.32, resil: 22, chance: 90, coul: '#4a8a3a', lieu: 'marais' },
  { id: 'abyssale', nom: 'Canne Abyssale', prix: 50000, niv: 15, lure: 1.8, control: 0.33, resil: 25, chance: 110, coul: '#202a60', lieu: 'recif' },
  { id: 'etoile', nom: 'Canne Étoile', prix: 150000, niv: 22, lure: 2.1, control: 0.36, resil: 35, chance: 160, coul: '#ffe066', lieu: 'recif' },
  // cannes spéciales : pas en boutique normale
  { id: 'naufrage', nom: 'Canne du Naufragé', prix: 0, niv: 1, lure: 1.35, control: 0.27, resil: 12, chance: 35, coul: '#8a7a60', lieu: 'cachee', comment: '??? Une canne mystérieuse… personne ne sait où elle est.' },
  { id: 'megalo', nom: 'Canne Mégalodon', prix: 80000, niv: 1, lure: 1.75, control: 0.31, resil: 45, chance: 100, coul: '#7a8590', lieu: 'prehisto', condition: 'megalodon', comment: 'Seuls ceux qui ont vaincu un Mégalodon peuvent l\'acheter.' },
  { id: 'ancestrale', nom: 'Canne Ancestrale', prix: 0, niv: 1, lure: 1.9, control: 0.35, resil: 30, chance: 130, coul: '#4ad0c0', lieu: 'recompense', comment: '??? Une légende raconte qu\'un gardien la protège…' },
  { id: 'lane', nom: 'Canne de Lane', prix: 0, niv: 1, lure: 99, control: 1, resil: 100, chance: 999999, coul: '#8f8984', lieu: 'admin', instant: true, comment: '👑 La canne du Créateur. Le poisson mord tout de suite, chance infinie.' },
  { id: 'krakenrod', nom: 'Canne du Kraken', prix: 0, niv: 1, lure: 2.0, control: 0.38, resil: 50, chance: 180, coul: '#6a2a8a', lieu: 'recompense', comment: '??? On dit qu\'elle appartient à une créature des profondeurs…' }
];
const BATEAUX = [
  { id: 'barque', nom: 'Barque', prix: 600, niv: 1, vitesse: 11, virage: 1.4, desc: 'Petite barque en bois, parfaite pour commencer' },
  { id: 'moteur', nom: 'Bateau à moteur', prix: 3500, niv: 1, vitesse: 19, virage: 1.5, desc: 'Plus rapide, avec une petite cabine' },
  { id: 'vedette', nom: 'Vedette rapide', prix: 14000, niv: 1, vitesse: 30, virage: 1.8, desc: 'Fonce sur les vagues !' },
  { id: 'yacht', nom: 'Yacht de luxe', prix: 60000, niv: 1, vitesse: 26, virage: 1.1, desc: 'Grand, beau et confortable' }
];
const BMAP = Object.fromEntries(BATEAUX.map(b => [b.id, b]));
const ENCHANTS = [
  { id: 'chanceux', nom: 'Chanceux', desc: '+40 chance', chance: 40 },
  { id: 'eclair', nom: 'Éclair', desc: 'Ça mord 30 % plus vite', lure: 0.3 },
  { id: 'costaud', nom: 'Costaud', desc: '+20 force', resil: 20 },
  { id: 'large', nom: 'Grande Barre', desc: 'Barre du mini-jeu plus grande', control: 0.04 },
  { id: 'tresor', nom: 'Trésor', desc: 'Poissons vendus 25 % plus cher', valeur: 0.25 },
  { id: 'mutant', nom: 'Mutant', desc: 'Mutations 3 fois plus fréquentes', mut: 3 }
];
const EMAP = Object.fromEntries(ENCHANTS.map(e => [e.id, e]));
const PRIX_RELIQUE = 8000;
const CMAP = Object.fromEntries(CANNES.map(c => [c.id, c]));

const APPATS = [
  { id: 'ver', nom: 'Ver de terre', prix: 15, qte: 10, lure: 0.10, chance: 0, desc: 'Ça mord plus vite' },
  { id: 'crevette', nom: 'Crevette', prix: 50, qte: 10, lure: 0, chance: 20, desc: '+20 chance' },
  { id: 'calmar', nom: 'Morceau de calmar', prix: 180, qte: 10, lure: 0.05, chance: 50, desc: '+50 chance, un peu plus rapide' },
  { id: 'dore', nom: 'Appât Doré', prix: 700, qte: 5, lure: 0.15, chance: 120, desc: '+120 chance, plus rapide' }
];
const AMAP = Object.fromEntries(APPATS.map(a => [a.id, a]));

const TOTEMS = [
  { id: 'soleil', nom: 'Totem Soleil', prix: 2000, desc: 'Fait venir le jour et le beau temps' },
  { id: 'lune', nom: 'Totem Lune', prix: 2000, desc: 'Fait venir la nuit' },
  { id: 'pluie', nom: 'Totem Pluie', prix: 1500, desc: 'Fait tomber la pluie' },
  { id: 'brume', nom: 'Totem Brume', prix: 1500, desc: 'Fait venir le brouillard' },
  { id: 'journuit', nom: 'Totem Jour/Nuit', prix: 2500, desc: 'Le jour devient la nuit (et la nuit devient le jour). Fait venir le Mégalodon et le Kraken plus vite !' },
  { id: 'eclipse', nom: 'Totem Éclipse', prix: 9000, desc: 'À utiliser APRÈS un Totem Jour/Nuit. Une éclipse recouvre le ciel jusqu\'à ce qu\'un Mégalodon… spécial apparaisse 👻' }
];
const TMAP = Object.fromEntries(TOTEMS.map(t => [t.id, t]));

const MUTATIONS = [
  { id: 'geant', nom: 'Géant', chance: 0.02, mult: 1, poids: 3 },
  { id: 'albinos', nom: 'Albinos', chance: 0.03, mult: 1.5, poids: 1 },
  { id: 'dore', nom: 'Doré', chance: 0.01, mult: 3, poids: 1 },
  { id: 'arcenciel', nom: 'Arc-en-ciel', chance: 0.003, mult: 6, poids: 1 }
];

const SAC_MAX = 80;
// ===== CRÉATEUR / ADMINS =====
const CREATEUR = 'dylan_lane';
const CODE_HASH = '0cdacf9e5c478810f45a655641cacc19aa48af8ef5e3d68f39845f9189d07b7e';
function codeOK(code) { return crypto.createHash('sha256').update('fishandsell:' + String(code || '').trim().toUpperCase()).digest('hex') === CODE_HASH; }
function role(u) { if (!u) return ''; if (u.nom.toLowerCase() === CREATEUR && u.createurOK) return 'createur'; if (u.admin) return 'admin'; return ''; }
function banInfo(u) {
  if (!u || !u.ban) return null;
  if (u.ban.fin && Date.now() > u.ban.fin) { u.ban = null; sauver(); return null; }
  return u.ban;
}
function texteBan(b) { return b.fin ? '⛔ Tu es banni jusqu\'au ' + new Date(b.fin).toLocaleString('fr-FR', { timeZone: 'UTC' }) + ' (UTC)' + (b.raison ? ' — ' + b.raison : '') : '⛔ Tu es banni définitivement' + (b.raison ? ' — ' + b.raison : ''); }
function deconnecterTout(nom) { for (const t in DB.tokens) if (DB.tokens[t].toLowerCase() === nom.toLowerCase()) delete DB.tokens[t]; delete enLigne[nom]; delete srvDe[nom.toLowerCase()]; }
// ===== SERVEURS DE 25 JOUEURS =====
const MAX_SRV = 25;
const srvDe = {}; // nom (minuscule) -> numéro de serveur
function compteSrv(n) { let c = 0; for (const k in enLigne) if (enLigne[k].srv === n) c++; return c; }
function choisirSrv(nom, voulu) {
  const k = nom.toLowerCase();
  if (voulu && compteSrv(voulu) < MAX_SRV) return srvDe[k] = voulu;
  if (srvDe[k] && (enLigne[nom] || compteSrv(srvDe[k]) < MAX_SRV)) return srvDe[k];
  for (let n = 1; ; n++) if (compteSrv(n) < MAX_SRV) return srvDe[k] = n;
}
// ===== BOOST DE CHANCE (événement admin) =====
let boost = { mult: 1, fin: 0 };
function boostActif() { return Date.now() < boost.fin ? boost.mult : 1; }
const OFFRANDE = ['poulpe', 'murene', 'obsidienne'];
const CASIER_MS = 3 * 60 * 1000;
// ajoute une prise : sac, carnet (avec variantes), xp, quête
function ajouterPrise(u, f, zone) {
  const p = PMAP[f.id];
  u.sac.push(f);
  f._nouveau = !u.carnet[f.id];
  const c = u.carnet[f.id] || { n: 0, max: 0, b: 0, s: 0 }; c.n++; if (f.kg > c.max) c.max = f.kg;
  if (f.vari === 'brillant') c.b = (c.b || 0) + 1; if (f.vari === 'scint') c.s = (c.s || 0) + 1;
  u.carnet[f.id] = c;
  u._avant = niveauDe(u.xp); u.xp += RARETES[p.r].xp;
  const q = u.quete;
  if (q && !q.fini) {
    if (q.type === 'zone' && zone === q.zone) q.fait++;
    if (q.type === 'rarete' && p.r >= q.r) q.fait++;
    if (q.type === 'nuit' && !estJour()) q.fait++;
    if (q.type === 'mutation' && (f.mut || f.vari)) q.fait++;
    if (q.fait >= q.n) { q.fait = q.n; q.fini = true; }
  }
}
function avancerQuete(u, type, n) { const q = u.quete; if (q && !q.fini && q.type === type) { q.fait += n; if (q.fait >= q.n) { q.fait = q.n; q.fini = true; } } }
const FLAMMES = ['braise', 'givre', 'marais', 'recif'];
function verifQuetes(u) {
  const q = u.quetes;
  if (!q.gouffre && q.offrande && q.flammes.length >= 4 && q.chant) {
    q.gouffre = true; if (!u.cannes.includes('ancestrale')) u.cannes.push('ancestrale');
    annoncer('🌀 ' + u.nom + ' a réussi les 3 épreuves et ouvert le Gouffre du Kraken !');
  }
}
function niveauDe(xp) { return 1 + Math.floor(Math.sqrt(xp / 40)); }
function xpPourNiveau(n) { return (n - 1) * (n - 1) * 40; }

// ---------------- MONDE (heure + météo, pareil pour tout le monde) ----------------
const JOUR_MS = 12 * 60 * 1000; // une journée = 12 minutes
let todOffset = 0;
function heure() { return (((Date.now() + todOffset) % JOUR_MS + JOUR_MS) % JOUR_MS) / JOUR_MS * 24; }
function estJour() { const h = heure(); return h >= 6 && h < 19; }
function mettreHeure(h) {
  const now = Date.now();
  todOffset = ((h / 24 * JOUR_MS - (now % JOUR_MS)) % JOUR_MS + JOUR_MS) % JOUR_MS;
}
mettreHeure(9);
let meteo = 'soleil', meteoFin = Date.now() + 4 * 60000;
let annonces = []; // {t, txt}
function annoncer(txt) { annonces.push({ t: Date.now(), txt }); if (annonces.length > 30) annonces.shift(); }
const TEXTE_METEO = {
  soleil: '☀️ Le soleil brille !', nuageux: '☁️ Le ciel se couvre…',
  pluie: '🌧️ Il commence à pleuvoir ! Des poissons spéciaux sortent…', brouillard: '🌫️ Un brouillard mystérieux tombe…'
};
function majMeteo() {
  if (Date.now() < meteoFin) return;
  const choix = [['soleil', 40], ['nuageux', 25], ['pluie', 20], ['brouillard', 15]];
  let tot = 0; for (const c of choix) tot += c[1];
  let r = Math.random() * tot, m = 'soleil';
  for (const c of choix) { r -= c[1]; if (r <= 0) { m = c[0]; break; } }
  meteoFin = Date.now() + (3 + Math.random() * 3) * 60000;
  if (m !== meteo) { meteo = m; annoncer(TEXTE_METEO[m]); }
}
setInterval(majMeteo, 5000);
// MÉGALODON : il rôde autour de l'Île Préhistorique pendant 4 minutes, toutes les ~12 minutes
// variantes : normal 75 %, Ancien 25 %, Fantôme seulement pendant une ÉCLIPSE (Totem Jour/Nuit puis Totem Éclipse)
const PREHISTO = { x: 30, z: -360 };
const NOM_MEGA = { normal: 'MÉGALODON', ancien: 'MÉGALODON ANCIEN', fantome: 'MÉGALODON FANTÔME' };
let mega = { actif: false, x: 0, z: 0, fin: 0, prochain: Date.now() + 4 * 60000, variante: 'normal' };
let eclipse = false, dernierJourNuit = 0;
function lancerMega(variante) {
  const a = Math.random() * Math.PI * 2;
  mega = { actif: true, x: Math.round(clamp(PREHISTO.x + Math.cos(a) * 75, -395, 395)), z: Math.round(clamp(PREHISTO.z + Math.sin(a) * 75, -395, 395)), fin: Date.now() + 4 * 60000, prochain: 0, variante };
  annoncer((variante === 'fantome' ? '👻' : '🦈') + " ALERTE : le " + NOM_MEGA[variante] + " rôde près de l'Île Préhistorique ! Cherche son aileron !");
}
function majMega() {
  const t = Date.now();
  if (mega.actif && t > mega.fin) { if (mega.variante === 'fantome') eclipse = false; mega.actif = false; mega.prochain = t + 8 * 60000; annoncer("🦈 Le " + NOM_MEGA[mega.variante] + " est reparti dans les profondeurs…"); }
  if (!mega.actif && t > mega.prochain) lancerMega(eclipse ? 'fantome' : Math.random() < 0.75 ? 'normal' : 'ancien');
}
setInterval(majMega, 3000);
// KRAKEN : il sort dans le Gouffre pendant 4 minutes, toutes les ~15 minutes (99 % normal, 1 % Ancien)
let kraken = { actif: false, fin: 0, prochain: Date.now() + 6 * 60000, variante: 'normal' };
function lancerKraken(variante) {
  kraken = { actif: true, fin: Date.now() + 4 * 60000, prochain: 0, variante };
  annoncer(variante === 'ancien' ? '🐙🔥 ALERTE ULTRA RARE : le KRAKEN ANCIEN se réveille dans le Gouffre !!!' : '🐙 ALERTE : le KRAKEN sort de son Gouffre ! Ses tentacules sont visibles !');
}
function majKraken() {
  const t = Date.now();
  if (kraken.actif && t > kraken.fin) { kraken.actif = false; kraken.prochain = t + 11 * 60000; annoncer('🐙 Le ' + (kraken.variante === 'ancien' ? 'Kraken Ancien' : 'Kraken') + ' est retourné au fond du Gouffre…'); }
  if (!kraken.actif && t > kraken.prochain) lancerKraken(Math.random() < 0.01 ? 'ancien' : 'normal');
}
setInterval(majKraken, 3000);
let totemCooldown = 0;

// ---------------- SAUVEGARDE ----------------
// Si UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN sont réglés sur Render → sauvegarde PERMANENTE dans Upstash.
// Sinon → fichier local (s'efface quand Render redémarre).
const UP_URL = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const UP_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const AVEC_BDD = !!(UP_URL && UP_TOKEN);
let DB = { users: {}, tokens: {} };
let dirty = false;
function sauver() { dirty = true; }
async function upstash(cmds) {
  const r = await fetch(UP_URL + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + UP_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('Upstash ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}
const dejaSauve = { users: {}, tokens: {} }; // dernière version envoyée (pour n'envoyer que ce qui change)
async function chargerDB() {
  if (AVEC_BDD) {
    const [u, t] = await upstash([['HGETALL', 'fs:users'], ['HGETALL', 'fs:tokens']]);
    const lu = u.result || [], lt = t.result || [];
    for (let i = 0; i < lu.length; i += 2) { try { DB.users[lu[i]] = JSON.parse(lu[i + 1]); dejaSauve.users[lu[i]] = lu[i + 1]; } catch (e) { } }
    for (let i = 0; i < lt.length; i += 2) { DB.tokens[lt[i]] = lt[i + 1]; dejaSauve.tokens[lt[i]] = lt[i + 1]; }
    console.log('💾 Sauvegarde Upstash : ' + Object.keys(DB.users).length + ' comptes chargés');
  } else {
    try { DB = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { }
    DB.users = DB.users || {}; DB.tokens = DB.tokens || {};
    console.log('⚠️ Pas de base de données réglée : sauvegarde dans un fichier (temporaire sur Render)');
  }
  for (const k in DB.users) { const u = DB.users[k]; u.bateaux = u.bateaux || []; u.enchants = u.enchants || {}; u.reliques = u.reliques || 0; u.quetes = u.quetes || { offrande: false, flammes: [], chant: false, gouffre: false }; u.objets = u.objets || {}; u.casiers = u.casiers || []; }
}
let enCoursSauve = false, chargementRate = false;
async function flush() {
  if (!dirty || enCoursSauve || chargementRate) return;
  dirty = false;
  if (!AVEC_BDD) { fs.writeFile(DATA_FILE + '.tmp', JSON.stringify(DB), err => { if (!err) fs.rename(DATA_FILE + '.tmp', DATA_FILE, () => { }); }); return; }
  enCoursSauve = true;
  try {
    const cmds = [], setU = [], setT = [], delU = [], delT = [], nouveauU = {}, nouveauT = {};
    for (const k in DB.users) { const { enCours, enCoursT, enCoursZone, _avant, dernierHarpon, ...propre } = DB.users[k]; const j = JSON.stringify(propre); nouveauU[k] = j; if (dejaSauve.users[k] !== j) setU.push(k, j); }
    for (const k in dejaSauve.users) if (!(k in DB.users)) delU.push(k);
    for (const t in DB.tokens) { nouveauT[t] = DB.tokens[t]; if (dejaSauve.tokens[t] !== DB.tokens[t]) setT.push(t, DB.tokens[t]); }
    for (const t in dejaSauve.tokens) if (!(t in DB.tokens)) delT.push(t);
    if (setU.length) cmds.push(['HSET', 'fs:users', ...setU]);
    if (delU.length) cmds.push(['HDEL', 'fs:users', ...delU]);
    if (setT.length) cmds.push(['HSET', 'fs:tokens', ...setT]);
    if (delT.length) cmds.push(['HDEL', 'fs:tokens', ...delT]);
    if (cmds.length) await upstash(cmds);
    dejaSauve.users = nouveauU; dejaSauve.tokens = nouveauT;
  } catch (e) { console.error('Erreur de sauvegarde :', e.message); dirty = true; }
  enCoursSauve = false;
}
setInterval(flush, AVEC_BDD ? 15000 : 3000);
// quand Render éteint ou redémarre le serveur : on sauvegarde tout de suite
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { dirty = true; enCoursSauve = false; try { await flush(); } catch (e) { } process.exit(0); });

function hash(pass, salt) { return crypto.createHash('sha256').update(salt + ':' + pass).digest('hex'); }
function nouveauJoueur(nom, pass) {
  const salt = crypto.randomBytes(8).toString('hex');
  return {
    nom, salt, pass: hash(pass, salt), argent: 50, xp: 0, gagne: 0, prises: 0,
    cannes: ['bambou'], canne: 'bambou', appats: {}, appat: null, sac: [], carnet: {}, bateaux: [], enchants: {}, reliques: 0, quetes: { offrande: false, flammes: [], chant: false, gouffre: false }, objets: {}, casiers: [], quete: null, cree: Date.now()
  };
}
function etat(u) {
  return {
    nom: u.nom, argent: u.argent, xp: u.xp, niv: niveauDe(u.xp), xpNiv: xpPourNiveau(niveauDe(u.xp)), xpSuiv: xpPourNiveau(niveauDe(u.xp) + 1),
    cannes: u.cannes, canne: u.canne, appats: u.appats, appat: u.appat, sac: u.sac, carnet: u.carnet, prises: u.prises,
    bateaux: u.bateaux || [], enchants: u.enchants || {}, reliques: u.reliques || 0, quetes: u.quetes, prisesCanne: u.prisesCanne || {}, role: role(u), amis: u.amis || [], demandes: u.demandes || [], objets: u.objets || {}, casiers: (u.casiers || []).map(c => ({ id: c.id, x: c.x, z: c.z, pret: Date.now() - c.t >= CASIER_MS, reste: Math.max(0, CASIER_MS - (Date.now() - c.t)) })), quete: u.quete || null
  };
}

// ---------------- TIRAGE D'UN POISSON ----------------
function rnd(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function tirerPoisson(u, zone, opts) {
  opts = opts || {};
  const canne = CMAP[u.canne] || CANNES[0];
  const ench = EMAP[(u.enchants || {})[u.canne]] || {};
  let chance = (canne.chance + (ench.chance || 0)) * boostActif() + (boostActif() > 1 ? 30 * boostActif() : 0);
  let ap0 = false; const ap = !opts.sansAppat && u.appat && u.appats[u.appat] > 0 ? AMAP[u.appat] : null;
  if (ap) chance += ap.chance;
  const jour = estJour();
  const ok = p => p.zone === zone && (p.moment === 'tous' || (p.moment === 'jour') === jour) && (!p.meteo || p.meteo === meteo);
  const poids = CHANCES.map((b, i) => b * (1 + chance / 100 * i * 0.35));
  let tot = poids.reduce((a, b) => a + b, 0), r = Math.random() * tot, tier = 0;
  for (let i = 0; i < poids.length; i++) { r -= poids[i]; if (r <= 0) { tier = i; break; } }
  if (canne.instant) tier = 6; // Canne de Lane : chance infinie = toujours le plus rare possible
  let liste = [];
  for (let t = tier; t >= 0 && !liste.length; t--) liste = POISSONS.filter(p => p.r === t && ok(p));
  if (!liste.length) liste = POISSONS.filter(p => p.zone === zone && p.r === 0);
  let p = liste[Math.floor(Math.random() * liste.length)];
  if (opts.sansAppat) ap0 = true;
  if (!p) p = PMAP.maquereau;
  if (p.evenement) { // les monstres ne viennent que pendant leur événement
    const l3 = liste.filter(q => !q.evenement); p = l3.length ? l3[Math.floor(Math.random() * l3.length)] : PMAP[zone === 'gouffre' ? 'ombre' : 'maquereau'];
  }
  if (zone === 'mega') { // pendant l'événement : chance de ferrer le Mégalodon, sinon poissons du large
    const idM = { normal: 'megalodon', ancien: 'megaancien', fantome: 'megafantome' }[mega.variante] || 'megalodon';
    if (canne.instant || Math.random() < 0.18 * (1 + chance / 150)) p = PMAP[idM];
    else { const okL = q => q.zone === 'large' && q.r <= tier && (q.moment === 'tous' || (q.moment === 'jour') === jour) && (!q.meteo || q.meteo === meteo); const l2 = POISSONS.filter(okL); p = l2.length ? l2[Math.floor(Math.random() * l2.length)] : PMAP.maquereau; }
  }
  if (zone === 'gouffre' && kraken.actif && (canne.instant || Math.random() < 0.2 * (1 + chance / 150))) p = PMAP[kraken.variante === 'ancien' ? 'krakenancien' : 'grandkraken'];
  // poids : plus souvent petit que gros
  let kg = p.kg[0] + (p.kg[1] - p.kg[0]) * Math.pow(Math.random(), 1.6);
  let mut = null, mult = 1;
  for (const m of MUTATIONS.slice().sort((a, b) => a.chance - b.chance)) { // les plus rares d'abord
    if (Math.random() < Math.min(0.5, m.chance * (1 + chance / 200) * (ench.mut || 1))) { mut = m.id; mult = m.mult; kg *= m.poids; break; }
  }
  kg = Math.round(kg * 100) / 100;
  let vari = null;
  for (const v of VARIANTES) if (Math.random() < Math.min(0.45, v.chance * (1 + chance / 300))) { vari = v.id; mult *= v.mult; break; }
  const valeur = Math.max(1, Math.round(p.prix * kg * mult * (1 + (ench.valeur || 0))));
  if (ap) { u.appats[u.appat]--; if (u.appats[u.appat] <= 0) { delete u.appats[u.appat]; u.appat = null; } }
  return { uid: crypto.randomBytes(6).toString('hex'), id: p.id, kg, mut, vari, valeur };
}

// ---------------- JOUEURS EN LIGNE ----------------
const enLigne = {}; // nom -> {x,y,z,ry,a,b,t,canne}
setInterval(() => { const t = Date.now(); for (const k in enLigne) if (t - enLigne[k].t > 6000) delete enLigne[k]; }, 2000);

// ---------------- API ----------------
function envoyer(res, code, obj) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(s);
}
function lireBody(req) {
  return new Promise(ok => {
    let b = ''; req.on('data', c => { b += c; if (b.length > 20000) req.destroy(); });
    req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch (e) { ok({}); } });
  });
}
function joueurDe(body) { const nom = DB.tokens[body.token]; const u = nom ? DB.users[nom.toLowerCase()] : null; if (u && banInfo(u)) { deconnecterTout(u.nom); return null; } return u; }
function monde() { return { h: heure(), meteo, jourMs: JOUR_MS, mega: mega.actif ? { x: mega.x, z: mega.z, reste: mega.fin - Date.now(), variante: mega.variante } : null, kraken: kraken.actif ? { reste: kraken.fin - Date.now(), variante: kraken.variante } : null, eclipse, boost: boostActif() > 1 ? { mult: boost.mult, reste: boost.fin - Date.now() } : null }; }

const routes = {
  '/api/data': async () => [200, { RARETES, POISSONS, CANNES, APPATS, TOTEMS, MUTATIONS, BATEAUX, ENCHANTS, PRIX_RELIQUE, SAC_MAX, OFFRANDE, FLAMMES, OBJETS, VARIANTES, CASIER_MS, monde: monde() }],

  '/api/inscription': async b => {
    const nom = String(b.nom || '').trim(), pass = String(b.pass || '');
    if (!/^[A-Za-z0-9_\-éèêàçÉÈ]{3,16}$/.test(nom)) return [400, { err: 'Pseudo : 3 à 16 lettres ou chiffres' }];
    if (pass.length < 3) return [400, { err: 'Mot de passe trop court (3 minimum)' }];
    if (DB.users[nom.toLowerCase()]) return [400, { err: 'Ce pseudo est déjà pris' }];
    if (nom.toLowerCase() === CREATEUR && !codeOK(b.code)) return [400, { err: 'Ce pseudo est réservé au Créateur du jeu (code secret demandé).', code: true }];
    const u = nouveauJoueur(nom, pass); DB.users[nom.toLowerCase()] = u;
    if (nom.toLowerCase() === CREATEUR) u.createurOK = true;
    const token = crypto.randomBytes(16).toString('hex'); DB.tokens[token] = nom; sauver();
    return [200, { token, etat: etat(u) }];
  },
  '/api/connexion': async b => {
    const u = DB.users[String(b.nom || '').trim().toLowerCase()];
    if (!u || hash(String(b.pass || ''), u.salt) !== u.pass) return [400, { err: 'Pseudo ou mot de passe incorrect' }];
    const bi = banInfo(u); if (bi) return [403, { err: texteBan(bi) }];
    if (u.nom.toLowerCase() === CREATEUR && !u.createurOK) { if (!codeOK(b.code)) return [400, { err: 'Compte du Créateur : entre ton code secret.', code: true }]; u.createurOK = true; }
    const token = crypto.randomBytes(16).toString('hex'); DB.tokens[token] = u.nom; sauver();
    return [200, { token, etat: etat(u) }];
  },
  '/api/moi': async b => { const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }]; return [200, { etat: etat(u) }]; },

  '/api/sync': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const n = x => (typeof x === 'number' && isFinite(x) ? Math.round(x * 100) / 100 : 0);
    const srv = choisirSrv(u.nom, Number(b.srv) || 0);
    const bt = b.bt && BMAP[b.bt.t] ? { t: b.bt.t, x: n(b.bt.x), z: n(b.bt.z), ry: n(b.bt.ry), on: !!b.bt.on } : null;
    enLigne[u.nom] = { x: n(b.x), y: n(b.y), z: n(b.z), ry: n(b.ry), a: String(b.a || '').slice(0, 10), b: Array.isArray(b.b) ? b.b.slice(0, 3).map(n) : null, t: Date.now(), canne: u.canne, rod: b.rod !== false, bt, srv, role: role(u) };
    const autres = [];
    for (const k in enLigne) if (k !== u.nom && enLigne[k].srv === srv) { const o = enLigne[k]; autres.push({ nom: k, x: o.x, y: o.y, z: o.z, ry: o.ry, a: o.a, b: o.b, canne: o.canne, rod: o.rod, bt: o.bt, role: o.role }); }
    const depuis = Number(b.depuis) || 0;
    return [200, { autres, srv, nSrv: compteSrv(srv), maxSrv: MAX_SRV, monde: monde(), annonces: annonces.filter(a => a.t > depuis), now: Date.now(), role: role(u), demandes: (u.demandes || []).length }];
  },

  '/api/touche': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (u.sac.length >= SAC_MAX) return [400, { err: 'Ton sac est plein ! Va vendre tes poissons au Marchand.' }];
    let zone = ZONES.includes(b.zone) ? b.zone : 'cote';
    if (zone === 'mega' && !mega.actif) zone = 'large';
    if (zone === 'gouffre' && false) zone = 'abysses';
    if (zone === 'gouffre' && !(u.quetes && u.quetes.gouffre)) return [400, { err: '🔒 Le Gouffre du Kraken est scellé. Réussis les 3 épreuves du Gardien !' }];
    u.enCoursZone = zone;
    u.enCours = tirerPoisson(u, zone); u.enCoursT = Date.now(); sauver();
    const p = PMAP[u.enCours.id];
    return [200, { r: p.r, etat: etat(u) }]; // on ne dit pas quel poisson avant de l'attraper !
  },
  '/api/prise': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const f = u.enCours; u.enCours = null;
    if (!f || Date.now() - u.enCoursT > 120000) return [400, { err: 'Trop tard…' }];
    if (!b.ok) { sauver(); return [200, { rate: true, id: f.id, etat: etat(u) }]; }
    const p = PMAP[f.id];
    // le monstre a déjà été attrapé par quelqu'un d'autre (ou il est reparti) → il s'échappe
    if ((p.evenement === 'mega' && !mega.actif) || (p.evenement === 'kraken' && !kraken.actif)) { sauver(); return [200, { rate: true, parti: true, id: f.id, err: (p.evenement === 'mega' ? '🦈 Le Mégalodon' : '🐙 Le Kraken') + ' s\'est échappé… il a déjà été attrapé !', etat: etat(u), monde: monde() }]; }
    ajouterPrise(u, f, u.enCoursZone);
    u.prises++; u.prisesCanne = u.prisesCanne || {}; u.prisesCanne[u.canne] = (u.prisesCanne[u.canne] || 0) + 1;
    const nouveau = f._nouveau; delete f._nouveau;
    const avant = u._avant; const apres = niveauDe(u.xp);
    sauver();
    if (p.r >= 4) annoncer('🎣 ' + u.nom + ' a attrapé un(e) ' + p.nom + ' (' + RARETES[p.r].nom + ') !');
    let bonus = null;
    if (u.enCoursZone === 'abysses' && !estJour() && !u.quetes.chant) { u.quetes.chant = true; bonus = '📜 Épreuve réussie : Le Chant des Profondeurs !'; verifQuetes(u); }
    if (f.id === 'krakenancien') annoncer('🐙🔥 ' + u.nom + ' a attrapé le KRAKEN ANCIEN !!! INCROYABLE !');
    if ((f.id === 'grandkraken' || f.id === 'krakenancien') && !u.cannes.includes('krakenrod')) { u.cannes.push('krakenrod'); bonus = '🐙 Tu as vaincu Le Kraken ! Tu gagnes la CANNE DU KRAKEN !'; annoncer('🐙 ' + u.nom + ' a attrapé LE KRAKEN !!!'); }
    if (f.id === 'megaancien' || f.id === 'megafantome') annoncer((f.id === 'megafantome' ? '👻 ' : '🦈 ') + u.nom + ' a attrapé le ' + PMAP[f.id].nom.toUpperCase() + ' !!!');
    if (f.id === 'megalodon' || f.id === 'megaancien' || f.id === 'megafantome') bonus = (bonus ? bonus + ' ' : '') + '🦈 Tu as vaincu un Mégalodon ! Une canne spéciale peut maintenant être achetée…';
    // une fois attrapé, le monstre PART (l'événement se termine pour tout le serveur)
    if (p.evenement === 'mega' && mega.actif) { if (mega.variante === 'fantome') eclipse = false; mega.actif = false; mega.prochain = Date.now() + 8 * 60000; annoncer('🦈 Le ' + NOM_MEGA[mega.variante] + ' a été attrapé par ' + u.nom + ' ! Il a disparu…'); }
    if (p.evenement === 'kraken' && kraken.actif) { kraken.actif = false; kraken.prochain = Date.now() + 11 * 60000; annoncer('🐙 Le ' + (kraken.variante === 'ancien' ? 'Kraken Ancien' : 'Kraken') + ' a été vaincu par ' + u.nom + ' ! Il a disparu…'); }
    sauver();
    return [200, { poisson: f, nouveau, niveauUp: apres > avant ? apres : 0, bonus, etat: etat(u), monde: monde() }];
  },

  '/api/vendre': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    let garde = [], total = 0, n = 0;
    const max = typeof b.rareteMax === 'number' ? b.rareteMax : 99;
    const ids = Array.isArray(b.uids) ? new Set(b.uids) : null;
    for (const f of u.sac) {
      const p = PMAP[f.id];
      const vend = !f.lock && (ids ? ids.has(f.uid) : (p && p.r <= max));
      if (vend) { total += f.valeur; n++; } else garde.push(f);
    }
    u.sac = garde; u.argent += total; u.gagne += total; avancerQuete(u, 'vendre', total); sauver();
    return [200, { total, n, etat: etat(u) }];
  },
  '/api/acheter': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const niv = niveauDe(u.xp);
    if (b.type === 'canne') {
      const c = CMAP[b.id]; if (!c) return [400, { err: 'Canne inconnue' }];
      if (u.cannes.includes(c.id)) return [400, { err: 'Tu as déjà cette canne' }];
      if (c.lieu === 'cachee' || c.lieu === 'recompense' || c.lieu === 'admin') return [400, { err: "Cette canne ne s'achète pas !" }];
      if (c.condition === 'megalodon' && !(u.carnet.megalodon || u.carnet.megaancien || u.carnet.megafantome)) return [400, { err: "Il faut d'abord attraper un Mégalodon !" }];
      if (niv < c.niv) return [400, { err: 'Il faut être niveau ' + c.niv }];
      if (u.argent < c.prix) return [400, { err: "Pas assez d'argent" }];
      u.argent -= c.prix; u.cannes.push(c.id); u.canne = c.id; sauver();
      return [200, { etat: etat(u) }];
    }
    if (b.type === 'appat') {
      const a = AMAP[b.id]; if (!a) return [400, { err: 'Appât inconnu' }];
      if (u.argent < a.prix) return [400, { err: "Pas assez d'argent" }];
      u.argent -= a.prix; u.appats[a.id] = (u.appats[a.id] || 0) + a.qte; if (!u.appat) u.appat = a.id; sauver();
      return [200, { etat: etat(u) }];
    }
    if (b.type === 'bateau') {
      const bt = BMAP[b.id]; if (!bt) return [400, { err: 'Bateau inconnu' }];
      if (u.bateaux.includes(bt.id)) return [400, { err: 'Tu as déjà ce bateau' }];
      if (u.argent < bt.prix) return [400, { err: "Pas assez d'argent" }];
      u.argent -= bt.prix; u.bateaux.push(bt.id); sauver();
      return [200, { etat: etat(u) }];
    }
    if (b.type === 'objet') {
      const o = OMAP[b.id]; if (!o) return [400, { err: 'Objet inconnu' }];
      if (!o.stack && u.objets[o.id]) return [400, { err: 'Tu l\'as déjà !' }];
      const n = o.stack ? Math.max(1, Math.min(10, Number(b.n) || 1)) : 1;
      if (u.argent < o.prix * n) return [400, { err: "Pas assez d'argent" }];
      u.argent -= o.prix * n; u.objets[o.id] = o.stack ? (u.objets[o.id] || 0) + n : true; sauver();
      return [200, { etat: etat(u) }];
    }
    if (b.type === 'relique') {
      if (u.argent < PRIX_RELIQUE) return [400, { err: "Pas assez d'argent" }];
      u.argent -= PRIX_RELIQUE; u.reliques = (u.reliques || 0) + 1; sauver();
      return [200, { etat: etat(u) }];
    }
    if (b.type === 'totem') {
      const t = TMAP[b.id]; if (!t) return [400, { err: 'Totem inconnu' }];
      if (Date.now() < totemCooldown) return [400, { err: 'Les totems se reposent… réessaie dans ' + Math.ceil((totemCooldown - Date.now()) / 1000) + ' s' }];
      if (u.argent < t.prix) return [400, { err: "Pas assez d'argent" }];
      if (t.id === 'eclipse' && Date.now() - dernierJourNuit > 10 * 60000) return [400, { err: "🌑 Le Totem Éclipse ne marche qu'APRÈS un Totem Jour/Nuit (utilisé il y a moins de 10 minutes)" }];
      if (t.id === 'eclipse' && eclipse) return [400, { err: '🌑 Il y a déjà une éclipse !' }];
      u.argent -= t.prix; totemCooldown = Date.now() + 20000;
      if (t.id === 'journuit') {
        mettreHeure(estJour() ? 21 : 8); dernierJourNuit = Date.now();
        const vite = Date.now() + 45000; if (!mega.actif) mega.prochain = Math.min(mega.prochain, Math.max(vite, mega.prochain - 4 * 60000)); if (!kraken.actif) kraken.prochain = Math.min(kraken.prochain, Math.max(vite, kraken.prochain - 5 * 60000));
      }
      if (t.id === 'eclipse') { eclipse = true; mettreHeure(13); if (!mega.actif) mega.prochain = Math.min(mega.prochain, Date.now() + 60000); annoncer('🌑 UNE ÉCLIPSE RECOUVRE LE CIEL… quelque chose de fantomatique approche 👻'); }
      if (t.id === 'soleil') { mettreHeure(8); meteo = 'soleil'; meteoFin = Date.now() + 5 * 60000; }
      if (t.id === 'lune') { mettreHeure(20.5); }
      if (t.id === 'pluie') { meteo = 'pluie'; meteoFin = Date.now() + 5 * 60000; }
      if (t.id === 'brume') { meteo = 'brouillard'; meteoFin = Date.now() + 5 * 60000; }
      annoncer('🗿 ' + u.nom + ' a utilisé le ' + t.nom + ' !'); sauver();
      return [200, { etat: etat(u), monde: monde() }];
    }
    return [400, { err: '?' }];
  },
  '/api/equiper': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (b.type === 'canne' && u.cannes.includes(b.id)) u.canne = b.id;
    if (b.type === 'appat') u.appat = (b.id && u.appats[b.id] > 0) ? b.id : null;
    sauver(); return [200, { etat: etat(u) }];
  },
  '/api/enchanter': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (!(u.reliques > 0)) return [400, { err: "Il te faut une Pierre d'Enchantement" }];
    const actuel = u.enchants[u.canne];
    const liste = ENCHANTS.filter(e => e.id !== actuel);
    const e = liste[Math.floor(Math.random() * liste.length)];
    u.reliques--; u.enchants[u.canne] = e.id; sauver();
    return [200, { enchant: e.id, etat: etat(u) }];
  },
  '/api/evaluer': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const f = u.sac.find(q => q.uid === b.uid); if (!f) return [400, { err: 'Poisson introuvable' }];
    const p = PMAP[f.id]; const prix = Math.max(50, Math.round(f.valeur * 0.2));
    if (u.argent < prix) return [400, { err: "Pas assez d'argent (" + prix + ' $)' }];
    u.argent -= prix;
    let kg = p.kg[0] + (p.kg[1] - p.kg[0]) * Math.pow(Math.random(), 1.3);
    let mut = null, mult = 1;
    for (const m of MUTATIONS) if (Math.random() < m.chance * 2.5) { mut = m.id; mult = m.mult; kg *= m.poids; break; }
    const ench = EMAP[(u.enchants || {})[u.canne]] || {};
    f.kg = Math.round(kg * 100) / 100; f.mut = mut; f.valeur = Math.max(1, Math.round(p.prix * f.kg * mult * (1 + (ench.valeur || 0))));
    sauver();
    return [200, { poisson: f, prix, etat: etat(u) }];
  },
  '/api/verrou': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const f = u.sac.find(q => q.uid === b.uid); if (!f) return [400, { err: 'Poisson introuvable' }];
    f.lock = !f.lock; sauver(); return [200, { etat: etat(u) }];
  },
  '/api/offrande': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (u.quetes.offrande) return [400, { err: 'Déjà fait !' }];
    const manque = OFFRANDE.filter(id => !u.sac.some(f => f.id === id));
    if (manque.length) return [400, { err: 'Il te manque : ' + manque.map(id => PMAP[id].nom).join(', ') }];
    for (const id of OFFRANDE) { const i = u.sac.findIndex(f => f.id === id); u.sac.splice(i, 1); }
    u.quetes.offrande = true; verifQuetes(u); sauver();
    return [200, { etat: etat(u) }];
  },
  '/api/flamme': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (!FLAMMES.includes(b.id)) return [400, { err: '?' }];
    if (!u.quetes.flammes.includes(b.id)) u.quetes.flammes.push(b.id);
    verifQuetes(u); sauver();
    return [200, { n: u.quetes.flammes.length, etat: etat(u) }];
  },
  '/api/ramasser': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (b.id !== 'naufrage') return [400, { err: '?' }];
    if (u.cannes.includes('naufrage')) return [400, { err: 'Tu as déjà cette canne' }];
    u.cannes.push('naufrage'); sauver(); annoncer('🧭 ' + u.nom + ' a trouvé une canne secrète !');
    return [200, { etat: etat(u) }];
  },
  '/api/casier/poser': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (!(u.objets.casier > 0)) return [400, { err: "Tu n'as pas de casier. Achète-en chez le Quincaillier !" }];
    if (u.casiers.length >= 5) return [400, { err: '5 casiers maximum dans l\'eau en même temps' }];
    const x = Number(b.x), z = Number(b.z); if (!isFinite(x) || !isFinite(z)) return [400, { err: '?' }];
    u.objets.casier--; u.casiers.push({ id: crypto.randomBytes(4).toString('hex'), x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, t: Date.now() }); sauver();
    return [200, { etat: etat(u) }];
  },
  '/api/casier/relever': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    const i = u.casiers.findIndex(c => c.id === b.id); if (i < 0) return [400, { err: 'Casier introuvable' }];
    const c = u.casiers[i];
    if (Date.now() - c.t < CASIER_MS) return [400, { err: 'Pas encore prêt… encore ' + Math.ceil((CASIER_MS - (Date.now() - c.t)) / 1000) + ' s' }];
    u.casiers.splice(i, 1);
    const n = Math.random() < 0.35 ? 2 : 1, pris = [];
    for (let k = 0; k < n && u.sac.length < SAC_MAX; k++) { const f = tirerPoisson(u, 'casier', { sansAppat: true }); ajouterPrise(u, f, 'casier'); delete f._nouveau; pris.push(f); }
    u.objets.casier = (u.objets.casier || 0) + 1; // on récupère le casier
    avancerQuete(u, 'casier', 1); sauver();
    for (const f of pris) if (PMAP[f.id].r >= 4) annoncer('🦀 ' + u.nom + ' a trouvé un(e) ' + PMAP[f.id].nom + ' dans son casier !');
    return [200, { pris, etat: etat(u) }];
  },
  '/api/harpon': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (!u.objets.harpon || !u.objets.plongee) return [400, { err: 'Il te faut un harpon et un équipement de plongée' }];
    if (u.sac.length >= SAC_MAX) return [400, { err: 'Ton sac est plein !' }];
    if (Date.now() - (u.dernierHarpon || 0) < 1200) return [400, { err: 'Recharge…' }];
    u.dernierHarpon = Date.now();
    let zone = ZONES.includes(b.zone) ? b.zone : 'large'; if (zone === 'gouffre' && !u.quetes.gouffre) zone = 'abysses'; if (zone === 'mega') zone = 'large';
    const f = tirerPoisson(u, Math.random() < 0.4 ? 'errant' : zone, { sansAppat: true });
    ajouterPrise(u, f, zone); const nouveau = f._nouveau; delete f._nouveau; u.prises++; sauver();
    if (PMAP[f.id].r >= 4) annoncer('🔱 ' + u.nom + ' a harponné un(e) ' + PMAP[f.id].nom + ' !');
    return [200, { poisson: f, nouveau, etat: etat(u) }];
  },
  '/api/quete': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (b.action === 'prendre') {
      if (u.quete && !u.quete.fini) return [400, { err: 'Tu as déjà une quête en cours' }];
      const m = QUETES_MODELES[Math.floor(Math.random() * QUETES_MODELES.length)];
      const n = m.n[0] + Math.floor(Math.random() * (m.n[1] - m.n[0] + 1));
      const zone = m.zones ? m.zones[Math.floor(Math.random() * m.zones.length)] : null;
      const nn = m.type === 'vendre' ? Math.round(n / 100) * 100 : n;
      u.quete = { type: m.type, zone, r: m.r, n: nn, fait: 0, fini: false, txt: m.txt(zone).replace('{n}', nn), gain: Math.round(m.gain * (m.type === 'vendre' ? 1 : Math.max(1, nn / 3)) * (1 + niveauDe(u.xp) / 20)) };
      sauver(); return [200, { etat: etat(u) }];
    }
    if (b.action === 'rendre') {
      const q = u.quete; if (!q || !q.fini) return [400, { err: 'Quête pas encore finie' }];
      u.argent += q.gain; u.xp += 40; let bonus = '';
      if (Math.random() < 0.4) { u.objets.casier = (u.objets.casier || 0) + 2; bonus = ' + 2 casiers'; }
      else if (Math.random() < 0.5) { u.appats.crevette = (u.appats.crevette || 0) + 10; bonus = ' + 10 crevettes'; }
      const gain = q.gain; u.quete = null; sauver();
      return [200, { gain, bonus, etat: etat(u) }];
    }
    if (b.action === 'abandonner') { u.quete = null; sauver(); return [200, { etat: etat(u) }]; }
    return [400, { err: '?' }];
  },
  '/api/amis': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    u.amis = u.amis || []; u.demandes = u.demandes || [];
    const autre = b.nom ? DB.users[String(b.nom).trim().toLowerCase()] : null;
    if (b.action === 'demander') {
      if (!autre) return [400, { err: 'Joueur introuvable' }];
      if (autre === u) return [400, { err: 'Tu ne peux pas être ami avec toi-même 😄' }];
      if (u.amis.includes(autre.nom)) return [400, { err: 'Vous êtes déjà amis' }];
      autre.demandes = autre.demandes || [];
      if ((u.demandes || []).includes(autre.nom)) { // il m'avait déjà demandé : on accepte direct
        u.demandes = u.demandes.filter(n => n !== autre.nom); u.amis.push(autre.nom); autre.amis = autre.amis || []; if (!autre.amis.includes(u.nom)) autre.amis.push(u.nom);
      } else if (!autre.demandes.includes(u.nom)) autre.demandes.push(u.nom);
      sauver(); return [200, { ok: 'Demande envoyée à ' + autre.nom + ' !', etat: etat(u) }];
    }
    if (b.action === 'accepter' || b.action === 'refuser') {
      const n = (u.demandes || []).find(x => x.toLowerCase() === String(b.nom).toLowerCase()); if (!n) return [400, { err: 'Pas de demande' }];
      u.demandes = u.demandes.filter(x => x !== n);
      if (b.action === 'accepter' && autre) { if (!u.amis.includes(autre.nom)) u.amis.push(autre.nom); autre.amis = autre.amis || []; if (!autre.amis.includes(u.nom)) autre.amis.push(u.nom); }
      sauver(); return [200, { etat: etat(u) }];
    }
    if (b.action === 'retirer') { u.amis = u.amis.filter(n => n.toLowerCase() !== String(b.nom).toLowerCase()); if (autre) autre.amis = (autre.amis || []).filter(n => n !== u.nom); sauver(); return [200, { etat: etat(u) }]; }
    // liste
    const liste = u.amis.filter(n => DB.users[n.toLowerCase()]).map(n => { const o = enLigne[n]; return { nom: n, enLigne: !!o, srv: o ? o.srv : null, n: o ? compteSrv(o.srv) : 0, niv: niveauDe(DB.users[n.toLowerCase()].xp) }; });
    return [200, { liste, demandes: u.demandes, monSrv: srvDe[u.nom.toLowerCase()] || null, max: MAX_SRV, etat: etat(u) }];
  },
  '/api/admin': async b => {
    const u = joueurDe(b); if (!u) return [401, { err: 'Reconnecte-toi' }];
    if (b.action === 'code') { if (u.nom.toLowerCase() !== CREATEUR) return [403, { err: 'Non' }]; if (!codeOK(b.code)) return [400, { err: 'Code incorrect' }]; u.createurOK = true; sauver(); return [200, { etat: etat(u) }]; }
    const R = role(u); if (!R) return [403, { err: "Tu n'as pas les pouvoirs" }];
    const C = R === 'createur';
    const cible = b.nom ? DB.users[String(b.nom).toLowerCase()] : null;
    const proteger = () => cible && (role(cible) === 'createur' || (role(cible) === 'admin' && !C));
    const titre = C ? '👑 [Créateur] ' : '🛡️ [Admin] ';
    switch (b.action) {
      case 'joueurs': {
        const q = String(b.q || '').toLowerCase();
        const l = Object.values(DB.users).filter(x => !q || x.nom.toLowerCase().includes(q)).map(x => ({ nom: x.nom, niv: niveauDe(x.xp), argent: x.argent, enLigne: !!enLigne[x.nom], srv: enLigne[x.nom] ? enLigne[x.nom].srv : null, role: role(x), ban: banInfo(x) ? texteBan(x.ban) : null }))
          .sort((a, c) => (c.enLigne - a.enLigne) || a.nom.localeCompare(c.nom)).slice(0, 60);
        return [200, { liste: l, total: Object.keys(DB.users).length }];
      }
      case 'meteo': if (!['soleil', 'nuageux', 'pluie', 'brouillard'].includes(b.v)) return [400, { err: '?' }]; meteo = b.v; meteoFin = Date.now() + 8 * 60000; annoncer(titre + 'a changé la météo : ' + TEXTE_METEO[b.v]); break;
      case 'heure': mettreHeure(clamp(Number(b.v) || 12, 0, 23.9)); annoncer(titre + "a changé l'heure !"); break;
      case 'mega': if (b.v) { const v = ['normal', 'ancien', 'fantome'].includes(b.variante) ? b.variante : 'normal'; if (v === 'fantome') eclipse = true; lancerMega(v); annoncer(titre + 'a fait apparaître le ' + NOM_MEGA[v] + ' !'); } else { if (mega.variante === 'fantome') eclipse = false; mega.actif = false; mega.prochain = Date.now() + 8 * 60000; annoncer('🦈 Le Mégalodon est reparti…'); } break;
      case 'kraken': if (b.v) { const v = b.variante === 'ancien' ? 'ancien' : 'normal'; lancerKraken(v); annoncer(titre + 'a réveillé le ' + (v === 'ancien' ? 'KRAKEN ANCIEN' : 'KRAKEN') + ' !'); } else { kraken.actif = false; kraken.prochain = Date.now() + 11 * 60000; annoncer('🐙 Le Kraken est retourné au fond du Gouffre…'); } break;
      case 'eclipse': eclipse = !!b.v; if (eclipse) annoncer('🌑 ' + titre + 'a lancé une ÉCLIPSE !'); break;
      case 'boost': { const m = clamp(Number(b.mult) || 2, 2, 10), min = clamp(Number(b.min) || 5, 1, 60); boost = { mult: m, fin: Date.now() + min * 60000 }; annoncer('🍀 ' + titre + 'lance un BOOST DE CHANCE ×' + m + ' pendant ' + min + ' minutes pour tout le monde !'); break; }
      case 'annonce': { const t = String(b.txt || '').trim().slice(0, 140); if (!t) return [400, { err: 'Message vide' }]; annoncer('📢 ' + titre + u.nom + ' : ' + t); break; }
      case 'ban': {
        if (!cible) return [400, { err: 'Joueur introuvable' }]; if (proteger() || cible === u) return [403, { err: 'Tu ne peux pas bannir ce joueur' }];
        const min = Number(b.min) || 0; if (!min && !C) return [403, { err: 'Seul le Créateur peut bannir définitivement' }];
        cible.ban = { fin: min ? Date.now() + min * 60000 : 0, raison: String(b.raison || '').slice(0, 80), par: u.nom }; deconnecterTout(cible.nom);
        annoncer('⛔ ' + cible.nom + ' a été banni ' + (min ? 'temporairement' : 'définitivement') + '.'); break;
      }
      case 'deban': if (!cible) return [400, { err: 'Joueur introuvable' }]; cible.ban = null; break;
      case 'supprimer': {
        if (!C) return [403, { err: 'Seul le Créateur peut supprimer un compte' }];
        if (!cible || cible === u) return [400, { err: 'Impossible' }];
        deconnecterTout(cible.nom); delete DB.users[cible.nom.toLowerCase()];
        for (const x of Object.values(DB.users)) { if (x.amis) x.amis = x.amis.filter(n => n !== cible.nom); if (x.demandes) x.demandes = x.demandes.filter(n => n !== cible.nom); }
        break;
      }
      case 'admin': if (!C) return [403, { err: 'Seul le Créateur peut nommer des admins' }]; if (!cible || cible === u) return [400, { err: 'Impossible' }]; cible.admin = !!b.v; annoncer(b.v ? '🛡️ ' + cible.nom + ' est maintenant ADMIN !' : '🛡️ ' + cible.nom + " n'est plus admin."); break;
      case 'argent': { if (!C) return [403, { err: 'Seul le Créateur peut donner de l\'argent' }]; const x = cible || u; x.argent = Math.max(0, x.argent + Math.round(Number(b.v) || 0)); break; }
      case 'niveau': { if (!C) return [403, { err: 'Créateur seulement' }]; const x = cible || u; const n = clamp(Number(b.v) || 1, 1, 200); x.xp = xpPourNiveau(n); break; }
      case 'canne': { if (!C) return [403, { err: 'Créateur seulement' }]; const x = cible || u; const ids = b.v === 'toutes' ? CANNES.filter(c => c.lieu !== 'admin').map(c => c.id) : [b.v]; for (const id of ids) if (CMAP[id] && !x.cannes.includes(id)) x.cannes.push(id); if (b.v === 'lane' && x !== u) annoncer('🫏 ' + x.nom + ' a reçu la CANNE DE LANE du Créateur !'); break; }
      case 'retirerCanne': { if (!C) return [403, { err: 'Créateur seulement' }]; const x = cible || u; if (b.v === 'bambou') break; x.cannes = x.cannes.filter(c => c !== b.v); if (x.canne === b.v) x.canne = 'bambou'; break; }
      case 'tout': { if (!C) return [403, { err: 'Créateur seulement' }]; const x = cible || u; x.bateaux = BATEAUX.map(b2 => b2.id); for (const o of OBJETS) x.objets[o.id] = o.stack ? (x.objets[o.id] || 0) + 10 : true; x.reliques = (x.reliques || 0) + 5; break; }
      case 'epreuves': { if (!C) return [403, { err: 'Créateur seulement' }]; const x = cible || u; x.quetes = { offrande: true, flammes: ['braise', 'givre', 'marais', 'recif'], chant: true, gouffre: true }; if (!x.cannes.includes('ancestrale')) x.cannes.push('ancestrale'); break; }
      default: return [400, { err: 'Action inconnue' }];
    }
    sauver(); return [200, { ok: true, etat: etat(u), monde: monde() }];
  },
  '/api/classement': async () => {
    const l = Object.values(DB.users).map(u => ({ nom: u.nom, gagne: u.gagne || 0, niv: niveauDe(u.xp), prises: u.prises || 0 }))
      .sort((a, b) => b.gagne - a.gagne).slice(0, 15);
    return [200, { liste: l }];
  }
};

// ---------- icône du jeu (choisie par Dylan : la n°2, poisson doré sur l'hameçon) ----------
const ICONES = {
  '/icon-512.png': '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',
  '/icon-192.png': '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',
  '/icon-180.png': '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',
  '/icon-32.png': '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'
};
const MANIFEST = JSON.stringify({ name: 'Fish and Sell', short_name: 'Fish and Sell', start_url: '/', display: 'fullscreen', orientation: 'landscape', background_color: '#0b1f4a', theme_color: '#0b1f4a', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] });
const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'GET' && ICONES[url === '/favicon.ico' ? '/icon-32.png' : url]) { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' }); return res.end(Buffer.from(ICONES[url === '/favicon.ico' ? '/icon-32.png' : url], 'base64')); }
  if (req.method === 'GET' && url === '/manifest.json') { res.writeHead(200, { 'Content-Type': 'application/manifest+json' }); return res.end(MANIFEST); }
  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(pageDuJeu());
  }
  if (routes[url]) {
    try { const b = req.method === 'POST' ? await lireBody(req) : {}; const [c, o] = await routes[url](b); return envoyer(res, c, o); }
    catch (e) { console.error(e); return envoyer(res, 500, { err: 'Erreur serveur' }); }
  }
  res.writeHead(404); res.end('404');
});
chargerDB().catch(e => { console.error('❌ Chargement Upstash impossible :', e.message, '→ sauvegarde désactivée pour ne rien écraser'); chargementRate = true; }).then(() => server.listen(PORT, () => console.log('🎣 Fish and Sell en ligne sur le port ' + PORT)));

// ================= PAGE DU JEU =================
function pageDuJeu() { return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Fish and Sell</title>
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#0b1f4a">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Fish and Sell">
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{width:100%;height:100%;overflow:hidden;background:#0b2340;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
.hide{display:none!important}
.txt{text-shadow:0 2px 0 #0008,0 0 6px #0006}
#login{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,#1f7fb8,#0b2340 70%);z-index:50}
#login .box{width:min(92vw,380px);background:#ffffff14;border:2px solid #ffffff30;border-radius:22px;padding:28px;backdrop-filter:blur(6px);text-align:center}
#logo{font-size:44px;font-weight:900;letter-spacing:1px;line-height:1;color:#ffd84a;text-shadow:0 4px 0 #b86b00,0 8px 16px #0008;margin-bottom:6px}
#logo span{color:#5fe0ff;text-shadow:0 4px 0 #0a6a9a,0 8px 16px #0008}
#login .sous{opacity:.85;margin-bottom:20px}
#login input{width:100%;padding:13px 14px;border-radius:12px;border:none;margin:6px 0;font-size:17px;background:#fff;color:#123}
.btn{display:inline-block;border:none;border-radius:12px;padding:11px 16px;font-size:16px;font-weight:800;cursor:pointer;color:#fff;background:#2b9be0;box-shadow:0 4px 0 #136a9e;transition:transform .05s}
.btn:active{transform:translateY(3px);box-shadow:0 1px 0 #136a9e}
.btn.vert{background:#3fbf55;box-shadow:0 4px 0 #23812f}
.btn.jaune{background:#f2b51d;box-shadow:0 4px 0 #a67700;color:#3a2600}
.btn.rouge{background:#e5484d;box-shadow:0 4px 0 #9b2124}
.btn.gris{background:#59646f;box-shadow:0 4px 0 #353d45}
.btn[disabled]{opacity:.45;pointer-events:none}
#login .btn{width:100%;margin-top:8px}
#lmsg{min-height:22px;margin-top:10px;color:#ffd0d0;font-weight:700}
#hud{position:fixed;left:12px;top:12px;z-index:5;pointer-events:none}
#argent{font-size:28px;font-weight:900;color:#7dff8a}
#niv{font-weight:800;margin-top:2px}
#xpbar{width:190px;height:10px;border-radius:6px;background:#0007;margin-top:4px;overflow:hidden;border:1px solid #fff4}
#xpbar div{height:100%;background:linear-gradient(90deg,#5fe0ff,#2b9be0);width:0}
#hudR{position:fixed;right:12px;top:12px;z-index:5;text-align:right;pointer-events:none}
#heure{font-size:22px;font-weight:900}
#meteo,#zone,#appatInfo{font-weight:700;opacity:.95}
#btns{position:fixed;right:12px;bottom:12px;z-index:6;display:flex;gap:8px}
#btns .btn{padding:10px 12px;font-size:15px}
#prompt{position:fixed;left:50%;bottom:140px;transform:translateX(-50%);background:#000a;padding:10px 18px;border-radius:12px;font-weight:800;z-index:6;cursor:pointer;border:2px solid #fff5}
#aide{position:fixed;left:12px;bottom:90px;font-size:13px;opacity:.85;z-index:4;max-width:60vw;pointer-events:none}
#power{position:fixed;left:50%;top:50%;transform:translate(70px,-50%);width:22px;height:160px;background:#0008;border:3px solid #fff;border-radius:12px;overflow:hidden;z-index:6}
#power div{position:absolute;bottom:0;left:0;right:0;background:linear-gradient(0deg,#3fbf55,#f2b51d,#e5484d)}
#reel{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);width:min(560px,90vw);z-index:7;text-align:center}
#reelNom{font-weight:900;font-size:18px;margin-bottom:6px}
#track{position:relative;height:56px;background:linear-gradient(180deg,#0d3d66,#0a2845);border:3px solid #fff;border-radius:14px;overflow:hidden}
#pbar{position:absolute;left:3px;top:4px;bottom:4px;background:#ffffff40;border:3px solid #9cf;border-radius:10px;will-change:transform;transition:background .15s,border-color .15s}
#pbar.in{background:#7dff8a55;border-color:#7dff8a}
#ficon{position:absolute;left:3px;top:9px;width:36px;height:36px;margin-left:-18px;font-size:30px;line-height:36px;text-align:center;filter:drop-shadow(0 2px 2px #000);will-change:transform}
#prog{height:14px;margin-top:8px;background:#0008;border:2px solid #fff;border-radius:8px;overflow:hidden}
#prog div{height:100%;background:linear-gradient(90deg,#e5484d,#f2b51d,#3fbf55);width:30%}
#reelAide{font-size:13px;margin-top:5px;opacity:.9}
.shake{position:fixed;z-index:8;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;background:radial-gradient(circle,#fff 0,#ffe066 45%,#f2a71d 100%);border:4px solid #fff;color:#5a3a00;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 0 22px #ffd84a;animation:pop .25s}
@keyframes pop{from{transform:scale(.3)}to{transform:scale(1)}}
#toasts{position:fixed;top:90px;left:50%;transform:translateX(-50%);z-index:20;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;width:90vw}
.toast{background:#000b;padding:9px 16px;border-radius:12px;font-weight:700;border:2px solid #fff3;animation:pop .2s;text-align:center}
#prise{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:21;background:#000c;border-radius:18px;padding:16px 26px;text-align:center;border:3px solid #fff;min-width:260px;animation:pop .25s;pointer-events:none}
#prise .r{font-weight:900;font-size:15px;letter-spacing:1px;text-transform:uppercase}
#prise .n{font-weight:900;font-size:26px;margin:2px 0}
#prise .d{font-size:17px}
#prise .new{color:#ffe066;font-weight:900}
.label{position:fixed;transform:translate(-50%,-100%);font-weight:800;font-size:14px;white-space:nowrap;pointer-events:none;z-index:3;text-shadow:0 2px 0 #000,0 0 4px #000}
.label.npc{color:#ffe066;font-size:15px}
.excl{position:fixed;transform:translate(-50%,-100%);font-size:44px;font-weight:900;color:#ffe066;text-shadow:0 3px 0 #b86b00,0 0 10px #000;z-index:4;pointer-events:none}
#panel{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:#0006}
#panel .win{width:min(94vw,640px);max-height:86vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#1b5f8f,#123e60);border:3px solid #ffffff60;border-radius:20px;box-shadow:0 20px 50px #000a;overflow:hidden}
#panel .tete{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#0003}
#ptitre{font-size:22px;font-weight:900}
#pcont{overflow:auto;padding:12px 14px 16px}
.row{display:flex;align-items:center;gap:10px;background:#ffffff12;border-radius:12px;padding:9px 10px;margin:6px 0}
.row .ic{font-size:26px;width:38px;text-align:center}
.row .info{flex:1;min-width:0}
.row .t{font-weight:800}
.row .s{font-size:13px;opacity:.85}
.stat{display:inline-block;margin-right:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.card{background:#ffffff12;border-radius:12px;padding:9px;text-align:center;border:2px solid transparent}
.card .t{font-weight:800;font-size:14px}
.card .s{font-size:12px;opacity:.85}
.tabs{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
#mob{display:none}
.touch #mob{display:block}
.touch #aide{display:none}
#joy{position:fixed;left:24px;bottom:24px;width:130px;height:130px;border-radius:50%;background:#ffffff1c;border:2px solid #ffffff50;z-index:6}
#joyK{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px;border-radius:50%;background:#ffffff70}
#bCast{position:fixed;right:24px;bottom:90px;width:96px;height:96px;border-radius:50%;z-index:6;font-size:15px;background:#3fbf55;box-shadow:0 5px 0 #23812f}
#bE{position:fixed;right:132px;bottom:100px;width:70px;height:70px;border-radius:50%;z-index:6}
#hotbar{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:6;display:flex;gap:5px}
#boussole{position:fixed;left:50%;top:8px;transform:translateX(-50%);width:300px;height:30px;overflow:hidden;z-index:5;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent)}
#bstrip{position:absolute;top:2px;left:0;height:22px;font-weight:900;font-style:italic;font-size:16px;text-shadow:0 2px 0 #000}
#bstrip span{position:absolute;transform:translateX(-50%)}
#bmark{position:absolute;left:50%;bottom:-2px;transform:translateX(-50%);font-size:10px;color:#fff}
body:not(.touch) #hud{left:auto;right:14px;top:auto;bottom:14px;text-align:right}
body:not(.touch) #xpbar{margin-left:auto}
body:not(.touch) #argent{font-size:30px;color:#ffe066;text-shadow:0 3px 0 #6a4a00}
.slot{position:relative;width:76px;height:70px;border-radius:12px;background:#0008;border:3px solid #ffffff40;font-size:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer}
.slot.on{border-color:#ffe066;background:#3a3000b0;box-shadow:0 0 12px #ffe06688}
.slot .k{position:absolute;left:5px;top:2px;font-size:12px;font-weight:900}
.slot .n{font-size:11px;font-weight:800;margin-top:-2px;text-align:center;line-height:1.1;padding:0 2px}
#slot1 .n{font-size:12px;color:#5fe0ff}
.label.ile{color:#fff;font-size:17px;font-weight:900;opacity:.95}
#bSaut{position:fixed;right:216px;bottom:100px;width:70px;height:70px;border-radius:50%;z-index:6;font-size:26px}
.touch #btns{bottom:12px}
.touch .slot{width:58px;height:56px;font-size:22px}.touch #slotSaut{display:none}.touch .slot .n{font-size:9px}
.touch #boussole{top:4px;width:220px}
.touch #bCast{bottom:76px}
.touch #bE{bottom:86px;right:128px}
.touch #bSaut{bottom:86px;right:208px}
@media (max-width:760px){.touch #btns{top:96px;bottom:auto;left:12px;right:auto;flex-direction:row;gap:5px}.touch #btns .btn{padding:7px 10px;font-size:13px}.touch #toasts{top:140px}.touch #hudR{font-size:12px}.touch #heure{font-size:17px}}

#panel.grand .win{width:min(96vw,1100px);max-height:90vh}
.vig{width:100%;aspect-ratio:1;object-fit:contain;display:block}
.vig.grand{width:180px;margin:0 auto}
.barhaut{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#0003;border-radius:12px;padding:8px 10px;margin-bottom:6px}
.btn.mini{padding:5px 8px;font-size:12px;margin-top:4px}
.btn.large{width:100%;margin-top:8px;background:#0000;border:2px solid #7dff8a;box-shadow:none;color:#7dff8a}
.btn.jaune.large{border-color:#ffe066;color:#ffe066}
.btn.gris.large{border-color:#aaa;color:#ccc}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
.fcard{position:relative;background:linear-gradient(180deg,#0a1a2a,#06101c);border:2px solid #ffffff18;border-radius:10px;padding:6px 6px 8px;text-align:center;box-shadow:inset 0 -3px 0 var(--rc)}
.fcard.sel{cursor:pointer}.fcard.sel:hover,.fcard.on{border-color:var(--rc)}
.fcard .fn{font-weight:900;font-size:13px;font-style:italic;text-shadow:0 2px 0 #000}
.fcard .fs{font-size:11px;opacity:.85}.fcard .fv{font-weight:900;color:#7dff8a;font-size:13px}
.fcard .lock{position:absolute;top:4px;right:4px;background:#0008;border:none;border-radius:6px;font-size:14px;cursor:pointer;padding:2px 4px}
.vide{opacity:.75;text-align:center;padding:30px 10px}
.carnet{display:grid;grid-template-columns:170px 1fr 220px;gap:10px;min-height:420px}
.ctabs{display:flex;flex-direction:column;gap:6px;overflow:auto;max-height:66vh}
.ctab{background:linear-gradient(180deg,#22323f,#111b24);color:#fff;border:2px solid #ffffff22;border-radius:8px;padding:10px 6px;font-weight:900;font-style:italic;cursor:pointer;font-size:14px}
.ctab.on{border-color:#ffe066;color:#ffe066}
.cmid{display:flex;flex-direction:column;min-width:0}
.ctitre{font-size:20px;font-weight:900;font-style:italic;margin-bottom:6px}
.cmid .fgrid{overflow:auto;max-height:58vh;padding-right:4px}
.cbas{margin-top:8px;font-style:italic;color:#ffe066;font-weight:800}
.cinfo{background:#0003;border-radius:12px;padding:10px;text-align:center}
.cinfo .lig{background:#ffffff10;border-radius:8px;padding:6px;margin:5px 0;font-size:13px;font-weight:700}
.bgrid{display:flex;flex-direction:column;gap:10px}
.bcard{display:flex;gap:14px;align-items:center;background:linear-gradient(90deg,#0a0f16,#111a24);border:2px solid #ffffff20;border-radius:12px;padding:10px}
.bcard .vig{width:170px;flex:none}
.binfo{flex:1}.bn{font-size:22px;font-weight:900;font-style:italic;color:#ffb020}.bd{font-size:13px;font-style:italic;opacity:.85;margin-bottom:6px}.bs{font-size:14px;font-style:italic;opacity:.9}
.rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.rcard{background:linear-gradient(180deg,#141c26,#0a0f16);border:2px solid #ffffff20;border-radius:12px;padding:10px;text-align:center}
.rcard.on{border-color:#5fe0ff;box-shadow:0 0 14px #5fe0ff55}
.rstats{text-align:left;font-size:12.5px;font-weight:800;font-style:italic;line-height:1.5;opacity:.95}
.rcard .vig{width:150px;margin:4px auto}
.rn{font-size:17px;font-weight:900;color:#ffb020;font-style:italic}
.ren{font-weight:900;color:#c08aff;font-style:italic}
@media (max-width:760px){.carnet{grid-template-columns:1fr}.ctabs{flex-direction:row;flex-wrap:wrap;max-height:none}.ctab{padding:6px 8px;font-size:12px}.bcard .vig{width:110px}}

.slot.off{opacity:.35}
#oxy{position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:7;text-align:center;font-weight:900;text-shadow:0 2px 0 #000}
#oxy .b{width:260px;height:14px;border:2px solid #fff;border-radius:8px;background:#0008;overflow:hidden;margin-top:3px}
#oxy .b div{height:100%;background:linear-gradient(90deg,#e5484d,#5fe0ff);width:100%}
#queteHud{position:fixed;right:14px;top:120px;z-index:5;max-width:260px;text-align:right;font-weight:800;font-size:14px;background:#0006;padding:6px 10px;border-radius:10px;pointer-events:none}
#bPlonge{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:7;display:none}
#sousleau{position:fixed;inset:0;z-index:2;pointer-events:none;background:radial-gradient(circle at 50% 40%,#2a9ad044,#04305acc);mix-blend-mode:multiply}
.fcard.brillant{box-shadow:inset 0 -3px 0 var(--rc),0 0 10px #ffe06699;border-color:#ffe06688}
.fcard.scint{box-shadow:inset 0 -3px 0 var(--rc),0 0 16px #9ff6ff;border-color:#9ff6ffaa;background:linear-gradient(180deg,#123a4a,#06101c)}
.vari{font-weight:900;font-size:11px}

.label.radar{white-space:pre-line;text-align:center;font-size:13px;color:#fff;background:#05203acc;border:2px solid #3fd0ff;border-radius:10px;padding:3px 9px;line-height:1.35}
.label.radar b{font-size:14px}
.label.pseudo{font-size:15px;color:#fff;background:#0006;padding:1px 8px;border-radius:8px}
.label.pseudo.moi{color:#bff6ff}
.label.pseudo.createur{color:#ffd84a;font-size:17px;background:#3a2a00aa;border:1px solid #ffd84a}
.label.pseudo.admin{color:#ff8a8a}
#srvHud{font-weight:800;opacity:.95}
#boostHud{font-weight:900;color:#7dff8a}
.badge{position:absolute;top:-4px;right:-4px;background:#e5484d;color:#fff;border-radius:10px;font-size:11px;padding:1px 6px;font-weight:900}
.arow{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.arow .btn{padding:7px 10px;font-size:13px}
.ain{padding:8px 10px;border-radius:10px;border:none;font-size:14px;min-width:120px;color:#123}

#cinFx{position:fixed;inset:0;z-index:3;pointer-events:none}
#cinFx.aurore{background:linear-gradient(170deg,#0000 15%,#2aff8a66 30%,#0000 42%,#5affc055 52%,#0000 66%),linear-gradient(#050a2acc,#0a1a3a88 60%,#0000);animation:aurore 2s infinite alternate}
@keyframes aurore{from{filter:hue-rotate(0deg);opacity:.7}to{filter:hue-rotate(40deg);opacity:1}}
#cinFx.fantome{background:radial-gradient(circle,#0000 40%,#bff4ff55 100%)}
#cinFx.flash{background:#bfe8ff;opacity:0;animation:flash .25s}
@keyframes flash{from{opacity:.95}to{opacity:0}}
#cinTitre{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:22;font-size:min(9vw,64px);font-weight:900;font-style:italic;color:#fff;text-shadow:0 5px 0 #000,0 0 30px #ff4040;white-space:nowrap;animation:cinT .5s}
@keyframes cinT{from{transform:translateX(-50%) scale(2.2);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
#cinBandes div{position:fixed;left:0;right:0;height:9vh;background:#000;z-index:21}
#cinBandes div:first-child{top:0}#cinBandes div:last-child{bottom:0}
#loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;background:#0b2340;z-index:60}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="loading">Chargement de l'île… 🎣</div>

<div id="login" class="hide"><div class="box">
  <div id="logo">FISH <span>&amp;</span> SELL</div>
  <div class="sous">Pêche, vends, deviens le meilleur pêcheur !</div>
  <input id="lnom" placeholder="Pseudo" maxlength="16" autocomplete="username">
  <input id="lpass" type="password" placeholder="Mot de passe" autocomplete="current-password">
  <input id="lcode" class="hide" type="password" placeholder="🔑 Code secret du Créateur">
  <button class="btn vert" id="bJouer">▶ JOUER</button>
  <button class="btn" id="bCreer">✨ Créer un compte</button>
  <div id="lmsg"></div>
</div></div>

<div id="jeu" class="hide">
  <div id="hud" class="txt"><div id="argent">0 $</div><div id="niv">Niveau 1</div><div id="xpbar"><div></div></div></div>
  <div id="hudR" class="txt"><div id="heure">08:00</div><div id="meteo">☀️ Soleil</div><div id="zone"></div><div id="appatInfo"></div><div id="srvHud"></div><div id="boostHud"></div></div>
  <div id="btns" class="hide">
    <button class="btn" id="bSac">🎒 Sac</button>
    <button class="btn jaune" id="bCarnet">📖 Carnet</button>
    <button class="btn" id="bCarte">🗺️</button>
    <button class="btn gris" id="bTop">🏆</button>
  </div>
  <div id="aide" class="txt">ZQSD : bouger • ESPACE : sauter • Shift : courir • Clic droit + glisser : caméra • Molette : zoom<br>Clic gauche maintenu : lancer • 1 : canne • 2 : sac • 3 : carnet • 4 : inventaire • 5 : carte • E : parler / bateau • R : ramener</div>
  <div id="boussole"><div id="bstrip"></div><div id="bmark">▲</div></div>
  <div id="hotbar">
    <div class="slot on" id="slot1"><span class="k">1</span><div class="n" id="slot1n">Canne</div></div>
    <div class="slot" data-k="2"><span class="k">2</span>🎒<div class="n">Sac</div></div>
    <div class="slot" data-k="3"><span class="k">3</span>📖<div class="n">Carnet</div></div>
    <div class="slot" data-k="4"><span class="k">4</span>🧰<div class="n">Inventaire</div></div>
    <div class="slot" data-k="5"><span class="k">5</span>🗺️<div class="n">Carte</div></div>
    <div class="slot" data-k="6"><span class="k">6</span>🏆<div class="n">Classement</div></div>
    <div class="slot" id="slot7"><span class="k">7</span>🦀<div class="n" id="slot7n">Casier</div></div>
    <div class="slot" id="slot8"><span class="k">8</span>🪂<div class="n">Planeur</div></div>
    <div class="slot" id="slot9"><span class="k">9</span>📡<div class="n">Radar</div></div>
    <div class="slot" id="slotAmis"><span class="k">0</span>👥<div class="n">Amis</div><span class="badge hide" id="badgeAmis">!</span></div>
    <div class="slot hide" id="slotAdmin" style="border-color:#ffd84a"><span class="k">K</span>👑<div class="n" id="slotAdminN">Créateur</div></div>
    <div class="slot" id="slotSaut" style="width:92px"><span class="k">ESPACE</span>⤴️<div class="n">Sauter</div></div>
  </div>
  <div id="oxy" class="hide"><div class="t">🤿 Oxygène</div><div class="b"><div></div></div></div>
  <div id="queteHud" class="hide txt"></div>
  <button class="btn" id="bPlonge" class="hide">🤿 Plonger (G)</button>
  <div id="prompt" class="hide"></div>
  <div id="power" class="hide"><div></div></div>
  <div id="reel" class="hide txt">
    <div id="reelNom">???</div>
    <div id="track"><div id="pbar"></div><div id="ficon">🐟</div></div>
    <div id="prog"><div></div></div>
    <div id="reelAide">Maintiens le clic (ou ESPACE) pour garder le poisson dans la barre !</div>
  </div>
  <div id="mob">
    <div id="joy"><div id="joyK"></div></div>
    <button class="btn" id="bE">E</button>
    <button class="btn jaune" id="bSaut" style="font-size:14px">⤴<br>SAUTER</button>
    <button class="btn" id="bCast">🎣<br>PÊCHER</button>
  </div>
</div>
<div id="labels"></div>
<div id="sousleau" class="hide"></div>
<div id="cinFx" class="hide"></div><div id="cinTitre" class="hide"></div><div id="cinBandes" class="hide"><div></div><div></div></div>
<div id="toasts"></div>
<div id="prise" class="hide"></div>
<div id="panel" class="hide"><div class="win">
  <div class="tete"><div id="ptitre">Titre</div><button class="btn rouge" id="pclose">✕</button></div>
  <div id="pcont"></div>
</div></div>

<script>
'use strict';
// =====================================================================
//  OUTILS
// =====================================================================
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const fmt = n => Math.floor(n).toLocaleString('fr-FR') + ' $';
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

// ---------- matrices (colonnes) ----------
const M4 = {
  id() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  T(x, y, z) { const m = M4.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
  S(x, y, z) { const m = M4.id(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; },
  Ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  Rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  Rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]); },
  look(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  pt(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; },
  chain(...ms) { let o = ms[0]; for (let i = 1; i < ms.length; i++) o = M4.mul(o, ms[i]); return o; }
};

// =====================================================================
//  MOTEUR 3D (WebGL, fait maison)
// =====================================================================
const cv = $('c');
const gl = cv.getContext('webgl', { antialias: true }) || cv.getContext('experimental-webgl');
if (!gl) { document.body.innerHTML = '<div style="padding:40px;font-size:22px">Ton appareil ne supporte pas la 3D (WebGL) 😢</div>'; throw new Error('no webgl'); }
const VS = \`
attribute vec3 p;attribute vec3 n;attribute vec3 c;
uniform mat4 vp;uniform mat4 m;uniform float wave;uniform float t;uniform float ps;
varying vec3 vc;varying vec3 vn;varying vec3 vw;
void main(){
  vec4 w=m*vec4(p,1.0);
  vec3 nn=(m*vec4(n,0.0)).xyz;
  if(wave>0.5){
    float a=w.x*0.35+t*1.3, b=w.z*0.3+t*1.1, d=(w.x+w.z)*0.6+t*2.0;
    w.y+=sin(a)*0.13+cos(b)*0.13+sin(d)*0.04;
    float dx=cos(a)*0.35*0.13+cos(d)*0.6*0.04, dz=-sin(b)*0.3*0.13+cos(d)*0.6*0.04;
    nn=vec3(-dx,1.0,-dz);
  }
  vw=w.xyz;vn=nn;vc=c;
  gl_PointSize=ps;
  gl_Position=vp*w;
}\`;
const FS = \`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 sunDir;uniform vec3 sunCol;uniform vec3 amb;uniform vec3 fogCol;uniform vec3 cam;uniform vec3 tint;uniform vec3 zen;uniform vec3 halo;uniform vec3 sunPos;
uniform float fogN;uniform float fogF;uniform float wave;uniform float unlit;uniform float nofog;uniform float alpha;uniform float t;uniform float sky;uniform float det;
uniform sampler2D hmap;
varying vec3 vc;varying vec3 vn;varying vec3 vw;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
vec3 tone(vec3 c){c*=1.12;return clamp((c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14),0.0,1.0);}
void main(){
  if(sky>0.5){
    vec3 d=normalize(vw-cam);float up=max(d.y,0.0);
    vec3 c=mix(fogCol,zen,pow(up,0.5));
    float s=max(dot(d,sunPos),0.0);
    c+=halo*(pow(s,900.0)*3.0+pow(s,60.0)*0.45+pow(s,7.0)*0.18);
    gl_FragColor=vec4(c,1.0);return;
  }
  vec3 base=vc*tint;
  if(det>0.5){float n=vnoise(vw.xz*1.3)*0.5+vnoise(vw.xz*4.7)*0.3+vnoise(vw.xz*0.23)*0.2;base*=0.82+0.34*n;}
  vec3 col;float a=alpha;
  if(unlit>0.5){col=base;}
  else{
    vec3 N=normalize(vn);
    if(wave>0.5){
      float h=texture2D(hmap,(vw.xz+420.0)/840.0).r*30.0-10.0;float depth=max(-h,0.0);
      vec3 N2=normalize(N+vec3(sin(vw.x*2.1+t*2.6)+sin(vw.z*1.7-t*2.2+vw.x*0.4),0.0,cos(vw.z*2.3+t*2.1)+cos(vw.x*1.9-t*2.4))*0.05);
      vec3 V=normalize(cam-vw);
      vec3 shallow=vec3(0.16,0.74,0.78),deep=vec3(0.02,0.20,0.40);
      vec3 wc=mix(shallow,deep,smoothstep(0.0,7.0,depth))*(amb*0.95+sunCol*0.55);
      float fr=0.03+0.97*pow(1.0-max(dot(N2,V),0.0),5.0);
      vec3 refl=mix(fogCol,zen,0.45);
      col=mix(wc,refl,clamp(fr*0.8,0.0,0.85));
      vec3 H=normalize(V+sunDir);
      float sp=pow(max(dot(N2,H),0.0),220.0)*2.5+pow(max(dot(N2,H),0.0),28.0)*0.12;
      col+=sunCol*sp;
      float fo=smoothstep(0.9,0.0,depth)*(0.55+0.45*sin(vw.x*3.0+vw.z*2.0+t*2.5));
      fo+=smoothstep(0.62,1.0,vnoise(vw.xz*0.9+vec2(t*0.3,t*0.2)))*0.35*smoothstep(4.0,0.5,depth);
      col=mix(col,vec3(0.95)*(amb+sunCol*0.65),clamp(fo,0.0,0.85));
      a=mix(0.5,0.94,smoothstep(0.0,5.0,depth));
    } else {
      float d=max(dot(N,sunDir),0.0);
      vec3 hemi=mix(amb*0.5,amb*1.15,N.y*0.5+0.5);
      col=base*(hemi+sunCol*d*1.05);
    }
    col=tone(col);
  }
  if(nofog<0.5){
    float dist=length(cam-vw);
    float f=clamp((dist-fogN)/(fogF-fogN),0.0,1.0);
    col=mix(col,fogCol,f);
  }
  gl_FragColor=vec4(col,a);
}\`;
function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const A = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n'), c: gl.getAttribLocation(prog, 'c') };
const U = {}; ['vp', 'm', 'wave', 't', 'ps', 'sunDir', 'sunCol', 'amb', 'fogCol', 'cam', 'tint', 'fogN', 'fogF', 'unlit', 'nofog', 'alpha', 'zen', 'halo', 'sunPos', 'sky', 'det', 'hmap'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
gl.enableVertexAttribArray(A.p); gl.enableVertexAttribArray(A.n); gl.enableVertexAttribArray(A.c);
gl.enable(gl.DEPTH_TEST);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

// ---------- constructeur de formes ----------
class B {
  constructor() { this.p = []; this.n = []; this.c = []; }
  v(x, y, z, nx, ny, nz, col) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); }
  tri(a, b, c, col, up) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (up && ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const cs = Array.isArray(col[0]) ? col : [col, col, col];
    this.v(a[0], a[1], a[2], nx, ny, nz, cs[0]); this.v(b[0], b[1], b[2], nx, ny, nz, cs[1]); this.v(c[0], c[1], c[2], nx, ny, nz, cs[2]);
  }
  // boîte : centre, taille, couleur, rotation Y
  box(cx, cy, cz, sx, sy, sz, col, ry, shade) {
    ry = ry || 0; const co = Math.cos(ry), si = Math.sin(ry);
    const R = (x, z) => [cx + x * co + z * si, cz - x * si + z * co];
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const F = [
      [[1, 0, 0], [[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]]],
      [[-1, 0, 0], [[-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, -hy, -hz]]],
      [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
      [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]]],
      [[0, 0, 1], [[hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [-hx, -hy, hz]]],
      [[0, 0, -1], [[-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [hx, -hy, -hz]]]
    ];
    for (const [nn, vs] of F) {
      const nr = R(nn[0], nn[2]); const nx = nr[0] - cx, nz = nr[1] - cz;
      const pts = vs.map(q => { const r = R(q[0], q[2]); return [r[0], cy + q[1], r[1]]; });
      const cc = shade ? col.map(v => v * (nn[1] > 0 ? 1.06 : nn[1] < 0 ? 0.8 : 0.95)) : col;
      for (const i of [0, 1, 2, 0, 2, 3]) this.v(pts[i][0], pts[i][1], pts[i][2], nx, nn[1], nz, cc);
    }
  }
  // cylindre vertical (r2=0 => cône)
  cyl(cx, cy, cz, r1, r2, h, seg, col, rot) {
    rot = rot || 0;
    for (let i = 0; i < seg; i++) {
      const a0 = rot + i / seg * Math.PI * 2, a1 = rot + (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
      const p00 = [cx + Math.cos(a0) * r1, cy, cz + Math.sin(a0) * r1], p01 = [cx + Math.cos(a1) * r1, cy, cz + Math.sin(a1) * r1];
      const p10 = [cx + Math.cos(a0) * r2, cy + h, cz + Math.sin(a0) * r2], p11 = [cx + Math.cos(a1) * r2, cy + h, cz + Math.sin(a1) * r2];
      const sl = (r1 - r2) / h; const nx = Math.cos(am), nz = Math.sin(am), ny = sl; const l = Math.hypot(nx, ny, nz);
      for (const q of [p00, p10, p11, p00, p11, p01]) this.v(q[0], q[1], q[2], nx / l, ny / l, nz / l, col);
      if (r2 > 0) { for (const q of [[cx, cy + h, cz], p11, p10]) this.v(q[0], q[1], q[2], 0, 1, 0, col); }
      for (const q of [[cx, cy, cz], p00, p01]) this.v(q[0], q[1], q[2], 0, -1, 0, col);
    }
  }
  // sphère basse résolution (étirable)
  sph(cx, cy, cz, rx, ry, rz, col, seg, jit) {
    seg = seg || 8; const rs = seg, cs = seg * 2; const rr = jit ? mulberry(Math.floor(cx * 13 + cz * 7 + cy * 3)) : null;
    const P = (i, j) => { const th = i / rs * Math.PI, ph = j / cs * Math.PI * 2; const k = jit && i > 0 && i < rs ? 1 + (rr() - 0.5) * jit : 1; return [Math.sin(th) * Math.cos(ph) * k, Math.cos(th) * k, Math.sin(th) * Math.sin(ph) * k]; };
    const G = []; for (let i = 0; i <= rs; i++) { G.push([]); for (let j = 0; j <= cs; j++) G[i].push(j === cs ? G[i][0] : P(i, j)); }
    const W = q => [cx + q[0] * rx, cy + q[1] * ry, cz + q[2] * rz];
    for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) {
      const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1];
      const tri = (x, y, z) => { const nx = (x[0] + y[0] + z[0]) / 3 / rx, ny = (x[1] + y[1] + z[1]) / 3 / ry, nz = (x[2] + y[2] + z[2]) / 3 / rz; const l = Math.hypot(nx, ny, nz) || 1; for (const q of [x, y, z]) { const w = W(q); this.v(w[0], w[1], w[2], nx / l, ny / l, nz / l, col); } };
      if (i > 0) tri(a, b, d); if (i < rs - 1) tri(d, b, c);
    }
  }
  mesh(mode) { return mkMesh(this, mode); }
}
// terrain lisse : normales et couleurs par sommet
function terrainGrid(b, X0, Z0, N, S, colFn, skipFn) {
  const W1 = N + 1, hs = new Float32Array(W1 * W1);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) hs[i * W1 + j] = H(X0 + i * S, Z0 + j * S);
  const hv = (i, j) => hs[clamp(i, 0, N) * W1 + clamp(j, 0, N)];
  const nor = [], cols = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const nx = hv(i - 1, j) - hv(i + 1, j), nz = hv(i, j - 1) - hv(i, j + 1), ny = 2 * S; const l = Math.hypot(nx, ny, nz);
    const n = [nx / l, ny / l, nz / l]; nor.push(n);
    cols.push(colFn(X0 + i * S, Z0 + j * S, hv(i, j), n[1]));
  }
  const V = (i, j) => { const k = i * W1 + j, n = nor[k], c = cols[k]; b.v(X0 + i * S, hs[k], Z0 + j * S, n[0], n[1], n[2], c); };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (skipFn && skipFn(hv(i, j), hv(i + 1, j), hv(i, j + 1), hv(i + 1, j + 1))) continue;
    V(i, j); V(i + 1, j + 1); V(i + 1, j); V(i, j); V(i, j + 1); V(i + 1, j + 1);
  }
}
function mkMesh(b, mode) {
  const mk = arr => { const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return buf; };
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < b.p.length; i += 3) for (let k = 0; k < 3; k++) { if (b.p[i + k] < bb[k]) bb[k] = b.p[i + k]; if (b.p[i + k] > bb[k + 3]) bb[k + 3] = b.p[i + k]; }
  return { pb: mk(b.p), nb: mk(b.n), cb: mk(b.c), count: b.p.length / 3, mode: mode === undefined ? gl.TRIANGLES : mode, bb };
}
function dynMesh() { return { pb: gl.createBuffer(), nb: gl.createBuffer(), cb: gl.createBuffer(), count: 0, mode: gl.LINES }; }
function majDyn(m, p, c, mode) {
  m.mode = mode; m.count = p.length / 3; if (!m.count) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, m.pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p.length), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c), gl.DYNAMIC_DRAW);
}
const ONE = [1, 1, 1];
function draw(me, m, o) {
  if (!me.count) return; o = o || {};
  gl.uniformMatrix4fv(U.m, false, m || IDM);
  gl.uniform3fv(U.tint, o.tint || ONE);
  gl.uniform1f(U.unlit, o.unlit ? 1 : 0); gl.uniform1f(U.nofog, o.nofog ? 1 : 0);
  gl.uniform1f(U.wave, o.wave ? 1 : 0); gl.uniform1f(U.alpha, o.alpha || 1); gl.uniform1f(U.ps, o.ps || 1);
  gl.uniform1f(U.sky, o.sky ? 1 : 0); gl.uniform1f(U.det, o.det ? 1 : 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, me.pb); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, me.nb); gl.vertexAttribPointer(A.n, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, me.cb); gl.vertexAttribPointer(A.c, 3, gl.FLOAT, false, 0, 0);
  gl.drawArrays(me.mode, 0, me.count);
}
const IDM = M4.id();
// ---------- vignettes 3D (images des poissons, cannes, bateaux) ----------
let FB = null; const VIGN = {};
function vignette(key, mesh, o) {
  o = o || {}; const k2 = key + (o.noir ? '_n' : '');
  if (VIGN[k2]) return VIGN[k2];
  const S = 160;
  if (!FB) {
    FB = { fb: gl.createFramebuffer(), tex: gl.createTexture(), rb: gl.createRenderbuffer() };
    gl.bindTexture(gl.TEXTURE_2D, FB.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindRenderbuffer(gl.RENDERBUFFER, FB.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S);
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, FB.tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, FB.rb);
    if (HTEX) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, HTEX); }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.fb); gl.viewport(0, 0, S, S);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const bb = mesh.bb, c = [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2];
  const r = Math.max(0.2, Math.hypot(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]) / 2);
  const dir = o.dir || [0.75, 0.35, 0.55]; const dl = Math.hypot(...dir);
  const eye = [c[0] + dir[0] / dl * r * 2.3, c[1] + dir[1] / dl * r * 2.3, c[2] + dir[2] / dl * r * 2.3];
  const VPm = M4.mul(M4.persp(0.8, 1, 0.05, r * 10), M4.look(eye, c, [0, 1, 0]));
  gl.uniformMatrix4fv(U.vp, false, VPm);
  gl.uniform3fv(U.sunDir, [0.4, 0.8, 0.45]); gl.uniform3fv(U.sunCol, [0.95, 0.92, 0.85]); gl.uniform3fv(U.amb, [0.55, 0.58, 0.65]); gl.uniform3fv(U.cam, eye);
  draw(mesh, o.m || IDM, { nofog: 1, unlit: o.noir ? 1 : 0, tint: o.noir ? [0.05, 0.07, 0.1] : ONE });
  const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
  const c2 = document.createElement('canvas'); c2.width = S; c2.height = S; const g = c2.getContext('2d'); const im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  g.putImageData(im, 0, 0);
  return VIGN[k2] = c2.toDataURL();
}
let HTEX = null;
function imgPoisson(id, noir) { return '<img class="vig" src="' + vignette('f_' + id, fishMesh(id), { noir, dir: [0.15, 0.25, 1], m: M4.Ry(Math.PI / 2) }) + '">'; }
function imgCanne(id) { return '<img class="vig" src="' + vignette('r_' + id, rodMesh(id), { dir: [1, 0.15, 0.25], m: M4.Rz(-0.9) }) + '">'; }
function imgBateau(id) { return '<img class="vig" src="' + vignette('b_' + id, BOATS[id], { dir: [1, 0.55, 0.7] }) + '">'; }

// =====================================================================
//  L'ÎLE
// =====================================================================
const POND = [-14, 10];
const DOCK = { x0: 25, x1: 50, z0: -1.6, z1: 1.6, y: 1.05, tx0: 44, tz0: -4.5, tz1: 4.5 };
function islandD(x, z) { const a = Math.atan2(z, x); return Math.hypot(x, z) * (1 + 0.10 * Math.sin(a * 3 + 0.5) + 0.06 * Math.cos(a * 5)); }
function startH(x, z) {
  const d = islandD(x, z);
  let h = 0.2 * (34 - d);
  const nz = Math.sin(x * 0.13) * 1.3 + Math.cos(z * 0.11) * 1.2 + Math.sin((x + z) * 0.27) * 0.5 + Math.cos((x - z) * 0.21) * 0.4;
  h += nz * clamp((34 - d) / 14, 0, 1);
  if (h > 4) h = 4 + (h - 4) * 0.5;
  if (h < -7) h = -7 + (h + 7) * 0.15;
  const dp = Math.hypot(x - POND[0], z - POND[1]);
  if (dp < 11) { const s = clamp((11 - dp) / 6, 0, 1); const k = s * s * (3 - 2 * s); h = lerp(h, -1.8, k); }
  // zone du village un peu plus plate
  const dv = Math.hypot(x - 14, z);
  if (dv < 16) { const k = clamp((16 - dv) / 8, 0, 1) * 0.6; h = lerp(h, 1.6, k); }
  return h;
}
// ---- les autres îles ----
const ILES = [
  { id: 'braise', nom: '🌋 Île Braise', x: 235, z: -150, R: 30, style: 'volcan', seed: 1.3 },
  { id: 'givre', nom: '❄️ Île Givre', x: -235, z: -165, R: 30, style: 'glace', seed: 2.1 },
  { id: 'marais', nom: '🌫️ Marais Brumeux', x: -175, z: 235, R: 32, style: 'marais', seed: 3.7 },
  { id: 'recif', nom: '🐠 Récif Perdu', x: 215, z: 215, R: 26, style: 'recif', seed: 4.4 },
  { id: 'prehisto', nom: '🦖 Île Préhistorique', x: 30, z: -360, R: 38, style: 'jungle', seed: 5.2 },
  { id: 'abysses', nom: '🌀 Rocher des Abysses', x: -360, z: 40, R: 18, style: 'rocher', seed: 6.6, reach: 95 },
  { id: 'epave', nom: '', x: 150, z: -62, R: 9, style: 'banc', seed: 7.1, nodock: true, cache: true }
];
const GOUFFRE = { x: 0, z: 0, r: 19, gap: 0 };
for (const I of ILES) {
  const l = Math.hypot(I.x, I.z); I.dx = -I.x / l; I.dz = -I.z / l; // direction vers l'île de départ
  I.px = I.dz; I.pz = -I.dx; // perpendiculaire
  I.ry = Math.atan2(I.dx, I.dz);
  I.vx = I.x + I.dx * (I.R - 11); I.vz = I.z + I.dz * (I.R - 11); // place du village
  I.u0 = I.R - 7; I.u1 = I.R + 15; // ponton
  I.reach = I.reach || I.R + 45;
  if (I.id === 'abysses') { GOUFFRE.x = I.x - I.dx * 58; GOUFFRE.z = I.z - I.dz * 58; GOUFFRE.gap = Math.atan2(I.z - GOUFFRE.z, I.x - GOUFFRE.x); }
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); }
function dansGouffre(x, z) { return Math.hypot(x - GOUFFRE.x, z - GOUFFRE.z) < GOUFFRE.r; }
function porteGouffre(x, z) { const d = Math.hypot(x - GOUFFRE.x, z - GOUFFRE.z); return d > GOUFFRE.r - 2 && d < GOUFFRE.r + 8 && angDiff(Math.atan2(z - GOUFFRE.z, x - GOUFFRE.x), GOUFFRE.gap) < 0.22; }
function gouffreOuvert() { return !!(ME && ME.quetes && ME.quetes.gouffre); }
function noiseH(x, z) { return Math.sin(x * 0.13) * 1.3 + Math.cos(z * 0.11) * 1.2 + Math.sin((x + z) * 0.27) * 0.5 + Math.cos((x - z) * 0.21) * 0.4; }
function isleH(I, x, z) {
  const dx = x - I.x, dz = z - I.z, a = Math.atan2(dz, dx);
  const d = Math.hypot(dx, dz) * (1 + 0.10 * Math.sin(a * 3 + I.seed) + 0.06 * Math.cos(a * 5 + I.seed * 2));
  let h = 0.2 * (I.R - d) + noiseH(x + I.seed * 50, z) * clamp((I.R - d) / 14, 0, 1);
  if (I.style === 'volcan') { const c = Math.max(0, I.R * 0.62 - d); h += c * 0.95; if (d < 3.5) h -= (3.5 - d) * 2.2; }
  if (I.style === 'marais') { h = h * 0.4 + 0.15; if (h > 0) h -= Math.max(0, Math.sin(x * 0.31) * Math.cos(z * 0.29)) * 1.1; }
  if (I.style === 'recif') h *= 0.65;
  if (I.style === 'jungle') { h += Math.max(0, Math.sin(x * 0.09 + 1) * Math.cos(z * 0.08) * 4) * clamp((I.R - d) / 10, 0, 1); }
  if (I.style === 'rocher') { h = h * 1.6 + Math.abs(Math.sin(x * 0.4) * Math.cos(z * 0.37)) * 4 * clamp((I.R - d) / 6, 0, 1); }
  if (I.style === 'banc') { h = Math.min(h * 0.35 + 0.1, 0.9); }
  if (I.style !== 'volcan' && h > 4) h = 4 + (h - 4) * 0.5;
  if (I.style === 'rocher') { // anneau de rochers du Gouffre
    const rd = Math.hypot(x - GOUFFRE.x, z - GOUFFRE.z);
    if (rd < GOUFFRE.r + 9) {
      const ang = angDiff(Math.atan2(z - GOUFFRE.z, x - GOUFFRE.x), GOUFFRE.gap);
      const ring = clamp(1 - Math.abs(rd - (GOUFFRE.r + 3.5)) / 3.5, 0, 1);
      const pic = 6 + Math.abs(Math.sin(Math.atan2(z - GOUFFRE.z, x - GOUFFRE.x) * 9)) * 7;
      if (ang > 0.22) h = Math.max(h, -8 + ring * (pic + 8));
      if (rd < GOUFFRE.r) h = Math.min(h, -9);
    }
  }
  const dv = I.nodock ? 99 : Math.hypot(x - I.vx, z - I.vz);
  if (dv < 13) { const k = clamp((13 - dv) / 6, 0, 1) * 0.85; h = lerp(h, 1.5, k); }
  return Math.max(h, -8);
}
function H(x, z) {
  if (x * x + z * z < 120 * 120) return startH(x, z);
  let best = -8;
  for (const I of ILES) { const dx = x - I.x, dz = z - I.z; if (dx * dx + dz * dz < I.reach * I.reach) best = Math.max(best, isleH(I, x, z)); }
  return best;
}
function onIsleDock(I, x, z) {
  const dx = x - I.x, dz = z - I.z; const u = dx * I.dx + dz * I.dz, v = dx * I.px + dz * I.pz;
  return (u >= I.u0 && u <= I.u1 && Math.abs(v) <= 1.6) || (u >= I.u1 - 6 && u <= I.u1 && Math.abs(v) <= 4.5);
}
function onDock(x, z) {
  if ((x >= DOCK.x0 && x <= DOCK.x1 && z >= DOCK.z0 && z <= DOCK.z1) || (x >= DOCK.tx0 && x <= DOCK.x1 && z >= DOCK.tz0 && z <= DOCK.tz1)) return true;
  if (x >= 27 && x <= 31.5 && z >= -15 && z <= 15) return true; // promenade en bois
  for (const I of ILES) if (!I.nodock && Math.abs(x - I.x) < I.R + 20 && Math.abs(z - I.z) < I.R + 20 && onIsleDock(I, x, z)) return true;
  return false;
}
function groundY(x, z) { const h = H(x, z); return onDock(x, z) ? Math.max(h, DOCK.y) : h; }
function ileProche(x, z) { for (const I of ILES) if (!I.nodock && Math.hypot(x - I.x, z - I.z) < I.R + 45) return I; return null; }
let MEGA = null; // { x, z, reste, variante }
let KRAKEN = null, ECLIPSE = false, CIN = null;
function waveY(x, z, t) { return Math.sin(x * 0.35 + t * 1.3) * 0.13 + Math.cos(z * 0.3 + t * 1.1) * 0.13 + Math.sin((x + z) * 0.6 + t * 2.0) * 0.04; }
const PATHS = [[[26, 0], [6, 0]], [[6, 0], [-2, -4]], [[6, 0], [8, -13]], [[6, 0], [-6, 8]], [[18, 0], [18, -4]], [[18, 0], [18, 5]]];
function distSeg(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
function onPath(x, z) { let m = 99; for (const s of PATHS) m = Math.min(m, distSeg(x, z, s[0], s[1])); return m; }
function zoneAt(x, z) {
  if (MEGA && Math.hypot(x - MEGA.x, z - MEGA.z) < 45) return 'mega';
  if (dansGouffre(x, z)) return 'gouffre';
  if (Math.hypot(x - GOUFFRE.x, z - GOUFFRE.z) < 40) return 'abysses';
  const I = ileProche(x, z); if (I) return I.id;
  if (Math.hypot(x - POND[0], z - POND[1]) < 9.5) return 'etang';
  return Math.hypot(x, z) > 52 ? 'large' : 'cote';
}
const NOM_ZONE = { etang: '🌿 Étang', cote: '🏖️ Côte', large: '🌊 Large', braise: '🌋 Île Braise', givre: '❄️ Île Givre', marais: '🌫️ Marais Brumeux', recif: '🐠 Récif Perdu', prehisto: '🦖 Île Préhistorique', mega: '🦈 Territoire du Mégalodon', abysses: '🌀 Rocher des Abysses', gouffre: '🐙 Gouffre du Kraken' };
const COLLIDERS = [];

const C = {
  sable: hex('#e9d49b'), sableH: hex('#d8c085'), herbe: hex('#63b347'), herbe2: hex('#4f9a3b'), herbe3: hex('#7cc456'), roche: hex('#8b8f93'),
  fond: hex('#c9b27a'), fondP: hex('#2a6f80'), chemin: hex('#c8a46a'), bois: hex('#9a6a3e'), boisF: hex('#6e4826'), boisC: hex('#b9875a'),
  toitR: hex('#c8443a'), toitB: hex('#3a78c8'), blanc: hex('#f2f2ee'), rouge: hex('#d8423a'), feuille: hex('#3f9b3a'), feuille2: hex('#2f7f30'),
  tronc: hex('#8a6038'), pierre: hex('#9aa0a6'), pierreF: hex('#6c7176'), jaune: hex('#ffd84a'), lampe: hex('#ffe9a0')
};
function buildWorld() {
  const b = new B(), glow = new B();
  const rand = mulberry(42);
  function lampadaire(x, y, z) {
    const fer = hex('#3b3f45');
    b.cyl(x, y, z, 0.1, 0.07, 2.75, 6, fer); b.box(x, y + 2.72, z, 0.46, 0.06, 0.46, fer);
    glow.box(x, y + 2.98, z, 0.36, 0.46, 0.36, C.lampe);
    b.box(x, y + 3.24, z, 0.56, 0.08, 0.56, fer); b.cyl(x, y + 3.28, z, 0.3, 0, 0.25, 4, fer, Math.PI / 4);
  }
  // ---- terrain ----
  const N = 110, S = 1.7, O = -N * S / 2;
  const col = (x, z, h) => {
    let c;
    if (h < -3) c = mixc(C.fond, hex('#16507a'), clamp((-h - 3) / 3.5, 0, 1));
    else if (h < 0.15) c = mixc(C.sableH, C.fond, clamp(-h / 3, 0, 1));
    else if (h < 0.75) c = C.sable;
    else {
      const n = Math.sin(x * 0.7) * Math.cos(z * 0.6) + Math.sin(x * 0.23 + z * 0.31);
      c = n > 0.8 ? C.herbe3 : n < -0.7 ? C.herbe2 : C.herbe;
      if (h > 4.3) c = mixc(c, C.roche, clamp((h - 4.3) / 1.5, 0, 0.6));
      const dpth = onPath(x, z); if (dpth < 1.7) c = mixc(C.chemin, c, clamp((dpth - 1.0) / 0.7, 0, 1));
    }
    const j = 0.96 + rand() * 0.08; return [c[0] * j, c[1] * j, c[2] * j];
  };
  terrainGrid(b, O, O, N, S, (x, z, h, ny) => { let c = col(x, z, h); if (h > 0.8 && ny < 0.8) c = mixc(c, C.roche, clamp((0.8 - ny) * 3, 0, 0.7)); return c; });
  // ---- ponton ----
  const dy = DOCK.y;
  for (let x = DOCK.x0; x < DOCK.x1; x += 1.0) b.box(x + 0.5, dy - 0.1, 0, 0.92, 0.2, 3.2, (Math.floor(x) % 2 ? C.boisC : C.bois), 0, true);
  for (let z = DOCK.tz0; z < DOCK.tz1; z += 1.0) b.box((DOCK.tx0 + DOCK.x1) / 2, dy - 0.08, z + 0.5, DOCK.x1 - DOCK.tx0, 0.2, 0.92, (Math.floor(z) % 2 ? C.boisC : C.bois), 0, true);
  for (let x = DOCK.x0 + 2; x <= DOCK.x1; x += 4) for (const z of [-1.6, 1.6]) b.cyl(x, -4, z, 0.18, 0.18, dy + 4.6, 6, C.boisF);
  for (const [x, z] of [[DOCK.tx0, -4.5], [DOCK.tx0, 4.5], [DOCK.x1, -4.5], [DOCK.x1, 4.5]]) b.cyl(x, -4, z, 0.2, 0.2, dy + 4.9, 6, C.boisF);
  // corde/rambarde
  b.box((DOCK.tx0 + DOCK.x1) / 2, dy + 0.7, -4.5, DOCK.x1 - DOCK.tx0, 0.1, 0.1, C.boisF); b.box((DOCK.tx0 + DOCK.x1) / 2, dy + 0.7, 4.5, DOCK.x1 - DOCK.tx0, 0.1, 0.1, C.boisF);
  // caisses et filets sur le ponton
  b.box(46, dy + 0.4, 3.5, 0.8, 0.8, 0.8, C.boisC, 0.3, true); b.box(46.9, dy + 0.35, 3.6, 0.7, 0.7, 0.7, C.bois, -0.2, true); b.box(46.4, dy + 1.05, 3.5, 0.6, 0.5, 0.6, C.boisC, 0.6, true);
  b.cyl(48.5, dy, -3.6, 0.35, 0.35, 0.9, 8, hex('#5a7a8a'));
  // lampadaires du ponton
  for (const [x, z] of [[DOCK.x0 + 1, 2.0], [DOCK.tx0, -4.0], [DOCK.x1 - 0.5, 4.0]]) lampadaire(x, dy, z);

  // ---- grande promenade en bois le long de la plage + lanternes suspendues ----
  for (let z = -15; z < 15; z += 1) { if (z >= -2 && z < 2) continue; b.box(29.25, dy - 0.1, z + 0.5, 4.5, 0.2, 0.92, (Math.abs(z) % 2 ? C.boisC : C.bois), 0, true); }
  for (let z = -14; z <= 14; z += 3.5) for (const x of [27.2, 31.3]) b.cyl(x, -3, z, 0.17, 0.17, dy + 3.5, 6, C.boisF);
  for (let z = -15; z < 15; z += 1.5) { if (Math.abs(z + 0.75) < 2.6) continue; b.box(31.45, dy + 0.75, z + 0.75, 0.1, 0.1, 1.5, C.boisF); b.box(31.45, dy + 0.4, z + 0.75, 0.08, 0.7, 0.08, C.boisF); }
  for (const z of [-13, -7, 7, 13]) {
    b.cyl(31.6, dy, z, 0.13, 0.13, 3.6, 6, C.boisF); b.box(32.3, dy + 3.5, z, 1.6, 0.14, 0.14, C.boisF);
    b.box(33, dy + 3.25, z, 0.04, 0.45, 0.04, hex('#222')); b.box(33, dy + 2.95, z, 0.42, 0.08, 0.42, hex('#3a2a1a')); b.box(33, dy + 2.45, z, 0.42, 0.06, 0.42, hex('#3a2a1a'));
    glow.box(33, dy + 2.7, z, 0.34, 0.44, 0.34, hex('#ffd27a'));
  }
  // ---- boutique de cannes (toit rouge) ----
  const shop = (cx, cz, w, d, ry, toit, mur) => {
    const y = Math.min(H(cx - w / 2, cz - d / 2), H(cx + w / 2, cz + d / 2), H(cx, cz)) - 0.5;
    const yt = Math.max(H(cx, cz), y + 0.5) + 3.2;
    b.box(cx, (y + yt) / 2, cz, w, yt - y, d, mur, ry, true);
    // toit en pente (pyramide 4 côtés)
    const co = Math.cos(ry), si = Math.sin(ry); const R = (x, z) => [cx + x * co + z * si, cz - x * si + z * co];
    const hw = w / 2 + 0.6, hd = d / 2 + 0.6; const top = [cx, yt + 2.2, cz];
    const cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(q => { const r = R(q[0], q[1]); return [r[0], yt, r[1]]; });
    for (let i = 0; i < 4; i++) b.tri(cs[i], cs[(i + 1) % 4], top, toit, true);
    for (let i = 0; i < 4; i++) b.tri(cs[(i + 1) % 4], cs[i], [cx, yt, cz], toit.map(v => v * 0.6));
    // porte + fenêtres (face +z locale)
    const fp = R(0, d / 2 + 0.03); b.box(fp[0], H(cx, cz) + 1.0, fp[1], 1.2, 2.0, 0.08, C.boisF, ry);
    for (const wx of [-w / 2 + 1.1, w / 2 - 1.1]) { const fw = R(wx, d / 2 + 0.03); glow.box(fw[0], H(cx, cz) + 1.6, fw[1], 0.9, 0.8, 0.07, C.lampe, ry); }
    COLLIDERS.push({ x: cx, z: cz, r: Math.max(w, d) / 2 + 0.3 });
    return H(cx, cz);
  };
  const ys = shop(18, -9, 7, 5, 0, C.toitR, hex('#e8dcc4'));
  // enseigne canne
  b.box(18, ys + 3.6, -6.4, 2.6, 0.7, 0.12, C.boisF); b.box(18, ys + 3.6, -6.32, 2.2, 0.08, 0.05, C.jaune);
  // maisons
  shop(-2, -10, 5, 4, 0.4, C.toitB, hex('#f0e6d6'));
  shop(-3, 17, 5, 4.5, 2.6, hex('#5a9a4a'), hex('#e6d8bf'));
  shop(6, 15, 4.5, 4, 3.4, C.toitR, hex('#d9e4ec'));

  // ---- étal du marchand ----
  {
    const cx = 18, cz = 7.5, y = H(cx, cz);
    b.box(cx, y + 0.5, cz - 1.2, 4.2, 1.0, 1.0, C.bois, 0, true); // comptoir
    b.box(cx, y + 1.02, cz - 1.2, 4.4, 0.08, 1.1, C.boisC);
    for (const [x, z] of [[-2, -1.7], [2, -1.7], [-2, 1.2], [2, 1.2]]) b.cyl(cx + x, y - 0.5, cz + z, 0.1, 0.1, 3.6, 6, C.boisF);
    for (let i = 0; i < 8; i++) b.box(cx - 2.2 + i * 0.55 + 0.27, y + 3.1, cz - 0.25, 0.55, 0.12, 3.4, i % 2 ? C.blanc : hex('#2b9be0'));
    // poissons exposés
    for (let i = 0; i < 5; i++) b.sph(cx - 1.5 + i * 0.75, y + 1.15, cz - 1.25, 0.28, 0.1, 0.13, hex(['#5a8ad0', '#c0c8d0', '#e05030', '#d8b040', '#3a7a8a'][i]), 4);
    b.box(cx + 2.8, y + 0.35, cz - 1.0, 0.8, 0.7, 0.8, C.boisC, 0.4, true); b.box(cx - 2.8, y + 0.35, cz - 0.6, 0.8, 0.7, 0.8, C.bois, -0.3, true);
    COLLIDERS.push({ x: cx, z: cz - 0.3, r: 2.3 });
  }
  // ---- stand d'appâts (tonneaux) ----
  {
    const cx = 25.5, cz = -4.2, y = H(cx, cz);
    for (const [x, z, c] of [[-0.8, 0, '#7a5230'], [0.3, 0.2, '#8a6238'], [1.3, -0.3, '#7a5230']]) { b.cyl(cx + x, y - 0.3, cz + z, 0.45, 0.45, 1.3, 9, hex(c)); b.cyl(cx + x, y + 0.6, cz + z, 0.47, 0.47, 0.08, 9, hex('#444')); }
    b.box(cx, y + 2.6, cz, 3.4, 0.15, 2.2, hex('#3fbf55'), 0); for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) b.cyl(cx + x, y - 0.3, cz + z, 0.07, 0.07, 2.9, 5, C.boisF);
    COLLIDERS.push({ x: cx, z: cz, r: 1.6 });
  }
  // ---- sanctuaire des totems ----
  {
    const cx = 7, cz = -18, y = H(cx, cz);
    b.cyl(cx, y - 1, cz, 4.2, 4.0, 1.25, 10, C.pierre); b.cyl(cx, y + 0.25, cz, 3.2, 3.0, 0.25, 10, C.pierreF);
    const tc = [['#ffb020', '#ffe066'], ['#5a6cff', '#c0c8ff'], ['#3a8ad0', '#9fd6ff'], ['#9aa0a6', '#e0e6ea']];
    tc.forEach((t, i) => {
      const a = -Math.PI / 2 + (i - 1.5) * 0.65, x = cx + Math.cos(a) * 2.2, z = cz + Math.sin(a) * 2.2;
      for (let k = 0; k < 3; k++) { b.box(x, y + 0.9 + k * 0.75, z, 0.75, 0.72, 0.75, hex(k % 2 ? t[1] : t[0]), a, true); }
      glow.box(x + Math.cos(a + Math.PI / 2) * 0, y + 1.65, z, 0.78, 0.12, 0.2, hex(t[1]), a);
    });
    COLLIDERS.push({ x: cx, z: cz - 1, r: 3.3 });
  }
  // ---- phare ----
  {
    const cx = -11, cz = -26, y = H(cx, cz) - 0.5;
    for (let k = 0; k < 6; k++) b.cyl(cx, y + k * 1.6, cz, 1.6 - k * 0.12, 1.6 - (k + 1) * 0.12, 1.6, 12, k % 2 ? C.blanc : C.rouge);
    b.cyl(cx, y + 9.6, cz, 1.3, 1.3, 0.2, 12, hex('#333')); glow.cyl(cx, y + 9.8, cz, 0.8, 0.8, 1.2, 8, C.lampe); b.cyl(cx, y + 11, cz, 1.1, 0, 1.0, 12, C.rouge);
    COLLIDERS.push({ x: cx, z: cz, r: 1.8 });
  }
  // ---- arbres ----
  const arbres = [];
  for (let k = 0; k < 600 && arbres.length < 85; k++) {
    const x = (rand() - 0.5) * 72, z = (rand() - 0.5) * 72, h = H(x, z);
    if (h < 0.55 || onPath(x, z) < 4.2 || (x > 19 && Math.abs(z) < 9) || Math.hypot(x - POND[0], z - POND[1]) < 10) continue;
    if (COLLIDERS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 2.2)) continue;
    if (arbres.some(a => Math.hypot(x - a[0], z - a[1]) < 3.2)) continue;
    if (Math.hypot(x - 14, z) < 9 && Math.abs(z) < 5) continue;
    arbres.push([x, z]);
    if (h < 1.9) { // palmier
      const lean = rand() * Math.PI * 2, hh = 4.5 + rand() * 2; let px = x, pz = z, py = h - 0.2;
      for (let s = 0; s < 6; s++) { const nx = px + Math.cos(lean) * 0.18 * s * 0.4, nz = pz + Math.sin(lean) * 0.18 * s * 0.4; b.cyl(px, py, pz, 0.3 - s * 0.025, 0.28 - s * 0.025, hh / 6 + 0.05, 6, s % 2 ? C.tronc : hex('#9a7048')); px = nx; pz = nz; py += hh / 6; }
      for (let f = 0; f < 7; f++) {
        const a = f / 7 * Math.PI * 2 + rand(), L = 2.6; const ex = px + Math.cos(a) * L, ez = pz + Math.sin(a) * L;
        const pr = [-Math.sin(a) * 0.55, Math.cos(a) * 0.55];
        b.tri([px, py, pz], [ex + pr[0], py - 0.9, ez + pr[1]], [ex - pr[0], py - 0.9, ez - pr[1]], f % 2 ? C.feuille : C.feuille2, true);
        b.tri([px, py, pz], [px + Math.cos(a) * 1.2, py + 0.35, pz + Math.sin(a) * 1.2], [ex, py - 0.9, ez], C.feuille, true);
      }
      b.sph(px, py - 0.2, pz, 0.25, 0.25, 0.25, hex('#6b4a2a'), 4);
      COLLIDERS.push({ x, z, r: 0.5 });
    } else { // arbre rond
      const hh = 1.8 + rand() * 1.2, r = 1.5 + rand() * 0.8;
      b.cyl(x, h - 0.3, z, 0.32, 0.25, hh + 0.5, 6, C.tronc);
      const g = rand() > 0.5 ? C.feuille : C.feuille2;
      b.sph(x, h + hh + r * 0.7, z, r, r * 0.9, r, g, 6, 0.25);
      b.sph(x + r * 0.5, h + hh + r * 0.3, z - r * 0.3, r * 0.6, r * 0.55, r * 0.6, mixc(g, C.herbe3, 0.3), 5, 0.2);
      COLLIDERS.push({ x, z, r: 0.6 });
    }
  }
  // ---- rochers ----
  for (let k = 0; k < 40; k++) {
    const a = rand() * Math.PI * 2, d = 26 + rand() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(z) < 8 && x > 20) continue;
    const h = H(x, z), s = 0.5 + rand() * 1.4; b.sph(x, h + s * 0.2, z, s * 1.2, s * 0.8, s, mixc(C.pierre, C.pierreF, rand()), 5, 0.35);
    if (h > -0.3) COLLIDERS.push({ x, z, r: s * 0.9 });
  }
  // ---- fleurs & herbes ----
  for (let k = 0; k < 260; k++) {
    const x = (rand() - 0.5) * 66, z = (rand() - 0.5) * 66, h = H(x, z);
    if (h < 0.9 || onPath(x, z) < 1.8) continue;
    if (rand() < 0.5) b.box(x, h + 0.12, z, 0.16, 0.16, 0.16, hex(['#ff5a7a', '#ffe066', '#ffffff', '#b45cff', '#ff8a20'][Math.floor(rand() * 5)]));
    else { b.tri([x - 0.2, h, z], [x + 0.2, h, z], [x, h + 0.5, z + 0.05], C.herbe2); b.tri([x, h, z - 0.2], [x, h, z + 0.2], [x + 0.05, h + 0.45, z], C.herbe3); }
  }
  // ---- lampadaires du village ----
  for (const [x, z] of [[10, 1.8], [2, -1.8], [6, -8], [-2, 4.5], [20, 2.2]]) { lampadaire(x, H(x, z) - 0.2, z); COLLIDERS.push({ x, z, r: 0.3 }); }
  // ---- nénuphars sur l'étang ----
  for (let k = 0; k < 14; k++) { const a = rand() * 6.28, d = 2 + rand() * 5; const x = POND[0] + Math.cos(a) * d, z = POND[1] + Math.sin(a) * d; if (H(x, z) < -0.3) { b.cyl(x, 0.05, z, 0.55, 0.55, 0.04, 7, hex('#3f9b3a'), a); if (rand() < 0.4) b.sph(x, 0.15, z, 0.15, 0.12, 0.15, hex('#ffb0d0'), 4); } }

  // ---- eau ----
  // ---- les autres îles ----
  for (const I of ILES) buildIsle(I, b, glow, mulberry(Math.floor(I.seed * 1000)), lampadaire, shop);
  // ---- socles des présentoirs de cannes ----
  for (const st of STANDS) { if (st.cache) continue; const y = H(st.x, st.z); b.box(st.x, y + 0.3, st.z, 0.8, 0.9, 0.8, hex('#6e4826'), st.ry, true); b.box(st.x, y + 0.78, st.z, 0.95, 0.08, 0.95, hex('#c8a46a'), st.ry); b.box(st.x, y + 0.84, st.z, 0.5, 0.06, 0.5, hex('#b02a2a'), st.ry); }
  // ---- les 4 braseros des épreuves (un par île, un peu cachés) ----
  for (const id of ['braise', 'givre', 'marais', 'recif']) {
    const I = ILES.find(i => i.id === id); const base = Math.atan2(-I.dz, -I.dx);
    for (let k = 0; k < 60; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.12, d = I.R * (0.45 + (k % 5) * 0.05);
      const x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = H(x, z);
      if (h < 0.9 || h > 9 || COLLIDERS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 1.6)) continue;
      b.cyl(x, h - 0.4, z, 0.55, 0.42, 1.6, 8, C.pierreF); b.cyl(x, h + 1.15, z, 0.8, 0.55, 0.4, 8, C.pierre); b.cyl(x, h + 1.5, z, 0.62, 0.62, 0.05, 8, hex('#2a2a2a'));
      for (let q = 0; q < 4; q++) { const aa = q * 1.57 + 0.4; b.box(x + Math.cos(aa) * 0.85, h + 0.2, z + Math.sin(aa) * 0.85, 0.3, 0.8, 0.3, C.pierre, aa, true); }
      FLAMMES_POS[id] = [x, h + 1.55, z]; COLLIDERS.push({ x, z, r: 0.9 }); break;
    }
  }
  const w = new B(); const WN = 130, WS = 4, WO = -WN * WS / 2; const wc = hex('#1f86c4');
  for (let i = 0; i < WN; i++) for (let j = 0; j < WN; j++) {
    const x0 = WO + i * WS, z0 = WO + j * WS; const a = [x0, 0, z0], bb = [x0 + WS, 0, z0], c = [x0 + WS, 0, z0 + WS], d = [x0, 0, z0 + WS];
    w.tri(a, c, bb, wc, true); w.tri(a, d, c, wc, true);
  }
  // ---- étoiles ----
  const st = new B();
  for (let k = 0; k < 420; k++) { const u = rand() * 2 - 1, th = rand() * Math.PI * 2; const y = Math.abs(u); const r = Math.sqrt(1 - y * y); const g = 0.7 + rand() * 0.3; st.v(r * Math.cos(th) * 600, y * 600 + 10, r * Math.sin(th) * 600, 0, 1, 0, [g, g, g * 1.05]); }
  // ---- soleil / lune ----
  const sun = new B(); sun.sph(0, 0, 0, 1, 1, 1, [1, 0.95, 0.75], 8);
  const moon = new B(); moon.sph(0, 0, 0, 1, 1, 1, [0.9, 0.93, 1], 8);
  // ---- nuages ----
  const cl = new B(); const cr = mulberry(7);
  for (let k = 0; k < 70; k++) { const a = cr() * 6.28, d = 60 + cr() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 38 + cr() * 14; for (let q = 0; q < 4; q++) cl.sph(x + (cr() - 0.5) * 12, y + cr() * 2, z + (cr() - 0.5) * 7, 5 + cr() * 4, 2.2 + cr() * 1.5, 4 + cr() * 3, [1, 1, 1], 5, 0.2); }
  const fo = new B(); const fc = hex('#16507a'); fo.tri([-600, -9, -600], [600, -9, 600], [600, -9, -600], fc, true); fo.tri([-600, -9, -600], [-600, -9, 600], [600, -9, 600], fc, true);
  // ---- ciel, ombre, aileron, porte du gouffre, tentacule, flamme ----
  const ciel = new B(); ciel.sph(0, 0, 0, 1, 1, 1, [1, 1, 1], 16);
  const disque = new B(); for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.283, a1 = (k + 1) / 16 * 6.283; disque.v(0, 0, 0, 0, 1, 0, [0, 0, 0]); disque.v(Math.cos(a1), 0, Math.sin(a1), 0, 1, 0, [0, 0, 0]); disque.v(Math.cos(a0), 0, Math.sin(a0), 0, 1, 0, [0, 0, 0]); }
  const fin = new B(); const fg = hex('#59646f'); fin.tri([0, 0, 1.6], [0, 3.2, -0.4], [0, 0, -1.6], fg); fin.tri([0, 0, 1.6], [0, 0, -1.6], [0, 3.2, -0.4], fg); fin.box(0, 0.05, 0, 0.5, 0.2, 3.4, fg);
  fin.tri([0, 0, -6], [0, 1.8, -8], [0, 0.1, -7], fg); fin.tri([0, 0, -6], [0, 0.1, -7], [0, 1.8, -8], fg);
  const porte = new B();
  for (let k = -4; k <= 4; k++) { const a = GOUFFRE.gap + k * 0.045, rr = GOUFFRE.r + 3.5; porte.cyl(GOUFFRE.x + Math.cos(a) * rr, -3, GOUFFRE.z + Math.sin(a) * rr, 0.35, 0.35, 11, 6, hex('#9a5aff')); }
  for (const y of [2, 5]) { const a0 = GOUFFRE.gap - 0.2, a1 = GOUFFRE.gap + 0.2, rr = GOUFFRE.r + 3.5; const p0 = [GOUFFRE.x + Math.cos(a0) * rr, GOUFFRE.z + Math.sin(a0) * rr], p1 = [GOUFFRE.x + Math.cos(a1) * rr, GOUFFRE.z + Math.sin(a1) * rr]; porte.box((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0.4, 0.4, hex('#c08aff'), Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) + Math.PI / 2); }
  const tent = new B(); for (let k = 0; k < 14; k++) { const r = 1.3 - k * 0.08; tent.sph(Math.sin(k * 0.35) * k * 0.25, k * 0.9, 0, r, 0.6, r, k % 3 ? hex('#5a1a6a') : hex('#c070d0'), 6); }
  const casier = new B(); casier.sph(0, 0.15, 0, 0.32, 0.3, 0.32, hex('#e5484d'), 6); casier.sph(0, -0.05, 0, 0.32, 0.18, 0.32, [1, 1, 1], 6); casier.box(0, 0.6, 0, 0.05, 0.6, 0.05, hex('#333')); casier.box(0, 0.95, 0, 0.3, 0.2, 0.03, hex('#ffe066'));
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.4, 0.4]) casier.box(sx, -1.2, sz, 0.05, 0.8, 0.05, hex('#6e4826')); casier.box(0, -0.8, 0, 1.05, 0.05, 0.85, hex('#6e4826')); casier.box(0, -1.6, 0, 1.05, 0.05, 0.85, hex('#6e4826')); casier.box(0, -0.3, 0, 0.02, 0.9, 0.02, hex('#c8b890'));
  const aile = new B(); aile.tri([0, 0.3, 0.8], [-2.4, 0, -0.6], [2.4, 0, -0.6], hex('#ff5a3a'), true); aile.tri([0, 0.3, 0.8], [2.4, 0, -0.6], [-2.4, 0, -0.6], hex('#ff5a3a')); aile.tri([0, 0.32, 0.6], [-1.2, 0.05, -0.4], [1.2, 0.05, -0.4], hex('#ffe066'), true);
  for (const sx of [-0.3, 0.3]) aile.box(sx, -0.45, 0, 0.03, 0.9, 0.03, hex('#333'));
  const flamme = new B(); flamme.cyl(0, 0, 0, 0.45, 0, 1.4, 6, hex('#ff8a20')); flamme.cyl(0, 0, 0, 0.28, 0, 1.0, 6, hex('#ffe066'), 0.5);
  const requin = v => {
    const b = new B(); const fant = v === 'fantome', anc = v === 'ancien';
    const c = fant ? hex('#d8f6ff') : anc ? hex('#26346e') : hex('#5d6873'), cl = fant ? hex('#ffffff') : anc ? hex('#8a96c8') : hex('#d8dde2'), fonce = fant ? hex('#9fd8ea') : anc ? hex('#141c40') : hex('#3c454e');
    const dent = anc ? hex('#ff2a2a') : hex('#ffffff');
    b.sph(0, 0, 0, 1.7, 1.55, 5.2, c, 10); b.sph(0, -0.55, 0.4, 1.45, 0.95, 4.5, cl, 8);
    b.sph(0, 0.45, 4.7, 1.35, 0.85, 1.7, c, 8); b.sph(0, -1.35, 4.3, 1.15, 0.38, 1.6, cl, 7); b.sph(0, -0.5, 4.95, 1.05, 0.6, 1.0, hex('#4a0810'), 7);
    for (let k = 0; k < 8; k++) { const z = 4.0 + k * 0.22, x = (k % 2 ? 1 : -1) * (0.75 - k * 0.06); b.tri([x - 0.12, -0.05, z], [x + 0.12, -0.05, z], [x, -0.45, z + 0.05], dent); b.tri([x + 0.12, -0.05, z], [x - 0.12, -0.05, z], [x, -0.45, z + 0.05], dent); b.tri([x - 0.1, -1.05, z - 0.2], [x + 0.1, -1.05, z - 0.2], [x, -0.7, z - 0.15], dent); b.tri([x + 0.1, -1.05, z - 0.2], [x - 0.1, -1.05, z - 0.2], [x, -0.7, z - 0.15], dent); }
    for (const s of [-1, 1]) { b.box(s * 0.95, 0.6, 3.9, 0.12, 0.22, 0.22, anc ? hex('#ff3030') : hex('#0a0a0a')); b.tri([s * 1.4, -0.6, 1.5], [s * 3.6, -1.6, -0.6], [s * 1.4, -0.6, -0.4], fonce, true); b.tri([s * 1.4, -0.6, 1.5], [s * 1.4, -0.6, -0.4], [s * 3.6, -1.6, -0.6], fonce); }
    b.tri([0, 1.3, 1.2], [0, 4.0, -1.6], [0, 1.3, -1.6], fonce); b.tri([0, 1.3, 1.2], [0, 1.3, -1.6], [0, 4.0, -1.6], fonce);
    b.tri([0, 0, -4.6], [0, 3.6, -8.0], [0, 0.2, -6.4], fonce); b.tri([0, 0, -4.6], [0, 0.2, -6.4], [0, 3.6, -8.0], fonce); b.tri([0, 0, -4.6], [0, -2.4, -7.4], [0, -0.2, -6.2], fonce); b.tri([0, 0, -4.6], [0, -0.2, -6.2], [0, -2.4, -7.4], fonce);
    if (fant) for (let k = 0; k < 7; k++) { const z = -2.6 + k * 0.85; for (const s of [-1, 1]) b.box(s * 1.45, 0, z, 0.08, 2.2 - Math.abs(k - 3) * 0.2, 0.16, hex('#7fb8d0')); }
    if (anc) for (let k = 0; k < 5; k++) b.tri([0, 1.45, 2.8 - k * 0.6], [0, 2.1, 2.5 - k * 0.6], [0, 1.45, 2.3 - k * 0.6], hex('#ff3030'));
    return b.mesh();
  };
  const goutte = new B(); goutte.box(0, 0, 0, 0.35, 0.35, 0.35, [0.95, 0.98, 1]);
  return { requinN: requin('normal'), requinA: requin('ancien'), requinF: requin('fantome'), goutte: goutte.mesh(), casier: casier.mesh(), aile: aile.mesh(), ciel: ciel.mesh(), ombre: disque.mesh(), aileron: fin.mesh(), porte: porte.mesh(), tentacule: tent.mesh(), flamme: flamme.mesh(), fond: fo.mesh(), terre: b.mesh(), glow: glow.mesh(), eau: w.mesh(), etoiles: st.mesh(gl.POINTS), soleil: sun.mesh(), lune: moon.mesh(), nuages: cl.mesh() };
}

// ---------- construction d'une île ----------
function buildIsle(I, b, glow, rand, lampadaire, shop) {
  const st = I.style;
  const pal = {
    volcan: { sable: hex('#4a4440'), herbe: hex('#5a524c'), herbe2: hex('#3e3834'), haut: hex('#2e2a28'), fond: hex('#3a3634') },
    glace: { sable: hex('#cfd8e0'), herbe: hex('#f2f6fa'), herbe2: hex('#dfe8f0'), haut: hex('#ffffff'), fond: hex('#8aa0b0') },
    marais: { sable: hex('#6a6040'), herbe: hex('#4a6a32'), herbe2: hex('#3a5428'), haut: hex('#56763a'), fond: hex('#3a4a30') },
    recif: { sable: hex('#f6ecd0'), herbe: hex('#7cc456'), herbe2: hex('#63b347'), haut: hex('#8ad060'), fond: hex('#e0d0a0') },
    jungle: { sable: hex('#d8c48a'), herbe: hex('#3f8f2e'), herbe2: hex('#2f7a26'), haut: hex('#4a7a3a'), fond: hex('#a89a70'), roche: hex('#6a6a5a') },
    rocher: { sable: hex('#3a3842'), herbe: hex('#45424e'), herbe2: hex('#383540'), haut: hex('#2a2830'), fond: hex('#2a2a36'), roche: hex('#2e2c34') },
    banc: { sable: hex('#f2e6c4'), herbe: hex('#e8dab0'), herbe2: hex('#e0d0a0'), haut: hex('#e8dab0'), fond: hex('#d8c8a0') }
  }[st];
  if (st === 'banc') { // épave : pas de ponton ni de village
    const P2 = (u, v) => [I.x + u, I.z + v];
    const S2 = 1.2, N2 = Math.ceil((I.R + 12) * 2 / S2), O2 = -N2 * S2 / 2;
    terrainGrid(b, I.x + O2, I.z + O2, N2, S2, (x, z, hm) => hm < 0.1 ? mixc(pal.sable, hex('#16507a'), clamp(-hm / 6, 0, 1)) : pal.sable);
    const by = H(I.x, I.z);
    // vieux bateau échoué, penché
    b.box(I.x + 2, by + 0.4, I.z - 1, 2.2, 1.1, 6, hex('#6a4a2a'), 0.5, true); b.box(I.x + 2, by + 1.0, I.z - 1, 2.0, 0.1, 5.6, hex('#8a6a4a'), 0.5);
    b.cyl(I.x + 2.3, by + 0.9, I.z - 1.4, 0.12, 0.1, 4.2, 6, hex('#5a3a1a')); b.box(I.x + 2.3, by + 3.6, I.z - 1.4, 0.08, 0.08, 2.4, hex('#5a3a1a'), 0.5);
    b.tri([I.x + 2.3, by + 4.9, I.z - 1.4], [I.x + 2.3, by + 1.6, I.z - 1.4], [I.x + 3.5, by + 2.2, I.z + 0.4], hex('#d8ccb0'));
    b.tri([I.x + 2.3, by + 4.9, I.z - 1.4], [I.x + 3.5, by + 2.2, I.z + 0.4], [I.x + 2.3, by + 1.6, I.z - 1.4], hex('#d8ccb0'));
    for (let k = 0; k < 4; k++) b.box(I.x - 3 + k * 0.9, by + 0.15, I.z + 3 - k * 0.4, 0.7, 0.3, 0.7, hex('#7a5a3a'), k, true);
    b.cyl(I.x - 4, by - 0.2, I.z - 3, 0.35, 0.35, 0.9, 7, hex('#6a4a2a'));
    COLLIDERS.push({ x: I.x + 2, z: I.z - 1, r: 2.6 });
    return;
  }
  // terrain
  const S = 1.7, ext = I.style === 'rocher' ? I.R + 85 : I.R + 22, N = Math.ceil(ext * 2 / S), O = -N * S / 2;
  terrainGrid(b, I.x + O, I.z + O, N, S, (x, z, hm, ny) => {
    let col = hm < -2 ? mixc(pal.fond, hex('#16507a'), clamp((-hm - 2) / 4, 0, 1)) : hm < 0.15 ? mixc(pal.sable, pal.fond, clamp(-hm / 4, 0, 1)) : hm < 0.7 ? pal.sable : ((Math.sin(x * 0.7) * Math.cos(z * 0.6) > 0.3) ? pal.herbe2 : pal.herbe);
    if (hm > 5) col = mixc(col, pal.haut, clamp((hm - 5) / 5, 0, 1));
    if (hm > 0.8 && ny < 0.78) col = mixc(col, pal.roche || hex('#77736e'), clamp((0.78 - ny) * 3, 0, 0.75));
    if (st === 'volcan' && hm > 12) col = mixc(col, hex('#8a2a10'), clamp((hm - 12) / 4, 0, 0.7));
    const j2 = 0.96 + rand() * 0.08; return col.map(v => v * j2);
  }, (a, b2, c, d) => a < -8.5 && b2 < -8.5 && c < -8.5 && d < -8.5);
  // ponton
  const P = (u, v) => [I.x + I.dx * u + I.px * v, I.z + I.dz * u + I.pz * v];
  const dy = DOCK.y;
  for (let u = I.u0; u < I.u1; u += 1) { const q = P(u + 0.5, 0); b.box(q[0], dy - 0.1, q[1], 3.2, 0.2, 0.92, (Math.floor(u) % 2 ? C.boisC : C.bois), I.ry, true); }
  for (let v = -4.5; v < 4.5; v += 1) { const q = P(I.u1 - 3, v + 0.5); b.box(q[0], dy - 0.08, q[1], 0.92, 0.2, 6, (Math.floor(v) % 2 ? C.boisC : C.bois), I.ry, true); }
  for (let u = I.u0 + 2; u <= I.u1; u += 4) for (const v of [-1.6, 1.6]) { const q = P(u, v); b.cyl(q[0], -4, q[1], 0.18, 0.18, dy + 4.6, 6, C.boisF); }
  for (const v of [-4.5, 4.5]) for (const u of [I.u1 - 6, I.u1]) { const q = P(u, v); b.cyl(q[0], -4, q[1], 0.2, 0.2, dy + 4.9, 6, C.boisF); }
  { const q = P(I.u1 - 6, 3.6); lampadaire(q[0], dy, q[1]); const q2 = P(I.u1, -3.6); lampadaire(q2[0], dy, q2[1]); }
  // cabanes
  const h1 = P(I.R - 18, -7), h2 = P(I.R - 18, 7);
  const toit = { volcan: hex('#3a3a3a'), glace: hex('#4a7ab0'), marais: hex('#5a4a2a'), recif: hex('#e09a3a'), jungle: hex('#6a8a3a'), rocher: hex('#3a2a4a') }[st];
  const mur = { volcan: hex('#7a6a5a'), glace: hex('#e8eef4'), marais: hex('#8a7a5a'), recif: hex('#f0e2c0'), jungle: hex('#a08a60'), rocher: hex('#5a5662') }[st];
  shop(h1[0], h1[1], 5, 4, I.ry, toit, mur); shop(h2[0], h2[1], 5, 4, I.ry, toit, mur);
  for (const v of [-3, 3]) { const q = P(I.R - 8, v); lampadaire(q[0], H(q[0], q[1]) - 0.2, q[1]); COLLIDERS.push({ x: q[0], z: q[1], r: 0.3 }); }
  // déco selon le style
  const libre = (x, z) => Math.hypot(x - I.vx, z - I.vz) > 12 && !onIsleDock(I, x, z) && !COLLIDERS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 2);
  const nb = st === 'recif' ? 30 : st === 'jungle' ? 90 : st === 'rocher' ? 25 : 55;
  for (let k = 0, n = 0; k < 500 && n < nb; k++) {
    const a = rand() * 6.28, d = rand() * I.R, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, h = H(x, z);
    if (h < 0.6 || !libre(x, z)) continue;
    if (st === 'volcan' && h > 9) continue;
    if (st === 'rocher' && dansGouffre(x, z)) continue;
    n++;
    if (st === 'glace') { // sapin enneigé
      const hh = 1 + rand(); b.cyl(x, h - 0.2, z, 0.25, 0.2, 1.2, 5, C.tronc);
      for (let q = 0; q < 3; q++) { b.cyl(x, h + 0.8 + q * 1.1 * hh * 0.7, z, 1.6 - q * 0.4, 0, 1.6, 7, q % 2 ? hex('#2a6a40') : hex('#2f7a48'), rand()); b.cyl(x, h + 1.9 + q * 1.1 * hh * 0.7, z, 0.5 - q * 0.1, 0, 0.5, 7, hex('#ffffff'), rand()); }
      COLLIDERS.push({ x, z, r: 0.6 });
    } else if (st === 'volcan') { // arbre mort / rocher
      if (rand() < 0.5) { b.cyl(x, h - 0.2, z, 0.2, 0.12, 2.6, 5, hex('#2a2420')); b.box(x + 0.4, h + 1.8, z, 0.9, 0.1, 0.1, hex('#2a2420'), rand() * 6); COLLIDERS.push({ x, z, r: 0.4 }); }
      else { const s2 = 0.6 + rand(); b.sph(x, h + s2 * 0.2, z, s2 * 1.2, s2 * 0.8, s2, hex('#2e2a28'), 5, 0.4); if (rand() < 0.4) glow.sph(x, h + s2 * 0.7, z, s2 * 0.35, 0.1, s2 * 0.35, hex('#ff5a1a'), 4); COLLIDERS.push({ x, z, r: s2 * 0.9 }); }
    } else if (st === 'marais') { // arbre tordu + roseaux + champignons
      if (rand() < 0.45) { b.cyl(x, h - 0.3, z, 0.35, 0.22, 3.2, 6, hex('#4a3a28')); b.sph(x, h + 3.6, z, 1.8, 0.9, 1.8, hex('#3a5a2a'), 5, 0.35); b.box(x, h + 2.6, z + 0.6, 0.12, 1.4, 0.12, hex('#4a6a30')); COLLIDERS.push({ x, z, r: 0.5 }); }
      else { for (let r2 = 0; r2 < 5; r2++) b.box(x + (rand() - 0.5) * 0.8, h + 0.6, z + (rand() - 0.5) * 0.8, 0.07, 1.3, 0.07, hex('#6a7a3a')); if (rand() < 0.5) { glow.cyl(x + 0.6, h, z, 0.05, 0.05, 0.3, 4, hex('#c0ffd0')); glow.sph(x + 0.6, h + 0.35, z, 0.25, 0.12, 0.25, hex('#a0ffb0'), 4); } }
    } else if (st === 'jungle') { // jungle : grands arbres, fougères, os géants, ruines
      const r = rand();
      if (r < 0.5) { const hh = 4 + rand() * 4; b.cyl(x, h - 0.3, z, 0.55, 0.4, hh, 7, hex('#5a4228')); b.sph(x, h + hh + 1.2, z, 3.2, 1.8, 3.2, hex('#2f7a26'), 6, 0.3); b.sph(x + 1.5, h + hh + 0.2, z - 1, 2.2, 1.4, 2.2, hex('#3f8f2e'), 5, 0.3); COLLIDERS.push({ x, z, r: 0.8 }); }
      else if (r < 0.75) { for (let f = 0; f < 6; f++) { const a2 = f / 6 * 6.28 + rand(); b.tri([x, h + 0.1, z], [x + Math.cos(a2) * 1.4 - Math.sin(a2) * 0.3, h + 0.9, z + Math.sin(a2) * 1.4 + Math.cos(a2) * 0.3], [x + Math.cos(a2) * 1.4 + Math.sin(a2) * 0.3, h + 0.9, z + Math.sin(a2) * 1.4 - Math.cos(a2) * 0.3], hex('#4aa03a'), true); } }
      else if (r < 0.88) { const a2 = rand() * 6.28; for (let k = 0; k < 6; k++) { const ox = Math.cos(a2) * (k - 2.5) * 0.9, oz = Math.sin(a2) * (k - 2.5) * 0.9; b.box(x + ox, h + 1.4, z + oz, 0.25, 3.0 - Math.abs(k - 2.5) * 0.4, 0.25, hex('#ece6d4'), a2); b.box(x + ox, h + 2.9 - Math.abs(k - 2.5) * 0.2, z + oz + 0.6, 0.22, 0.22, 1.4, hex('#ece6d4'), a2); } b.box(x, h + 0.3, z, 0.4, 0.4, 6, hex('#e0dac8'), a2 + Math.PI / 2); COLLIDERS.push({ x, z, r: 1.8 }); }
      else { for (let k = 0; k < 3; k++) b.box(x + k * 1.6 - 1.6, h + 1.2, z, 0.8, 2.4 + rand() * 1.6, 0.8, hex('#8a8a7a'), 0, true); b.box(x, h + 2.9, z, 4.4, 0.5, 1.0, hex('#7a7a6a'), 0, true); COLLIDERS.push({ x, z, r: 2.4 }); }
    } else if (st === 'rocher') { // pics sombres + cristaux
      const s2 = 0.8 + rand() * 1.4; b.cyl(x, h - 0.5, z, s2, 0, s2 * 4, 5, hex('#2a2830'), rand()); if (rand() < 0.5) glow.cyl(x + s2, h, z, 0.25, 0, 1.2, 4, hex('#9a5aff'), rand()); COLLIDERS.push({ x, z, r: s2 * 0.8 });
    } else { // récif : palmiers
      const lean = rand() * 6.28, hh = 4.5 + rand() * 2; let px = x, pz = z, py = h - 0.2;
      for (let q = 0; q < 6; q++) { b.cyl(px, py, pz, 0.3 - q * 0.025, 0.28 - q * 0.025, hh / 6 + 0.05, 6, q % 2 ? C.tronc : hex('#9a7048')); px += Math.cos(lean) * 0.07 * q; pz += Math.sin(lean) * 0.07 * q; py += hh / 6; }
      for (let f = 0; f < 7; f++) { const a2 = f / 7 * 6.28 + rand(), ex = px + Math.cos(a2) * 2.6, ez = pz + Math.sin(a2) * 2.6, pr = [-Math.sin(a2) * 0.55, Math.cos(a2) * 0.55]; b.tri([px, py, pz], [ex + pr[0], py - 0.9, ez + pr[1]], [ex - pr[0], py - 0.9, ez - pr[1]], f % 2 ? C.feuille : C.feuille2, true); }
      COLLIDERS.push({ x, z, r: 0.5 });
    }
  }
  // dans l'eau autour
  for (let k = 0; k < 26; k++) {
    const a = rand() * 6.28, d = I.R + 4 + rand() * 22, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
    if (onIsleDock(I, x, z) || Math.hypot(x - (I.x + I.dx * (I.R + 6)), z - (I.z + I.dz * (I.R + 6))) < 12) continue;
    if (st === 'glace') { const s2 = 1.5 + rand() * 3; b.sph(x, 0.2, z, s2, s2 * 0.6, s2 * 0.8, hex('#eef6ff'), 5, 0.3); b.box(x, -1, z, s2 * 1.2, 2, s2 * 1.2, hex('#bfe0f0'), rand() * 3); }
    else if (st === 'recif') { const cc = hex(['#ff6f61', '#ffb0d0', '#b45cff', '#ffd84a', '#30d0a0'][Math.floor(rand() * 5)]); b.cyl(x, -3, z, 0.4, 0.15, 3.2 + rand() * 0.5, 6, cc); b.sph(x, 0.2, z, 0.6, 0.4, 0.6, cc, 4, 0.4); }
    else if (st === 'volcan') { const s2 = 1 + rand() * 2.5; b.sph(x, 0, z, s2 * 1.3, s2, s2, hex('#2a2624'), 5, 0.4); }
    else if (st === 'marais') { b.cyl(x, -2, z, 0.2, 0.15, 3.5, 5, hex('#4a3a28')); if (rand() < 0.5) b.cyl(x + 1, 0.04, z, 0.6, 0.6, 0.04, 7, hex('#3f7b2a'), rand()); }
    else if (st === 'jungle') { const s2 = 1 + rand() * 2; b.sph(x, 0, z, s2 * 1.3, s2, s2, hex('#6a6a5a'), 5, 0.4); }
    else if (st === 'rocher' && !dansGouffre(x, z) && Math.hypot(x - GOUFFRE.x, z - GOUFFRE.z) > GOUFFRE.r + 10) { const s2 = 1 + rand() * 1.5; b.cyl(x, -3, z, s2, 0, s2 * 4 + 3, 5, hex('#2a2830'), rand()); }
  }
  if (st === 'volcan') { glow.cyl(I.x, H(I.x, I.z) + 0.3, I.z, 3.4, 3.8, 0.5, 12, hex('#ff5a1a')); }
}

// ---------- personnages ----------
function buildChar() {
  const skin = hex('#f1c39b');
  const leg = new B(); leg.box(0, -0.45, 0, 0.27, 0.9, 0.3, hex('#2f4b7c'), 0, true); leg.box(0, -0.86, 0.04, 0.29, 0.14, 0.36, hex('#3a2a1e'), 0, true);
  const body = new B(); body.box(0, 1.3, 0, 0.72, 0.8, 0.42, [1, 1, 1], 0, true); body.box(0, 0.94, 0, 0.74, 0.1, 0.44, [0.55, 0.55, 0.55]);
  const arm = new B(); arm.box(0, -0.2, 0, 0.23, 0.42, 0.25, [1, 1, 1], 0, true); arm.box(0, -0.55, 0, 0.2, 0.32, 0.22, skin, 0, true);
  const head = new B(); head.box(0, 1.98, 0, 0.52, 0.5, 0.5, skin, 0, true);
  head.box(-0.12, 2.0, 0.255, 0.08, 0.1, 0.02, hex('#1a1a1a')); head.box(0.12, 2.0, 0.255, 0.08, 0.1, 0.02, hex('#1a1a1a'));
  head.box(0, 1.86, 0.255, 0.16, 0.04, 0.02, hex('#9a4a3a'));
  const hat = new B(); hat.box(0, 2.25, 0, 0.84, 0.05, 0.84, [1, 1, 1], 0, true); hat.box(0, 2.38, 0, 0.52, 0.24, 0.52, [1, 1, 1], 0, true); hat.box(0, 2.3, 0, 0.54, 0.07, 0.54, [0.45, 0.45, 0.45]);
  const ane = new B(); { // tête d'âne du Créateur
    const gris = hex('#8f8984'), clair = hex('#c9c1b8'), crin = hex('#3b3430'), noir = hex('#111111'), rose = hex('#e8a8a0');
    ane.box(0, 2.0, -0.02, 0.5, 0.5, 0.5, gris, 0, true); ane.box(0, 1.9, 0.33, 0.38, 0.3, 0.3, clair, 0, true);
    ane.box(-0.08, 1.93, 0.485, 0.06, 0.06, 0.02, noir); ane.box(0.08, 1.93, 0.485, 0.06, 0.06, 0.02, noir); ane.box(0, 1.8, 0.45, 0.24, 0.03, 0.12, hex('#6a5a54'));
    for (const s of [-1, 1]) { ane.box(s * 0.255, 2.08, 0.1, 0.02, 0.1, 0.1, [1, 1, 1]); ane.box(s * 0.265, 2.08, 0.12, 0.02, 0.06, 0.06, noir); ane.box(s * 0.15, 2.5, -0.05, 0.12, 0.5, 0.1, gris, 0, true); ane.box(s * 0.15, 2.5, 0.0, 0.06, 0.38, 0.02, rose); }
    ane.box(0, 2.2, -0.28, 0.1, 0.45, 0.08, crin); ane.box(0, 2.27, 0.2, 0.18, 0.06, 0.12, crin);
  }
  const couronne = new B(); { const or = hex('#ffcc33'); couronne.box(0, 2.38, -0.02, 0.4, 0.12, 0.4, or, 0, true); for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15], [0, 0.17], [0, -0.17], [0.17, 0], [-0.17, 0]]) couronne.box(x, 2.5, z - 0.02, 0.07, 0.14, 0.07, or); couronne.sph(0, 2.47, 0.17, 0.04, 0.04, 0.03, hex('#e5484d'), 4); couronne.sph(0.17, 2.47, -0.02, 0.03, 0.04, 0.04, hex('#2b9be0'), 4); couronne.sph(-0.17, 2.47, -0.02, 0.03, 0.04, 0.04, hex('#3fbf55'), 4); }
  const rod = new B(); rod.box(0, 1.25, 0, 0.05, 2.5, 0.05, [1, 1, 1]); rod.box(0, 0.12, 0, 0.09, 0.32, 0.09, hex('#2a2a2a')); rod.box(0, 0.45, 0.07, 0.1, 0.14, 0.12, hex('#888'));
  const bob = new B(); bob.sph(0, 0.14, 0, 0.25, 0.25, 0.25, hex('#e5484d'), 6); bob.sph(0, -0.08, 0, 0.25, 0.17, 0.25, [1, 1, 1], 6); bob.box(0, 0.45, 0, 0.04, 0.22, 0.04, hex('#222'));
  // équipement de plongée : masque + tuba, bouteille d'oxygène, palmes ; et le fusil-harpon
  const masque = new B(); { const noir = hex('#1b1f24'), verre = hex('#7fe3ff');
    masque.box(0, 2.01, 0.27, 0.46, 0.2, 0.05, noir, 0, true); masque.box(0, 2.01, 0.295, 0.38, 0.14, 0.02, verre);
    masque.box(0, 2.01, 0, 0.54, 0.06, 0.54, noir); // sangle
    masque.box(0.29, 2.15, 0.08, 0.05, 0.45, 0.05, hex('#ffcc22'), 0, true); masque.box(0.29, 2.39, 0.08, 0.07, 0.06, 0.07, hex('#e5484d')); masque.box(0.2, 1.9, 0.2, 0.18, 0.04, 0.04, hex('#ffcc22')); }
  const bouteille = new B(); { const jaune = hex('#ffc21a'), metal = hex('#9aa3ad');
    bouteille.cyl(0, 0.9, -0.36, 0.15, 0.15, 0.75, 10, jaune); bouteille.sph(0, 1.65, -0.36, 0.15, 0.1, 0.15, jaune, 6); bouteille.sph(0, 0.9, -0.36, 0.15, 0.06, 0.15, jaune, 6);
    bouteille.box(0, 1.8, -0.36, 0.08, 0.12, 0.08, metal, 0, true); bouteille.box(0.08, 1.82, -0.36, 0.12, 0.04, 0.04, metal);
    bouteille.box(0, 1.35, -0.23, 0.76, 0.07, 0.06, hex('#222')); bouteille.box(0, 1.0, -0.23, 0.76, 0.07, 0.06, hex('#222'));
    bouteille.box(0.12, 1.75, -0.05, 0.04, 0.04, 0.5, hex('#222')); }
  const palme = new B(); { const bleu = hex('#1f7ae0'), bleuC = hex('#5fb2ff');
    palme.box(0, -0.9, 0.04, 0.31, 0.16, 0.38, bleu, 0, true); // chausson
    palme.box(0, -1.25, 0.0, 0.38, 0.6, 0.04, bleu, 0, true); // lame (prolonge la jambe)
    palme.box(-0.11, -1.25, 0.025, 0.04, 0.55, 0.02, bleuC); palme.box(0.11, -1.25, 0.025, 0.04, 0.55, 0.02, bleuC); }
  const harpon = new B(); { const noir = hex('#24282d'), metal = hex('#c9d1d9'), rouge = hex('#e5484d');
    harpon.box(0, -0.62, 0.08, 0.09, 0.22, 0.12, noir, 0, true); // poignée
    harpon.box(0, -0.95, 0.02, 0.11, 0.6, 0.11, noir, 0, true); // corps du fusil (le long du bras, vers l'avant)
    harpon.box(0, -0.8, 0.09, 0.05, 0.08, 0.05, rouge);
    harpon.cyl(0, -2.05, 0.02, 0.018, 0.018, 0.8, 5, metal); // flèche
    harpon.cyl(0, -2.25, 0.02, 0, 0.05, 0.2, 4, metal); // pointe
    harpon.box(0, -1.2, 0.02, 0.16, 0.03, 0.03, hex('#333')); }
  return { masque: masque.mesh(), bouteille: bouteille.mesh(), palme: palme.mesh(), harpon: harpon.mesh(), ane: ane.mesh(), couronne: couronne.mesh(), leg: leg.mesh(), body: body.mesh(), arm: arm.mesh(), head: head.mesh(), hat: hat.mesh(), rod: rod.mesh(), bob: bob.mesh() };
}
// ---------- chaque canne a son propre design ----------
const rodMeshes = {};
function rodMesh(id) {
  if (rodMeshes[id]) return rodMeshes[id];
  const b = new B(); const L = 2.5;
  const shaft = (c, r0, r1) => b.cyl(0, 0.3, 0, r0 || 0.035, r1 || 0.02, L - 0.3, 6, c);
  const handle = (c) => { b.cyl(0, 0, 0, 0.055, 0.05, 0.42, 6, c); };
  const reel = (c) => { b.box(0.07, 0.48, 0, 0.1, 0.14, 0.14, c, 0, true); b.cyl(0.13, 0.42, 0, 0.07, 0.07, 0.12, 8, c); };
  const rings = (c, n) => { for (let k = 1; k <= n; k++) b.cyl(0, 0.3 + k * (L - 0.4) / (n + 1), 0, 0.045, 0.045, 0.03, 6, c); };
  switch (id) {
    case 'bambou': handle(hex('#b08a50')); shaft(hex('#d8b878'), 0.045, 0.025); for (let k = 0; k < 6; k++) b.cyl(0, 0.5 + k * 0.35, 0, 0.05 - k * 0.003, 0.05 - k * 0.003, 0.05, 6, hex('#9a7a40')); break;
    case 'pecheur': handle(hex('#c8a070')); shaft(hex('#7a4a2a')); reel(hex('#c8302a')); rings(hex('#ddd'), 4); break;
    case 'carbone': handle(hex('#202020')); shaft(hex('#2a2e34'), 0.03, 0.015); reel(hex('#b0b8c0')); rings(hex('#c0c8d0'), 5); break;
    case 'corail': handle(hex('#ffb0a0')); shaft(hex('#ff6f61')); reel(hex('#ffd0c0')); for (let k = 0; k < 4; k++) { const y = 0.8 + k * 0.4, a = k * 2.1; b.box(Math.cos(a) * 0.08, y, Math.sin(a) * 0.08, 0.04, 0.22, 0.04, hex('#ff9a8a'), a); } b.sph(0, L, 0, 0.07, 0.07, 0.07, hex('#ffd0e0'), 4); break;
    case 'magma': handle(hex('#2a1a14')); shaft(hex('#3a2a24'), 0.045, 0.025); reel(hex('#ff5a1a')); for (let k = 0; k < 6; k++) b.box(0, 0.6 + k * 0.32, 0.03, 0.02, 0.18, 0.02, hex('#ffa030'), 0); b.cyl(0, L - 0.1, 0, 0.07, 0, 0.3, 5, hex('#ff8a20')); break;
    case 'givre': handle(hex('#c8e8ff')); shaft(hex('#9fe0ff'), 0.04, 0.02); reel(hex('#ffffff')); for (let k = 0; k < 5; k++) { const a = k * 1.3; b.cyl(Math.cos(a) * 0.05, 0.7 + k * 0.35, Math.sin(a) * 0.05, 0.04, 0, 0.2, 4, hex('#e0f6ff'), a); } b.cyl(0, L - 0.05, 0, 0.06, 0, 0.3, 4, hex('#ffffff')); break;
    case 'tempete': handle(hex('#3a2a7a')); shaft(hex('#7a6cff')); reel(hex('#ffe066')); for (let k = 0; k < 7; k++) b.box((k % 2 ? 0.04 : -0.04), 0.6 + k * 0.27, 0.035, 0.08, 0.06, 0.02, hex('#ffe066'), 0); break;
    case 'marecage': handle(hex('#4a3a28')); shaft(hex('#4a8a3a')); reel(hex('#6a5a3a')); for (let k = 0; k < 12; k++) { const a = k * 0.9; b.box(Math.cos(a) * 0.045, 0.45 + k * 0.17, Math.sin(a) * 0.045, 0.025, 0.12, 0.025, hex('#2f6a22'), a); } for (let k = 0; k < 3; k++) b.box(0.08, 0.9 + k * 0.5, 0, 0.14, 0.02, 0.08, hex('#5ab04a'), k); break;
    case 'abyssale': handle(hex('#0a1030')); shaft(hex('#202a60')); reel(hex('#40e0ff')); rings(hex('#40e0ff'), 5); b.sph(0, L + 0.05, 0, 0.09, 0.09, 0.09, hex('#60f0ff'), 5); break;
    case 'etoile': handle(hex('#fff2b0')); shaft(hex('#ffe066'), 0.04, 0.02); reel(hex('#ffffff')); rings(hex('#fff8d0'), 5); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; b.tri([0, L + 0.1, 0], [Math.cos(a) * 0.22, L + 0.1 + Math.sin(a) * 0.22, 0.01], [Math.cos(a + 0.6) * 0.09, L + 0.1 + Math.sin(a + 0.6) * 0.09, 0.01], hex('#fff04a')); b.tri([0, L + 0.1, 0], [Math.cos(a + 0.6) * 0.09, L + 0.1 + Math.sin(a + 0.6) * 0.09, 0.01], [Math.cos(a) * 0.22, L + 0.1 + Math.sin(a) * 0.22, 0.01], hex('#fff04a')); } break;
    case 'naufrage': handle(hex('#6a5a40')); shaft(hex('#8a7a60'), 0.05, 0.03); for (let k = 0; k < 8; k++) b.cyl(0, 0.5 + k * 0.12, 0, 0.06, 0.06, 0.05, 6, hex('#c8b890')); b.box(0, L - 0.3, 0.09, 0.03, 0.25, 0.03, hex('#555')); b.box(0, L - 0.42, 0.09, 0.16, 0.03, 0.03, hex('#555')); break;
    case 'megalo': handle(hex('#4a525a')); shaft(hex('#7a8590'), 0.05, 0.03); reel(hex('#d8d8d8')); b.cyl(0, L - 0.05, 0, 0.12, 0, 0.35, 3, hex('#f4f0e4')); break;
    case 'ancestrale': handle(hex('#6a6a5a')); shaft(hex('#c8c0a8'), 0.05, 0.03); for (let k = 0; k < 5; k++) b.box(0, 0.7 + k * 0.38, 0.045, 0.06, 0.06, 0.02, hex('#4ad0c0')); b.sph(0, L + 0.05, 0, 0.1, 0.1, 0.1, hex('#4ad0c0'), 5); break;
    case 'krakenrod': handle(hex('#2a0a3a')); shaft(hex('#6a2a8a'), 0.05, 0.03); reel(hex('#c05ad0')); for (let k = 0; k < 6; k++) { const a = k * 1.1; b.sph(Math.cos(a) * 0.05, 0.6 + k * 0.3, Math.sin(a) * 0.05, 0.035, 0.035, 0.035, hex('#e0a0f0'), 3); } for (let k = 0; k < 4; k++) b.box(Math.sin(k) * 0.08, L - 0.1 + k * 0.08, k * 0.04, 0.05, 0.12, 0.05, hex('#8a3aa0'), k); break;
    case 'lane': { // la Canne de Lane : un âne entier, tenu par les pattes arrière, la tête en haut !
      const gris = hex('#8f8984'), clair = hex('#b9b2ab'), ventre = hex('#e2dbd2'), crin = hex('#3b3430'), sabot = hex('#2a2522'), rose = hex('#e8a8a0'), noir = hex('#111111');
      // pattes arrière = poignée + sabots
      for (const s of [-1, 1]) { b.box(s * 0.08, 0.22, 0, 0.1, 0.44, 0.12, gris, 0, true); b.box(s * 0.08, -0.03, 0.01, 0.12, 0.08, 0.15, sabot, 0, true); }
      b.box(0, 0.52, 0, 0.3, 0.24, 0.3, gris, 0, true); // fesses
      b.box(0, 0.55, -0.17, 0.05, 0.05, 0.05, gris); b.box(0, 0.4, -0.2, 0.05, 0.28, 0.05, gris, 0, true); b.box(0, 0.22, -0.2, 0.09, 0.12, 0.09, crin, 0, true); // queue avec touffe
      b.box(0, 1.02, 0.02, 0.36, 0.8, 0.34, gris, 0, true); // gros corps
      b.box(0, 1.0, 0.19, 0.26, 0.62, 0.04, ventre, 0, true); // ventre clair
      for (const s of [-1, 1]) { b.box(s * 0.13, 1.42, 0.22, 0.1, 0.1, 0.34, gris, 0, true); b.box(s * 0.13, 1.42, 0.41, 0.12, 0.12, 0.07, sabot, 0, true); } // pattes avant tendues
      b.box(0, 1.6, 0.06, 0.22, 0.36, 0.22, gris, 0, true); // cou
      b.box(0, 1.62, -0.08, 0.07, 0.52, 0.09, crin, 0, true); // crinière
      b.box(0, 1.94, 0.08, 0.26, 0.34, 0.3, gris, 0, true); // tête
      b.box(0, 1.86, 0.3, 0.22, 0.22, 0.22, clair, 0, true); // museau vers l'avant
      b.box(-0.05, 1.86, 0.415, 0.04, 0.04, 0.02, noir); b.box(0.05, 1.86, 0.415, 0.04, 0.04, 0.02, noir); // naseaux
      b.box(0, 1.77, 0.35, 0.14, 0.03, 0.15, hex('#7a6a64')); // bouche
      for (const s of [-1, 1]) { b.box(s * 0.135, 2.0, 0.14, 0.02, 0.07, 0.07, ventre); b.box(s * 0.145, 2.0, 0.16, 0.02, 0.04, 0.04, noir); } // yeux
      for (const s of [-1, 1]) { b.box(s * 0.08, 2.32, 0.02, 0.08, 0.46, 0.07, gris, 0, true); b.box(s * 0.08, 2.32, 0.06, 0.04, 0.36, 0.02, rose); b.box(s * 0.08, 2.56, 0.02, 0.06, 0.06, 0.05, crin); } // grandes oreilles dressées
      b.box(0, 2.15, 0.02, 0.1, 0.08, 0.12, crin); // toupet
      b.sph(0, 2.45, 0.2, 0.035, 0.035, 0.035, hex('#ffe066'), 4); // anneau doré (la ligne part d'ici)
      break;
    }
    default: handle(hex('#2a2a2a')); shaft(hex('#cccccc'));
  }
  return rodMeshes[id] = b.mesh();
}
const fishMeshes = {};
function fishMesh(id) {
  if (fishMeshes[id]) return fishMeshes[id];
  const p = PMAP[id]; const c = hex(p.coul); const b = new B();
  const dark = c.map(v => v * 0.7), light = mixc(c, [1, 1, 1], 0.35);
  if (id === 'crabe') { b.sph(0, 0, 0, 0.4, 0.18, 0.32, c, 6); for (const s of [-1, 1]) { b.sph(s * 0.5, 0.05, 0.25, 0.14, 0.1, 0.12, dark, 4); for (let k = 0; k < 3; k++) b.box(s * 0.42, -0.05, -0.15 + k * 0.15, 0.3, 0.05, 0.05, dark); } }
  else if (id === 'poulpe' || id === 'calmar') { b.sph(0, 0.25, 0, 0.32, 0.42, 0.32, c, 6); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; b.box(Math.cos(a) * 0.18, -0.25, Math.sin(a) * 0.18, 0.08, 0.6, 0.08, dark, a); } b.box(-0.12, 0.3, 0.3, 0.07, 0.09, 0.03, [0.05, 0.05, 0.05]); b.box(0.12, 0.3, 0.3, 0.07, 0.09, 0.03, [0.05, 0.05, 0.05]); }
  else if (id === 'raie') { b.sph(0, 0, 0, 0.6, 0.08, 0.5, c, 6); b.box(0, 0, -0.75, 0.05, 0.05, 0.7, dark); }
  else if (id === 'hippocampe') { b.sph(0, 0.2, 0, 0.13, 0.3, 0.13, c, 5); b.sph(0, 0.5, 0.1, 0.11, 0.1, 0.18, c, 5); b.cyl(0, -0.4, -0.05, 0.03, 0.09, 0.5, 5, dark); }
  else {
    const L = id === 'anguille' || id === 'murene' ? 0.9 : id === 'espadon' || id === 'barracuda' ? 0.75 : 0.55;
    const Hh = id === 'lune' ? 0.5 : id === 'requin' || id === 'baleine' ? 0.3 : 0.24;
    b.sph(0, 0, 0, 0.16, Hh, L, c, 7);
    b.sph(0, -Hh * 0.35, 0.05, 0.14, Hh * 0.55, L * 0.75, light, 6);
    b.tri([0, 0, -L * 0.9], [0, Hh * 1.3, -L * 1.35], [0, -Hh * 1.3, -L * 1.35], dark); b.tri([0, 0, -L * 0.9], [0, -Hh * 1.3, -L * 1.35], [0, Hh * 1.3, -L * 1.35], dark);
    b.tri([0, Hh * 0.9, 0.1], [0, Hh * 1.6, -0.15], [0, Hh * 0.9, -0.35], dark); b.tri([0, Hh * 0.9, 0.1], [0, Hh * 0.9, -0.35], [0, Hh * 1.6, -0.15], dark);
    b.box(0.12, Hh * 0.3, L * 0.65, 0.05, 0.08, 0.08, [0.05, 0.05, 0.05]); b.box(-0.12, Hh * 0.3, L * 0.65, 0.05, 0.08, 0.08, [0.05, 0.05, 0.05]);
    if (id === 'espadon') b.box(0, 0.02, L + 0.4, 0.04, 0.04, 0.8, dark);
    if (id === 'requin') b.box(0, 0, L * 0.85, 0.7, 0.12, 0.16, c);
    if (id === 'lanterne') b.sph(0, Hh + 0.3, L * 0.7, 0.08, 0.08, 0.08, [1, 1, 0.6], 4);
    if (id === 'clown') for (const z of [0.25, -0.15]) b.box(0, 0, z, 0.34, Hh * 2.05, 0.08, [1, 1, 1]);
  }
  return fishMeshes[id] = b.mesh();
}

// =====================================================================
//  ÉTAT DU JEU
// =====================================================================
let DATA = null, PMAP = {}, CMAP = {}, AMAP = {}, BMAPC = {}, EMAPC = {}, ME = null, TOKEN = localStorage.getItem('fs_token') || '';
let W = null, CH = null;
const player = { x: 30, y: 1, z: 0, ry: Math.PI / 2, vx: 0, vz: 0, walk: 0, moving: false, armA: -0.4, rodT: 0.5 };
const cam = { yaw: -Math.PI / 2, pitch: 0.38, dist: 9, x: 0, y: 0, z: 0 };
let worldH = 9, worldT0 = performance.now(), meteo = 'soleil', jourMs = 720000, annSince = Date.now();
let autres = {};
const keys = {};
let mouseL = false, holdInput = false, panelOpen = false;
let myBoat = null; // { t, x, z, ry, v, on }
Object.assign(player, { vy: 0, air: false, swim: false, rodOut: true, dive: false, oxy: 1, glide: false });
let planeurOn = false, radarOn = false, errants = [], harponT = 0, holdGlide = false;
const F = { st: 'idle', power: 0, pdir: 1, t: 0, bob: [0, 0, 0], from: null, to: null, wait: 0, shakeT: 0, bite: null, reel: null, catchShow: null };

// ---------- réseau ----------
async function api(url, body) {
  try {
    const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(Object.assign({ token: TOKEN }, body)) : undefined });
    const j = await r.json(); if (r.status === 401 && ME) { deconnecte(); $('lmsg').textContent = 'Tu as été déconnecté (ou banni).'; } return j;
  } catch (e) { return { err: 'Connexion perdue…' }; }
}
function deconnecte() { localStorage.removeItem('fs_token'); TOKEN = ''; $('jeu').classList.add('hide'); $('login').classList.remove('hide'); }
function setEtat(e) { if (!e) return; ME = e; for (const c of ME.casiers) c.fin = Date.now() + c.reste; majHUD(); }

// ---------- interface ----------
function toast(t, ms) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = t; $('toasts').appendChild(d); setTimeout(() => d.remove(), ms || 3200); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
function majHUD() {
  if (!ME) return;
  $('argent').textContent = fmt(ME.argent);
  $('niv').textContent = 'Niveau ' + ME.niv + ' • ' + ME.sac.length + '/' + DATA.SAC_MAX + ' 🐟';
  $('xpbar').firstChild.style.width = clamp((ME.xp - ME.xpNiv) / (ME.xpSuiv - ME.xpNiv) * 100, 0, 100) + '%';
  const ap = ME.appat && ME.appats[ME.appat] ? AMAP[ME.appat].nom + ' ×' + ME.appats[ME.appat] : 'Aucun appât';
  const en = ME.enchants[ME.canne] ? ' ✨' + EMAPC[ME.enchants[ME.canne]].nom : '';
  $('appatInfo').textContent = '🪱 ' + ap + ' • 🎣 ' + CMAP[ME.canne].nom + en;
  $('slot7').classList.toggle('off', !(ME.objets.casier > 0)); $('slot7n').textContent = 'Casier ×' + (ME.objets.casier || 0);
  $('slot8').classList.toggle('off', !ME.objets.planeur); $('slot8').classList.toggle('on', planeurOn);
  $('slot9').classList.toggle('off', !ME.objets.radar); $('slot9').classList.toggle('on', radarOn);
  $('slotAdmin').classList.toggle('hide', !ME.role); $('slotAdminN').textContent = ME.role === 'createur' ? 'Créateur' : 'Admin';
  $('badgeAmis').classList.toggle('hide', !(ME.demandes && ME.demandes.length) && !nbDemandes);
  const q = ME.quete; $('queteHud').classList.toggle('hide', !q);
  if (q) $('queteHud').innerHTML = (q.fini ? '✅ ' : '📜 ') + q.txt + '<br>' + (q.type === 'vendre' ? fmt(q.fait) + ' / ' + fmt(q.n) : q.fait + ' / ' + q.n) + (q.fini ? ' — va voir le Vieux Marin !' : '');
  $('slot1').classList.toggle('on', player.rodOut); $('slot1n').innerHTML = '<span style="font-size:22px">🎣</span><br>' + CMAP[ME.canne].nom.replace(/^Canne (en |du |de la |des |de |d')?/, '');
}
const ICON_METEO = { soleil: '☀️ Soleil', nuageux: '☁️ Nuageux', pluie: '🌧️ Pluie', brouillard: '🌫️ Brouillard' };
function heureNow() { return (worldH + (performance.now() - worldT0) / jourMs * 24) % 24; }
function estJour(h) { return h >= 6 && h < 19; }

function openPanel(titre, html, grand) { $('ptitre').innerHTML = titre; $('pcont').innerHTML = html; $('panel').classList.remove('hide'); $('panel').classList.toggle('grand', !!grand); panelOpen = true; annulerPeche(); }
function closePanel() { $('panel').classList.add('hide'); panelOpen = false; curPanel = null; }
let curPanel = null;
$('pclose').onclick = closePanel;
$('panel').addEventListener('mousedown', e => { if (e.target === $('panel')) closePanel(); });

function rangeBadge(r) { const R = DATA.RARETES[r]; return '<span style="color:' + R.coul + ';font-weight:900">' + R.nom + '</span>'; }
function mutNom(m) { const x = DATA.MUTATIONS.find(q => q.id === m); return x ? '<span style="color:#ffe066">✨ ' + x.nom + '</span> ' : ''; }
function variNom(v) { return v === 'scint' ? '<span class="vari" style="color:#9ff6ff">💎 Scintillant</span> ' : v === 'brillant' ? '<span class="vari" style="color:#ffe066">✨ Brillant</span> ' : ''; }
function emojiPoisson(id) { return { crabe: '🦀', poulpe: '🐙', calmar: '🦑', hippocampe: '🐉', requin: '🦈', megalodon: '🦈', megaancien: '🦈', megafantome: '👻', grandkraken: '🐙', krakenancien: '🐙', baleine: '🐋', axolotl: '🦎', esprit: '👻', dragon: '🐉', clown: '🐠', lune: '🐡' }[id] || '🐟'; }

function panelSac(vente) {
  curPanel = vente ? 'vente' : 'sac';
  const sac = ME.sac.slice().sort((a, b) => b.valeur - a.valeur);
  const total = sac.reduce((s, f) => s + (f.lock ? 0 : f.valeur), 0);
  let h = '<div class="barhaut"><div><b>' + sac.length + ' / ' + DATA.SAC_MAX + '</b> poissons • valeur à vendre : <b style="color:#7dff8a">' + fmt(total) + '</b></div>' +
    (vente ? '<div class="tabs" style="margin:0"><button class="btn vert" data-v="99">💰 Tout vendre</button><button class="btn" data-v="1">≤ Peu communs</button><button class="btn gris" data-v="2">≤ Rares</button></div>' : '<div class="s" style="opacity:.8">Vends tes poissons au 💰 Marchand</div>') + '</div>';
  h += '<div class="s" style="margin:2px 2px 8px;opacity:.75">🔒 = verrouillé, il ne sera jamais vendu. Clique sur le cadenas d\\'un poisson pour le (dé)verrouiller.</div>';
  if (!sac.length) h += '<div class="vide">Ton sac est vide. Va pêcher ! 🎣</div>';
  h += '<div class="fgrid">';
  for (const f of sac) {
    const p = PMAP[f.id], R = DATA.RARETES[p.r];
    h += '<div class="fcard' + (f.vari ? ' ' + f.vari : '') + '" style="--rc:' + R.coul + '">' + imgPoisson(f.id) + '<div class="fn" style="color:' + R.coul + '">' + p.nom + '</div><div class="fs">' + variNom(f.vari) + (f.mut ? mutNom(f.mut) : '') + f.kg + ' kg</div><div class="fv">' + fmt(f.valeur) + '</div>' +
      '<button class="lock" data-l="' + f.uid + '">' + (f.lock ? '🔒' : '🔓') + '</button>' + (vente && !f.lock ? '<button class="btn vert mini" data-u="' + f.uid + '">Vendre</button>' : '') + '</div>';
  }
  h += '</div>';
  openPanel(vente ? '💰 Marchand' : '🎒 Ton sac', h, true);
  $('pcont').querySelectorAll('[data-v]').forEach(b => b.onclick = async () => { const r = await api('/api/vendre', { rareteMax: +b.dataset.v }); vendu(r); });
  $('pcont').querySelectorAll('[data-u]').forEach(b => b.onclick = async () => { const r = await api('/api/vendre', { uids: [b.dataset.u] }); vendu(r); });
  $('pcont').querySelectorAll('[data-l]').forEach(b => b.onclick = async () => { const r = await api('/api/verrou', { uid: b.dataset.l }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); panelSac(vente); });
}
function vendu(r) {
  if (r.err) return toast('❌ ' + r.err);
  setEtat(r.etat); if (r.n) { toast('💰 Tu as vendu ' + r.n + ' poisson' + (r.n > 1 ? 's' : '') + ' pour <b style="color:#7dff8a">' + fmt(r.total) + '</b> !'); son('cash'); } panelSac(true);
}
function barre(v, max, coul) { return '<span style="display:inline-block;width:60px;height:7px;background:#0006;border-radius:4px;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + clamp(v / max * 100, 4, 100) + '%;background:' + coul + '"></span></span>'; }
const NOM_LIEU = { depart: "l'Île de Départ", braise: "l'Île Braise", givre: "l'Île Givre", marais: 'le Marais Brumeux', recif: 'le Récif Perdu' };
function panelCannes(lieu) {
  lieu = lieu || 'depart'; curPanel = 'cannes';
  let h = '<div class="s" style="margin:0 2px 6px;opacity:.85">Vitesse = ça mord plus vite • Contrôle = barre plus grande • Force = le poisson s\\'échappe moins • Chance = poissons plus rares</div>';
  const autres = DATA.CANNES.filter(c => c.lieu !== lieu && !ME.cannes.includes(c.id)).map(c => c.nom + ' (' + NOM_LIEU[c.lieu] + ')');
  for (const c of DATA.CANNES.filter(c => c.lieu === lieu || ME.cannes.includes(c.id))) {
    const a = ME.cannes.includes(c.id), eq = ME.canne === c.id, bloque = ME.niv < c.niv;
    h += '<div class="row"><div class="ic">🎣</div><div class="info"><div class="t"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + c.coul + ';border:2px solid #fff;margin-right:6px;vertical-align:-1px"></span>' + c.nom + '</div><div class="s">' +
      '<span class="stat">Vitesse ' + barre(c.lure - 0.9, 1.2, '#5fe0ff') + '</span><span class="stat">Contrôle ' + barre(c.control - 0.17, 0.19, '#7dff8a') + '</span><span class="stat">Force ' + barre(c.resil + 3, 38, '#ff8a20') + '</span><span class="stat">Chance ' + barre(c.chance + 5, 165, '#ffe066') + '</span></div></div>' +
      (eq ? '<button class="btn gris" disabled>Équipée</button>' : a ? '<button class="btn" data-eq="' + c.id + '">Équiper</button>' : bloque ? '<button class="btn gris" disabled>🔒 Niv. ' + c.niv + '</button>' : '<button class="btn vert" data-buy="' + c.id + '" ' + (ME.argent < c.prix ? 'disabled' : '') + '>' + fmt(c.prix) + '</button>') + '</div>';
  }
  openPanel('🎣 Boutique de Cannes — ' + NOM_LIEU[lieu], h);
  $('pcont').querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => { const r = await api('/api/acheter', { type: 'canne', id: b.dataset.buy }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); toast('🎉 Nouvelle canne : ' + CMAP[b.dataset.buy].nom + ' !'); panelCannes(lieu); });
  $('pcont').querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { const r = await api('/api/equiper', { type: 'canne', id: b.dataset.eq }); setEtat(r.etat); panelCannes(lieu); });
}
function panelAppats() {
  curPanel = 'appats';
  let h = '';
  for (const a of DATA.APPATS) {
    const n = ME.appats[a.id] || 0, eq = ME.appat === a.id;
    h += '<div class="row"><div class="ic">🪱</div><div class="info"><div class="t">' + a.nom + ' <span style="opacity:.8">(tu en as ' + n + ')</span></div><div class="s">' + a.desc + ' • ' + a.qte + ' utilisations</div></div>' +
      '<button class="btn vert" data-buy="' + a.id + '" ' + (ME.argent < a.prix ? 'disabled' : '') + '>' + fmt(a.prix) + '</button>' +
      (n ? (eq ? '<button class="btn gris" data-eq="">Enlever</button>' : '<button class="btn" data-eq="' + a.id + '">Mettre</button>') : '') + '</div>';
  }
  openPanel('🪱 Stand d\\'Appâts', h);
  $('pcont').querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => { const r = await api('/api/acheter', { type: 'appat', id: b.dataset.buy }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); panelAppats(); });
  $('pcont').querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { const r = await api('/api/equiper', { type: 'appat', id: b.dataset.eq }); setEtat(r.etat); panelAppats(); });
}
function panelTotems() {
  curPanel = 'totems';
  let h = '<div class="s" style="margin:0 2px 6px;opacity:.85">⚠️ Un totem change le temps pour TOUS les joueurs du serveur !</div>';
  const ic = { soleil: '☀️', lune: '🌙', pluie: '🌧️', brume: '🌫️', journuit: '🌗', eclipse: '🌑' };
  for (const t of DATA.TOTEMS) h += '<div class="row"><div class="ic">' + ic[t.id] + '</div><div class="info"><div class="t">' + t.nom + '</div><div class="s">' + t.desc + '</div></div><button class="btn vert" data-t="' + t.id + '" ' + (ME.argent < t.prix ? 'disabled' : '') + '>' + fmt(t.prix) + '</button></div>';
  openPanel('🗿 Sanctuaire des Totems', h);
  $('pcont').querySelectorAll('[data-t]').forEach(b => b.onclick = async () => { const r = await api('/api/acheter', { type: 'totem', id: b.dataset.t }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); setMonde(r.monde); son('magie'); closePanel(); });
}
const CARNET_ZONES = [['casier', '🦀 Casiers'], ['errant', '🔱 Poissons errants'], ['etang', '🌿 Étang'], ['cote', '🏖️ Côte'], ['large', '🌊 Pleine mer'], ['braise', '🌋 Île Braise'], ['givre', '❄️ Île Givre'], ['marais', '🌫️ Marais Brumeux'], ['recif', '🐠 Récif Perdu'], ['prehisto', '🦖 Île Préhistorique'], ['mega', '🦈 Mégalodon'], ['abysses', '🌀 Rocher des Abysses'], ['gouffre', '🐙 Gouffre du Kraken']];
let carnetZone = 'tous', carnetSel = null;
function panelCarnet() {
  curPanel = 'carnet';
  const mom = { jour: '☀️ Le jour', nuit: '🌙 La nuit', tous: '🕐 Tout le temps' }, met = { soleil: '☀️ Soleil', nuageux: '☁️ Nuageux', pluie: '🌧️ Pluie', brouillard: '🌫️ Brouillard' };
  const zoneVue = z => DATA.POISSONS.some(p => p.zone === z && ME.carnet[p.id]);
  let h = '<div class="carnet"><div class="ctabs"><button class="ctab' + (carnetZone === 'tous' ? ' on' : '') + '" data-z="tous">Tout</button>';
  for (const [z, n] of CARNET_ZONES) h += '<button class="ctab' + (carnetZone === z ? ' on' : '') + '" data-z="' + z + '">' + (zoneVue(z) ? n : '???') + '</button>';
  h += '</div><div class="cmid">';
  const liste = DATA.POISSONS.filter(p => carnetZone === 'tous' || p.zone === carnetZone).sort((a, b) => a.r - b.r);
  h += '<div class="ctitre">Carnet [' + (carnetZone === 'tous' ? 'Tout' : (zoneVue(carnetZone) ? CARNET_ZONES.find(q => q[0] === carnetZone)[1] : '???')) + ']</div><div class="fgrid">';
  for (const p of liste) {
    const c = ME.carnet[p.id], R = DATA.RARETES[p.r];
    h += '<div class="fcard sel' + (carnetSel === p.id ? ' on' : '') + '" data-f="' + p.id + '" style="--rc:' + (c ? R.coul : '#445') + '">' + imgPoisson(p.id, !c) + '<div class="fn" style="color:' + (c ? R.coul : '#889') + '">' + (c ? p.nom : '???') + '</div></div>';
  }
  const tot = liste.length, vus = liste.filter(p => ME.carnet[p.id]).length;
  const nb = liste.filter(p => ME.carnet[p.id] && ME.carnet[p.id].b).length, ns = liste.filter(p => ME.carnet[p.id] && ME.carnet[p.id].s).length;
  h += '</div><div class="cbas">' + Math.round(vus / Math.max(1, tot) * 100) + '% complété • ' + vus + ' / ' + tot + ' poissons <span style="float:right"><span style="color:#ffe066">✨ ' + Math.round(nb / Math.max(1, tot) * 100) + '% Brillant</span> • <span style="color:#9ff6ff">💎 ' + Math.round(ns / Math.max(1, tot) * 100) + '% Scintillant</span></span></div></div><div class="cinfo">';
  const p = carnetSel && PMAP[carnetSel];
  if (!p) h += '<div class="vide">Clique sur un poisson pour voir ses infos</div>';
  else {
    const c = ME.carnet[p.id], R = DATA.RARETES[p.r];
    h += imgPoisson(p.id, !c).replace('class="vig"', 'class="vig grand"') + '<div class="fn" style="font-size:20px;color:' + (c ? R.coul : '#889') + '">' + (c ? p.nom : '???') + '</div><div class="s" style="color:' + R.coul + ';font-weight:900">' + R.nom + '</div>';
    h += '<div class="lig">📍 ' + (CARNET_ZONES.find(q => q[0] === p.zone) || ['', '?'])[1] + '</div><div class="lig">' + mom[p.moment] + '</div><div class="lig">' + (p.meteo ? met[p.meteo] : '🌤️ Toutes les météos') + '</div>';
    if (c) h += '<div class="lig">🎣 Attrapé ×' + c.n + (c.b ? ' • ✨' + c.b : '') + (c.s ? ' • 💎' + c.s : '') + '</div><div class="lig">🏆 Record : ' + c.max + ' kg</div><div class="lig">⚖️ ' + p.kg[0] + ' – ' + p.kg[1] + ' kg</div><div class="lig">💰 ' + p.prix + ' $ / kg</div>';
    else h += '<div class="lig" style="opacity:.7">Attrape-le pour en savoir plus !</div>';
  }
  h += '</div></div>';
  openPanel('📖 Carnet des poissons', h, true);
  $('pcont').querySelectorAll('[data-z]').forEach(b => b.onclick = () => { carnetZone = b.dataset.z; carnetSel = null; panelCarnet(); });
  $('pcont').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { carnetSel = b.dataset.f; panelCarnet(); });
}
function panelBateaux(spawn) {
  curPanel = 'bateaux';
  const desc = { barque: 'Rame tranquillement sur les vagues.', moteur: 'Un petit moteur et une cabine pour partir loin.', vedette: 'Fend les vagues à toute vitesse !', yacht: 'Le grand luxe sur l\\'océan.' };
  const acc = { barque: 4, moteur: 6, vedette: 8, yacht: 5 };
  let h = '<div class="s" style="margin:0 2px 10px;opacity:.85">Clique sur [Mettre à l\\'eau], approche-toi du bateau et appuie sur E pour monter.</div><div class="bgrid">';
  for (const bt of DATA.BATEAUX) {
    const a = ME.bateaux.includes(bt.id);
    h += '<div class="bcard">' + imgBateau(bt.id) + '<div class="binfo"><div class="bn">' + bt.nom + (a ? ' <span style="color:#7dff8a">✔</span>' : '') + '</div><div class="bd">' + desc[bt.id] + '</div>' +
      '<div class="bs">⏩ Vitesse : ' + bt.vitesse * 8 + ' n/s</div><div class="bs">⟳ Virage : ' + Math.round(bt.virage * 50) + '°</div><div class="bs">■ Accélération : ' + acc[bt.id] + ' n/s²</div>' +
      (a ? '<button class="btn vert large" data-sp="' + bt.id + '">⚓ [Mettre à l\\'eau]</button>' : '<button class="btn jaune large" data-buy="' + bt.id + '" ' + (ME.argent < bt.prix ? 'disabled' : '') + '>Acheter • ' + fmt(bt.prix) + '</button>') + '</div></div>';
  }
  h += '</div>';
  openPanel('⚓ Bateaux', h, true);
  $('pcont').querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => { const r = await api('/api/acheter', { type: 'bateau', id: b.dataset.buy }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); toast('🎉 Nouveau bateau : ' + BMAPC[b.dataset.buy].nom + ' !'); panelBateaux(spawn); });
  $('pcont').querySelectorAll('[data-sp]').forEach(b => b.onclick = () => {
    if (myBoat && myBoat.on) descendreBateau();
    myBoat = { t: b.dataset.sp, x: spawn[0], z: spawn[1], ry: spawn[2], v: 0, on: false };
    closePanel(); son('plouf'); toast('⚓ Ton ' + BMAPC[myBoat.t].nom + ' t\\'attend à côté du ponton ! Approche-toi et appuie sur E.');
  });
}
function panelEnchant() {
  curPanel = 'enchant';
  const c = CMAP[ME.canne], e = ME.enchants[ME.canne] ? EMAPC[ME.enchants[ME.canne]] : null;
  let h = '<div class="row"><div class="ic">🎣</div><div class="info"><div class="t">' + c.nom + '</div><div class="s">Enchantement actuel : ' + (e ? '<b style="color:#ffe066">✨ ' + e.nom + '</b> — ' + e.desc : 'aucun') + '</div></div></div>';
  h += '<div class="row"><div class="ic">💎</div><div class="info"><div class="t">Pierre d\\'Enchantement</div><div class="s">Tu en as ' + ME.reliques + '. Elle donne un enchantement au hasard à ta canne équipée.</div></div><button class="btn jaune" id="bRel" ' + (ME.argent < DATA.PRIX_RELIQUE ? 'disabled' : '') + '>' + fmt(DATA.PRIX_RELIQUE) + '</button></div>';
  h += '<div style="text-align:center;margin:12px"><button class="btn vert" id="bEnch" ' + (ME.reliques > 0 ? '' : 'disabled') + ' style="font-size:19px;padding:14px 26px">✨ ENCHANTER MA CANNE</button></div>';
  h += '<div class="t" style="font-weight:900;margin:8px 2px">Enchantements possibles :</div>';
  for (const x of DATA.ENCHANTS) h += '<div class="row"><div class="ic">✨</div><div class="info"><div class="t">' + x.nom + '</div><div class="s">' + x.desc + '</div></div></div>';
  openPanel('🔮 Autel d\\'Enchantement', h);
  $('bRel').onclick = async () => { const r = await api('/api/acheter', { type: 'relique' }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); panelEnchant(); };
  $('bEnch').onclick = async () => { const r = await api('/api/enchanter', {}); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); toast('✨ Ta canne est maintenant <b style="color:#ffe066">' + EMAPC[r.enchant].nom + '</b> !', 4500); panelEnchant(); };
}
function panelEvaluer() {
  curPanel = 'evaluer';
  let h = '<div class="s" style="margin:0 2px 8px;opacity:.85">L\\'Évaluateur change le poids de ton poisson au hasard, et il peut lui donner une mutation ✨. Attention : ça peut aussi baisser sa valeur !</div>';
  const sac = ME.sac.slice().sort((a, b) => b.valeur - a.valeur);
  if (!sac.length) h += '<div class="row"><div class="info">Ton sac est vide.</div></div>';
  for (const f of sac) { const p = PMAP[f.id]; const prix = Math.max(50, Math.round(f.valeur * 0.2));
    h += '<div class="row"><div class="ic">' + emojiPoisson(f.id) + '</div><div class="info"><div class="t">' + mutNom(f.mut) + p.nom + '</div><div class="s">' + rangeBadge(p.r) + ' • ' + f.kg + ' kg • ' + fmt(f.valeur) + '</div></div><button class="btn jaune" data-ev="' + f.uid + '" ' + (ME.argent < prix ? 'disabled' : '') + '>🔍 ' + fmt(prix) + '</button></div>'; }
  openPanel('🔍 Évaluateur', h);
  $('pcont').querySelectorAll('[data-ev]').forEach(b => b.onclick = async () => { const r = await api('/api/evaluer', { uid: b.dataset.ev }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); const f = r.poisson; toast('🔍 ' + mutNom(f.mut) + PMAP[f.id].nom + ' : ' + f.kg + ' kg • <b style="color:#7dff8a">' + fmt(f.valeur) + '</b>', 4000); panelEvaluer(); });
}
function panelCarte() {
  curPanel = 'carte';
  openPanel('🗺️ Carte', '<canvas id="carte" width="560" height="560" style="width:100%;max-width:560px;display:block;margin:auto;border-radius:14px;background:#1f6fa8"></canvas><div class="s" style="text-align:center;margin-top:8px;opacity:.85">🔴 = toi • ⛵ = ton bateau</div>');
  const cvs = $('carte'), g = cvs.getContext('2d'), sc = 560 / 860, X = x => 280 + x * sc, Z = z => 280 + z * sc;
  g.fillStyle = '#2a86c0'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.15; g.beginPath(); g.arc(Math.random() * 560, Math.random() * 560, 20 + Math.random() * 40, 0, 7); g.fill(); } g.globalAlpha = 1;
  const ile = (x, z, r, c, nom) => { g.fillStyle = '#e9d49b'; g.beginPath(); g.arc(X(x), Z(z), r * sc + 4, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(z), r * sc, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#0008'; g.lineWidth = 4; g.strokeText(nom, X(x), Z(z) - r * sc - 10); g.fillText(nom, X(x), Z(z) - r * sc - 10); };
  ile(0, 0, 34, '#63b347', '🏝️ Île de Départ');
  for (const I of ILES) if (!I.cache) ile(I.x, I.z, I.R, { volcan: '#4a4440', glace: '#f2f6fa', marais: '#4a6a32', recif: '#7cc456', jungle: '#2f7a26', rocher: '#3a3842' }[I.style], I.nom);
  g.strokeStyle = '#9a5aff'; g.lineWidth = 3; g.beginPath(); g.arc(X(GOUFFRE.x), Z(GOUFFRE.z), GOUFFRE.r * sc + 3, 0, 7); g.stroke();
  if (MEGA) { g.font = '20px sans-serif'; g.fillText('🦈', X(MEGA.x), Z(MEGA.z) + 7); }
  if (myBoat) { g.font = '22px sans-serif'; g.fillText('⛵', X(myBoat.x), Z(myBoat.z) + 8); }
  g.fillStyle = '#ff3040'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(X(player.x), Z(player.z), 7, 0, 7); g.fill(); g.stroke();
}
function panelCanneStand(id) {
  curPanel = 'stand';
  const c = CMAP[id], a = ME.cannes.includes(id), eq = ME.canne === id;
  let h = '<div class="row"><div class="ic">🎣</div><div class="info"><div class="t"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + c.coul + ';border:2px solid #fff;margin-right:6px"></span>' + c.nom + (ME.enchants[id] ? ' <span style="color:#ffe066">✨ ' + EMAPC[ME.enchants[id]].nom + '</span>' : '') + '</div>' +
    '<div class="s"><span class="stat">Vitesse ' + barre(c.lure - 0.9, 1.2, '#5fe0ff') + '</span><span class="stat">Contrôle ' + barre(c.control - 0.17, 0.21, '#7dff8a') + '</span><span class="stat">Force ' + barre(c.resil + 3, 53, '#ff8a20') + '</span><span class="stat">Chance ' + barre(c.chance + 5, 185, '#ffe066') + '</span></div>' +
    (c.comment ? '<div class="s" style="margin-top:4px;color:#ffe066">' + c.comment + '</div>' : '') + '</div></div>';
  const bloque = ME.niv < c.niv, cond = c.condition === 'megalodon' && !ME.carnet.megalodon;
  h += '<div style="text-align:center;margin:14px">' + (eq ? '<button class="btn gris" disabled>✔ Équipée</button>' : a ? '<button class="btn" id="bEq">Équiper</button>' : cond ? '<button class="btn gris" disabled>🦈 Attrape d\\'abord un Mégalodon</button>' : bloque ? '<button class="btn gris" disabled>🔒 Niveau ' + c.niv + '</button>' : '<button class="btn vert" id="bBuy" ' + (ME.argent < c.prix ? 'disabled' : '') + ' style="font-size:19px;padding:14px 26px">Acheter ' + fmt(c.prix) + '</button>') + '</div>';
  openPanel('🎣 ' + c.nom, h);
  if ($('bBuy')) $('bBuy').onclick = async () => { const r = await api('/api/acheter', { type: 'canne', id }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); toast('🎉 Nouvelle canne : ' + c.nom + ' !'); panelCanneStand(id); };
  if ($('bEq')) $('bEq').onclick = async () => { const r = await api('/api/equiper', { type: 'canne', id }); setEtat(r.etat); panelCanneStand(id); };
}
async function ramasser() { const r = await api('/api/ramasser', { id: 'naufrage' }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); toast('🧭 Tu as trouvé une canne secrète : la <b>Canne du Naufragé</b> ! Équipe-la avec la touche C.', 6000); }
async function allumer(id) { const r = await api('/api/flamme', { id }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); toast('🔥 Flamme Ancienne allumée ! (' + r.n + '/4)', 4000); }
let invOnglet = 'cannes';
function panelMesCannes() {
  curPanel = 'mescannes';
  const tabs = '<div class="tabs"><button class="btn ' + (invOnglet === 'cannes' ? 'jaune' : 'gris') + '" data-o="cannes">🎣 Cannes</button><button class="btn ' + (invOnglet === 'appats' ? 'jaune' : 'gris') + '" data-o="appats">🪱 Appâts</button></div>';
  let h = tabs;
  if (invOnglet === 'cannes') {
    h += '<div class="s" style="margin:0 2px 8px;opacity:.8">' + ME.cannes.length + ' / ' + DATA.CANNES.length + ' cannes débloquées</div><div class="rgrid">';
    const ordre = ME.cannes.slice().sort((a, b) => (b === ME.canne) - (a === ME.canne) || CMAP[b].chance - CMAP[a].chance);
    for (const id of ordre) {
      const c = CMAP[id], e = ME.enchants[id] ? EMAPC[ME.enchants[id]] : null, eq = ME.canne === id;
      h += '<div class="rcard' + (eq ? ' on' : '') + '"><div class="rstats">' +
        '<div>Vitesse de leurre : ' + Math.round(c.lure * 100) + '%</div><div>Chance : ' + c.chance + '%</div><div>Contrôle : ' + c.control.toFixed(2) + '</div><div>Force : ' + c.resil + '%</div><div>Pris : ' + ((ME.prisesCanne || {})[id] || 0) + '</div></div>' +
        imgCanne(id) + (e ? '<div class="ren">✨ ' + e.nom + ' ✨</div>' : '') + '<div class="rn">[' + c.nom + ']</div>' +
        (eq ? '<button class="btn gris large" disabled>✔ Équipée</button>' : '<button class="btn vert large" data-eq="' + id + '">[Équiper]</button>') + '</div>';
    }
    h += '</div>';
  } else {
    h += '<div class="rgrid">';
    for (const a of DATA.APPATS) {
      const n = ME.appats[a.id] || 0, eq = ME.appat === a.id; if (!n) continue;
      h += '<div class="rcard' + (eq ? ' on' : '') + '"><div class="rstats"><div>' + a.desc + '</div>' + (a.chance ? '<div>Chance : +' + a.chance + '</div>' : '') + (a.lure ? '<div>Vitesse : +' + Math.round(a.lure * 100) + '%</div>' : '') + '</div><div style="font-size:54px;margin:10px 0">🪱</div><div class="rn">[' + a.nom + '] ×' + n + '</div>' +
        (eq ? '<button class="btn gris large" data-ea="">Enlever</button>' : '<button class="btn vert large" data-ea="' + a.id + '">[Équiper]</button>') + '</div>';
    }
    if (!Object.keys(ME.appats).length) h += '<div class="vide">Tu n\\'as pas d\\'appâts. Achète-en au stand 🪱 Appâts !</div>';
    h += '</div>';
  }
  openPanel('🧰 Inventaire', h, true);
  $('pcont').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { invOnglet = b.dataset.o; panelMesCannes(); });
  $('pcont').querySelectorAll('[data-eq]').forEach(b => b.onclick = async () => { const r = await api('/api/equiper', { type: 'canne', id: b.dataset.eq }); setEtat(r.etat); panelMesCannes(); });
  $('pcont').querySelectorAll('[data-ea]').forEach(b => b.onclick = async () => { const r = await api('/api/equiper', { type: 'appat', id: b.dataset.ea }); setEtat(r.etat); panelMesCannes(); });
}
function panelGardien() {
  curPanel = 'gardien';
  const q = ME.quetes; const ok = v => v ? '✅' : '⬜';
  let h = '<div class="s" style="margin:0 2px 10px;opacity:.9">« Voyageur… Le Kraken dort au fond du Gouffre, derrière la porte scellée. Prouve ta valeur en réussissant mes 3 épreuves, et je l\\'ouvrirai pour toi. »</div>';
  const a = DATA.OFFRANDE.map(id => (ME.sac.some(f => f.id === id) ? '✔ ' : '✖ ') + PMAP[id].nom).join(' • ');
  h += '<div class="row"><div class="ic">' + ok(q.offrande) + '</div><div class="info"><div class="t">Épreuve 1 : L\\'Offrande</div><div class="s">Apporte-moi ces 3 poissons : ' + a + '</div></div>' + (q.offrande ? '' : '<button class="btn jaune" id="bOff">Donner</button>') + '</div>';
  const fl = { braise: '🌋 Braise', givre: '❄️ Givre', marais: '🌫️ Marais', recif: '🐠 Récif' };
  h += '<div class="row"><div class="ic">' + ok(q.flammes.length >= 4) + '</div><div class="info"><div class="t">Épreuve 2 : Les Quatre Flammes (' + q.flammes.length + '/4)</div><div class="s">Allume la Flamme Ancienne cachée sur chaque île : ' + Object.keys(fl).map(k => (q.flammes.includes(k) ? '🔥 ' : '⚫ ') + fl[k]).join(' • ') + '</div></div></div>';
  h += '<div class="row"><div class="ic">' + ok(q.chant) + '</div><div class="info"><div class="t">Épreuve 3 : Le Chant des Profondeurs</div><div class="s">Attrape un poisson près du Rocher des Abysses, PENDANT LA NUIT.</div></div></div>';
  h += '<div class="row"><div class="ic">' + (q.gouffre ? '🌀' : '🔒') + '</div><div class="info"><div class="t">Récompense</div><div class="s">' + (q.gouffre ? 'Le Gouffre est OUVERT ! Le Kraken sort la nuit… Tu as reçu la Canne Ancestrale.' : 'La Canne Ancestrale + l\\'ouverture du Gouffre du Kraken.') + '</div></div></div>';
  openPanel('🗿 Le Gardien des Abysses', h);
  if ($('bOff')) $('bOff').onclick = async () => { const r = await api('/api/offrande', {}); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); toast('🗿 « Offrande acceptée. »'); panelGardien(); };
}
function panelQuete() {
  curPanel = 'quete';
  const q = ME.quete;
  let h = '<div class="s" style="margin:0 2px 10px;opacity:.9">« Ahoy matelot ! J\\'ai toujours du travail pour un bon pêcheur. Fais ce que je te demande et je te paierai bien. »</div>';
  if (!q) h += '<div style="text-align:center;margin:20px"><button class="btn jaune" id="bPrendre" style="font-size:19px;padding:14px 26px">📜 Prendre une quête</button></div>';
  else {
    h += '<div class="row"><div class="ic">' + (q.fini ? '✅' : '📜') + '</div><div class="info"><div class="t">' + q.txt + '</div><div class="s">Progression : ' + (q.type === 'vendre' ? fmt(q.fait) + ' / ' + fmt(q.n) : q.fait + ' / ' + q.n) + ' • Récompense : <b style="color:#7dff8a">' + fmt(q.gain) + '</b> + XP + surprise</div></div></div>';
    h += '<div style="text-align:center;margin:14px">' + (q.fini ? '<button class="btn vert" id="bRendre" style="font-size:19px;padding:14px 26px">🎁 Récupérer la récompense</button>' : '<button class="btn gris" id="bAband">Abandonner</button>') + '</div>';
  }
  openPanel('📜 Vieux Marin', h);
  if ($('bPrendre')) $('bPrendre').onclick = async () => { const r = await api('/api/quete', { action: 'prendre' }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('magie'); panelQuete(); };
  if ($('bRendre')) $('bRendre').onclick = async () => { const r = await api('/api/quete', { action: 'rendre' }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); toast('🎁 Quête réussie ! +' + fmt(r.gain) + r.bonus, 4500); panelQuete(); };
  if ($('bAband')) $('bAband').onclick = async () => { const r = await api('/api/quete', { action: 'abandonner' }); setEtat(r.etat); panelQuete(); };
}
function panelBazar() {
  curPanel = 'bazar';
  const ic = { casier: '🦀', planeur: '🪂', plongee: '🤿', harpon: '🔱', radar: '📡' };
  let h = '<div class="rgrid">';
  for (const o of DATA.OBJETS) {
    const a = ME.objets[o.id];
    h += '<div class="rcard"><div style="font-size:60px;margin:6px 0">' + ic[o.id] + '</div><div class="rn">[' + o.nom + ']' + (o.stack ? ' ×' + (a || 0) : a ? ' ✔' : '') + '</div><div class="s" style="margin:6px 0;min-height:48px">' + o.desc + '</div>' +
      (o.stack ? '<button class="btn jaune large" data-o="' + o.id + '" data-n="1" ' + (ME.argent < o.prix ? 'disabled' : '') + '>Acheter 1 • ' + fmt(o.prix) + '</button><button class="btn jaune large" data-o="' + o.id + '" data-n="5" ' + (ME.argent < o.prix * 5 ? 'disabled' : '') + '>Acheter 5 • ' + fmt(o.prix * 5) + '</button>'
        : a ? '<button class="btn gris large" disabled>✔ Possédé</button>' : '<button class="btn jaune large" data-o="' + o.id + '" data-n="1" ' + (ME.argent < o.prix ? 'disabled' : '') + '>Acheter • ' + fmt(o.prix) + '</button>') + '</div>';
  }
  h += '</div>';
  openPanel('🧰 Quincaillier', h, true);
  $('pcont').querySelectorAll('[data-o]').forEach(b => b.onclick = async () => { const r = await api('/api/acheter', { type: 'objet', id: b.dataset.o, n: +b.dataset.n }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('cash'); panelBazar(); });
}
async function panelAmis() {
  curPanel = 'amis';
  const r = await api('/api/amis', { action: 'liste' }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); nbDemandes = (r.demandes || []).length; majHUD();
  let h = '<div class="arow"><input class="ain" id="amiNom" placeholder="Pseudo de ton ami" maxlength="16"><button class="btn vert" id="bAmiAdd">➕ Ajouter</button></div>';
  h += '<div class="s" style="opacity:.8;margin:2px">🌐 Tu es sur le serveur ' + (r.monSrv || '?') + ' (' + r.max + ' joueurs max par serveur)</div>';
  if (r.demandes.length) { h += '<div class="t" style="font-weight:900;margin:10px 2px 4px">📨 Demandes d\\'amis</div>'; for (const n of r.demandes) h += '<div class="row"><div class="ic">👤</div><div class="info"><div class="t">' + n + '</div></div><button class="btn vert" data-acc="' + n + '">Accepter</button><button class="btn rouge" data-ref="' + n + '">Refuser</button></div>'; }
  h += '<div class="t" style="font-weight:900;margin:10px 2px 4px">👥 Mes amis (' + r.liste.length + ')</div>';
  if (!r.liste.length) h += '<div class="vide">Tu n\\'as pas encore d\\'amis. Ajoute-les avec leur pseudo !</div>';
  for (const a of r.liste.sort((x, y) => y.enLigne - x.enLigne)) {
    h += '<div class="row"><div class="ic">' + (a.enLigne ? '🟢' : '⚫') + '</div><div class="info"><div class="t">' + a.nom + '</div><div class="s">Niveau ' + a.niv + ' • ' + (a.enLigne ? 'En ligne • serveur ' + a.srv + ' (' + a.n + '/' + r.max + ')' : 'Hors ligne') + '</div></div>' +
      (a.enLigne && a.srv !== r.monSrv ? (a.n < r.max ? '<button class="btn jaune" data-join="' + a.srv + '">🌐 Rejoindre</button>' : '<button class="btn gris" disabled>Serveur plein</button>') : a.enLigne ? '<span class="s">Même serveur ✔</span>' : '') +
      '<button class="btn gris" data-ret="' + a.nom + '">✖</button></div>';
  }
  openPanel('👥 Amis', h);
  $('bAmiAdd').onclick = async () => { const r2 = await api('/api/amis', { action: 'demander', nom: $('amiNom').value }); if (r2.err) return toast('❌ ' + r2.err); toast('📨 ' + r2.ok); panelAmis(); };
  $('pcont').querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => { await api('/api/amis', { action: 'accepter', nom: b.dataset.acc }); toast('🤝 Vous êtes maintenant amis !'); panelAmis(); });
  $('pcont').querySelectorAll('[data-ref]').forEach(b => b.onclick = async () => { await api('/api/amis', { action: 'refuser', nom: b.dataset.ref }); panelAmis(); });
  $('pcont').querySelectorAll('[data-ret]').forEach(b => b.onclick = async () => { await api('/api/amis', { action: 'retirer', nom: b.dataset.ret }); panelAmis(); });
  $('pcont').querySelectorAll('[data-join]').forEach(b => b.onclick = () => { wantSrv = +b.dataset.join; closePanel(); toast('🌐 Connexion au serveur ' + wantSrv + '…'); });
}
let adminOnglet = 'monde', adminQ = '', confirmSuppr = null;
async function adm(action, o) { const r = await api('/api/admin', Object.assign({ action }, o || {})); if (r.err) { toast('❌ ' + r.err); return null; } if (r.etat) setEtat(r.etat); if (r.monde) setMonde(r.monde); son('magie'); return r; }
async function panelAdmin() {
  if (!ME.role) return;
  curPanel = 'admin'; const C = ME.role === 'createur';
  const tabs = '<div class="tabs">' + [['monde', '🌍 Monde'], ['joueurs', '👥 Joueurs'], ['moi', C ? '👑 Moi' : '🛡️ Moi']].map(([k, n]) => '<button class="btn ' + (adminOnglet === k ? 'jaune' : 'gris') + '" data-tab="' + k + '">' + n + '</button>').join('') + '</div>';
  let h = tabs;
  if (adminOnglet === 'monde') {
    h += '<div class="t" style="font-weight:900">☁️ Météo</div><div class="arow">' + [['soleil', '☀️ Soleil'], ['nuageux', '☁️ Nuageux'], ['pluie', '🌧️ Pluie'], ['brouillard', '🌫️ Brouillard']].map(([k, n]) => '<button class="btn" data-met="' + k + '">' + n + '</button>').join('') + '</div>';
    h += '<div class="t" style="font-weight:900">🕐 Heure</div><div class="arow">' + [[7, '🌅 Matin'], [12, '☀️ Midi'], [18.3, '🌇 Soir'], [22, '🌙 Nuit'], [2, '🌑 Minuit']].map(([k, n]) => '<button class="btn" data-h="' + k + '">' + n + '</button>').join('') + '</div>';
    h += '<div class="t" style="font-weight:900">🦈 Mégalodon</div><div class="arow"><button class="btn jaune" data-mega="1" data-var="normal">🦈 Mégalodon</button><button class="btn jaune" data-mega="1" data-var="ancien">🦈 Mégalodon Ancien</button><button class="btn jaune" data-mega="1" data-var="fantome">👻 Mégalodon Fantôme</button><button class="btn gris" data-mega="0">Faire partir</button></div>';
    h += '<div class="t" style="font-weight:900">🐙 Kraken</div><div class="arow"><button class="btn jaune" data-krak="1" data-var="normal">🐙 Kraken</button><button class="btn jaune" data-krak="1" data-var="ancien">🐙🔥 Kraken Ancien</button><button class="btn gris" data-krak="0">Faire partir</button></div>';
    h += '<div class="t" style="font-weight:900">🌑 Éclipse</div><div class="arow"><button class="btn" data-ecl="1">Lancer une éclipse</button><button class="btn gris" data-ecl="0">Arrêter l\\'éclipse</button></div>';
    h += '<div class="t" style="font-weight:900">🍀 Boost de chance pour tout le serveur</div><div class="arow">' + [[2, 5], [3, 10], [5, 10], [10, 5]].map(([m, mi]) => '<button class="btn vert" data-boost="' + m + '" data-min="' + mi + '">×' + m + ' • ' + mi + ' min</button>').join('') + '</div>';
    h += '<div class="t" style="font-weight:900">📢 Annonce à tout le monde</div><div class="arow"><input class="ain" id="annTxt" maxlength="140" placeholder="Ton message…" style="flex:1"><button class="btn jaune" id="bAnn">Envoyer</button></div>';
  } else if (adminOnglet === 'joueurs') {
    const r = await api('/api/admin', { action: 'joueurs', q: adminQ }); if (r.err) return toast('❌ ' + r.err);
    h += '<div class="arow"><input class="ain" id="admQ" placeholder="Chercher un pseudo" value="' + adminQ.replace(/"/g, '') + '" style="flex:1"><button class="btn" id="bAdmQ">🔍</button></div><div class="s" style="opacity:.8">' + r.total + ' comptes</div>';
    for (const j of r.liste) {
      const moi = j.nom === ME.nom, prot = j.role === 'createur' || (j.role === 'admin' && !C);
      h += '<div class="row" style="flex-wrap:wrap"><div class="ic">' + (j.enLigne ? '🟢' : '⚫') + '</div><div class="info"><div class="t">' + (j.role === 'createur' ? '👑 ' : j.role === 'admin' ? '🛡️ ' : '') + j.nom + '</div><div class="s">Niv. ' + j.niv + ' • ' + fmt(j.argent) + (j.enLigne ? ' • serveur ' + j.srv : '') + (j.ban ? '<br><b style="color:#ff8a8a">' + j.ban + '</b>' : '') + '</div></div>';
      if (!moi) {
        h += '<div class="arow" style="width:100%">';
        if (j.enLigne) h += '<button class="btn" data-join="' + j.srv + '">🌐 Aller sur son serveur</button>';
        if (!prot) h += j.ban ? '<button class="btn vert" data-deban="' + j.nom + '">✅ Débannir</button>' : '<button class="btn rouge" data-ban="' + j.nom + '" data-min="60">⛔ 1 h</button><button class="btn rouge" data-ban="' + j.nom + '" data-min="1440">⛔ 1 jour</button><button class="btn rouge" data-ban="' + j.nom + '" data-min="10080">⛔ 7 jours</button>' + (C ? '<button class="btn rouge" data-ban="' + j.nom + '" data-min="0">⛔ DÉFINITIF</button>' : '');
        if (C) h += '<button class="btn jaune" data-arg="' + j.nom + '">💰 +10 000</button><button class="btn" data-lane="' + j.nom + '">🫏 Donner Canne de Lane</button>' + (j.role === 'admin' ? '<button class="btn gris" data-adm="' + j.nom + '" data-v="0">Retirer admin</button>' : '<button class="btn" data-adm="' + j.nom + '" data-v="1">🛡️ Rendre admin</button>') +
          '<button class="btn rouge" data-sup="' + j.nom + '">' + (confirmSuppr === j.nom ? '⚠️ Sûr ? Re-clique pour SUPPRIMER' : '🗑️ Supprimer le compte') + '</button>';
        h += '</div>';
      }
      h += '</div>';
    }
  } else {
    h += '<div class="t" style="font-weight:900">✈️ Pouvoirs</div><div class="arow"><button class="btn ' + (volOn ? 'jaune' : '') + '" id="bVol">' + (volOn ? '✈️ Vol : ACTIVÉ' : '✈️ Voler') + '</button></div><div class="s" style="opacity:.8">En vol : ZQSD pour avancer, ESPACE pour monter, Shift pour descendre.</div>';
    h += '<div class="t" style="font-weight:900;margin-top:8px">📍 Téléportation</div><div class="arow"><button class="btn" data-tp="0,0">🏝️ Départ</button>' + ILES.filter(I => !I.cache).map(I => '<button class="btn" data-tp="' + Math.round(I.vx) + ',' + Math.round(I.vz) + '">' + I.nom + '</button>').join('') + '<button class="btn" data-tp="' + Math.round(GOUFFRE.x) + ',' + Math.round(GOUFFRE.z) + '">🐙 Gouffre</button>' + (MEGA ? '<button class="btn jaune" data-tp="' + Math.round(MEGA.x) + ',' + Math.round(MEGA.z) + '">🦈 Mégalodon</button>' : '') + '</div>';
    if (C) {
      h += '<div class="t" style="font-weight:900;margin-top:8px">👑 Créateur</div><div class="arow"><button class="btn jaune" data-moi="argent" data-v="100000">💰 +100 000 $</button><button class="btn jaune" data-moi="argent" data-v="1000000">💰 +1 000 000 $</button><button class="btn" data-moi="niveau" data-v="50">⭐ Niveau 50</button></div>';
      h += '<div class="arow"><button class="btn vert" data-moi="canne" data-v="lane">🫏 Canne de Lane</button><button class="btn" data-moi="canne" data-v="toutes">🎣 Toutes les cannes</button><button class="btn" data-moi="tout">⛵ Tous les bateaux + objets</button><button class="btn" data-moi="epreuves">🌀 Finir les épreuves du Kraken</button></div>';
    }
  }
  openPanel(ME.role === 'createur' ? '👑 Menu du Créateur' : '🛡️ Menu Admin', h, true);
  const P = $('pcont'), on = (sel, f) => P.querySelectorAll(sel).forEach(b => b.onclick = () => f(b.dataset, b));
  on('[data-tab]', d => { adminOnglet = d.tab; confirmSuppr = null; panelAdmin(); });
  on('[data-met]', d => adm('meteo', { v: d.met })); on('[data-h]', d => adm('heure', { v: +d.h })); on('[data-mega]', d => adm('mega', { v: d.mega === '1', variante: d.var })); on('[data-krak]', d => adm('kraken', { v: d.krak === '1', variante: d.var })); on('[data-ecl]', d => adm('eclipse', { v: d.ecl === '1' }));
  on('[data-boost]', d => adm('boost', { mult: +d.boost, min: +d.min }));
  if ($('bAnn')) $('bAnn').onclick = async () => { if (await adm('annonce', { txt: $('annTxt').value })) $('annTxt').value = ''; };
  if ($('bAdmQ')) { $('bAdmQ').onclick = () => { adminQ = $('admQ').value; panelAdmin(); }; $('admQ').onkeydown = e => { if (e.key === 'Enter') $('bAdmQ').click(); }; }
  on('[data-ban]', async d => { if (await adm('ban', { nom: d.ban, min: +d.min })) panelAdmin(); });
  on('[data-deban]', async d => { if (await adm('deban', { nom: d.deban })) panelAdmin(); });
  on('[data-arg]', async d => { if (await adm('argent', { nom: d.arg, v: 10000 })) toast('💰 +10 000 $ pour ' + d.arg); });
  on('[data-lane]', async d => { if (await adm('canne', { nom: d.lane, v: 'lane' })) toast('🫏 Canne de Lane donnée à ' + d.lane); });
  on('[data-adm]', async d => { if (await adm('admin', { nom: d.adm, v: d.v === '1' })) panelAdmin(); });
  on('[data-sup]', async d => { if (confirmSuppr !== d.sup) { confirmSuppr = d.sup; return panelAdmin(); } confirmSuppr = null; if (await adm('supprimer', { nom: d.sup })) { toast('🗑️ Compte ' + d.sup + ' supprimé'); panelAdmin(); } });
  on('[data-join]', d => { wantSrv = +d.join; closePanel(); toast('🌐 Connexion au serveur ' + wantSrv + '…'); });
  if ($('bVol')) $('bVol').onclick = () => { volOn = !volOn; if (myBoat && myBoat.on) descendreBateau(); player.dive = false; panelAdmin(); };
  on('[data-tp]', d => { const [x, z] = d.tp.split(',').map(Number); if (myBoat && myBoat.on) descendreBateau(); player.x = x; player.z = z; player.y = Math.max(groundY(x, z), 0) + (volOn ? 6 : 0.5); player.vy = 0; closePanel(); toast('📍 Téléporté !'); });
  on('[data-moi]', async d => { if (await adm(d.moi, { v: isNaN(+d.v) ? d.v : +d.v })) toast('👑 Fait !'); });
}
async function panelTop() {
  const r = await api('/api/classement');
  let h = ''; (r.liste || []).forEach((u, i) => { h += '<div class="row"><div class="ic">' + (['🥇', '🥈', '🥉'][i] || (i + 1)) + '</div><div class="info"><div class="t">' + u.nom + '</div><div class="s">Niveau ' + u.niv + ' • ' + u.prises + ' poissons</div></div><div style="font-weight:900;color:#7dff8a">' + fmt(u.gagne) + '</div></div>'; });
  openPanel('🏆 Les meilleurs pêcheurs', h || 'Personne encore…');
}
$('bSac').onclick = () => panelSac(false);
$('bCarnet').onclick = panelCarnet;
$('bTop').onclick = panelTop;
$('bCarte').onclick = panelCarte;
$('slot1').onclick = () => toggleCanne();
const ACT_SLOT = { 2: () => panelSac(false), 3: panelCarnet, 4: panelMesCannes, 5: panelCarte, 6: panelTop };
async function poserCasier() {
  if (!(ME.objets.casier > 0)) return toast('🦀 Tu n\\'as pas de casier. Achète-en chez le 🧰 Quincaillier !');
  const x = player.x + Math.sin(player.ry) * 3.5, z = player.z + Math.cos(player.ry) * 3.5;
  if (H(x, z) > -0.6 || onDock(x, z)) return toast('🦀 Mets-toi au bord de l\\'eau, face à l\\'eau, pour poser ton casier');
  const r = await api('/api/casier/poser', { x, z }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('plouf'); toast('🦀 Casier posé ! Reviens dans 3 minutes pour le relever.');
}
async function releverCasier(id) {
  const r = await api('/api/casier/relever', { id }); if (r.err) return toast('❌ ' + r.err); setEtat(r.etat); son('prise');
  if (!r.pris.length) return toast('🦀 Le casier était vide… (sac plein ?)');
  toast('🦀 Dans ton casier : ' + r.pris.map(f => variNom(f.vari) + mutNom(f.mut) + '<b style="color:' + DATA.RARETES[PMAP[f.id].r].coul + '">' + PMAP[f.id].nom + '</b> (' + f.kg + ' kg)').join(' + '), 5000);
}
function togglePlaneur() { if (!ME.objets.planeur) return toast('🪂 Achète un planeur chez le 🧰 Quincaillier'); planeurOn = !planeurOn; majHUD(); toast(planeurOn ? '🪂 Planeur prêt : saute puis rappuie sur SAUTER en l\\'air (ou maintiens)' : '🪂 Planeur rangé (le double saut marche quand même)', 2500); }
function toggleRadar() { if (!ME.objets.radar) return toast('📡 Achète un radar chez le 🧰 Quincaillier'); radarOn = !radarOn; majHUD(); son('shake'); }
function plonger() {
  if (!ME.objets.plongee) return toast('🤿 Il te faut l\\'équipement de plongée (🧰 Quincaillier)');
  if (player.dive) { player.dive = false; return; }
  if (!player.swim) return toast('🤿 Va dans l\\'eau profonde pour plonger');
  player.dive = true; player.oxy = 1; annulerPeche(); errants = []; toast('🤿 Tu plonges ! ' + (ME.objets.harpon ? 'Clique pour harponner les poissons errants. ' : '') + 'G pour remonter.', 3500);
}
$('slotAmis').onclick = () => { if (panelOpen) closePanel(); else panelAmis(); }; $('slotAdmin').onclick = () => { if (panelOpen) closePanel(); else panelAdmin(); };
$('slot7').onclick = poserCasier; $('slot8').onclick = togglePlaneur; $('slot9').onclick = toggleRadar; $('bPlonge').onclick = plonger;
document.querySelectorAll('#hotbar [data-k]').forEach(el => el.onclick = () => { if (panelOpen) closePanel(); else ACT_SLOT[el.dataset.k](); });

// ---------- PNJ ----------
const NPCS = [
  { id: 'marchand', nom: '💰 Marchand', x: 18, z: 8.6, ry: Math.PI, ix: 18, iz: 5, shirt: hex('#2b9be0'), hat: hex('#ffffff'), act: () => panelSac(true) },
  { id: 'appats', nom: '🪱 Appâts', x: 25.5, z: -2.6, ry: 0, ix: 25.5, iz: -1.8, shirt: hex('#3fbf55'), hat: hex('#7a5230'), act: panelAppats },
  { id: 'totems', nom: '🗿 Totems', x: 7, z: -14.2, ry: 0, ix: 7, iz: -13.2, shirt: hex('#8a5cd8'), hat: hex('#3a2a6a'), act: panelTotems },
  { id: 'chantier', nom: '⚓ Chantier Naval', x: 24.5, z: 4.6, ry: Math.PI, ix: 24.5, iz: 2.6, shirt: hex('#1f3f6a'), hat: hex('#f2f2ee'), act: () => panelBateaux([36, -7, Math.PI / 2]) },
  { id: 'quetes', nom: '📜 Vieux Marin [Quêtes]', x: 9, z: 3.4, ry: Math.PI, ix: 9, iz: 1.9, shirt: hex('#8a6a4a'), hat: hex('#3a3a3a'), act: () => panelQuete() },
  { id: 'bazar', nom: '🧰 Quincaillier', x: 9, z: -3.6, ry: 0, ix: 9, iz: -2.1, shirt: hex('#c87a2a'), hat: hex('#5a5a5a'), act: () => panelBazar() }
];
const ROLES_ILES = {
  braise: [['marchand', '💰 Marchand'], ['enchant', '🔮 Autel d\\'Enchantement']],
  givre: [['marchand', '💰 Marchand'], ['evaluer', '🔍 Évaluateur']],
  marais: [['marchand', '💰 Marchand'], ['appats', '🪱 Appâts']],
  recif: [['marchand', '💰 Marchand'], ['chantier', '⚓ Chantier Naval']],
  prehisto: [['marchand', '💰 Marchand'], ['chantier', '⚓ Chantier Naval']],
  abysses: [['marchand', '💰 Marchand'], ['gardien', '🗿 Le Gardien des Abysses']]
};
const TENUES = { gardien: ['#2a3a3a', '#4ad0c0'], marchand: ['#2b9be0', '#ffffff'], cannes: ['#d8423a', '#e9c46a'], enchant: ['#6a2ab0', '#2a1a5a'], evaluer: ['#e0e0e0', '#3a3a3a'], appats: ['#3fbf55', '#7a5230'], chantier: ['#1f3f6a', '#f2f2ee'] };
for (const I of ILES) {
  if (I.nodock) continue;
  ROLES_ILES[I.id].forEach(([role, nom], k) => {
    const v = (k - 0.5) * 8, u = I.R - 9;
    const x = I.x + I.dx * u + I.px * v, z = I.z + I.dz * u + I.pz * v;
    const spawn = [I.x + I.dx * (I.R + 8) + I.px * 9, I.z + I.dz * (I.R + 8) + I.pz * 9, I.ry];
    const act = role === 'marchand' ? () => panelSac(true) : role === 'cannes' ? () => panelCannes(I.id) : role === 'enchant' ? panelEnchant : role === 'evaluer' ? panelEvaluer : role === 'appats' ? panelAppats : role === 'gardien' ? panelGardien : () => panelBateaux(spawn);
    NPCS.push({ id: I.id + '_' + role, nom, x, z, ry: I.ry, ix: x + I.dx * 1.6, iz: z + I.dz * 1.6, shirt: hex(TENUES[role][0]), hat: hex(TENUES[role][1]), act, ile: I });
  });
}
// ---------- présentoirs des cannes (posées par terre avec leur nom) ----------
const STANDS = [];
{
  const dep = ['bambou', 'pecheur', 'carbone', 'corail', 'tempete'];
  dep.forEach((id, k) => STANDS.push({ id, x: 13 + k * 2.5, z: -3.7, ry: 0 }));
  const parIle = { braise: ['magma'], givre: ['givre'], marais: ['marecage'], recif: ['abyssale', 'etoile'], prehisto: ['megalo'] };
  for (const I of ILES) {
    const l = parIle[I.id]; if (!l) continue;
    l.forEach((id, k) => { const v = (k - (l.length - 1) / 2) * 2.8, u = I.R - 15; STANDS.push({ id, x: I.x + I.dx * u + I.px * v, z: I.z + I.dz * u + I.pz * v, ry: I.ry }); });
  }
  const E = ILES.find(i => i.id === 'epave'); STANDS.push({ id: 'naufrage', x: E.x - 1.5, z: E.z + 1.8, ry: 0.7, cache: true });
  for (const st of STANDS) COLLIDERS.push({ x: st.x, z: st.z, r: 0.45 });
}
const FLAMMES_POS = {}; // rempli à la construction du monde
let npcProche = null;
for (const n of NPCS) COLLIDERS.push({ x: n.x, z: n.z, r: 0.45 });

// ---------- labels HTML ----------
const labelEls = {};
function label(key, txt, cls) { let e = labelEls[key]; if (!e) { e = document.createElement('div'); e.className = 'label ' + (cls || ''); $('labels').appendChild(e); labelEls[key] = e; } if (e._t !== txt) { e.textContent = txt; e._t = txt; } e._used = true; return e; }
let VP = IDM, SW = 1, SH = 1;
function proj(x, y, z) { const m = VP; const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw < 0.1) return null; return [(cx / cw + 1) / 2 * SW, (1 - cy / cw) / 2 * SH, cw]; }
function placeLabel(key, txt, x, y, z, cls, maxD) {
  const p = proj(x, y, z); const e = label(key, txt, cls);
  if (!p || p[2] > (maxD || 45)) { e.style.display = 'none'; return; }
  e.style.display = ''; e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px';
}

// ---------- sons ----------
let AC = null;
function son(type) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
    const seq = { plouf: [[300, 0, 0.12], [140, 0.08, 0.15]], shake: [[700, 0, 0.06]], touche: [[880, 0, 0.08], [1180, 0.09, 0.1]], prise: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.18]], rate: [[300, 0, 0.15], [200, 0.15, 0.25]], cash: [[988, 0, 0.07], [1319, 0.07, 0.15]], magie: [[400, 0, 0.1], [600, 0.1, 0.1], [900, 0.2, 0.1], [1200, 0.3, 0.2]] }[type] || [[500, 0, 0.1]];
    o.type = type === 'plouf' ? 'sine' : 'triangle'; g.gain.setValueAtTime(0.0001, t);
    for (const [f, d, l] of seq) { o.frequency.setValueAtTime(f, t + d); g.gain.setValueAtTime(0.13, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + l); }
    o.start(t); o.stop(t + seq[seq.length - 1][1] + seq[seq.length - 1][2] + 0.05);
  } catch (e) { }
}

// =====================================================================
//  PÊCHE
// =====================================================================
function rodStats() {
  const c = CMAP[ME.canne]; const a = ME.appat && ME.appats[ME.appat] ? AMAP[ME.appat] : null; const e = EMAPC[ME.enchants[ME.canne]] || {};
  return { lure: c.lure * (1 + (a ? a.lure : 0) + (e.lure || 0)), control: c.control + (e.control || 0), resil: c.resil + (e.resil || 0) };
}
function toggleCanne(force) {
  player.rodOut = force === undefined ? !player.rodOut : force;
  if (!player.rodOut) annulerPeche();
  majHUD(); son('shake');
}
function commencerCharge() {
  if (panelOpen || F.st !== 'idle' || F.catchShow) return;
  if (!player.rodOut) { toast('🎣 Sors ta canne d\\'abord (touche 1)'); return; }
  if (player.swim) { toast('🏊 Tu ne peux pas pêcher en nageant !'); return; }
  if (myBoat && myBoat.on && Math.abs(myBoat.v) > 2) { toast('⛵ Arrête ton bateau pour pêcher'); return; }
  if (ME.sac.length >= DATA.SAC_MAX) { toast('🎒 Ton sac est plein ! Va vendre au 💰 Marchand.'); return; }
  F.st = 'charge'; F.power = 0; F.pdir = 1;
  player.ry = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));
  $('power').classList.remove('hide');
}
function lancer() {
  if (F.st !== 'charge') return;
  $('power').classList.add('hide');
  const d = 3 + F.power * 16, dx = Math.sin(player.ry), dz = Math.cos(player.ry);
  F.from = F.tip ? F.tip.slice() : [player.x, player.y + 2, player.z];
  F.to = [player.x + dx * d, 0, player.z + dz * d];
  F.st = 'vol'; F.t = 0; F.power = 0;
}
function annulerPeche(msg) {
  if (F.st === 'idle') return;
  if (F.st === 'combat' || F.st === 'touche') api('/api/prise', { ok: false });
  F.st = 'idle'; F.reel = null; $('power').classList.add('hide'); $('reel').classList.add('hide'); viderShakes(); if (msg) toast(msg);
}
function viderShakes() { document.querySelectorAll('.shake').forEach(e => e.remove()); }
function spawnShake() {
  viderShakes();
  const e = document.createElement('div'); e.className = 'shake'; e.textContent = 'SECOUE !';
  e.style.left = (20 + Math.random() * 60) + '%'; e.style.top = (25 + Math.random() * 45) + '%';
  const go = ev => { ev.preventDefault(); ev.stopPropagation(); e.remove(); if (F.st === 'attente') { F.wait *= 0.8; F.wait -= 0.35; son('shake'); F.shakeT = 0.25; } };
  e.addEventListener('mousedown', go); e.addEventListener('touchstart', go, { passive: false });
  document.body.appendChild(e);
}
async function touche() {
  F.st = 'touche'; F.t = 0; viderShakes(); son('touche');
  const r = await api('/api/touche', { zone: zoneAt(F.bob[0], F.bob[2]) });
  if (F.st !== 'touche') return;
  if (r.err) { annulerPeche('❌ ' + r.err); return; }
  setEtat(r.etat);
  if (CMAP[ME.canne].instant) { F.st = 'combat'; F.reel = null; finCombat(true); return; }
  const st = rodStats(), R = DATA.RARETES[r.r];
  F.reel = { r: r.r, diff: R.diff, fish: 0.5, fv: 0, target: 0.5, ft: 0.4, bar: 0.5 - st.control / 2, vel: 0, w: st.control, prog: 0.3, resil: st.resil, acc: 0, tt: 0 };
  setTimeout(() => {
    if (F.st !== 'touche') return;
    F.st = 'combat';
    $('reel').classList.remove('hide');
    $('reelNom').innerHTML = '🎣 Un poisson ' + rangeBadge(r.r) + ' a mordu !';
    $('pbar').style.width = (F.reel.w * 100) + '%';
    trackW = $('track').clientWidth - 6;
  }, 650);
}
async function finCombat(ok) {
  $('reel').classList.add('hide');
  F.st = 'fin';
  const r = await api('/api/prise', { ok });
  F.st = 'idle';
  if (r.err && !r.parti) return toast('❌ ' + r.err);
  setEtat(r.etat);
  if (r.monde) setMonde(r.monde);
  if (r.parti) { son('rate'); toast(r.err); return; }
  if (!ok) { son('rate'); toast('💨 Le poisson s\\'est échappé…'); return; }
  const f = r.poisson, p = PMAP[f.id], R = DATA.RARETES[p.r];
  if (CIN_TYPE[f.id] && !CIN) { lancerCinematique(f.id, () => afficherPrise(r)); return; }
  afficherPrise(r);
}
const CIN_TYPE = { megalodon: 'normal', megaancien: 'ancien', megafantome: 'fantome', grandkraken: 'kraken', krakenancien: 'krakenA' };
const CIN_TITRE = { normal: '🦈 MÉGALODON !!!', ancien: '🦈 MÉGALODON ANCIEN !!!', fantome: '👻 MÉGALODON FANTÔME !!!', kraken: '🐙 LE KRAKEN !!!', krakenA: '🐙🔥 KRAKEN ANCIEN !!!' };
let gouttes = [];
function lancerCinematique(id, fin) {
  const ty = CIN_TYPE[id], ry = player.ry;
  CIN = { ty, t: 0, dur: ty.startsWith('kraken') ? 5.6 : 5.4, x: player.x, y: player.y, z: player.z, fx: Math.sin(ry), fz: Math.cos(ry), sx: Math.cos(ry), sz: -Math.sin(ry), fin, splash1: false, splash2: false, eclairs: 0 };
  annulerPeche(); $('cinBandes').classList.remove('hide');
  $('cinFx').className = ty === 'ancien' ? 'aurore' : ty === 'fantome' ? 'fantome' : 'hide';
  son('touche');
}
function finCinematique() { const f = CIN.fin; CIN = null; gouttes = []; $('cinBandes').classList.add('hide'); $('cinFx').className = 'hide'; $('cinTitre').classList.add('hide'); f(); }
function eclabousser(x, z, n, force) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = Math.random() * force; gouttes.push({ x, y: 0.2, z, vx: Math.cos(a) * v * 0.5, vy: 4 + Math.random() * force, vz: Math.sin(a) * v * 0.5, s: 0.5 + Math.random() }); } son('plouf'); }
function afficherPrise(r) {
  const f = r.poisson, p = PMAP[f.id], R = DATA.RARETES[p.r];
  son('prise');
  const e = $('prise'); e.style.borderColor = R.coul;
  e.innerHTML = '<div class="r" style="color:' + R.coul + '">' + R.nom + '</div><div class="n">' + variNom(f.vari) + mutNom(f.mut) + p.nom + '</div><div class="d">' + f.kg + ' kg • <b style="color:#7dff8a">' + fmt(f.valeur) + '</b></div>' + (r.nouveau ? '<div class="new">📖 NOUVEAU dans ton carnet !</div>' : '');
  e.classList.remove('hide'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.add('hide'), 3200);
  F.catchShow = { id: f.id, t: 0, big: p.taille * (f.mut === 'geant' ? 1.5 : 1) };
  if (r.bonus) setTimeout(() => { toast(r.bonus, 7000); son('magie'); }, 1200);
  if (r.niveauUp) setTimeout(() => { toast('⭐ NIVEAU ' + r.niveauUp + ' ! De nouvelles cannes se débloquent peut-être…', 4500); son('magie'); }, 900);
}
let trackW = 500;
function stepReel(R, h) {
  R.tt += h;
  // le poisson : il choisit un endroit et y nage avec un ressort (mouvement doux)
  R.ft -= h;
  if (R.ft <= 0) {
    const saut = 0.22 + 0.4 * Math.min(1, R.diff / 3.2);
    R.target = clamp(R.fish + (Math.random() * 2 - 1) * saut, 0.03, 0.97);
    R.ft = (0.55 + Math.random() * 1.1) / Math.sqrt(R.diff);
  }
  const k = 5 + 4 * R.diff, damp = 2 * Math.sqrt(k) * 0.85;
  R.fv += ((R.target - R.fish) * k - R.fv * damp) * h;
  R.fish += R.fv * h;
  if (R.fish < 0.02) { R.fish = 0.02; R.fv = Math.abs(R.fv) * 0.3; } if (R.fish > 0.98) { R.fish = 0.98; R.fv = -Math.abs(R.fv) * 0.3; }
  // ta barre : maintenir = monter vers la droite, lâcher = redescendre
  R.vel += (holdInput ? 2.7 : -2.7) * h; R.vel *= (1 - 0.8 * h); R.vel = clamp(R.vel, -1.25, 1.25);
  R.bar += R.vel * h;
  if (R.bar < 0) { R.bar = 0; R.vel = -R.vel * 0.3; } if (R.bar > 1 - R.w) { R.bar = 1 - R.w; R.vel = -R.vel * 0.3; }
  const dedans = R.fish >= R.bar && R.fish <= R.bar + R.w;
  if (dedans) R.prog += h * 0.2 * (1 + R.resil / 60) / (0.6 + R.diff * 0.4);
  else R.prog -= h * (0.085 + R.diff * 0.033) * (1 - R.resil / 100);
}
function majPeche(dt, t) {
  if (F.st === 'charge') {
    F.power += F.pdir * dt * 0.9; if (F.power > 1) { F.power = 1; F.pdir = -1; } if (F.power < 0) { F.power = 0; F.pdir = 1; }
    $('power').firstChild.style.height = (F.power * 100) + '%';
  } else if (F.st === 'vol') {
    F.t += dt / 0.75; const k = Math.min(F.t, 1);
    F.bob = [lerp(F.from[0], F.to[0], k), lerp(F.from[1], 0, k) + Math.sin(k * Math.PI) * 3.5, lerp(F.from[2], F.to[2], k)];
    if (F.t >= 1) {
      const x = F.to[0], z = F.to[2];
      if (H(x, z) > -0.25) { annulerPeche('🪨 Il faut lancer dans l\\'eau !'); return; }
      F.st = 'attente'; son('plouf');
      const st = rodStats(); F.wait = (4 + Math.random() * 7) / st.lure; F.shakeT = 0; F.nextShake = 0.6;
      if (CMAP[ME.canne].instant) { F.wait = 0; F.nextShake = 99; }
    }
  } else if (F.st === 'attente') {
    F.wait -= dt; F.nextShake -= dt; F.shakeT = Math.max(0, F.shakeT - dt);
    F.bob = [F.to[0], waveY(F.to[0], F.to[2], t) + 0.05 - F.shakeT * 0.3, F.to[2]];
    if (F.nextShake <= 0) { spawnShake(); F.nextShake = 1.1 + Math.random() * 0.6; }
    if (F.wait <= 0) touche();
  } else if (F.st === 'touche') {
    F.t += dt; F.bob = [F.to[0], waveY(F.to[0], F.to[2], t) - 0.25 + Math.sin(F.t * 30) * 0.08, F.to[2]];
  } else if (F.st === 'combat' && F.reel) {
    const R = F.reel;
    F.bob = [F.to[0] + Math.sin(t * 7) * 0.2, waveY(F.to[0], F.to[2], t) - 0.15 + Math.sin(t * 23) * 0.05, F.to[2] + Math.cos(t * 5) * 0.2];
    // physique en petits pas fixes = très fluide
    R.acc += dt; const h = 1 / 240;
    while (R.acc >= h) { R.acc -= h; stepReel(R, h); if (R.prog >= 1 || R.prog <= 0) break; }
    const dedans = R.fish >= R.bar && R.fish <= R.bar + R.w;
    $('pbar').style.transform = 'translateX(' + (R.bar * trackW).toFixed(1) + 'px)'; $('pbar').classList.toggle('in', dedans);
    $('ficon').style.transform = 'translateX(' + (R.fish * trackW).toFixed(1) + 'px) scaleX(' + (R.fv < 0 ? -1 : 1) + ')';
    $('prog').firstChild.style.width = clamp(R.prog * 100, 0, 100) + '%';
    if (R.prog >= 1) finCombat(true); else if (R.prog <= 0) finCombat(false);
  }
  if (F.catchShow) { F.catchShow.t += dt; if (F.catchShow.t > 2.4) F.catchShow = null; }
}

// =====================================================================
//  ENTRÉES
// =====================================================================
let drag = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  if (e.button === 2 || e.button === 1) { drag = { x: e.clientX, y: e.clientY }; return; }
  if (e.button === 0) { mouseL = true; holdInput = true; if (player.dive) { tirerHarpon(); return; } if (F.st === 'idle') commencerCharge(); }
});
window.addEventListener('mousemove', e => { if (drag) { cam.yaw -= (e.clientX - drag.x) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - drag.y) * 0.005, 0.05, 1.3); drag = { x: e.clientX, y: e.clientY }; } });
window.addEventListener('mouseup', e => { if (e.button === 0) { mouseL = false; holdInput = keys.Space || false; if (F.st === 'charge') lancer(); } else drag = null; });
cv.addEventListener('wheel', e => { cam.dist = clamp(cam.dist + e.deltaY * 0.01, 4, 22); e.preventDefault(); }, { passive: false });
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); if (F.st === 'combat' || F.st === 'touche') holdInput = true; else if (!e.repeat) sauter(); }
  if (e.code === 'KeyE' && !e.repeat) { if (panelOpen) closePanel(); else if (npcProche) npcProche.act(); }
  if (e.code === 'Digit1' && !e.repeat && !panelOpen) toggleCanne();
  if (e.code === 'KeyC' && !e.repeat) { if (curPanel === 'mescannes') closePanel(); else if (!panelOpen) panelMesCannes(); }
  if (!e.repeat && (e.code === 'Digit0' || e.code === 'KeyK')) { if (panelOpen) closePanel(); else if (e.code === 'Digit0') panelAmis(); else panelAdmin(); }
  if (!e.repeat && !panelOpen) { if (e.code === 'Digit7') poserCasier(); if (e.code === 'Digit8') togglePlaneur(); if (e.code === 'Digit9') toggleRadar(); if (e.code === 'KeyG') plonger(); }
  const dk = { Digit2: 'sac', Digit3: 'carnet', Digit4: 'mescannes', Digit5: 'carte', Digit6: 'top' }[e.code];
  if (dk && !e.repeat) { if (panelOpen) closePanel(); else ACT_SLOT[e.code.slice(5)](); }
  if (e.code === 'KeyM' && !e.repeat) { if (curPanel === 'carte') closePanel(); else if (!panelOpen) panelCarte(); }
  if (e.code === 'Escape') closePanel();
  if (e.code === 'KeyR') annulerPeche();
  if (e.code === 'KeyI' && !panelOpen) panelSac(false); else if (e.code === 'KeyI' && curPanel === 'sac') closePanel();
  if (e.code === 'KeyB' && !panelOpen) panelCarnet(); else if (e.code === 'KeyB' && curPanel === 'carnet') closePanel();
});
window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') { holdInput = mouseL; if (e.target && e.target.tagName === 'BUTTON') e.preventDefault(); } });
document.addEventListener('click', () => { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); }, true);
setTimeout(() => { const s = document.getElementById('slotSaut'); if (s) s.onclick = () => sauter(); }, 0);
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; holdInput = false; mouseL = false; });
// tactile
const joy = { id: null, x: 0, y: 0, dx: 0, dz: 0 }; let camTouch = null;
$('joy').addEventListener('touchstart', e => { const t = e.changedTouches[0]; joy.id = t.identifier; const r = $('joy').getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (camTouch === null) camTouch = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
window.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.cx, dy = t.clientY - joy.cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joy.dx = dx / 50; joy.dz = dy / 50; $('joyK').style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    else if (camTouch && t.identifier === camTouch.id) { cam.yaw -= (t.clientX - camTouch.x) * 0.008; cam.pitch = clamp(cam.pitch + (t.clientY - camTouch.y) * 0.006, 0.05, 1.3); camTouch.x = t.clientX; camTouch.y = t.clientY; }
  }
}, { passive: true });
window.addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.dx = joy.dz = 0; $('joyK').style.transform = ''; } if (camTouch && t.identifier === camTouch.id) camTouch = null; } });
$('bCast').addEventListener('touchstart', e => { e.preventDefault(); holdInput = true; if (player.dive) { tirerHarpon(); return; } if (F.st === 'idle') commencerCharge(); }, { passive: false });
$('bCast').addEventListener('touchend', e => { e.preventDefault(); holdInput = false; if (F.st === 'charge') lancer(); }, { passive: false });
$('bE').addEventListener('touchstart', e => { e.preventDefault(); if (npcProche && !panelOpen) npcProche.act(); else if (F.st !== 'idle') annulerPeche(); }, { passive: false });
$('bSaut').addEventListener('touchstart', e => { e.preventDefault(); holdGlide = true; sauter(); }, { passive: false });
$('bSaut').addEventListener('touchend', e => { e.preventDefault(); holdGlide = false; }, { passive: false });
$('prompt').onclick = () => { if (npcProche) npcProche.act(); };

// =====================================================================
//  JOUEUR
// =====================================================================
async function tirerHarpon() {
  if (!ME.objets.harpon) return toast('🔱 Il te faut un harpon (🧰 Quincaillier)');
  if (performance.now() - harponT < 1200) return; harponT = performance.now(); son('shake');
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw); let best = null, bd = 99;
  for (const e of errants) { const dx = e.x - player.x, dz = e.z - player.z, d = Math.hypot(dx, dz); if (d < 15 && (dx * fx + dz * fz) / d > 0.82 && d < bd) { bd = d; best = e; } }
  F.harpon = { t: 0, to: best ? [best.x, best.y, best.z] : [player.x + fx * 12, player.y + 1, player.z + fz * 12] };
  if (!best) return;
  errants.splice(errants.indexOf(best), 1);
  const r = await api('/api/harpon', { zone: zoneAt(player.x, player.z) }); if (r.err) return toast('❌ ' + r.err);
  setEtat(r.etat); son('prise'); const f = r.poisson, p = PMAP[f.id];
  toast('🔱 Harponné : ' + variNom(f.vari) + mutNom(f.mut) + '<b style="color:' + DATA.RARETES[p.r].coul + '">' + p.nom + '</b> • ' + f.kg + ' kg • ' + fmt(f.valeur) + (r.nouveau ? ' 📖 NOUVEAU !' : ''), 4000);
}
function sauter() {
  // 2e appui en l'air = le planeur s'ouvre tout de suite (rappuyer = le fermer)
  if (player.air && !player.swim && !volOn && !panelOpen && ME && ME.objets.planeur) { player.planeOuvert = !player.planeOuvert; if (player.planeOuvert) { player.vy = Math.max(player.vy, -1); son('shake'); } return; }
  if (panelOpen || volOn || player.air || player.swim || (myBoat && myBoat.on)) return;
  if (F.st !== 'idle') annulerPeche();
  player.vy = 7.8; player.air = true;
}
function monterBateau() { if (!myBoat) return; annulerPeche(); myBoat.on = true; myBoat.v = 0; cam.dist = Math.max(cam.dist, 12); toast('⛵ ZQSD pour conduire • E pour descendre', 2500); }
function descendreBateau() {
  if (!myBoat) return; annulerPeche(); myBoat.on = false; myBoat.v = 0;
  let best = null, bd = 1e9;
  for (let r = 2.5; r <= 9; r += 1.5) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = myBoat.x + Math.cos(a) * r, z = myBoat.z + Math.sin(a) * r; const g = groundY(x, z); if ((g > -0.25 || onDock(x, z)) && r < bd) { bd = r; best = [x, z]; } }
  if (!best) best = [myBoat.x + Math.cos(myBoat.ry) * 2.2, myBoat.z - Math.sin(myBoat.ry) * 2.2];
  player.x = best[0]; player.z = best[1]; player.y = Math.max(groundY(best[0], best[1]), -1); player.vy = 0;
}
let bumpT = 0;
function majBateau(dt, ix, iz) {
  const BD = BMAPC[myBoat.t], bi = BOAT_INFO[myBoat.t];
  const thr = -iz; const tv = thr > 0.1 ? BD.vitesse * Math.min(1, thr) : thr < -0.1 ? -BD.vitesse * 0.35 : 0;
  const acc = tv === 0 ? 5 : 7;
  myBoat.v += clamp(tv - myBoat.v, -acc * dt, acc * dt);
  if (Math.abs(myBoat.v) > 2 && F.st !== 'idle') annulerPeche();
  const turn = BD.virage * clamp(Math.abs(myBoat.v) / 6, 0.3, 1) * (myBoat.v < -0.1 ? -1 : 1);
  myBoat.ry -= ix * turn * dt;
  const sx = Math.sin(myBoat.ry), sz = Math.cos(myBoat.ry);
  const nx = myBoat.x + sx * myBoat.v * dt, nz = myBoat.z + sz * myBoat.v * dt;
  const sg = myBoat.v >= 0 ? 1 : -1, fx = nx + sx * bi.len / 2 * sg, fz = nz + sz * bi.len / 2 * sg;
  if (H(fx, fz) > -0.7 || H(nx, nz) > -0.7 || onDock(fx, fz) || (!gouffreOuvert() && (porteGouffre(fx, fz) || porteGouffre(nx, nz)))) { if (Math.abs(myBoat.v) > 4) { bumpT -= dt; if (bumpT <= 0) { toast('💥 Attention, ça touche le fond !'); son('rate'); bumpT = 2; } } myBoat.v = -myBoat.v * 0.25; }
  else { myBoat.x = nx; myBoat.z = nz; }
  if (Math.abs(myBoat.x) > 410) myBoat.x = Math.sign(myBoat.x) * 410; if (Math.abs(myBoat.z) > 410) myBoat.z = Math.sign(myBoat.z) * 410;
  player.x = myBoat.x - sx * bi.len * 0.12; player.z = myBoat.z - sz * bi.len * 0.12; player.ry = myBoat.ry;
  player.y = waveY(myBoat.x, myBoat.z, performance.now() / 1000) + bi.deck; player.moving = false; player.swim = false; player.air = false;
  if (Math.abs(myBoat.v) > 1.5 && !drag) { let d = (myBoat.ry + Math.PI) - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; cam.yaw += d * Math.min(1, dt * 1.8); }
}
function majJoueur(dt) {
  if (CIN) { player.moving = false; return; }
  let ix = 0, iz = 0;
  if (!panelOpen) {
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.dx; iz += joy.dz;
  }
  if (volOn && ME.role && !(myBoat && myBoat.on)) {
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), fx = -sy, fz = -cy, rx = cy, rz = -sy;
    const dx = rx * ix - fx * iz, dz = rz * ix - fz * iz, sp = keys.ShiftRight ? 60 : 28;
    player.x = clamp(player.x + dx * sp * dt, -415, 415); player.z = clamp(player.z + dz * sp * dt, -415, 415);
    if (keys.Space) player.y += 14 * dt; if (keys.ShiftLeft) player.y -= 14 * dt; player.y = Math.max(player.y, groundY(player.x, player.z));
    player.moving = Math.hypot(dx, dz) > 0.1; if (player.moving) player.ry = Math.atan2(dx, dz); player.air = true; player.swim = false; player.vy = 0;
  }
  else if (myBoat && myBoat.on) majBateau(dt, ix, iz);
  else {
    const l = Math.hypot(ix, iz);
    player.moving = l > 0.15;
    if (player.moving) {
      if (F.st !== 'idle' && F.st !== 'fin') annulerPeche();
      if (l > 1) { ix /= l; iz /= l; }
      const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
      const fx = -sy, fz = -cy, rx = cy, rz = -sy;
      const dx = (rx * ix - fx * iz), dz = (rz * ix - fz * iz);
      const sp = player.dive ? 4.6 : player.swim ? 3.8 : keys.ShiftLeft ? 9.5 : 6.2;
      const nx = player.x + dx * sp * dt, nz = player.z + dz * sp * dt;
      const g0 = Math.max(groundY(player.x, player.z), -0.9);
      const ok = (x, z) => {
        const g = groundY(x, z);
        if (g > -0.9 && g - Math.max(g0, player.y) > 1.15) return false;
        if (g > -0.6) for (const c of COLLIDERS) if (Math.abs(x - c.x) < 6 && Math.abs(z - c.z) < 6 && Math.hypot(x - c.x, z - c.z) < c.r + 0.35) return false;
        if (myBoat && !myBoat.on && Math.hypot(x - myBoat.x, z - myBoat.z) < 1.4) return false;
        if (!gouffreOuvert() && porteGouffre(x, z)) return false;
        return Math.abs(x) < 415 && Math.abs(z) < 415;
      };
      if (ok(nx, nz)) { player.x = nx; player.z = nz; } else if (ok(nx, player.z)) player.x = nx; else if (ok(player.x, nz)) player.z = nz;
      const tr = Math.atan2(dx, dz); let d = tr - player.ry; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; player.ry += d * Math.min(1, dt * 12);
      player.walk += dt * sp * 1.6;
    } else player.walk = lerp(player.walk, Math.round(player.walk / Math.PI) * Math.PI, dt * 8);
    // hauteur : saut, gravité, nage, plongée, planeur
    const g = groundY(player.x, player.z);
    const nage = g < -0.95 && !onDock(player.x, player.z);
    if (player.dive && !nage) player.dive = false;
    if (player.dive) {
      player.swim = true; player.air = false; player.vy = 0;
      const fond = Math.max(g + 1.3, -16);
      const cible = keys.Space ? Math.min(player.y + 4, -1.4) : keys.ShiftLeft ? fond : Math.max(fond, Math.min(player.y, -5));
      player.y = lerp(player.y, Math.min(cible, -1.4), Math.min(1, dt * 2.5));
      player.oxy -= dt / 45;
      if (player.oxy <= 0) { player.dive = false; toast('😮‍💨 Plus d\\'oxygène ! Tu remontes à la surface.'); }
    } else if (nage && player.y < 0.4) {
      if (!player.swim && F.st !== 'idle') annulerPeche();
      player.swim = true; player.air = false; player.vy = 0;
      player.y = lerp(player.y, waveY(player.x, player.z, performance.now() / 1000) - 1.25, Math.min(1, dt * 6));
    } else {
      player.swim = false;
      player.glide = player.air && (player.planeOuvert || (planeurOn && player.vy < 0 && (keys.Space || holdGlide)));
      if (player.glide) { player.vy = Math.max(player.vy - 6 * dt, -2.2); player.x += Math.sin(player.ry) * 13 * dt; player.z += Math.cos(player.ry) * 13 * dt; player.y += player.vy * dt; if (player.y <= g) { player.y = g; player.vy = 0; player.air = false; } }
      else { player.vy -= 24 * dt; player.y += player.vy * dt; }
      if (player.y <= g) { player.y = g; player.vy = 0; player.air = false; }
      else if (player.y - g > 0.35) player.air = true;
      if (player.glide && player.y > g + 0.05) player.air = true;
      else if (player.vy <= 0) { player.y = lerp(player.y, g, Math.min(1, dt * 18)); if (player.y - g < 0.05) { player.air = false; player.vy = 0; } }
    }
    if (!player.air || player.swim) { player.planeOuvert = false; if (player.swim) player.glide = false; }
  }
  // bras/canne
  let a = -0.45, rt = 0.55;
  if (F.st === 'charge') { a = -2.7; rt = -0.5 - F.power * 0.4; }
  else if (F.st === 'vol' || F.st === 'attente') { a = -1.0; rt = 0.95; }
  else if (F.st === 'touche' || F.st === 'combat') { a = -1.0; rt = 0.55 + Math.sin(performance.now() / 60) * 0.06 + (holdInput ? -0.25 : 0); }
  player.armA = lerp(player.armA, a, Math.min(1, dt * (F.st === 'vol' ? 20 : 9))); player.rodT = lerp(player.rodT, rt, Math.min(1, dt * (F.st === 'vol' ? 20 : 9)));
  // interactions proches
  npcProche = null; let best = 3.4;
  if (myBoat && myBoat.on) npcProche = { nom: '⛵ Descendre du bateau', act: descendreBateau };
  else {
    if (myBoat && Math.hypot(player.x - myBoat.x, player.z - myBoat.z) < 5.5) { npcProche = { nom: '⛵ Monter dans le bateau', act: monterBateau }; best = 0; }
    for (const n of NPCS) { const d = Math.hypot(player.x - n.ix, player.z - n.iz); if (d < best) { best = d; npcProche = n; } }
    for (const st of STANDS) { if (st.cache && ME.cannes.includes(st.id)) continue; const d = Math.hypot(player.x - st.x, player.z - st.z); if (d < 2.2 && d < best + 1) { best = d; npcProche = st.cache ? { nom: '✨ Ramasser ???', act: ramasser } : { nom: '🎣 ' + CMAP[st.id].nom, act: () => panelCanneStand(st.id) }; } }
    for (const c of ME.casiers) { const d = Math.hypot(player.x - c.x, player.z - c.z); if (d < 5.5 && d < best + 2) { best = d; npcProche = Date.now() >= c.fin ? { nom: '🦀 Relever le casier', act: () => releverCasier(c.id) } : { nom: '🦀 Casier pas prêt (' + Math.ceil(Math.max(0, c.fin - Date.now()) / 1000) + ' s)', act: () => toast('🦀 Patience…') }; } }
    for (const id in FLAMMES_POS) { const f = FLAMMES_POS[id]; if (!ME.quetes.flammes.includes(id) && Math.hypot(player.x - f[0], player.z - f[2]) < 2.6) npcProche = { nom: '🔥 Allumer la Flamme Ancienne', act: () => allumer(id) }; }
  }
  const pr = $('prompt');
  if (npcProche && !panelOpen) { pr.classList.remove('hide'); pr.textContent = (isTouch ? 'Touche E' : 'Appuie sur E') + ' : ' + npcProche.nom; } else pr.classList.add('hide');
  $('zone').textContent = 'Zone : ' + NOM_ZONE[F.st !== 'idle' && F.to ? zoneAt(F.to[0], F.to[2]) : zoneAt(player.x + Math.sin(player.ry) * 10, player.z + Math.cos(player.ry) * 10)];
}

// =====================================================================
//  DESSIN
// =====================================================================
function drawChar(c, t) {
  // nage : le corps se couche (à la surface un peu, sous l'eau complètement à plat)
  const tilt = c.dive ? 1.45 : c.swim ? 1.05 : 0;
  const yb = c.seated ? -0.5 : 0;
  const bob = c.swim ? Math.sin(t * 2.2 + (c.ph || 0)) * 0.05 : c.moving ? Math.abs(Math.sin(c.walk)) * 0.05 : Math.sin(t * 2 + (c.ph || 0)) * 0.012;
  const M = c.swim ? M4.chain(M4.T(c.x, c.y + yb + bob, c.z), M4.Ry(c.ry), M4.T(0, 1.3, 0), M4.Rx(tilt), M4.T(0, -1.3, 0)) : M4.mul(M4.T(c.x, c.y + yb, c.z), M4.Ry(c.ry));
  const MBb = c.swim ? M : M4.chain(M4.T(c.x, c.y + bob + yb, c.z), M4.Ry(c.ry));
  if (c.swim) {
    // battements de jambes (crawl / palmes)
    const ph = t * (c.moving ? 9 : 4.5) + (c.ph || 0), k = c.moving ? 0.45 : 0.22;
    const ML = M4.chain(M, M4.T(-0.15, 0.9, 0), M4.Rx(Math.sin(ph) * k)), MR = M4.chain(M, M4.T(0.15, 0.9, 0), M4.Rx(-Math.sin(ph) * k));
    draw(CH.leg, ML); draw(CH.leg, MR);
    if (c.dive) { draw(CH.palme, ML); draw(CH.palme, MR); }
  } else {
    const sw = c.moving ? Math.sin(c.walk) * 0.7 : 0;
    const legA = c.seated ? -1.45 : c.air ? 0.5 : 0;
    draw(CH.leg, M4.chain(M, M4.T(-0.15, 0.9, 0), M4.Rx(sw + legA)));
    draw(CH.leg, M4.chain(M, M4.T(0.15, 0.9, 0), M4.Rx(-sw + (c.air ? -0.5 : legA))));
  }
  draw(CH.body, MBb, { tint: c.shirt });
  if (c.role === 'createur') { draw(CH.ane, MBb); draw(CH.couronne, M4.mul(MBb, M4.T(0, 0.08, 0)), { unlit: 1 }); if (c.dive) draw(CH.masque, M4.mul(MBb, M4.T(0, -0.06, 0.22))); }
  else { draw(CH.head, MBb); if (c.dive) draw(CH.masque, MBb); else draw(CH.hat, MBb, { tint: c.hat }); }
  if (c.dive) draw(CH.bouteille, MBb);
  if (c.swim) {
    // bras : crawl qui alterne (sous l'eau, la main droite tient le harpon devant)
    const ph = t * (c.moving ? 3.2 : 1.8) + (c.ph || 0);
    const aL = -1.65 + Math.sin(ph) * 1.35, aR = -1.65 + Math.sin(ph + Math.PI) * 1.35;
    draw(CH.arm, M4.chain(MBb, M4.T(-0.47, 1.65, 0), M4.Rx(aL), M4.Rz(-0.15)), { tint: c.shirt });
    const MA = M4.chain(MBb, M4.T(0.47, 1.65, 0), M4.Rx(c.dive && c.harpon ? -2.95 : aR), M4.Rz(c.dive && c.harpon ? -0.1 : 0.15));
    draw(CH.arm, MA, { tint: c.shirt });
    if (c.dive && c.harpon) { draw(CH.harpon, MA); return M4.pt(MA, 0, -2.25, 0.02); }
    return null;
  }
  const sw = c.moving ? Math.sin(c.walk) * 0.7 : 0;
  const up = c.glide ? -3.0 : c.air ? -2.4 : null;
  draw(CH.arm, M4.chain(MBb, M4.T(-0.47, 1.65, 0), M4.Rx(up !== null ? up : -sw * 0.8)), { tint: c.shirt });
  const aa = c.rod ? c.armA : up !== null ? up : sw * 0.8;
  const MA = M4.chain(MBb, M4.T(0.47, 1.65, 0), M4.Rx(aa));
  draw(CH.arm, MA, { tint: c.shirt });
  if (c.rod) {
    const MR = M4.chain(MA, M4.T(0, -0.68, 0.05), M4.Rx(c.rodT - aa));
    draw(rodMesh(c.rodId || 'bambou'), MR);
    return M4.pt(MR, 0, 2.5, 0);
  }
  return null;
}
const lignes = dynMesh(), pluie = dynMesh(), radarMesh = dynMesh();
const pluieGouttes = []; for (let i = 0; i < 500; i++) pluieGouttes.push([Math.random() * 60 - 30, Math.random() * 30, Math.random() * 60 - 30]);
let envCache = {};
function environnement(h, t) {
  // soleil
  const ang = (h - 6) / 12 * Math.PI; const sy = Math.sin(ang), sxz = Math.cos(ang);
  const sunDir = [sxz * 0.75, sy, 0.45]; const sl = Math.hypot(...sunDir); sunDir[0] /= sl; sunDir[1] /= sl; sunDir[2] /= sl;
  const jour = clamp(sy * 3 + 0.3, 0, 1);
  const couchant = clamp(1 - Math.abs(sy) * 4, 0, 1) * (sy > -0.2 ? 1 : 0);
  let ciel = mixc(hex('#0a1430'), hex('#7cc8f2'), jour); ciel = mixc(ciel, hex('#ff9a5a'), couchant * 0.45);
  let sunCol = mixc([0.18, 0.22, 0.38], [1.0, 0.96, 0.86], jour); sunCol = mixc(sunCol, [1, 0.6, 0.35], couchant * 0.5);
  let amb = mixc([0.16, 0.2, 0.36], [0.5, 0.53, 0.58], jour);
  let fogN = 90, fogF = 260;
  const lightDir = jour > 0.15 ? sunDir : [-sunDir[0], Math.max(0.3, -sunDir[1]), -sunDir[2]];
  if (meteo === 'nuageux') { ciel = mixc(ciel, [0.55, 0.6, 0.66].map(v => v * (0.3 + jour * 0.7)), 0.55); sunCol = sunCol.map(v => v * 0.6); amb = amb.map(v => v * 1.05); }
  if (meteo === 'pluie') { ciel = mixc(ciel, [0.36, 0.4, 0.46].map(v => v * (0.3 + jour * 0.7)), 0.75); sunCol = sunCol.map(v => v * 0.4); fogN = 40; fogF = 160; }
  if (meteo === 'brouillard') { ciel = mixc(ciel, [0.72, 0.76, 0.8].map(v => v * (0.25 + jour * 0.75)), 0.8); sunCol = sunCol.map(v => v * 0.55); fogN = 6; fogF = 55; }
  if (ECLIPSE) { ciel = [0.16, 0.08, 0.14]; sunCol = [0.5, 0.25, 0.3]; amb = [0.22, 0.16, 0.26]; fogN = 40; fogF = 180; }
  // transitions douces
  const E = envCache; const k = 0.03;
  E.ciel = E.ciel ? mixc(E.ciel, ciel, k) : ciel; E.sunCol = E.sunCol ? mixc(E.sunCol, sunCol, k) : sunCol; E.amb = E.amb ? mixc(E.amb, amb, k) : amb;
  E.fogN = E.fogN ? lerp(E.fogN, fogN, k) : fogN; E.fogF = E.fogF ? lerp(E.fogF, fogF, k) : fogF;
  E.sunDir = sunDir; E.light = lightDir; E.jour = jour;
  let zen = mixc(hex('#050a1c'), hex('#2a72cc'), jour); zen = mixc(zen, hex('#4a5a9a'), couchant * 0.4);
  if (meteo !== 'soleil') zen = mixc(zen, E.ciel.map(v => v * 0.85), meteo === 'nuageux' ? 0.5 : 0.85);
  E.zen = E.zen ? mixc(E.zen, zen, k) : zen;
  const hv = (meteo === 'brouillard' || meteo === 'pluie') ? 0.15 : meteo === 'nuageux' ? 0.5 : 1;
  E.halo = mixc([1, 0.9, 0.7], [1, 0.55, 0.3], couchant).map(v => v * clamp(sy * 4 + 0.6, 0, 1) * hv);
  if (ECLIPSE) { E.zen = mixc(E.zen, [0.04, 0.02, 0.06], 0.08); E.halo = [1.6, 0.35, 0.25]; }
  return E;
}
let lastT = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(); let dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
  if (ME) { majJoueur(dt); majPeche(dt, t); }
  // taille
  const dpr = Math.min(window.devicePixelRatio || 1, 2); const w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  SW = innerWidth; SH = innerHeight;
  gl.viewport(0, 0, w, h);
  // caméra
  const tx = player.x, ty = player.y + 1.6, tz = player.z;
  let cx = tx + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, cy = ty + Math.sin(cam.pitch) * cam.dist, cz = tz + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
  cy = Math.max(cy, groundY(cx, cz) + 0.6, player.dive ? -30 : 0.6);
  let ctx = tx, cty = ty, ctz = tz;
  if (CIN) {
    CIN.t += dt; const C = CIN, T = C.t, kr = C.ty.startsWith('kraken');
    if (T > 1.2 && $('cinTitre').classList.contains('hide')) { $('cinTitre').textContent = CIN_TITRE[C.ty]; $('cinTitre').classList.remove('hide'); son('magie'); }
    if (!kr) {
      const u = clamp((T - 1.3) / 2.3, 0, 1);
      C.px = C.x + C.fx * lerp(18, -15, u); C.pz = C.z + C.fz * lerp(18, -15, u); C.py = -7 + (C.y + 17) * 4 * u * (1 - u);
      if (u > 0.02 && !C.splash1) { C.splash1 = true; eclabousser(C.x + C.fx * 17, C.z + C.fz * 17, 50, 9); }
      if (u > 0.97 && !C.splash2) { C.splash2 = true; eclabousser(C.x - C.fx * 14, C.z - C.fz * 14, 70, 11); }
      const shake = T > 1.3 && T < 3.8 ? Math.sin(T * 47) * 0.12 : 0;
      if (T < 1.3) { cx = C.x + C.sx * 4.5 - C.fx * 2.5; cy = C.y + 2.4; cz = C.z + C.sz * 4.5 - C.fz * 2.5; ctx = C.x + C.fx * 12; cty = C.y; ctz = C.z + C.fz * 12; }
      else if (T < 3.8) { cx = C.x + C.sx * 7 - C.fx * 4; cy = C.y + 0.9 + shake; cz = C.z + C.sz * 7 - C.fz * 4; ctx = C.px; cty = C.py; ctz = C.pz; }
      else { const k = clamp((T - 3.8) / 1.2, 0, 1); cx = C.x + C.sx * lerp(7, 16, k) + C.fx * 2; cy = C.y + lerp(1, 7, k); cz = C.z + C.sz * lerp(7, 16, k) + C.fz * 2; ctx = C.x; cty = C.y + 1; ctz = C.z; }
    } else {
      const a = T * 0.45 + Math.atan2(C.sz, C.sx); cx = C.x + Math.cos(a) * 15; cz = C.z + Math.sin(a) * 15; cy = C.y + 4 + Math.sin(T) * 1.5; ctx = C.x; cty = C.y + 3.5; ctz = C.z;
      if (T > 1.0 && Math.random() < dt * 2.2) { $('cinFx').className = ''; void $('cinFx').offsetWidth; $('cinFx').className = 'flash'; son('shake'); C.eclairs = 0.3; }
      if (T < 1) { if (!C.splash1 && T > 0.4) { C.splash1 = true; for (let k = 0; k < 6; k++) { const a2 = k / 6 * 6.28; eclabousser(C.x + Math.cos(a2) * 8, C.z + Math.sin(a2) * 8, 15, 8); } } }
    }
    if (T >= C.dur) finCinematique();
  }
  const P = M4.persp(1.0, w / h, 0.1, 700); const V = M4.look([cx, cy, cz], [ctx, cty, ctz], [0, 1, 0]); VP = M4.mul(P, V);
  const hr = heureNow(); const E = environnement(hr, t);
  gl.clearColor(E.ciel[0], E.ciel[1], E.ciel[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(U.vp, false, VP); gl.uniform1f(U.t, t);
  gl.uniform3fv(U.sunDir, E.light); gl.uniform3fv(U.sunCol, E.sunCol); gl.uniform3fv(U.amb, E.amb); gl.uniform3fv(U.fogCol, E.ciel); gl.uniform3fv(U.cam, [cx, cy, cz]);
  if (player.dive) { gl.uniform1f(U.fogN, 2); gl.uniform1f(U.fogF, 32); gl.uniform3fv(U.fogCol, [0.05, 0.3, 0.45]); gl.clearColor(0.05, 0.3, 0.45, 1); } else { gl.uniform1f(U.fogN, E.fogN); gl.uniform1f(U.fogF, E.fogF); }
  gl.uniform3fv(U.zen, E.zen); gl.uniform3fv(U.halo, E.halo); gl.uniform3fv(U.sunPos, E.sunDir);
  // ciel
  gl.depthMask(false);
  draw(W.ciel, M4.chain(M4.T(cx, cy, cz), M4.S(450)), { sky: 1, nofog: 1 });
  if (E.jour < 0.6 && meteo !== 'pluie' && meteo !== 'brouillard') { const a = 1 - E.jour / 0.6; draw(W.etoiles, M4.chain(M4.T(cx, 0, cz), M4.Ry(t * 0.01)), { unlit: 1, nofog: 1, ps: 2 * dpr, tint: [a, a, a] }); }
  const sd = E.sunDir;
  if (sd[1] > -0.15 && meteo !== 'brouillard' && false) draw(W.soleil, M4.chain(M4.T(cx + sd[0] * 500, cy + sd[1] * 500, cz + sd[2] * 500), M4.S(28)), { unlit: 1, nofog: 1, tint: meteo === 'pluie' ? [0.6, 0.6, 0.6] : ONE });
  if (sd[1] < 0.15 && meteo !== 'brouillard') draw(W.lune, M4.chain(M4.T(cx - sd[0] * 500, cy - sd[1] * 500, cz - sd[2] * 500), M4.S(18)), { unlit: 1, nofog: 1 });
  gl.depthMask(true);
  // monde
  draw(W.fond, M4.T(player.x, 0, player.z));
  draw(W.terre, IDM, { det: 1 });
  const nuit = 1 - E.jour; draw(W.glow, IDM, { unlit: 1, tint: mixc([0.85, 0.85, 0.8], [1.25, 1.15, 0.8], nuit) });
  const cc = mixc([0.3, 0.3, 0.32], [1.05, 1.05, 1.08], E.jour); draw(W.nuages, M4.T((t * 0.6) % 60 - 30, 0, 0), { tint: meteo === 'pluie' ? cc.map(v => v * 0.6) : cc, unlit: 1 });
  // PNJ
  for (const n of NPCS) { if (Math.abs(n.x - player.x) > 110 || Math.abs(n.z - player.z) > 110) continue; const g = n.g === undefined ? (n.g = H(n.x, n.z)) : n.g; drawChar({ x: n.x, y: g, z: n.z, ry: n.ry, moving: false, walk: 0, shirt: n.shirt, hat: n.hat, ph: n.x }, t); placeLabel('npc_' + n.id, n.nom, n.x, g + 3.0, n.z, 'npc', 30); }
  // noms des îles au loin
  for (const I of ILES) { if (I.cache) continue; const d = Math.hypot(I.x - player.x, I.z - player.z); if (d > 55) placeLabel('ile_' + I.id, I.nom + ' • ' + Math.round(d) + ' m', I.x, 24, I.z, 'ile', 480); }
  if (Math.hypot(player.x, player.z) > 80) placeLabel('ile_depart', '🏝️ Île de Départ • ' + Math.round(Math.hypot(player.x, player.z)) + ' m', 0, 22, 0, 'ile', 480);
  const L = [], LC = [];
  // présentoirs de cannes
  let standProche = null;
  for (const st of STANDS) {
    if (Math.abs(st.x - player.x) > 70 || Math.abs(st.z - player.z) > 70) continue;
    const y = st.g === undefined ? (st.g = H(st.x, st.z)) : st.g; const c = CMAP[st.id]; const a = ME && ME.cannes.includes(st.id);
    if (st.cache) { if (a) continue; draw(rodMesh(st.id), M4.chain(M4.T(st.x, y + 0.12, st.z), M4.Ry(st.ry), M4.Rz(Math.PI / 2 - 0.08))); continue; }
    draw(rodMesh(st.id), M4.chain(M4.T(st.x, y + 0.86, st.z), M4.Ry(st.ry + t * 0.6), M4.Rz(0.12)));
    const dst = Math.hypot(st.x - player.x, st.z - player.z);
    if (dst < (standProche ? standProche.d : 99) && dst < 9) standProche = { st, d: dst };
  }
  if (standProche) { const st = standProche.st, c = CMAP[st.id], a = ME && ME.cannes.includes(st.id); placeLabel('st_lbl', c.nom + (a ? ' ✔' : ' • ' + fmt(c.prix)), st.x, st.g + 3.6, st.z, 'npc', 22); }
  // braseros
  for (const id in FLAMMES_POS) {
    const f = FLAMMES_POS[id]; if (Math.abs(f[0] - player.x) > 90 || Math.abs(f[2] - player.z) > 90) continue;
    if (ME && ME.quetes.flammes.includes(id)) { const fl = 1 + Math.sin(t * 9 + f[0]) * 0.12; draw(W.flamme, M4.chain(M4.T(f[0], f[1], f[2]), M4.Ry(t * 2), M4.S(fl, fl * (1.1 + Math.sin(t * 13) * 0.1), fl)), { unlit: 1 }); }
    else if (Math.hypot(f[0] - player.x, f[2] - player.z) < 14) placeLabel('fl_' + id, '🔥 Flamme Ancienne éteinte', f[0], f[1] + 1.5, f[2], 'npc', 14);
  }
  // Mégalodon : son aileron tourne
  if (MEGA) {
    const v = MEGA.variante || 'normal', a = t * 0.35, fx = MEGA.x + Math.cos(a) * 18, fz = MEGA.z + Math.sin(a) * 18, sc = v === 'ancien' ? 1.4 : 1.1;
    const mf = M4.chain(M4.T(fx, waveY(fx, fz, t) - 0.3, fz), M4.Ry(Math.atan2(-Math.sin(a), Math.cos(a))), M4.S(sc));
    if (v === 'fantome') { gl.enable(gl.BLEND); draw(W.aileron, mf, { unlit: 1, tint: [2.2, 2.6, 2.8], alpha: 0.45 + Math.sin(t * 3) * 0.15 }); gl.disable(gl.BLEND); }
    else draw(W.aileron, mf, { tint: v === 'ancien' ? [0.55, 0.7, 1.4] : ONE });
    placeLabel('mega', { normal: '🦈 MÉGALODON', ancien: '🦈 MÉGALODON ANCIEN', fantome: '👻 MÉGALODON FANTÔME' }[v], fx, 5, fz, 'ile', 260);
  }
  // Gouffre du Kraken
  if (Math.hypot(GOUFFRE.x - player.x, GOUFFRE.z - player.z) < 160) {
    if (!gouffreOuvert()) { draw(W.porte, IDM, { unlit: 1, tint: [0.8 + Math.sin(t * 3) * 0.2, 0.8, 1] }); placeLabel('porte', '🔒 Gouffre scellé', GOUFFRE.x + Math.cos(GOUFFRE.gap) * (GOUFFRE.r + 3.5), 12, GOUFFRE.z + Math.sin(GOUFFRE.gap) * (GOUFFRE.r + 3.5), 'npc', 120); }
    const kAnc = KRAKEN && KRAKEN.variante === 'ancien';
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + t * 0.1, r = 9; const sink = KRAKEN ? 0 : -16; draw(W.tentacule, M4.chain(M4.T(GOUFFRE.x + Math.cos(a) * r, -6 + sink + Math.sin(t * 0.8 + k) * 1.2, GOUFFRE.z + Math.sin(a) * r), M4.Ry(-a), M4.Rz(Math.sin(t * 0.9 + k) * 0.25)), { tint: kAnc ? [0.6, 1.5, 0.6] : ONE }); }
    if (KRAKEN) placeLabel('kraken', kAnc ? '🐙🔥 KRAKEN ANCIEN' : '🐙 KRAKEN', GOUFFRE.x, 16, GOUFFRE.z, 'ile', 300);
  }
  // casiers
  if (ME) for (const c of ME.casiers) { if (Math.abs(c.x - player.x) > 120 || Math.abs(c.z - player.z) > 120) continue; draw(W.casier, M4.chain(M4.T(c.x, waveY(c.x, c.z, t) - 0.05, c.z), M4.Rz(Math.sin(t * 2 + c.x) * 0.1))); const rs = Math.ceil(Math.max(0, c.fin - Date.now()) / 1000); placeLabel('cas_' + c.id, rs > 0 ? '🦀 ' + Math.floor(rs / 60) + ':' + String(rs % 60).padStart(2, '0') : '🦀 Prêt !', c.x, 1.6, c.z, 'npc', 60); }
  // planeur
  if (ME && player.glide) draw(W.aile, M4.chain(M4.T(player.x, player.y + 2.75, player.z), M4.Ry(player.ry), M4.Rx(-0.45), M4.Rz(Math.sin(t * 2) * 0.05), M4.S(1, 2.2, 1)));
  // poissons errants sous l'eau (plongée)
  if (player.dive) {
    while (errants.length < 6) { const a = Math.random() * 6.28, d = 8 + Math.random() * 10, x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d, g = H(x, z); if (g > -3) { errants.push(null); errants.pop(); break; } const l = DATA.POISSONS.filter(p => p.zone === 'errant' || p.zone === zoneAt(x, z)); errants.push({ id: l[Math.floor(Math.random() * l.length)].id, x, z, y: lerp(g + 1, -1.5, Math.random()), a: Math.random() * 6.28, v: 1 + Math.random() * 1.5 }); }
    for (const e of errants) { e.a += (Math.random() - 0.5) * dt; e.x += Math.cos(e.a) * e.v * dt; e.z += Math.sin(e.a) * e.v * dt; if (H(e.x, e.z) > e.y - 0.5) e.a += Math.PI; draw(fishMesh(e.id), M4.chain(M4.T(e.x, e.y, e.z), M4.Ry(Math.atan2(Math.cos(e.a), Math.sin(e.a))), M4.S(Math.min(1.6, 0.6 + PMAP[e.id].taille * 0.35)))); }
    errants = errants.filter(e => Math.hypot(e.x - player.x, e.z - player.z) < 30);
  }
  if (F.harpon) { F.harpon.t += dt; const k = Math.min(1, F.harpon.t * 4); const a = player.harpTip || [player.x, player.y + 1.4, player.z], b2 = F.harpon.to; L.push(...a, lerp(a[0], b2[0], k), lerp(a[1], b2[1], k), lerp(a[2], b2[2], k)); LC.push(0.9, 0.9, 0.95, 0.9, 0.9, 0.95); if (F.harpon.t > 0.6) F.harpon = null; }
  // radar : dessine la zone de pêche sur l'eau + les poissons les plus rares de chaque zone
  const RP = [], RC = [];
  if (radarOn && ME) {
    const jourR = estJour(hr);
    // [zone, x label, z label, centre x, centre z, rayon du cercle (0 = pas de cercle)]
    const Z = [['etang', POND[0], POND[1], POND[0], POND[1], 9.5], ['cote', 0, 40, 0, 0, 52], ['large', 75, 0, 0, 0, 0]]
      .concat(ILES.filter(I => !I.cache && !I.nodock).map(I => [I.id, I.x - I.dx * (I.R + 12), I.z - I.dz * (I.R + 12), I.x, I.z, I.R + 45]))
      .concat([['gouffre', GOUFFRE.x, GOUFFRE.z, GOUFFRE.x, GOUFFRE.z, GOUFFRE.r]]);
    if (MEGA) Z.push(['mega', MEGA.x, MEGA.z, MEGA.x, MEGA.z, 45]);
    for (const [z, lx, lz, cx, cz, rr] of Z) {
      const dL = Math.hypot(lx - player.x, lz - player.z), dC = Math.max(0, Math.hypot(cx - player.x, cz - player.z) - rr);
      if (Math.min(dL, dC) > 170) continue;
      const dispo = DATA.POISSONS.filter(p => p.zone === z && (p.moment === 'tous' || (p.moment === 'jour') === jourR) && (!p.meteo || p.meteo === meteo) && (!p.evenement || (p.evenement === 'mega' ? MEGA : KRAKEN)));
      if (!dispo.length) continue;
      dispo.sort((a, b) => b.r - a.r);
      const top = dispo.slice(0, 3), best = top[0].r, col = hex(DATA.RARETES[best].coul);
      const ici = zoneAt(player.x, player.z) === z;
      placeLabel('rad_' + z, '📡 ' + NOM_ZONE[z] + (ici ? '  ← TU ES ICI' : '') + '\\n' + top.map(p => emojiPoisson(p.id) + ' ' + p.nom + ' (' + DATA.RARETES[p.r].nom + ')').join('\\n') + '\\n' + dispo.length + ' poissons dans cette zone', lx, 4, lz, 'radar', 170);
      if (rr > 0) { // anneau lumineux sur l'eau = limite de la zone
        const n = Math.max(24, Math.min(96, Math.round(rr * 1.6))), w = rr > 30 ? 1.6 : 0.7, yy = 0.38, pul = 0.75 + Math.sin(t * 3) * 0.25, c2 = col.map(v => v * pul);
        for (let i = 0; i < n; i++) {
          const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p00 = [cx + c0 * (rr - w), yy, cz + s0 * (rr - w)], p01 = [cx + c0 * rr, yy, cz + s0 * rr], p10 = [cx + c1 * (rr - w), yy, cz + s1 * (rr - w)], p11 = [cx + c1 * rr, yy, cz + s1 * rr];
          RP.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10); for (let k = 0; k < 6; k++) RC.push(...c2);
        }
      }
    }
  }
  // ombres sous les personnages
  gl.enable(gl.BLEND); gl.depthMask(false);
  const ombre = (x, y, z, r) => draw(W.ombre, M4.chain(M4.T(x, y + 0.04, z), M4.S(r, 1, r)), { unlit: 1, alpha: 0.32 });
  if (ME && !player.swim && !(myBoat && myBoat.on)) ombre(player.x, groundY(player.x, player.z), player.z, player.air ? 0.4 : 0.55);
  for (const n of NPCS) if (Math.abs(n.x - player.x) < 60 && Math.abs(n.z - player.z) < 60) ombre(n.x, n.g === undefined ? H(n.x, n.z) : n.g, n.z, 0.55);
  for (const nom in autres) { const o = autres[nom]; if (o.a !== 's' && o.a !== 'd' && o.a !== 'dh' && !(o.bt && o.bt.on)) ombre(o.x, groundY(o.x, o.z), o.z, 0.55); }
  gl.depthMask(true); gl.disable(gl.BLEND);
  // bateaux
  const drawBoat = (bt) => { const bi = BOAT_INFO[bt.t]; if (!bi || !BOATS[bt.t]) return; draw(BOATS[bt.t], M4.chain(M4.T(bt.x, waveY(bt.x, bt.z, t) - 0.1, bt.z), M4.Ry(bt.ry), M4.Rz(Math.sin(t * 1.3 + bt.x) * 0.035), M4.Rx(Math.sin(t * 1.1) * 0.025 - (bt.v || 0) * 0.004))); };
  if (myBoat) drawBoat(myBoat);
  // autres joueurs
  const lc = [0.95, 0.95, 0.95];
  const ligne = (tip, b) => { if (!tip || !b) return; const mx = (tip[0] + b[0]) / 2, mz = (tip[2] + b[2]) / 2, my = Math.min(tip[1], b[1]) + (Math.max(tip[1], b[1]) - Math.min(tip[1], b[1])) * 0.3; const pts = [tip, [mx, my, mz], b]; for (let i = 0; i < 2; i++) { L.push(...pts[i], ...pts[i + 1]); LC.push(...lc, ...lc); } };
  for (const nom in autres) {
    const o = autres[nom];
    o.x = lerp(o.x, o.tx, Math.min(1, dt * 10)); o.z = lerp(o.z, o.tz, Math.min(1, dt * 10)); o.y = lerp(o.y, o.ty, Math.min(1, dt * 10));
    let d = o.try - o.ry; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; o.ry += d * Math.min(1, dt * 10);
    o.moving = (Math.hypot(o.tx - o.x, o.tz - o.z) > 0.05 || o.a === 'm' || o.a === 's') && !(o.bt && o.bt.on); if (o.moving) o.walk = (o.walk || 0) + dt * 10;
    const peche = o.a === 'p' || o.a === 'c';
    o.armA = lerp(o.armA || -0.45, peche ? -1.0 : o.a === 'ch' ? -2.7 : -0.45, dt * 9); o.rodT = lerp(o.rodT || 0.55, peche ? 0.9 : o.a === 'ch' ? -0.6 : 0.55, dt * 9);
    if (o.bt) { o.bx = lerp(o.bx === undefined ? o.bt.x : o.bx, o.bt.x, Math.min(1, dt * 10)); o.bz = lerp(o.bz === undefined ? o.bt.z : o.bz, o.bt.z, Math.min(1, dt * 10)); drawBoat({ t: o.bt.t, x: o.bx, z: o.bz, ry: o.bt.ry }); }
    const swim = o.a === 's' || o.a === 'd' || o.a === 'dh', dive = o.a === 'd' || o.a === 'dh';
    const tip = drawChar({ x: o.x, y: o.y, z: o.z, ry: o.ry, moving: o.moving, walk: o.walk, shirt: o.shirt, hat: o.hat, rod: o.rod !== false && !swim && o.a !== 'g', seated: !!(o.bt && o.bt.on), swim, dive, harpon: o.a === 'dh', glide: o.a === 'g', air: o.a === 'g', armA: o.armA, rodT: o.rodT, rodId: o.canne, role: o.role }, t);
    if (peche && o.b) { const b = [o.b[0], waveY(o.b[0], o.b[2], t), o.b[2]]; draw(CH.bob, M4.T(b[0], b[1], b[2])); ligne(tip, b); }
    if (o.a === 'g') draw(W.aile, M4.chain(M4.T(o.x, o.y + 2.75, o.z), M4.Ry(o.ry), M4.Rx(-0.45), M4.S(1, 2.2, 1)));
    placeLabel('p_' + nom, (o.role === 'createur' ? '👑 ' : o.role === 'admin' ? '🛡️ ' : '') + nom, o.x, o.y + (o.role === 'createur' ? 3.25 : 2.9), o.z, 'pseudo' + (o.role ? ' ' + o.role : ''), 60);
  }
  // moi
  if (ME) {
    const tip = drawChar({ x: player.x, y: player.y, z: player.z, ry: player.ry, moving: player.moving, walk: player.walk, shirt: MY.shirt, hat: MY.hat, rod: player.rodOut && !player.swim && !player.glide, seated: !!(myBoat && myBoat.on), swim: player.swim, dive: player.dive, harpon: !!(ME.objets && ME.objets.harpon), glide: player.glide, air: player.air, armA: player.armA, rodT: player.rodT, rodId: ME.canne, role: ME.role }, t);
    player.harpTip = player.dive ? tip : null;
    F.tip = tip;
    placeLabel('moi', (ME.role === 'createur' ? '👑 ' : ME.role === 'admin' ? '🛡️ ' : '') + ME.nom, player.x, player.y + (ME.role === 'createur' ? 3.25 : 2.9), player.z, 'pseudo moi' + (ME.role ? ' ' + ME.role : ''), 60);
    if (F.st === 'vol' || F.st === 'attente' || F.st === 'touche' || F.st === 'combat') {
      draw(CH.bob, M4.T(F.bob[0], F.bob[1], F.bob[2]));
      if (F.st === 'vol') { L.push(...tip, ...F.bob); LC.push(...lc, ...lc); } else ligne(tip, F.bob);
    }
    if (F.catchShow) {
      const cs = F.catchShow, s = Math.min(1, cs.t * 4) * Math.min(1.3, 0.5 + cs.big * 0.35);
      draw(fishMesh(cs.id), M4.chain(M4.T(player.x, player.y + 3.0 + Math.sin(cs.t * 3) * 0.1, player.z), M4.Ry(cs.t * 1.5), M4.Rz(Math.sin(cs.t * 8) * 0.15), M4.S(s)));
    }
  }
  if (CIN) {
    const C = CIN;
    if (!C.ty.startsWith('kraken')) {
      const mesh = C.ty === 'ancien' ? W.requinA : C.ty === 'fantome' ? W.requinF : W.requinN, sc = C.ty === 'ancien' ? 1.35 : 1.1;
      let px = C.px, py = C.py, pz = C.pz, yaw = Math.atan2(-C.fx, -C.fz), pitch = 0;
      if (C.t < 1.3) { // avant le saut : il nage sous l'eau vers le joueur
        const k = C.t / 1.3; px = C.x + C.fx * lerp(30, 18, k) + C.sx * Math.sin(C.t * 3) * 2; pz = C.z + C.fz * lerp(30, 18, k) + C.sz * Math.sin(C.t * 3) * 2; py = -4.5;
      } else { const u = clamp((C.t - 1.3) / 2.3, 0, 1), vy = (C.y + 17) * 4 * (1 - 2 * u), vh = 33; pitch = Math.atan2(vy / 2.3, vh / 2.3); }
      const M = M4.chain(M4.T(px, py, pz), M4.Ry(yaw), M4.Rx(-pitch), M4.S(sc));
      if (C.ty === 'fantome') { gl.enable(gl.BLEND); gl.depthMask(false); draw(mesh, M, { unlit: 1, tint: [1.15, 1.2, 1.25], alpha: 0.55 + Math.sin(C.t * 6) * 0.1 }); gl.depthMask(true); gl.disable(gl.BLEND); }
      else draw(mesh, M);
    } else { // tentacules géantes autour du joueur
      const anc = C.ty === 'krakenA';
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * 6.283 + C.t * 0.15, r = 8 + (k % 2) * 2, monte = clamp(C.t / 1.6, 0, 1), y = lerp(-20, -3.5 + (k % 3) * 1.2, monte * monte * (3 - 2 * monte));
        const tx2 = C.x + Math.cos(a) * r, tz2 = C.z + Math.sin(a) * r;
        draw(W.tentacule, M4.chain(M4.T(tx2, y, tz2), M4.Ry(-a + Math.PI), M4.Rz(Math.sin(C.t * 1.7 + k) * 0.35 - 0.25), M4.S(1.3, 1.25, 1.3)), { tint: anc ? [1.5, 0.95, 0.35] : [0.45, 1.25, 0.65] });
        if (C.eclairs > 0 && k % 2 === 0) { let lx = tx2, ly = 30, lz = tz2; for (let s = 0; s < 6; s++) { const nx = tx2 + (Math.random() - 0.5) * 4, ny = 30 - (s + 1) * 4.5, nz = tz2 + (Math.random() - 0.5) * 4; L.push(lx, ly, lz, nx, ny, nz); LC.push(0.6, 0.9, 1, 0.6, 0.9, 1); lx = nx; ly = ny; lz = nz; } }
      }
      C.eclairs = Math.max(0, C.eclairs - dt);
    }
  }
  if (gouttes.length) { for (const g of gouttes) { g.vy -= 18 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; draw(W.goutte, M4.chain(M4.T(g.x, g.y, g.z), M4.S(g.s)), { unlit: 1, tint: [0.92, 0.97, 1] }); } gouttes = gouttes.filter(g => g.y > -1); }
  majDyn(lignes, L, LC, gl.LINES); draw(lignes, IDM, { unlit: 1 });
  // excl (!)
  const ex = label('excl', '!', 'excl');
  if (F.st === 'touche') { const p = proj(F.bob[0], F.bob[1] + 1.2, F.bob[2]); if (p) { ex.className = 'excl'; ex.style.display = ''; ex.style.left = p[0] + 'px'; ex.style.top = p[1] + 'px'; } } else ex.style.display = 'none';
  // eau
  gl.enable(gl.BLEND); draw(W.eau, M4.T(Math.round(player.x / 4) * 4, 0, Math.round(player.z / 4) * 4), { wave: 1, alpha: 0.85 });
  if (RP.length) { gl.depthMask(false); majDyn(radarMesh, RP, RC, gl.TRIANGLES); draw(radarMesh, IDM, { unlit: 1, alpha: 0.7 }); gl.depthMask(true); }
  // pluie
  if (meteo === 'pluie') {
    const P2 = [], C2 = []; const pc = [0.75, 0.8, 0.9];
    for (const g of pluieGouttes) { g[1] -= dt * 28; if (g[1] < -2) { g[1] = 28; g[0] = Math.random() * 60 - 30; g[2] = Math.random() * 60 - 30; } const x = player.x + g[0], z = player.z + g[2]; P2.push(x, g[1], z, x + 0.12, g[1] + 0.9, z); C2.push(...pc, ...pc); }
    majDyn(pluie, P2, C2, gl.LINES); draw(pluie, IDM, { unlit: 1, alpha: 0.5 });
  }
  gl.disable(gl.BLEND);
  // HUD heure
  const hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60);
  $('heure').textContent = (estJour(hr) ? '☀️ ' : '🌙 ') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  $('meteo').textContent = ICON_METEO[meteo] || meteo;
  if (ME) {
    $('oxy').classList.toggle('hide', !player.dive); if (player.dive) $('oxy').querySelector('.b div').style.width = Math.max(0, player.oxy * 100) + '%';
    $('sousleau').classList.toggle('hide', !(cy < waveY(cx, cz, t) - 0.1 || player.dive));
    $('bPlonge').style.display = ME.objets.plongee && (player.swim || player.dive) ? 'block' : 'none'; $('bPlonge').textContent = player.dive ? '⬆️ Remonter (G)' : '🤿 Plonger (G)';
  }
  { // boussole
    const head = Math.atan2(-Math.sin(cam.yaw), Math.cos(cam.yaw)) * 180 / Math.PI; // 0 = nord (-z)
    if (!window._bs) { window._bs = []; const D = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']; for (let k = -8; k < 16; k++) { const sp = document.createElement('span'); sp.textContent = D[(k + 16) % 8]; $('bstrip').appendChild(sp); window._bs.push([sp, k * 45]); } }
    for (const [sp, a] of window._bs) { let d = a - head; while (d < -270) d += 360; while (d > 270) d -= 360; sp.style.left = (150 + d * 2.2) + 'px'; sp.style.display = Math.abs(d) < 90 ? '' : 'none'; }
  }
  for (const k in labelEls) { if (!labelEls[k]._used && k !== 'excl') labelEls[k].style.display = 'none'; labelEls[k]._used = false; }
}
let BOATS = {};
const BOAT_INFO = { barque: { len: 4.4, deck: 0.45 }, moteur: { len: 6, deck: 0.7 }, vedette: { len: 6.5, deck: 0.65 }, yacht: { len: 11, deck: 1.3 } };
function buildBoats() {
  const out = {};
  { // barque
    const b = new B(); const c = hex('#9a6a3e'), c2 = hex('#6e4826');
    b.box(0, 0.25, 0, 1.7, 0.5, 4.0, c, 0, true); b.box(0, 0.55, 0, 1.8, 0.1, 4.1, c2, 0, true); b.box(0, 0.42, 0, 1.4, 0.06, 3.6, hex('#b9875a'));
    b.box(0, 0.25, 2.2, 1.0, 0.45, 0.5, c, 0, true); b.box(0, 0.6, 0.2, 1.5, 0.1, 0.4, c2); b.box(0, 0.6, -1.2, 1.5, 0.1, 0.4, c2);
    for (const sx of [-1, 1]) b.box(sx * 1.2, 0.5, 0.2, 0.08, 0.08, 2.4, c2, sx * 0.3);
    out.barque = b.mesh();
  }
  { // bateau à moteur
    const b = new B(); const c = hex('#2b9be0'), w = hex('#f2f2ee');
    b.box(0, 0.3, 0, 2.3, 0.7, 5.6, w, 0, true); b.box(0, 0.05, 0, 2.2, 0.3, 5.5, c, 0, true); b.box(0, 0.3, 3.0, 1.4, 0.6, 0.8, w, 0, true); b.box(0, 0.3, 3.4, 0.6, 0.5, 0.5, w, 0, true);
    b.box(0, 0.68, 0, 2.0, 0.06, 5.2, hex('#c8a46a')); b.box(0, 1.25, -0.7, 1.7, 1.1, 1.6, w, 0, true); b.box(0, 1.85, -0.7, 1.9, 0.12, 1.9, c, 0, true); b.box(0, 1.35, 0.12, 1.5, 0.5, 0.05, hex('#88c8f0'));
    b.box(0, 0.5, -2.95, 0.5, 0.8, 0.5, hex('#333')); out.moteur = b.mesh();
  }
  { // vedette
    const b = new B(); const c = hex('#e5484d'), w = hex('#f2f2ee');
    b.box(0, 0.3, -0.3, 2.2, 0.6, 5.2, w, 0, true); b.box(0, 0.05, -0.3, 2.1, 0.3, 5.1, c, 0, true);
    b.tri([-1.1, 0.6, 2.3], [1.1, 0.6, 2.3], [0, 0.6, 3.8], w, true); b.tri([-1.1, 0.0, 2.3], [0, 0.0, 3.8], [1.1, 0.0, 2.3], c);
    b.tri([-1.1, 0.0, 2.3], [-1.1, 0.6, 2.3], [0, 0.6, 3.8], c); b.tri([1.1, 0.6, 2.3], [1.1, 0.0, 2.3], [0, 0.6, 3.8], c);
    b.box(0, 0.62, -0.3, 1.9, 0.06, 4.8, hex('#d8c8a8')); b.box(0, 1.0, 1.0, 1.8, 0.6, 0.06, hex('#88c8f0')); b.box(0, 0.8, -0.6, 1.2, 0.4, 0.8, c, 0, true);
    b.box(0, 0.6, -2.95, 0.7, 0.9, 0.6, hex('#222')); out.vedette = b.mesh();
  }
  { // yacht
    const b = new B(); const w = hex('#f7f7f4'), bl = hex('#1f3f6a'), g = hex('#c8a46a');
    b.box(0, 0.5, 0, 3.6, 1.2, 10, w, 0, true); b.box(0, 0.0, 0, 3.4, 0.4, 9.8, bl, 0, true); b.box(0, 0.5, 5.4, 2.4, 1.1, 1.2, w, 0, true); b.box(0, 0.5, 6.1, 1.2, 1.0, 0.8, w, 0, true);
    b.box(0, 1.12, 0, 3.3, 0.06, 9.6, g); b.box(0, 1.8, -1.2, 2.8, 1.3, 4.5, w, 0, true); b.box(0, 1.95, -1.2, 2.85, 0.35, 4.55, hex('#2a3a50'));
    b.box(0, 2.6, -1.6, 2.2, 0.9, 2.8, w, 0, true); b.box(0, 2.7, -1.6, 2.25, 0.3, 2.85, hex('#2a3a50')); b.cyl(0, 3.0, -2.2, 0.06, 0.06, 2, 5, hex('#999'));
    for (const sx of [-1, 1]) b.box(sx * 1.75, 1.45, 2.6, 0.06, 0.5, 5, hex('#bbb'));
    out.yacht = b.mesh();
  }
  return out;
}
// ---------- synchro ----------
let syncEnCours = false, wantSrv = 0, monSrv = 0, nbDemandes = 0, volOn = false;
function setMonde(m) { if (!m) return; if ('mega' in m) MEGA = m.mega; if ('kraken' in m) KRAKEN = m.kraken; if ('eclipse' in m) ECLIPSE = !!m.eclipse; worldH = m.h; worldT0 = performance.now(); jourMs = m.jourMs || jourMs; if (m.meteo) meteo = m.meteo; }
function couleurNom(nom) { let h = 0; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0; const r = mulberry(h); const pal = ['#e5484d', '#2b9be0', '#3fbf55', '#f2b51d', '#8a5cd8', '#ff8a20', '#20c0b0', '#ff5aa0']; return { shirt: hex(pal[Math.floor(r() * pal.length)]), hat: hex(['#f0d080', '#ffffff', '#3a3a3a', '#d8423a', '#2b5f9e'][Math.floor(r() * 5)]) }; }
let MY = { shirt: hex('#2b9be0'), hat: hex('#f0d080') };
async function sync() {
  if (!ME || syncEnCours) return; syncEnCours = true;
  const a = player.dive ? (ME.objets.harpon ? 'dh' : 'd') : player.glide ? 'g' : player.swim ? 's' : player.moving ? 'm' : F.st === 'charge' ? 'ch' : (F.st === 'attente' || F.st === 'touche') ? 'p' : F.st === 'combat' ? 'c' : '';
  const bt = myBoat ? { t: myBoat.t, x: myBoat.x, z: myBoat.z, ry: myBoat.ry, on: myBoat.on } : null;
  const r = await api('/api/sync', { x: player.x, y: player.y, z: player.z, ry: player.ry, a, rod: player.rodOut, bt, srv: wantSrv, b: (F.st === 'attente' || F.st === 'touche' || F.st === 'combat') ? F.bob : null, depuis: annSince });
  syncEnCours = false;
  if (!r || r.err) return;
  const ancienneMeteo = meteo;
  if (wantSrv && r.srv === wantSrv) wantSrv = 0;
  if (monSrv && r.srv !== monSrv) { autres = {}; toast('🌐 Tu es maintenant sur le serveur ' + r.srv); }
  monSrv = r.srv; $('srvHud').textContent = '🌐 Serveur ' + r.srv + ' • ' + r.nSrv + '/' + r.maxSrv + ' joueurs';
  if (ME.role !== r.role) { ME.role = r.role; majHUD(); }
  if (r.demandes !== nbDemandes) { if (r.demandes > nbDemandes) toast('👥 Tu as une nouvelle demande d\\'ami ! (touche 0)'); nbDemandes = r.demandes; majHUD(); }
  const bo = r.monde && r.monde.boost; $('boostHud').textContent = bo ? '🍀 Boost chance ×' + bo.mult + ' (' + Math.ceil(bo.reste / 60000) + ' min)' : '';
  setMonde(r.monde);
  for (const an of r.annonces || []) { toast(an.txt, 4500); annSince = Math.max(annSince, an.t); }
  if (r.now && annSince < r.now - 60000) annSince = r.now - 60000;
  const vus = {};
  for (const o of r.autres) {
    vus[o.nom] = 1; let a2 = autres[o.nom];
    if (!a2) { a2 = autres[o.nom] = Object.assign({ x: o.x, y: o.y, z: o.z, ry: o.ry }, couleurNom(o.nom)); }
    a2.tx = o.x; a2.ty = o.y; a2.tz = o.z; a2.try = o.ry; a2.a = o.a; a2.b = o.b; a2.canne = o.canne; a2.bt = o.bt; a2.rod = o.rod; a2.role = o.role;
  }
  for (const k in autres) if (!vus[k]) delete autres[k];
}

// =====================================================================
//  CONNEXION + DÉMARRAGE
// =====================================================================
async function entrer(r) {
  if (r.err) { $('lmsg').textContent = r.err; if (r.code) $('lcode').classList.remove('hide'); return; }
  TOKEN = r.token; localStorage.setItem('fs_token', TOKEN); demarrer(r.etat);
}
$('bJouer').onclick = async () => entrer(await api('/api/connexion', { nom: $('lnom').value, pass: $('lpass').value, code: $('lcode').value }));
$('bCreer').onclick = async () => entrer(await api('/api/inscription', { nom: $('lnom').value, pass: $('lpass').value, code: $('lcode').value }));
$('lpass').addEventListener('keydown', e => { if (e.key === 'Enter') $('bJouer').click(); });
let syncTimer = null;
function demarrer(etat) {
  setEtat(etat); MY = couleurNom(ME.nom);
  $('login').classList.add('hide'); $('jeu').classList.remove('hide');
  player.x = 29; player.z = 0.5; player.y = groundY(29, 0.5); player.ry = Math.PI / 2; cam.yaw = -Math.PI / 2;
  if (!syncTimer) syncTimer = setInterval(sync, 220);
  if (!localStorage.getItem('fs_vu')) { localStorage.setItem('fs_vu', 1); setTimeout(() => toast('👋 Bienvenue ' + ME.nom + ' ! Va au bout du ponton et maintiens le clic pour lancer ta ligne 🎣', 6500), 500); }
}
function makeHeightTex() {
  const R = 512, data = new Uint8Array(R * R);
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const x = -420 + (i + 0.5) / R * 840, z = -420 + (j + 0.5) / R * 840; data[j * R + i] = Math.round(clamp((H(x, z) + 10) / 30, 0, 1) * 255); }
  const tex = gl.createTexture(); HTEX = tex; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, R, R, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.hmap, 0);
}
(async function init() {
  try {
    W = buildWorld(); CH = buildChar(); BOATS = buildBoats(); makeHeightTex();
    const d = await api('/api/data');
    DATA = d; PMAP = Object.fromEntries(d.POISSONS.map(p => [p.id, p])); CMAP = Object.fromEntries(d.CANNES.map(c => [c.id, c])); AMAP = Object.fromEntries(d.APPATS.map(a => [a.id, a])); BMAPC = Object.fromEntries(d.BATEAUX.map(a => [a.id, a])); EMAPC = Object.fromEntries(d.ENCHANTS.map(a => [a.id, a]));
    setMonde(d.monde);
    $('loading').classList.add('hide');
    requestAnimationFrame(frame);
    if (TOKEN) { const r = await api('/api/moi', {}); if (r.etat) return demarrer(r.etat); }
    $('login').classList.remove('hide');
  } catch (e) { $('loading').textContent = 'Erreur : ' + e.message; console.error(e); }
})();
</script>
</body>
</html>
`; }
