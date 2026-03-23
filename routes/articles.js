const express = require('express');
const router = express.Router();
const db = require('../database');


//  Créer un article
router.post('/', (req, res) => {
    const { titre, contenu, auteur, date, categorie, tags } = req.body;

    if (!titre || !contenu || !auteur) {
        return res.status(400).json({ message: "Champs obligatoires manquants" });
    }

    const query = `
        INSERT INTO articles (titre, contenu, auteur, date, categorie, tags)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(query, [titre, contenu, auteur, date, categorie, tags], function(err) {
        if (err) return res.status(500).json(err);

        res.status(201).json({ message: "Article créé", id: this.lastID });
    });
});


// Lire tous les articles
router.get('/', (req, res) => {
    db.all("SELECT * FROM articles", [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
    });
});


// Lire un article par ID
router.get('/:id', (req, res) => {
    db.get("SELECT * FROM articles WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json(err);
        if (!row) return res.status(404).json({ message: "Article non trouvé" });

        res.json(row);
    });
});


//  Modifier un article
router.put('/:id', (req, res) => {
    const { titre, contenu, categorie, tags } = req.body;

    const query = `
        UPDATE articles
        SET titre = ?, contenu = ?, categorie = ?, tags = ?
        WHERE id = ?
    `;

    db.run(query, [titre, contenu, categorie, tags, req.params.id], function(err) {
        if (err) return res.status(500).json(err);
        if (this.changes === 0)
            return res.status(404).json({ message: "Article non trouvé" });

        res.json({ message: "Article modifié" });
    });
});


// Supprimer un article
router.delete('/:id', (req, res) => {
    db.run("DELETE FROM articles WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json(err);
        if (this.changes === 0)
            return res.status(404).json({ message: "Article non trouvé" });

        res.json({ message: "Article supprimé" });
    });
});


// Rechercher un article
router.get('/search/:query', (req, res) => {
    const search = `%${req.params.query}%`;

    db.all(
        "SELECT * FROM articles WHERE titre LIKE ? OR contenu LIKE ?",
        [search, search],
        (err, rows) => {
            if (err) return res.status(500).json(err);
            res.json(rows);
        }
    );
});

module.exports = router;