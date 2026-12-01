
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// ==========================================
// CONEXÃO COM MYSQL
// ==========================================

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'infoportal_supa'
});

connection.connect((err) => {
    if (err) {
        console.error('Erro ao conectar ao MySQL:', err);
        return;
    }

    console.log('Conectado ao MySQL com sucesso!');

    // Tabela alunos
    connection.query(`
        CREATE TABLE IF NOT EXISTS alunos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL
        )
    `);

    // Tabela noticias - RF04
    connection.query(`
        CREATE TABLE IF NOT EXISTS noticias (
            id INT AUTO_INCREMENT PRIMARY KEY,
            titulo VARCHAR(255) NOT NULL,
            conteudo TEXT NOT NULL,
            midia_url VARCHAR(255),
            status VARCHAR(50) DEFAULT 'rascunho',
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Tabela jornalistas - RF02
    connection.query(`
        CREATE TABLE IF NOT EXISTS jornalistas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            mtr VARCHAR(50) NOT NULL UNIQUE,
            biografia TEXT,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Erro ao criar tabela jornalistas:', err);
        } else {
            console.log('Tabela jornalistas pronta!');
        }
    });
});

// ==========================================
// RF02 - PERFIL PROFISSIONAL DOS JORNALISTAS
// ==========================================

// Cadastrar jornalista
app.post('/jornalistas', (req, res) => {
    const { nome, email, mtr, biografia } = req.body;

    if (!nome || !email || !mtr) {
        return res.status(400).json({
            erro: 'Nome, e-mail e MTR são obrigatórios.'
        });
    }

    const query = `
        INSERT INTO jornalistas (nome, email, mtr, biografia)
        VALUES (?, ?, ?, ?)
    `;

    connection.query(
        query,
        [nome, email, mtr, biografia || null],
        (err, results) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        erro: 'Este e-mail ou MTR já está cadastrado.'
                    });
                }

                console.error(err);

                return res.status(500).json({
                    erro: 'Erro ao cadastrar jornalista.'
                });
            }

            res.status(201).json({
                mensagem: 'Jornalista cadastrado com sucesso!',
                id: results.insertId
            });
        }
    );
});

// Listar jornalistas
app.get('/jornalistas', (req, res) => {
    connection.query(
        'SELECT * FROM jornalistas ORDER BY id DESC',
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    erro: 'Erro ao buscar jornalistas.'
                });
            }

            res.json(results);
        }
    );
});

// Consultar jornalista pelo ID
app.get('/jornalistas/:id', (req, res) => {
    const { id } = req.params;

    connection.query(
        'SELECT * FROM jornalistas WHERE id = ?',
        [id],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    erro: 'Erro ao consultar jornalista.'
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    erro: 'Jornalista não encontrado.'
                });
            }

            res.json(results[0]);
        }
    );
});

// Editar perfil profissional
app.put('/jornalistas/:id', (req, res) => {
    const { id } = req.params;
    const { nome, email, mtr, biografia } = req.body;

    if (!nome || !email || !mtr) {
        return res.status(400).json({
            erro: 'Nome, e-mail e MTR são obrigatórios.'
        });
    }

    const query = `
        UPDATE jornalistas
        SET nome = ?, email = ?, mtr = ?, biografia = ?
        WHERE id = ?
    `;

    connection.query(
        query,
        [nome, email, mtr, biografia || null, id],
        (err, results) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        erro: 'Este e-mail ou MTR já pertence a outro jornalista.'
                    });
                }

                console.error(err);

                return res.status(500).json({
                    erro: 'Erro ao atualizar perfil.'
                });
            }

            if (results.affectedRows === 0) {
                // Verifica se o jornalista existe mesmo sem alterações
                connection.query(
                    'SELECT id FROM jornalistas WHERE id = ?',
                    [id],
                    (erro, registros) => {
                        if (erro) {
                            return res.status(500).json({
                                erro: 'Erro ao verificar jornalista.'
                            });
                        }

                        if (registros.length === 0) {
                            return res.status(404).json({
                                erro: 'Jornalista não encontrado.'
                            });
                        }

                        res.json({
                            mensagem: 'Perfil atualizado com sucesso!'
                        });
                    }
                );

                return;
            }

            res.json({
                mensagem: 'Perfil atualizado com sucesso!'
            });
        }
    );
});

// ==========================================
// RF04 - NOTÍCIAS
// ==========================================

// Listar alunos (rota existente)
app.get('/alunos', (req, res) => {
    connection.query('SELECT * FROM alunos', (err, results) => {
        if (err) {
            return res.status(500).json({
                erro: 'Erro ao buscar alunos'
            });
        }

        res.json(results);
    });
});

// Criar notícia
app.post('/noticias', (req, res) => {
    const { titulo, conteudo, midia_url, status } = req.body;
    const statusNoticia = status || 'rascunho';

    const query = `
        INSERT INTO noticias (titulo, conteudo, midia_url, status)
        VALUES (?, ?, ?, ?)
    `;

    connection.query(
        query,
        [titulo, conteudo, midia_url, statusNoticia],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    erro: 'Erro ao criar notícia'
                });
            }

            res.status(201).json({
                id: results.insertId,
                titulo,
                conteudo,
                midia_url,
                status: statusNoticia
            });
        }
    );
});

// Editar notícia
app.put('/noticias/:id', (req, res) => {
    const { id } = req.params;
    const { titulo, conteudo, midia_url } = req.body;

    const query = `
        UPDATE noticias
        SET titulo = ?, conteudo = ?, midia_url = ?
        WHERE id = ?
    `;

    connection.query(
        query,
        [titulo, conteudo, midia_url, id],
        (err) => {
            if (err) {
                return res.status(500).json({
                    erro: 'Erro ao atualizar notícia'
                });
            }

            res.json({
                mensagem: 'Notícia atualizada com sucesso'
            });
        }
    );
});

// Alterar status da notícia
app.patch('/noticias/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const query = 'UPDATE noticias SET status = ? WHERE id = ?';

    connection.query(query, [status, id], (err) => {
        if (err) {
            return res.status(500).json({
                erro: 'Erro ao alterar status da notícia'
            });
        }

        res.json({
            mensagem: 'Status da notícia atualizado com sucesso'
        });
    });
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}/`);
});
