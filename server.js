const express = require('express');
const sqlite3 = require('sqlite3').verbose();

// Initialisation de l'application
const app = express();
const PORT = 3000;

// Middleware IMPORTANT - doit être avant les routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Base de données
const db = new sqlite3.Database('./blog.db', (err) => {
    if (err) {
        console.error('❌ Erreur DB:', err.message);
    } else {
        console.log('✅ Base de données connectée');
        db.run(`CREATE TABLE IF NOT EXISTS articles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT,
            author TEXT NOT NULL,
            date TEXT NOT NULL,
            category TEXT,
            tags TEXT
        )`, (err) => {
            if (err) console.error('Erreur création table:', err);
            else console.log('✅ Table articles prête');
        });
    }
});

// Route racine
app.get('/', (req, res) => {
    res.json({ 
        message: 'API Blog - Prête', 
        status: 'running',
        endpoints: [
            'POST /api/articles',
            'GET /api/articles', 
            'GET /api/articles/:id',
            'PUT /api/articles/:id',
            'DELETE /api/articles/:id',
            'GET /api/articles/search?query='
        ]
    });
});

// Créer un article
app.post('/api/articles', (req, res) => {
    console.log('Body reçu:', req.body); // Pour debug
    
    const { title, content, author, category, tags } = req.body;
    const date = new Date().toISOString().split('T')[0];
    const tagsString = Array.isArray(tags) ? tags.join(',') : tags;

    if (!title || !author) {
        return res.status(400).json({ error: 'Titre et auteur requis' });
    }

    db.run(
        'INSERT INTO articles (title, content, author, date, category, tags) VALUES (?, ?, ?, ?, ?, ?)',
        [title, content || '', author, date, category || '', tagsString || ''],
        function(err) {
            if (err) {
                console.error('Erreur insertion:', err);
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ 
                id: this.lastID, 
                message: 'Article créé avec succès',
                article: { id: this.lastID, title, author, date, category }
            });
        }
    );
});

// Lister tous les articles
app.get('/api/articles', (req, res) => {
    db.all('SELECT * FROM articles ORDER BY date DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        rows = rows.map(row => ({ 
            ...row, 
            tags: row.tags ? row.tags.split(',') : [] 
        }));
        res.json(rows);
    });
});

// Récupérer un article par ID
app.get('/api/articles/:id', (req, res) => {
    db.get('SELECT * FROM articles WHERE id = ?', [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Article non trouvé' });
        row.tags = row.tags ? row.tags.split(',') : [];
        res.json(row);
    });
});

// Modifier un article
app.put('/api/articles/:id', (req, res) => {
    const { title, content, category, tags } = req.body;
    const tagsString = Array.isArray(tags) ? tags.join(',') : tags;
    
    let updates = [];
    let params = [];
    
    if (title) {
        updates.push('title = ?');
        params.push(title);
    }
    if (content !== undefined) {
        updates.push('content = ?');
        params.push(content);
    }
    if (category !== undefined) {
        updates.push('category = ?');
        params.push(category);
    }
    if (tagsString !== undefined) {
        updates.push('tags = ?');
        params.push(tagsString);
    }
    
    if (updates.length === 0) {
        return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
    }
    
    params.push(req.params.id);
    const sql = `UPDATE articles SET ${updates.join(', ')} WHERE id = ?`;
    
    db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Article non trouvé' });
        res.json({ message: 'Article modifié avec succès' });
    });
});

// Supprimer un article
app.delete('/api/articles/:id', (req, res) => {
    db.run('DELETE FROM articles WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Article non trouvé' });
        res.json({ message: 'Article supprimé avec succès' });
    });
});

// Rechercher des articles
app.get('/api/articles/search', (req, res) => {
    const query = req.query.query;
    if (!query) {
        return res.status(400).json({ error: 'Le paramètre query est requis' });
    }

    const searchTerm = `%${query}%`;
    db.all(
        'SELECT * FROM articles WHERE title LIKE ? OR content LIKE ? ORDER BY date DESC',
        [searchTerm, searchTerm],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            rows = rows.map(row => ({ 
                ...row, 
                tags: row.tags ? row.tags.split(',') : [] 
            }));
            res.json(rows);
        }
    );
});

// Middleware pour les routes non trouvées
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.url} non trouvée` });
});

// Middleware pour les erreurs
app.use((err, req, res, next) => {
    console.error('Erreur:', err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
});

// Démarrer le serveur
app.listen(PORT, () => {
    console.log('\n==================================================');
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log('==================================================');
    console.log('📝 Pour tester:');
    console.log(`   curl http://localhost:${PORT}/`);
    console.log(`   curl -X POST http://localhost:${PORT}/api/articles -H "Content-Type: application/json" -d "{\\"title\\":\\"Test\\",\\"author\\":\\"Moi\\"}"`);
    console.log('==================================================\n');
});