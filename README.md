# Team Task Manager (TTM)

## Rapport complet du projet

Application web full-stack de gestion de taches d'equipe.
Frontend React, backend Node/Express, base de donnees MongoDB.

Ce document explique **tout le projet** : le concept, les acteurs, les fonctionnalites, l'architecture, le role de chaque dossier, les routes, la base de donnees, la securite (hash bcrypt, JWT), le fonctionnement de React, des exemples reels de requetes, et un scenario de demonstration pret pour la presentation.

> Idee directrice : une equipe partage un espace de taches. Chaque membre voit ses taches, les moderateurs et administrateurs voient toutes les taches, et seul l'administrateur voit la liste des comptes. L'application est securisee par un mot de passe hache et un token JWT.

---

## Sommaire

1. [Vue d'ensemble](#1-vue-densemble)
2. [Les fonctionnalites](#2-les-fonctionnalites)
3. [Les acteurs et les permissions](#3-les-acteurs-et-les-permissions)
4. [Stack technique](#4-stack-technique)
5. [Architecture et role de chaque dossier](#5-architecture-et-role-de-chaque-dossier)
6. [Le cycle de vie d'une requete](#6-le-cycle-de-vie-dune-requete)
7. [La base de donnees MongoDB](#7-la-base-de-donnees-mongodb)
8. [Les modeles Mongoose](#8-les-modeles-mongoose)
9. [Le hash des mots de passe (bcrypt)](#9-le-hash-des-mots-de-passe-bcrypt)
10. [L'authentification JWT](#10-lauthentification-jwt)
11. [Les middleware](#11-les-middleware)
12. [Le backend fichier par fichier](#12-le-backend-fichier-par-fichier)
13. [L'API REST complete et ses exemples](#13-lapi-rest-complete-et-ses-exemples)
14. [Le frontend React explique](#14-le-frontend-react-explique)
15. [Le routage et la protection des pages](#15-le-routage-et-la-protection-des-pages)
16. [Etat, effets et valeurs derivees](#16-etat-effets-et-valeurs-derivees)
17. [Le client API (api.js)](#17-le-client-api-apijs)
18. [Le style Apple](#18-le-style-apple)
19. [Codes HTTP et gestion des erreurs](#19-codes-http-et-gestion-des-erreurs)
20. [Tests et scenarios de demonstration](#20-tests-et-scenarios-de-demonstration)
21. [Lancer le projet](#21-lancer-le-projet)
22. [Verifier la base de donnees](#22-verifier-la-base-de-donnees)
23. [Limites actuelles et ameliorations](#23-limites-actuelles-et-ameliorations)
24. [Glossaire](#24-glossaire)
25. [Script de presentation et questions du professeur](#25-script-de-presentation-et-questions-du-professeur)
26. [Checklist finale](#26-checklist-finale)

---

## 1. Vue d'ensemble

**Team Task Manager** est une application web de type **SPA** (Single Page Application) qui permet a une equipe de gerer ses taches.

Un utilisateur peut :

- creer un compte ;
- se connecter ;
- creer, modifier et supprimer des taches ;
- changer le statut d'une tache (« À faire », « En cours », « Terminé ») ;
- filtrer ses taches par statut.

Les comptes **moderator** et **admin** ont une vue globale de toutes les taches de l'equipe.
L'**admin** peut en plus consulter la liste des utilisateurs.

L'application est composee de deux projets separes qui communiquent par HTTP/JSON :

```
Navigateur (React)  <---- HTTP JSON ---->  Serveur Express  <---- Mongoose ---->  MongoDB
   port 5173                                  port 5000             ODM          base ttm_db
```

Le frontend et le backend sont **totalement independants**. On pourrait remplacer React par une application mobile ou par Postman sans toucher au backend.

### Ce qu'il faut retenir pour la presentation

- Frontend = interface, affichage, navigation.
- Backend = regles metier, securite, acces aux donnees.
- MongoDB = stockage permanent.
- Le navigateur ne parle jamais directement a MongoDB. Il passe toujours par l'API.

---

## 2. Les fonctionnalites

### 2.1 Ecran de connexion (`/login`)

- Formulaire email + mot de passe.
- Appel `POST /api/auth/login`.
- Le serveur verifie le mot de passe avec bcrypt.
- En cas de succes, le serveur renvoie un **token JWT** et les informations de l'utilisateur.
- Le frontend stocke ces informations dans `localStorage`.
- Redirection automatique :
  - role `user` vers `/taches` ;
  - roles `moderator` ou `admin` vers `/dashboard`.

### 2.2 Ecran d'inscription (`/inscription`)

- Formulaire nom, email, mot de passe.
- Appel `POST /api/auth/signup`.
- Le mot de passe est **hache** avant d'etre stocke.
- Un compte cree depuis l'interface est toujours un `user` (le formulaire n'envoie pas de role).
- Connexion automatique apres inscription (le serveur renvoie deja un token).

### 2.3 Page des taches (`/taches`)

Accessible a tout utilisateur connecte.

- **Ajouter une tache** : titre obligatoire, description optionnelle, statut au choix.
- **Modifier une tache** : remplit le formulaire avec les valeurs existantes, puis `PUT`.
- **Supprimer une tache** : `DELETE`.
- **Filtrer** la liste par statut : Tous, À faire, En cours, Terminé.
- **Compteur** en en-tete : nombre de taches terminees sur le total.
- **Deconnexion** : supprime le token et renvoie vers `/login`.
- Les moderateurs et admins ont en plus un bouton vers `/dashboard`.

### 2.4 Tableau de bord (`/dashboard`)

Accessible uniquement aux roles `moderator` et `admin`.

- **4 cartes de statistiques** : total, a faire, en cours, termine.
- **Liste des utilisateurs** : uniquement pour l'admin.
- Chaque utilisateur affiche son nom, son email et son role sous forme de badge.
- Boutons pour gerer les taches et se deconnecter.

---

## 3. Les acteurs et les permissions

Le projet definit trois roles dans un champ `role` du modele `User` :

```js
enum: ["user", "moderator", "admin"]
```

| Role | Peut voir les taches | Peut modifier | Peut supprimer | Peut voir les utilisateurs | Connexion depuis l'interface |
| --- | --- | --- | --- | --- | --- |
| `user` | seulement les siennes | seulement les siennes | seulement les siennes | non | oui (inscription) |
| `moderator` | toutes | toutes | toutes | non | non |
| `admin` | toutes | toutes | toutes | oui | non |

### Pourquoi un troisieme role ?

Le sujet demande trois types de comptes. `user` et `admin` sont classiques. Le **moderator** est le troisieme : il a la meme capacite qu'un administrateur sur les taches, mais pas sur les comptes. C'est un role de supervision.

### Comment sont crees les comptes speciaux ?

L'interface d'inscription cree uniquement des `user`.
Les comptes `moderator` et `admin` se creent via **Postman** en envoyant un champ `role` dans `POST /api/auth/signup`.

Le fichier `backend/.env` contient :

```env
ALLOW_ADMIN_SIGNUP=true
```

Cette variable autorise la creation d'un compte `admin` par l'API. En production, on la passerait a `false` et les comptes staff seraient crees directement en base ou par un script d'administration.

> Point d'honnetete a connaitre : dans le code actuel, seule la creation du role `admin` est verifiee. Un appel API peut donc creer un `moderator` sans restriction. C'est suffisant pour un TP, mais une vraie application validerait chaque role cote serveur.

### Le role est-il verifie deux fois ?

Oui, et c'est volontaire :

1. **Backend** : la vraie securite. `protect` verifie le token, `adminOnly` verifie le role. Impossible a contourner en modifiant le navigateur.
2. **Frontend** : le confort. `ProtectedRoute` redirige l'utilisateur avant meme d'afficher une page interdite. Ce n'est pas une securite, juste de l'experience utilisateur.

---

## 4. Stack technique

### Frontend

| Technologie | Version | Role |
| --- | --- | --- |
| React | 19.3.1 | composants, etat, interface |
| react-dom | 19.3.1 | rendu React dans le navigateur |
| react-router-dom | 7.18.7 | routes SPA, `Link`, `useNavigate`, `Navigate` |
| Vite | 8.4.1 | serveur de developpement, build, proxy API |
| @vitejs/plugin-react | 6.3.1 | compilation JSX, Fast Refresh |
| Tailwind CSS | 4.3.5 | style par classes utilitaires |
| @tailwindcss/vite | 4.3.5 | integration Tailwind dans Vite (sans fichier config) |

### Backend

| Technologie | Version | Role |
| --- | --- | --- |
| Node.js | 20+ | execution JavaScript cote serveur |
| Express | 5.3.0 | serveur HTTP, routes, middleware |
| Mongoose | 9.13.2 | ODM pour MongoDB, schemas et modeles |
| MongoDB | 7+ | base de donnees NoSQL |
| jsonwebtoken | 9.0.3 | creation et verification du JWT |
| bcryptjs | 3.0.3 | hash et comparaison des mots de passe |
| dotenv | 18.0.10 | lecture du fichier `.env` |
| cors | 2.8.6 | autorisation des requetes cross-origin |
| helmet | 8.3.0 | en-tetes HTTP de securite |
| nodemon | 3.1.14 | redemarrage automatique en developpement |

### Outils

- **Postman** : tester l'API et creer les comptes staff.
- **MongoDB Compass** ou **mongosh** : inspecter la base.
- **Git** : versionnement.

### Ce qui n'est PAS utilise (choix assume)

Pas de TypeScript, pas de Redux, pas de Context, pas d'Axios, pas de React Query, pas de tests automatises, pas de Docker dans le code. Le projet reste lisible et au niveau attendu.

---

## 5. Architecture et role de chaque dossier

### 5.1 Arborescence reelle

```
Projet/
├── README.md                    # ce rapport
├── HOW_TO_RUN.md                # demarrage rapide
├── postman_collection.json      # collection de tests API
│
├── backend/
│   ├── .env                     # secrets et configuration (jamais commite)
│   ├── package.json
│   ├── server.js                # point d'entree : env -> MongoDB -> HTTP
│   └── src/
│       ├── app.js               # application Express (middleware + routes)
│       ├── config/
│       │   └── db.js            # connexion MongoDB
│       ├── models/
│       │   ├── Users.js         # schema User  -> collection users
│       │   └── Task.js          # schema Task  -> collection tasks
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── task.controller.js
│       │   └── user.controller.js
│       ├── middleware/
│       │   └── auth.js          # protect + adminOnly
│       └── routes/
│           ├── auth.routes.js
│           ├── task.routes.js
│           └── user.routes.js
│
└── frontend/
    ├── index.html               # page HTML unique de la SPA
    ├── vite.config.js           # React + Tailwind + proxy /api
    ├── package.json
    └── src/
        ├── main.jsx             # ReactDOM + BrowserRouter
        ├── App.jsx              # table des routes
        ├── api.js               # client fetch centralise
        ├── index.css            # Tailwind + theme global
        ├── components/
        │   ├── AnimatedBackground.jsx
        │   ├── Button.jsx
        │   ├── Input.jsx
        │   ├── LoginForm.jsx
        │   ├── SignupForm.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── SignupPage.jsx
            ├── TasksPage.jsx
            └── DashboardPage.jsx
```

### 5.2 Pourquoi ces dossiers ? (la question classique du professeur)

Le backend est decoupe en couches. Chaque dossier a **une seule responsabilite**.

| Dossier | Responsabilite | Pourquoi le separer |
| --- | --- | --- |
| `config/` | connexion technique a la base | un seul endroit pour changer la base |
| `models/` | forme des donnees et validation | le schema est la reference unique des champs |
| `controllers/` | logique metier de chaque endpoint | on teste et on lit la logique sans regarder les routes |
| `middleware/` | traitements transverses executes avant les controllers | evite de repeter la verification du token dans chaque fonction |
| `routes/` | association URL + methode + controller | la table des routes se lit d'un coup d'oeil |

**Qu'est-ce qu'un middleware ?**
C'est une fonction de la forme `(req, res, next)`. Express l'execute dans l'ordre. Elle peut :

- lire ou modifier `req` ;
- repondre et arreter la chaine (`res.status(...).json(...)`) ;
- appeler `next()` pour passer au suivant.

Exemples du projet : `helmet()`, `cors()`, `express.json()`, `protect`, `adminOnly`.

Pourquoi `middleware/auth.js` s'appelle comme ca : c'est le **middleware d'authentification**. Il traite ce qui est commun a toutes les routes protegees (verifier le token) et ce qui est commun aux routes admin (verifier le role). Sans ce dossier, chaque controller devrait copier 10 lignes de verification JWT.

### 5.3 Pourquoi un frontend `components/` et `pages/` ?

- **`pages/`** : un fichier = un ecran complet, relie a une URL. Il gere la logique de la page et fait les appels API.
- **`components/`** : morceaux reutilisables, sans knowledge de la page. `Button`, `Input`, `LoginForm` peuvent etre utilises partout.

Regle simple :
- si ca correspond a une route, c'est une page ;
- si ca peut etre reutilise ou si c'est un morceau d'interface, c'est un composant.

---

## 6. Le cycle de vie d'une requete

### 6.1 Exemple : afficher les taches

```
1. L'utilisateur ouvre /taches.
2. ProtectedRoute verifie le token et l'utilisateur dans localStorage.
3. TasksPage monte et execute useEffect.
4. fetchTasks() appelle apiRequest("/api/tasks").
5. api.js ajoute le header Authorization: Bearer <token>.
6. Vite proxy renvoie /api/tasks vers http://localhost:5000/api/tasks.
7. Express execute helmet -> cors -> express.json.
8. La route /api/tasks utilise le middleware protect.
9. protect verifie le JWT et met { id, role } dans req.user.
10. getTasks construit le filtre selon le role.
11. Mongoose interroge la collection tasks.
12. Le controller renvoie du JSON.
13. api.js transforme la reponse en objet JavaScript.
14. React met a jour l'etat tasks et reaffiche la page.
```

Schema :

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant R as React
    participant V as Vite proxy
    participant E as Express
    participant M as Middleware protect
    participant C as Controller
    participant DB as MongoDB

    U->>R: ouvre /taches
    R->>V: GET /api/tasks + Bearer token
    V->>E: GET localhost:5000/api/tasks
    E->>M: helmet, cors, json
    M->>M: verifie JWT, cree req.user
    M->>C: next()
    C->>DB: Task.find(filtre)
    DB-->>C: documents
    C-->>R: 200 JSON
    R-->>U: affiche la liste
```

### 6.2 Exemple : creer une tache

```
POST /api/tasks avec { titre, description, statut }
-> protect verifie le token
-> createTask verifie que titre n'est pas vide
-> owner = req.user.id (jamais envoye par le client)
-> Task.create(...)
-> populate("owner", "nom email role")
-> 201 avec la tache complete
-> React vide le formulaire et recharge la liste
```

Point important : **le proprietaire vient du token**, pas du corps de la requete. Un utilisateur ne peut donc pas creer une tache au nom de quelqu'un d'autre en modifiant le JSON.

---

## 7. La base de donnees MongoDB

### 7.1 Le concept

MongoDB est une base de donnees **NoSQL orientee documents**. Au lieu de tables et de lignes, on stocke des **documents** JSON/BSON dans des **collections**.

| SQL | MongoDB |
| --- | --- |
| base de donnees | base de donnees |
| table | collection |
| ligne | document |
| colonne | champ |
| cle primaire | `_id` (ObjectId) |
| cle etrangere | reference par ObjectId |
| JOIN | `populate()` |
| schema fixe | schema souple, valide par Mongoose |

Dans ce projet :

- base : **`ttm_db`**
- collections : **`users`** et **`tasks`**

La base est declaree dans `backend/.env` :

```env
MONGO_URI=mongodb://127.0.0.1:27017/ttm_db
```

`27017` est le port par defaut de MongoDB.

### 7.2 Exemple de document `users`

```json
{
  "_id": "6751a1b2c3d4e5f601234567",
  "nom": "Alice Martin",
  "email": "alice@equipe.fr",
  "password": "$2b$10$Q9x3...hash...",
  "role": "user",
  "createdAt": "2026-12-07T10:00:00.000Z",
  "updatedAt": "2026-12-07T10:00:00.000Z",
  "__v": 0
}
```

Ce qu'il faut savoir :

- `_id` est genere automatiquement par MongoDB. C'est un **ObjectId** de 24 caracteres hexadecimaux.
- `password` n'est **jamais** le mot de passe en clair. C'est un hash bcrypt qui commence par `$2b$`.
- `createdAt` et `updatedAt` sont ajoutes par `timestamps: true`.
- `__v` est la version interne de Mongoose.

### 7.3 Exemple de document `tasks`

```json
{
  "_id": "6751b2c3d4e5f60123456789",
  "titre": "Preparer la demo",
  "description": "Montrer le flux complet",
  "statut": "En cours",
  "owner": "6751a1b2c3d4e5f601234567",
  "createdAt": "2026-12-07T12:30:00.000Z",
  "updatedAt": "2026-12-07T13:00:00.000Z",
  "__v": 0
}
```

`owner` contient l'`_id` d'un document de `users`. C'est une **reference** (l'equivalent d'une cle etrangere).

### 7.4 Relation entre les deux collections

```
users                          tasks
+------------------------+     +------------------------------+
| _id: "6751a1..."       |<----| owner: "6751a1..."           |
| nom: "Alice"           |     | titre: "Preparer la demo"    |
| email: "alice@..."     |     | statut: "En cours"           |
| role: "user"           |     | _id: "6751b2..."             |
+------------------------+     +------------------------------+
      1                              0..n
```

Une relation **un vers plusieurs** :

- un utilisateur possede plusieurs taches ;
- une tache appartient a un seul utilisateur.

### 7.5 Why `populate()` ?

Dans la base, `owner` n'est qu'un identifiant. Si on renvoie la tache brute, le frontend n'a que `"6751a1..."` et ne peut pas afficher le nom.

`populate("owner", "nom email role")` demande a Mongoose de remplacer l'identifiant par le document utilisateur correspondant, en ne gardant que ces trois champs. C'est l'equivalent d'un **JOIN**, mais fait en JavaScript par l'ODM.

Avant :

```json
{ "owner": "6751a1b2c3d4e5f601234567" }
```

Apres `populate` :

```json
{
  "owner": {
    "_id": "6751a1b2c3d4e5f601234567",
    "nom": "Alice Martin",
    "email": "alice@equipe.fr",
    "role": "user"
  }
}
```

C'est ce qui permet d'afficher « Par : Alice Martin » sous une tache.

### 7.6 Index et contraintes

- `email` a `unique: true` : deux comptes ne peuvent pas avoir le meme email. C'est un **index unique** cree par MongoDB.
- `role` a un `enum` : seules trois valeurs sont acceptees.
- `statut` a un `enum` : seules trois valeurs sont acceptees.
- `owner` est `required` : une tache ne peut pas exister sans proprietaire.

La validation est faite par Mongoose avant l'ecriture. Si un champ est invalide, l'erreur remonte dans le `catch` du controller et devient un code 400.

---

## 8. Les modeles Mongoose

### 8.1 `Users.js`

```js
const userSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: [true, "Le nom est requis"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "L'email est requis"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Le mot de passe est requis"],
      select: false, // Ne jamais retourner le hash par defaut
    },
    role: {
      type: String,
      enum: ["user", "moderator", "admin"],
      default: "user",
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema, "users");
```

Analyse :

- `trim: true` supprime les espaces autour du texte.
- `lowercase: true` normalise l'email en minuscules.
- `select: false` est **tres important** : par defaut, une requete `User.find()` ne renvoie pas le hash. Il faut explicitement `.select("+password")` pour le recuperer, ce qui n'arrive que dans le login.
- `timestamps: true` ajoute `createdAt` et `updatedAt`.
- `mongoose.model("User", schema, "users")` : le troisieme argument force le nom exact de la collection.

### 8.2 `Task.js`

```js
const taskSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, "Le titre est requis"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    statut: {
      type: String,
      enum: ["À faire", "En cours", "Terminé"],
      default: "À faire",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const Task = mongoose.model("Task", taskSchema, "tasks");
```

Analyse :

- `ref: "User"` indique a `populate` quel modele utiliser pour remplacer l'identifiant.
- `owner` est requis : pas de tache orpheline.
- `statut` a une valeur par defaut.

---

## 9. Le hash des mots de passe (bcrypt)

### 9.1 Pourquoi hacher ?

Si on stockait le mot de passe en clair et que la base fuitait, tous les comptes seraient compromis immediatement. On stocke donc une **empreinte irreversible**.

Un hash bcrypt ressemble a :

```
$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
```

Decomposition :

| Partie | Signification |
| --- | --- |
| `$2b$` | version de l'algorithme bcrypt |
| `10` | nombre de **salt rounds** (cout de calcul) |
| les 22 caracteres suivants | le **salt** aleatoire |
| le reste | le hash lui-meme |

Le salt est un alea ajoute au mot de passe avant hachage. Deux utilisateurs avec le meme mot de passe auront donc **deux hash differents**. Cela bloque les tables de correspondance precalculees (rainbow tables).

### 9.2 Ou est-ce fait dans le projet ?

Uniquement dans `authController.js`, a l'inscription :

```js
const hashedPassword = await bcrypt.hash(password, 10);

const user = await User.create({
  nom,
  email: email.toLowerCase(),
  password: hashedPassword,
  role: requestedRole,
});
```

Au login :

```js
const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

const isMatch = await bcrypt.compare(password, user.password);
if (!isMatch) {
  return res.status(401).json({ message: "Identifiants invalides" });
}
```

`bcrypt.compare` extrait le salt du hash stocke, rehache le mot de passe fourni avec ce meme salt, puis compare. On ne peut pas « dechiffrer » un bcrypt : on peut seulement verifier.

### 9.3 Pourquoi 10 rounds ?

Chaque round double le temps de calcul. 10 est un bon compromis pour un projet : assez lent pour gener le brute force, assez rapide pour ne pas penaliser la connexion.

### 9.4 Ce qu'il faut dire au professeur

- On ne stocke jamais le mot de passe en clair.
- Le hash est **irreversible**.
- Le salt empeche les attaques par dictionnaire globales.
- `select: false` empeche de renvoyer le hash par accident dans une reponse JSON.

### 9.5 Pourquoi bcrypt et pas SHA-256 ?

SHA-256 est concu pour etre **rapide**, donc un attaquant peut tester des milliards de combinaisons par seconde. bcrypt est concu pour etre **lent** et reglable. Pour un mot de passe, on veut de la lenteur.

---

## 10. L'authentification JWT

### 10.1 Le principe

Un **JWT** (JSON Web Token) est une chaine signee qui contient des informations. Le serveur la signe avec un secret. Il n'a pas besoin de stocker de session : c'est de l'**authentification stateless**.

Le token du projet est cree ainsi :

```js
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};
```

Le contenu (payload) est :

```json
{
  "id": "6751a1b2c3d4e5f601234567",
  "role": "user",
  "iat": 1733568000,
  "exp": 1734172800
}
```

- `iat` : date d'emission.
- `exp` : date d'expiration, ici 7 jours.

### 10.2 Structure d'un JWT

Un JWT a trois parties separees par des points :

```
header.payload.signature
```

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY3NTEuLi4iLCJyb2xlIjoidXNlciJ9.abc123signature
```

- header : algorithme et type.
- payload : les donnees (`id`, `role`, dates). Elles sont **lisibles** par tout le monde, donc on n'y met jamais de mot de passe.
- signature : garantit que personne n'a modifie le payload sans connaitre `JWT_SECRET`.

### 10.3 Comment le token circule

1. Login reussi, le serveur renvoie `{ token, user }`.
2. Le frontend stocke le token dans `localStorage`.
3. Chaque appel protege ajoute l'en-tete :

```
Authorization: Bearer eyJhbGciOi...
```

4. Le middleware `protect` lit cet en-tete, verifie la signature et l'expiration, puis met `req.user = { id, role }`.

### 10.4 Pourquoi le token contient le role

Cela evite une requete en base a chaque appel pour connaitre le role. Attention cependant : si un admin change le role d'un utilisateur, l'ancien token garde l'ancien role jusqu'a expiration (7 jours). Pour un TP, c'est acceptable. En production, on utiliserait des tokens plus courts ou une verification en base.

### 10.5 Pourquoi JWT plutot que session ?

- Aucune session a stocker sur le serveur.
- Le serveur peut etre redemarre sans deconnecter les utilisateurs.
- Plus simple pour une API consommee par un frontend separe.

---

## 11. Les middleware

### 11.1 `protect`

```js
export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Non autorisé, token manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Non autorisé, token invalide" });
  }
};
```

Ce qu'il fait :

1. Verifie que l'en-tete `Authorization` existe et commence par `Bearer `.
2. Extrait le token.
3. Verifie la signature et l'expiration.
4. Ajoute l'utilisateur a la requete.
5. Passe au controller.

Sans token : **401**.
Token falsifie ou expire : **401**.

### 11.2 `adminOnly`

```js
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Accès refusé : rôle administrateur requis",
    });
  }
  next();
};
```

Il s'execute **apres** `protect`, donc `req.user` existe deja.
Role insuffisant : **403**.

Difference a retenir :

- **401 Unauthorized** : « je ne sais pas qui tu es » (pas de token, token invalide).
- **403 Forbidden** : « je sais qui tu es, mais tu n'as pas le droit ».

### 11.3 Ordre d'execution dans les routes

```js
// task.routes.js
router.use(protect);   // toutes les routes de ce routeur

// user.routes.js
router.get("/", protect, adminOnly, getUsers);
```

Pour `/api/users`, la chaine est :

```
protect -> adminOnly -> getUsers
```

---

## 12. Le backend fichier par fichier

### 12.1 `server.js`

```js
import dotenv from "dotenv";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`API démarrée sur http://localhost:${PORT}`);
  });
});
```

Role : point d'entree. Il charge la configuration, connecte MongoDB, puis demarre le serveur HTTP. Si la base ne repond pas, `connectDB` arrete le processus.

### 12.2 `src/config/db.js`

```js
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connecté : ${conn.connection.host}`);
  } catch (error) {
    console.error(`Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
};
```

Role : une seule fonction de connexion, reutilisable et facile a modifier.

### 12.3 `src/app.js`

```js
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({ message: "API Team Task Manager opérationnelle" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route introuvable" });
});
```

Ordre important :

1. `helmet` ajoute des en-tetes de securite.
2. `cors` autorise les appels depuis une autre origine (le frontend).
3. `express.json` permet de lire `req.body` en JSON.
4. Les routes.
5. Le 404 pour tout ce qui n'a pas ete capture.
6. `app` est exporte pour que `server.js` le demarre.

`/api/health` est une route de sante : elle permet de verifier que l'API tourne.

### 12.4 `src/routes/*.js`

Un routeur Express associe une methode HTTP et un chemin a un controller.

```js
// auth.routes.js
router.post("/signup", signup);
router.post("/login", login);

// task.routes.js
router.use(protect);
router.get("/", getTasks);
router.post("/", createTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

// user.routes.js
router.get("/", protect, adminOnly, getUsers);
```

Monte dans `app.js` avec un prefixe :

```
/api/auth  + /signup  =  POST /api/auth/signup
/api/tasks + /        =  GET  /api/tasks
/api/users + /        =  GET  /api/users
```

### 12.5 `authController.js`

Deux fonctions.

**`signup`** :

1. Lit `nom`, `email`, `password`, `role`.
2. Refuse si un champ obligatoire manque (**400**).
3. Determine le role demande, par defaut `user`.
4. Refuse la creation d'un admin si `ALLOW_ADMIN_SIGNUP !== "true"` (**403**).
5. Cherche un compte avec le meme email. S'il existe : **409**.
6. Hache le mot de passe avec bcrypt.
7. Cree l'utilisateur.
8. Genere un token.
9. Renvoie **201** avec le token et l'utilisateur (sans mot de passe).

**`login`** :

1. Lit `email` et `password`.
2. Refuse si l'un manque (**400**).
3. Cherche l'utilisateur avec `.select("+password")`.
4. Si introuvable : **401** (message volontairement vague).
5. Compare avec bcrypt.
6. Si different : **401**.
7. Genere un token et renvoie **200**.

Le message « Identifiants invalides » est identique pour un email inconnu et un mauvais mot de passe. Cela evite de reveler quels emails existent.

### 12.6 `task.controller.js`

**Filtre multi-tenant** :

```js
const getBaseFilter = (user) => {
  if (user.role === "moderator" || user.role === "admin") {
    return {};
  }
  return { owner: user.id };
};
```

C'est le coeur de la confidentialite :

- `user` : filtre `{ owner: sonId }`, donc uniquement ses taches.
- `moderator` / `admin` : filtre vide, donc toutes les taches.

Ce filtre est utilise dans **toutes** les operations (lecture, modification, suppression). Un utilisateur qui devine l'identifiant d'une tache qui ne lui appartient pas obtient **404**, pas 403, car la requete ne trouve rien.

**`getTasks`** :

```js
const tasks = await Task.find(baseFilter)
  .populate("owner", "nom email role")
  .sort({ createdAt: -1 });
```

Retourne un tableau JSON, les plus recentes d'abord.

**`createTask`** :

- Verifie que `titre` existe et n'est pas vide.
- Force `owner: req.user.id`.
- `description` par defaut vide, `statut` par defaut « À faire ».
- Retourne **201** avec la tache peuplee.

**`updateTask`** :

- Verifie que l'identifiant est un ObjectId valide (**400** sinon).
- Utilise `findOneAndUpdate({ _id: id, ...baseFilter }, ...)`.
- `runValidators: true` revalide les champs.
- `returnDocument: "after"` renvoie la version mise a jour.
- Si rien n'est trouve : **404**.

**`deleteTask`** :

- Verifie l'identifiant.
- `findOneAndDelete({ _id: id, ...baseFilter })`.
- Si rien n'est trouve : **404**.
- Sinon **200** avec un message.

### 12.7 `user.controller.js`

```js
export const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
```

Retourne tous les utilisateurs, sans mot de passe grace a `select: false`. Route reservee a l'admin par `adminOnly`.

---

## 13. L'API REST complete et ses exemples

Base : `http://localhost:5000/api`

### 13.1 Table des routes

| Methode | Chemin | Acces | Corps | Reponse |
| --- | --- | --- | --- | --- |
| GET | `/health` | public | - | `200 { message }` |
| POST | `/auth/signup` | public | `{ nom, email, password, role? }` | `201 { token, user }` |
| POST | `/auth/login` | public | `{ email, password }` | `200 { token, user }` |
| GET | `/tasks` | connecte | - | `200 [ task, ... ]` |
| POST | `/tasks` | connecte | `{ titre, description?, statut? }` | `201 task` |
| PUT | `/tasks/:id` | connecte + proprietaire ou staff | `{ titre, description, statut }` | `200 task` |
| DELETE | `/tasks/:id` | connecte + proprietaire ou staff | - | `200 { message }` |
| GET | `/users` | admin | - | `200 [ user, ... ]` |

Forme d'un `user` renvoye :

```json
{
  "id": "6751a1b2c3d4e5f601234567",
  "nom": "Alice Martin",
  "email": "alice@equipe.fr",
  "role": "user"
}
```

### 13.2 Inscription

```http
POST /api/auth/signup
Content-Type: application/json

{
  "nom": "Alice Martin",
  "email": "alice@equipe.fr",
  "password": "motdepasse123"
}
```

Reponse **201** :

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "6751a1b2c3d4e5f601234567",
    "nom": "Alice Martin",
    "email": "alice@equipe.fr",
    "role": "user"
  }
}
```

Ce qui se passe en base : un document est insere dans `users`, avec un `password` qui commence par `$2b$10$`.

Erreurs possibles :

- champ manquant : **400** ;
- email deja utilise : **409**.

### 13.3 Creation d'un moderateur ou admin (Postman)

```http
POST /api/auth/signup
Content-Type: application/json

{
  "nom": "Mona Moderatrice",
  "email": "mona@equipe.fr",
  "password": "motdepasse123",
  "role": "moderator"
}
```

Pour un admin, remplacer par `"role": "admin"`. Cela fonctionne car `.env` contient `ALLOW_ADMIN_SIGNUP=true`.

### 13.4 Connexion

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "alice@equipe.fr",
  "password": "motdepasse123"
}
```

Reponse **200** : meme forme que l'inscription.

Erreurs :

- champ manquant : **400** ;
- email inconnu ou mot de passe faux : **401**.

### 13.5 Lister les taches

```http
GET /api/tasks
Authorization: Bearer eyJhbGciOi...
```

Reponse **200** :

```json
[
  {
    "_id": "6751b2c3d4e5f60123456789",
    "titre": "Preparer la demo",
    "description": "Montrer le flux complet",
    "statut": "En cours",
    "owner": {
      "_id": "6751a1b2c3d4e5f601234567",
      "nom": "Alice Martin",
      "email": "alice@equipe.fr",
      "role": "user"
    },
    "createdAt": "2026-12-07T12:30:00.000Z",
    "updatedAt": "2026-12-07T13:00:00.000Z"
  }
]
```

Selon le role :

- `user` recoit uniquement ses taches ;
- `moderator` et `admin` recoivent toutes les taches.

### 13.6 Creer une tache

```http
POST /api/tasks
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "titre": "Preparer la demo",
  "description": "Montrer le flux complet",
  "statut": "En cours"
}
```

Reponse **201** : la tache avec son `owner` peuple.

Note : `owner` n'est pas dans le corps. Il est deduit du token.

### 13.7 Modifier une tache

```http
PUT /api/tasks/6751b2c3d4e5f60123456789
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "titre": "Preparer la demo finale",
  "description": "Ajouter le scenario",
  "statut": "Terminé"
}
```

Reponse **200** : la tache mise a jour.

Erreurs :

- id mal forme : **400** ;
- tache inexistante ou appartenant a un autre utilisateur : **404**.

### 13.8 Supprimer une tache

```http
DELETE /api/tasks/6751b2c3d4e5f60123456789
Authorization: Bearer eyJhbGciOi...
```

Reponse **200** :

```json
{ "message": "Tâche supprimée avec succès" }
```

### 13.9 Lister les utilisateurs (admin)

```http
GET /api/users
Authorization: Bearer <token admin>
```

Reponse **200** : tableau d'utilisateurs sans mot de passe.

Avec un token `user` ou `moderator` : **403**.

### 13.10 Verifier que l'API tourne

```http
GET /api/health
```

```json
{ "message": "API Team Task Manager opérationnelle" }
```

---

## 14. Le frontend React explique

### 14.1 Qu'est-ce que React ?

React est une bibliotheque pour construire une interface a partir de **composants**. Un composant est une fonction qui retourne du JSX (du HTML dans du JavaScript).

```jsx
export default function Button({ children }) {
  return <button>{children}</button>;
}
```

Avantages :

- on decoupe l'interface en morceaux reutilisables ;
- quand l'etat change, React met a jour seulement ce qui doit l'etre ;
- pas de manipulation manuelle du DOM.

### 14.2 Qu'est-ce qu'une SPA ?

Une **Single Page Application** charge un seul fichier `index.html`. Ensuite, React Router change l'URL et affiche un autre composant **sans recharger la page**. C'est pour cela que la navigation est instantanee.

`frontend/index.html` contient seulement :

```html
<div id="root"></div>
<script type="module" src="/src/main.jsx"></script>
```

Tout le reste est genere par React.

### 14.3 `main.jsx`

```jsx
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
```

- `createRoot` branche React sur la div `root`.
- `BrowserRouter` est declare **une seule fois**, a la racine. Il donne le contexte de navigation.
- `StrictMode` aide a detecter les problemes en developpement.

### 14.4 Les composants du projet

| Composant | Role |
| --- | --- |
| `Button` | bouton reutilisable avec 3 variantes (`primary`, `secondary`, `danger`) |
| `Input` | champ de formulaire avec label et style commun |
| `LoginForm` | formulaire de connexion |
| `SignupForm` | formulaire d'inscription |
| `ProtectedRoute` | garde de route |
| `AnimatedBackground` | decor de fond |

Pourquoi `Button` a des variantes : eviter de repeter les memes classes Tailwind partout et garder un style coherent.

```jsx
const variants = {
  primary: "bg-[#0071e3] hover:bg-[#0077ed] text-white ...",
  secondary: "bg-white/80 hover:bg-white text-[#1d1d1f] ...",
  danger: "bg-[#fff1f0] hover:bg-[#ffe5e3] text-[#d70015] ...",
};
```

L'appelant choisit :

```jsx
<Button variant="danger" onClick={handleLogout}>Deconnexion</Button>
```

### 14.5 Props

Les **props** sont les donnees qu'un composant recoit de son parent. Elles sont en lecture seule.

```jsx
<Input label="Email" type="email" value={email} onChange={...} required />
```

Ici, `Input` recoit `label`, `type`, `value`, `onChange`, `required`.
Il ne modifie jamais ces valeurs. Il appelle `onChange` pour prevenir le parent.

### 14.6 Formulaires controles

Un formulaire est **controle** quand la valeur de chaque champ vient de l'etat React.

```jsx
const [email, setEmail] = useState("");

<Input
  label="Email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

Chaine :

```
utilisateur tape -> onChange -> setEmail -> React re-rend -> input affiche la nouvelle valeur
```

Pourquoi c'est utile :

- on connait toujours la valeur exacte du formulaire ;
- on peut valider avant l'envoi ;
- on peut vider le formulaire apres succes.

### 14.7 Remontee d'etat (lifting state up)

`LoginForm` ne fait pas l'appel API. Il recoit une prop `onSubmit` fournie par `LoginPage`.

```jsx
// LoginPage
<LoginForm onSubmit={handleLogin} loading={loading} error={error} />
```

Pourquoi : le formulaire gere la saisie, la page gere la logique reseau et la navigation. Chacun son role.

### 14.8 `useEffect`

`useEffect` execute du code apres le rendu. Dans le projet, il sert a charger les donnees au montage.

```jsx
useEffect(() => {
  fetchTasks();
}, []);
```

Le tableau vide `[]` signifie : « execute une seule fois, quand la page apparait ».

Dans `DashboardPage` :

```jsx
useEffect(() => {
  const loadDashboard = async () => {
    const tasksData = await apiRequest("/api/tasks");
    setTasks(tasksData);

    if (user?.role === "admin") {
      const usersData = await apiRequest("/api/users");
      setUsers(usersData);
    }
  };

  loadDashboard();
}, [user?.role]);
```

Ici la dependance est `user?.role` : si le role change, les donnees sont rechargees.

### 14.9 `useState`

`useState` cree une valeur qui provoque un **re-rendu** quand elle change.

Exemples dans `TasksPage` :

```jsx
const [tasks, setTasks] = useState([]);
const [titre, setTitre] = useState("");
const [description, setDescription] = useState("");
const [statut, setStatut] = useState("À faire");
const [editId, setEditId] = useState(null);
const [filtreStatut, setFiltreStatut] = useState("Tous");
const [error, setError] = useState("");
```

Regle : on ne modifie jamais l'etat directement. On appelle toujours le setter.

```jsx
// correct
setTitre(e.target.value);

// incorrect
titre = e.target.value;
```

### 14.10 Rendu conditionnel

```jsx
{error && <div>{error}</div>}
```

Si `error` est vide, rien ne s'affiche. S'il contient un message, le bloc apparait.

Le ternaire sert a choisir entre deux affichages :

```jsx
{editId ? "Modifier la tache" : "Nouvelle tache"}
```

### 14.11 Listes avec `map`

```jsx
{filteredTasks.map((task) => (
  <div key={task._id}>...</div>
))}
```

`key` doit etre stable et unique. Ici on utilise `_id` de MongoDB. Cela permet a React de savoir quel element a change.

### 14.12 Valeurs derivees

Certaines valeurs n'ont pas besoin d'etat. Elles se calculent a chaque rendu.

```jsx
const filteredTasks =
  filtreStatut === "Tous"
    ? tasks
    : tasks.filter((t) => t.statut === filtreStatut);

const totalTasks = tasks.length;
const completedTasks = tasks.filter((t) => t.statut === "Terminé").length;
```

Pourquoi c'est mieux que `useState` : aucune valeur en double, aucun risque de desynchronisation.

### 14.13 `localStorage`

Le token et l'utilisateur sont stockes dans le navigateur :

```js
localStorage.setItem("token", data.token);
localStorage.setItem("user", JSON.stringify(data.user));
```

Lecture :

```js
const user = JSON.parse(localStorage.getItem("user") || "null");
```

Deconnexion :

```js
localStorage.removeItem("token");
localStorage.removeItem("user");
navigate("/login");
```

`localStorage` survit au rechargement de la page, contrairement a une variable JavaScript.

---

## 15. Le routage et la protection des pages

### 15.1 `App.jsx`

```jsx
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/inscription" element={<SignupPage />} />

  <Route
    path="/taches"
    element={
      <ProtectedRoute>
        <TasksPage />
      </ProtectedRoute>
    }
  />

  <Route
    path="/dashboard"
    element={
      <ProtectedRoute allowedRoles={["moderator", "admin"]}>
        <DashboardPage />
      </ProtectedRoute>
    }
  />

  <Route path="*" element={<Navigate to="/login" replace />} />
</Routes>
```

| URL | Page | Acces |
| --- | --- | --- |
| `/login` | connexion | public |
| `/inscription` | inscription | public |
| `/taches` | taches | connecte |
| `/dashboard` | tableau de bord | moderator, admin |
| toute autre | redirection vers `/login` | - |

### 15.2 `ProtectedRoute`

```jsx
export default function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const rawUser = localStorage.getItem("user");
  const user = rawUser ? JSON.parse(rawUser) : null;

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/taches" replace />;
  }

  return children;
}
```

Trois cas :

1. Pas de token ou pas d'utilisateur : redirection vers la connexion.
2. Role non autorise : redirection vers les taches.
3. Tout est bon : le composant enfant est affiche.

`replace` remplace l'historique au lieu d'ajouter une page, donc le bouton Retour ne ramene pas vers une page interdite.

> Rappel : cette protection est cote navigateur. N'importe qui peut modifier `localStorage`. La vraie protection est le middleware `protect` et `adminOnly` cote serveur.

### 15.3 Redirection apres connexion

```jsx
if (data.user.role === "admin" || data.user.role === "moderator") {
  navigate("/dashboard");
} else {
  navigate("/taches");
}
```

Les staff vont au tableau de bord, les utilisateurs simples a leurs taches.

---

## 16. Etat, effets et valeurs derivees

### 16.1 `TasksPage` en detail

**Etat** : liste des taches, champs du formulaire, identifiant en cours d'edition, filtre, erreur.

**Chargement** :

```jsx
const fetchTasks = async () => {
  try {
    const data = await apiRequest("/api/tasks");
    setTasks(data);
  } catch (err) {
    setError(err.message);
  }
};

useEffect(() => {
  fetchTasks();
}, []);
```

**Creation ou modification** : une seule fonction gere les deux cas.

```jsx
if (editId) {
  await apiRequest(`/api/tasks/${editId}`, {
    method: "PUT",
    body: JSON.stringify({ titre, description, statut }),
  });
} else {
  await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ titre, description, statut }),
  });
}
```

**Edition** : on remplit le formulaire avec les valeurs existantes.

```jsx
const handleEdit = (task) => {
  setEditId(task._id);
  setTitre(task.titre);
  setDescription(task.description || "");
  setStatut(task.statut);
};
```

**Suppression** : appel `DELETE` puis rechargement.

**Filtre** : une valeur derivee, pas un deuxieme tableau.

```jsx
const filteredTasks =
  filtreStatut === "Tous"
    ? tasks
    : tasks.filter((t) => t.statut === filtreStatut);
```

### 16.2 `DashboardPage` en detail

**Chargement** : les taches pour tout le monde, les utilisateurs seulement si admin.

```jsx
const tasksData = await apiRequest("/api/tasks");
setTasks(tasksData);

if (user?.role === "admin") {
  const usersData = await apiRequest("/api/users");
  setUsers(usersData);
}
```

**Statistiques** :

```jsx
const totalTasks = tasks.length;
const aFaireCount = tasks.filter((t) => t.statut === "À faire").length;
const enCoursCount = tasks.filter((t) => t.statut === "En cours").length;
const termineCount = tasks.filter((t) => t.statut === "Terminé").length;
```

Aucune de ces valeurs n'est dans un `useState`, elles sont recalculees a chaque rendu. C'est plus simple et impossible a desynchroniser.

### 16.3 Pourquoi ne pas utiliser `useMemo` ?

Pour ces petites listes, le calcul est instantane. `useMemo` ajouterait de la complexite sans gain reel. C'est un choix de simplicite.

---

## 17. Le client API (`api.js`)

```js
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Erreur lors de la requete serveur");
  }

  return data;
}
```

Ce fichier resout plusieurs problemes d'un coup :

1. **Un seul endroit** pour les appels HTTP.
2. **Ajout automatique** du token, donc pas de risque d'oublier un header.
3. **Gestion uniforme des erreurs** : le composant recoit un `Error` avec le message du serveur.
4. **URL relative** : `/api/...` grace au proxy Vite, donc pas de `http://localhost:5000` code en dur.

### Le proxy Vite

```js
server: {
  proxy: {
    "/api": {
      target: "http://localhost:5000",
      changeOrigin: true,
    },
  },
},
```

En developpement, le frontend tourne sur `5173` et le backend sur `5000`. Sans proxy, le navigateur considere que ce sont deux origines differentes et applique CORS. Avec le proxy, `/api/tasks` est envoye a `5173` puis relaye en coulisses vers `5000`. Cela simplifie le developpement.

---

## 18. Le style Apple

L'interface a ete restylee dans un esprit Apple : clair, calme, arrondi, avec du verre depoli.

| Element | Valeur |
| --- | --- |
| Fond general | `#f5f5f7` |
| Texte principal | `#1d1d1f` |
| Texte secondaire | `#6e6e73` |
| Bleu d'action | `#0071e3` |
| Vert de succes | `#34c759` |
| Rouge d'erreur | `#d70015` |
| Police | systeme, SF Pro en priorite |
| Cartes | blanc translucide, flou, bordure fine, ombre douce |
| Boutons | pilule (`rounded-full`) |

La carte reutilisable est definie dans `index.css` :

```css
.glass-card {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 1.25rem;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 12px 32px rgba(0, 0, 0, 0.06);
}
```

Pourquoi `backdrop-filter` : il floute ce qui se trouve derriere la carte, ce qui donne l'effet « verre » typique de macOS et iOS.

Le fond anime (`AnimatedBackground`) utilise de grands cercles flous tres peu opaques. Ils restent discrets et ne genent pas la lecture.

---

## 19. Codes HTTP et gestion des erreurs

| Situation | Code | Signification |
| --- | --- | --- |
| Lecture ou modification reussie | 200 | OK |
| Creation reussie | 201 | Created |
| Champ manquant, id mal forme, validation echouee | 400 | Bad Request |
| Token absent, invalide, expire, identifiants faux | 401 | Unauthorized |
| Role insuffisant | 403 | Forbidden |
| Tache introuvable ou appartenant a quelqu'un d'autre | 404 | Not Found |
| Email deja utilise | 409 | Conflict |
| Erreur inattendue du serveur | 500 | Internal Server Error |

### Comment le frontend affiche une erreur

Le serveur renvoie :

```json
{ "message": "Identifiants invalides" }
```

`api.js` transforme cela en `Error("Identifiants invalides")`. La page attrape l'erreur et la met dans l'etat `error`. Le formulaire affiche une banniere rouge.

```jsx
{error && (
  <div className="rounded-xl border border-[#d70015]/15 bg-[#fff1f0] px-4 py-2.5 text-sm text-[#d70015]">
    {error}
  </div>
)}
```

---

## 20. Tests et scenarios de demonstration

### 20.1 Matrice de tests

| Test | Commande | Attendu |
| --- | --- | --- |
| API vivante | `GET /api/health` | 200 |
| Signup valide | `POST /auth/signup` | 201 + token |
| Signup sans nom | `POST /auth/signup` sans `nom` | 400 |
| Signup email deja pris | deux fois le meme email | 409 |
| Signup admin interdit | `role: "admin"` avec `ALLOW_ADMIN_SIGNUP=false` | 403 |
| Login valide | bon email + bon mot de passe | 200 |
| Login mauvais mot de passe | mauvais mot de passe | 401 |
| Login email inconnu | email absent de la base | 401 |
| Taches sans token | `GET /tasks` | 401 |
| Taches avec token bidon | `Authorization: Bearer abc` | 401 |
| Id mal forme | `PUT /tasks/123` | 400 |
| Tache inexistante | `DELETE /tasks/<id inconnu>` | 404 |
| User B lit la tache de User A | `GET /tasks` avec token B | ne voit pas la tache de A |
| User B modifie la tache de A | `PUT /tasks/<id de A>` | 404 |
| Moderator voit toutes les taches | `GET /tasks` | tableau complet |
| User appelle `/users` | `GET /users` | 403 |
| Moderator appelle `/users` | `GET /users` | 403 |
| Admin appelle `/users` | `GET /users` | 200 |

### 20.2 Scenario de demo en 10 etapes

1. Ouvrir `/inscription` et creer `alice@equipe.fr`.
2. On arrive sur `/taches`. Ajouter « Preparer la demo ».
3. Modifier la tache en « Terminé ».
4. Filtrer sur « Terminé » pour montrer le filtre.
5. Se deconnecter.
6. Dans Postman, creer `mona@equipe.fr` avec `role: "moderator"`, puis `adam@equipe.fr` avec `role: "admin"`.
7. Se connecter avec Mona : elle arrive sur le dashboard et voit les taches d'Alice.
8. Se connecter avec Adam : il voit le dashboard et la liste des utilisateurs.
9. Montrer que Mona ne peut pas appeler `/api/users` (403).
10. Ouvrir MongoDB Compass et montrer le hash bcrypt dans `users` et le lien `owner` dans `tasks`.

### 20.3 Verifier la confidentialite en direct

Avec Postman :

1. Prendre le token d'Alice et creer une tache. Noter son `_id`.
2. Prendre le token d'un deuxieme utilisateur `bob`.
3. Appeler `PUT /api/tasks/<id d'Alice>` avec le token de Bob.
4. Resultat : **404**. La tache n'est pas modifiee.

C'est la preuve que le filtre `owner` fonctionne meme si l'attaquant connait l'identifiant.

---

## 21. Lancer le projet

### 21.1 Prerequis

- Node.js 20 ou plus.
- MongoDB (Docker, installation locale ou Atlas).
- Postman pour creer les comptes staff.

### 21.2 Demarrer MongoDB avec Docker

```cmd
docker start ma-liste-mongo
```

Si le conteneur n'existe pas encore :

```cmd
docker run -d --name ma-liste-mongo -p 27017:27017 mongo:7
```

### 21.3 Demarrer le backend

```cmd
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet\backend"
npm install
npm run dev
```

Sortie attendue :

```
MongoDB connecté : 127.0.0.1
API démarrée sur http://localhost:5000
```

Si vous voyez `ECONNREFUSED 127.0.0.1:27017`, MongoDB n'est pas demarre.

### 21.4 Demarrer le frontend

Dans un deuxieme terminal :

```cmd
cd "C:\Users\ASUS\Desktop\3rd year\Full\Projet\frontend"
npm install
npm run dev
```

Ouvrir l'URL affichee, en general `http://localhost:5173`.

### 21.5 Comptes de test

- `user` : via l'interface `/inscription`.
- `moderator` et `admin` : via Postman, avec un champ `role`.

### 21.6 Build de production

```cmd
cd frontend
npm run build
npm run preview
```

---

## 22. Verifier la base de donnees

### 22.1 Avec MongoDB Compass

1. Se connecter a `mongodb://127.0.0.1:27017`.
2. Ouvrir la base **`ttm_db`**.
3. Collections : `users` et `tasks`.

Verifier :

- `users.password` commence par `$2b$` (jamais le mot de passe en clair) ;
- `tasks.owner` contient l'`_id` d'un utilisateur ;
- `createdAt` et `updatedAt` existent sur les deux collections ;
- `email` est unique.

### 22.2 Avec mongosh

```js
use ttm_db
show collections
db.users.find().pretty()
db.tasks.find().pretty()
db.users.countDocuments()
db.tasks.countDocuments({ statut: "Terminé" })
db.users.findOne({ email: "alice@equipe.fr" })
```

### 22.3 Avec Docker

```cmd
docker exec -it ma-liste-mongo mongosh ttm_db
```

---

## 23. Limites actuelles et ameliorations

Le projet est complet pour un TP, mais il est honnete d'identifier ses limites.

| Limite | Pourquoi | Amelioration possible |
| --- | --- | --- |
| Le role `moderator` n'est pas protege a l'inscription | seul `admin` est verifie | ajouter un controle serveur ou une route admin dediee |
| Le token reste valable 7 jours | simplicite | access token court + refresh token |
| Le role du token n'est pas recharge en base | performance | verifier le role en base sur les routes sensibles |
| Pas de pagination | petites listes | `limit` et `skip` |
| Pas de tests automatises | temps | Jest + Supertest, Vitest pour React |
| `cors()` accepte toutes les origines | developpement | `cors({ origin: "http://localhost:5173" })` |
| Pas de validation avancee | niveau TP | Zod ou express-validator |
| Pas de rate limiting | niveau TP | express-rate-limit sur `/auth` |
| Le token est dans `localStorage` | simplicite | cookie httpOnly + SameSite |

---

## 24. Glossaire

| Terme | Definition |
| --- | --- |
| SPA | Single Page Application, une seule page HTML, navigation en JavaScript |
| REST | style d'API organise autour de ressources et de verbes HTTP |
| CRUD | Create, Read, Update, Delete |
| Endpoint | URL + methode HTTP qui expose une action |
| Route | association d'un chemin a un traitement |
| Middleware | fonction `(req, res, next)` executee avant le controller |
| Controller | fonction qui contient la logique d'un endpoint |
| Model | objet Mongoose qui represente une collection |
| Schema | forme et regles de validation des documents |
| Document | un enregistrement MongoDB |
| Collection | groupe de documents |
| ObjectId | identifiant MongoDB de 24 caracteres hexadecimaux |
| ODM | Object Data Modeling, ici Mongoose |
| Reference | champ qui pointe vers l'`_id` d'un autre document |
| `populate` | remplace une reference par le document correspondant |
| Index unique | empeche deux documents d'avoir la meme valeur |
| Timestamps | `createdAt` et `updatedAt` automatiques |
| JWT | token signe contenant des donnees et une expiration |
| Bearer token | format `Authorization: Bearer <token>` |
| Stateless | le serveur ne stocke pas de session |
| Hash | transformation irreversible |
| Salt | alea ajoute avant hachage |
| Salt rounds | cout de calcul de bcrypt |
| CORS | regle navigateur sur les requetes entre origines |
| Proxy | relais d'un serveur vers un autre |
| Variable d'environnement | configuration lue dans `.env` |
| Enum | champ limite a une liste de valeurs |
| Multi-tenant | donnees isolees par proprietaire |
| Protected route | route qui redirige si non autorise |
| Etat (state) | donnee React qui provoque un re-rendu |
| Props | donnees recues par un composant |
| Hook | fonction React comme `useState` ou `useEffect` |
| Composant controle | champ dont la valeur vient de l'etat |
| Valeur derivee | valeur calculee pendant le rendu |

---

## 25. Script de presentation et questions du professeur

### 25.1 Plan de presentation en 7 minutes

1. **Le probleme** (30 s) : une equipe a besoin d'un espace commun pour suivre ses taches, avec des droits differents.
2. **Les acteurs** (45 s) : user voit ses taches, moderator voit tout, admin voit tout et gere les comptes.
3. **La demo** (3 min) : inscription, creation d'une tache, modification, filtre, connexion moderator, dashboard, liste des utilisateurs.
4. **L'architecture** (1 min 30) : React, Express, MongoDB, et le role de chaque dossier.
5. **La securite** (1 min 30) : hash bcrypt, JWT, `protect` et `adminOnly`, filtre `owner`.
6. **La base** (30 s) : deux collections, une reference `owner`, un `populate`.

### 25.2 Questions probables et reponses courtes

**Pourquoi avoir separe le backend et le frontend ?**
Pour que l'API soit independante de l'interface. On peut la consommer depuis un mobile ou Postman. Chacun peut evoluer separement.

**Qu'est-ce qu'un middleware et pourquoi le dossier `middleware` ?**
C'est une fonction executee avant le controller. `middleware/auth.js` centralise la verification du token et du role pour ne pas la repeter dans chaque route.

**Pourquoi le dossier s'appelle `models` et pas `schemas` ?**
Le schema est la definition, le model est l'objet utilisable qui donne les methodes (`find`, `create`, `findOneAndUpdate`). On exporte des models.

**Ou est stocke le mot de passe ?**
Dans `users.password`, sous forme de hash bcrypt. Jamais en clair.

**Pourquoi bcrypt et pas SHA ?**
SHA est rapide, donc facile a attaquer. bcrypt est volontairement lent et reglable.

**Comment empechez-vous un utilisateur de voir les taches des autres ?**
Chaque requete est filtree par `owner: req.user.id` quand le role est `user`. Le serveur ne fait jamais confiance au client.

**Que se passe-t-il si quelqu'un modifie son `localStorage` ?**
Il peut afficher une page, mais le serveur refuse la requete : `protect` verifie la signature du token et `adminOnly` verifie le role.

**Difference entre 401 et 403 ?**
401 : non authentifie, le serveur ne sait pas qui vous etes. 403 : authentifie mais pas autorise.

**A quoi sert `populate` ?**
A remplacer l'`_id` du proprietaire par ses informations, pour afficher son nom. C'est un JOIN cote ODM.

**Comment le frontend connait l'URL de l'API ?**
Il utilise des chemins relatifs `/api/...`. Vite les relaie vers `localhost:5000` grace au proxy.

**Le token peut-il etre vole ?**
Oui, c'est une limite de `localStorage`. En production on utiliserait un cookie `httpOnly` et HTTPS.

**Que se passe-t-il apres 7 jours ?**
Le token expire, `jwt.verify` leve une erreur, `protect` renvoie 401, l'utilisateur doit se reconnecter.

**Pourquoi `select: false` sur le mot de passe ?**
Pour qu'aucune requete ordinaire ne puisse renvoyer le hash par accident. Seul le login le demande explicitement.

**Comment ajouteriez-vous une nouvelle fonctionnalite, par exemple des commentaires ?**
Un modele `Comment` avec une reference vers `Task`, un controller, des routes, et un composant React. La structure en couches fait que le reste ne change pas.

### 25.3 Phrase de conclusion

« Le projet separe clairement l'interface, la logique metier et les donnees. La securite repose sur trois piliers : le hash bcrypt pour les mots de passe, le JWT pour identifier l'utilisateur, et un filtre par proprietaire pour isoler les taches. »

---

## 26. Checklist finale

- [ ] MongoDB demarre, base `ttm_db` visible dans Compass.
- [ ] `npm run dev` dans `backend/` affiche la connexion MongoDB et l'API.
- [ ] `npm run dev` dans `frontend/` affiche la page de connexion.
- [ ] Inscription d'un `user` puis redirection vers `/taches`.
- [ ] Creation, modification, suppression et filtre des taches.
- [ ] Connexion `moderator` ou `admin` puis redirection vers `/dashboard`.
- [ ] L'admin voit la liste des utilisateurs.
- [ ] Un `user` ne peut pas voir ni modifier la tache d'un autre.
- [ ] `GET /api/users` renvoie 403 pour user et moderator, 200 pour admin.
- [ ] Le hash dans `users.password` commence par `$2b$`.
- [ ] `.env` n'est pas commite.
- [ ] `npm run build` reussit dans `frontend/`.
