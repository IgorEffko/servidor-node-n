const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');


const app = express();
const port = 3000;

// Use o cors
app.use(cors());

// Middleware para o Express enternder JSON no corpo da requisição (req.body)
app.use(express.json());


// 1. Configura a conexão com o MySQL
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
    password: '',
    database: 'infoportal_supa'
});

// Conecta ao banco de dados
connection.connect((err) => {
    if (err) {
      console.error('Erro ao conectar ao MySQL: ', err.stack );
      return;
    }
    console.log('Conectado ao MySQL com sucesso!');

    // Cria a tabela 'alunos'  caso ela não exista
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS alunos(
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL
      )`;
      connection.query( createTableQuery, (err) => {
        if (err) {
          console.error('Erro ao criar tabela: ', err.stack );
          return;
        }
      } );


      // Tabela 'noticias' (RF04)
      const createNoticiasTableQuery = `
        CREATE TABLE IF NOT EXISTS noticias(
          id INT AUTO_INCREMENT PRIMARY KEY,
          titulo VARCHAR(255) NOT NULL,
          conteudo TEXT NOT NULL,
          midia_url VARCHAR(255),
          status VARCHAR(50) DEFAULT 'rascunho',
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`;

      connection.query(createNoticiasTableQuery, (err) => {
        if (err) {
          console.error('Erro ao criar tabela: ', err.stack);
          return;
        }
      });


});



app.get('/alunos', (req, res) => {
  connection.query('SELECT * FROM alunos', (err, results) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao buscar alunos'});
    }
    res.json(results);
  });
});


app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}/`);
});

//=========================================================================================================
// Redigir/Criar notícia (com mídia anexada)
app.post('/noticias', (req, res) => {
  const { titulo, conteudo, midia_url, status } = req.body;
  const statusNoticia = status || 'rascunho';

  const query = 'INSERT INTO noticias (titulo, conteudo, midia_url, status) VALUES (?, ?, ?, ?)';

  connection.query(query, [titulo, conteudo, midia_url, statusNoticia], (err, results) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao criar noticia'});
    }
    res.status(201).json({ id: results.insertId, titulo, conteudo, midia_url, status: statusNoticia });
  });
});

// Editar notícia
app.put('/noticias/:id', (req, res) => {
  const { id } = req.params;
  const { titulo, conteudo, midia_url } = req.body;

  const query = 'UPDATE noticias SET titulo = ?, conteudo = ?, midia_url = ? WHERE id = ?';

  connection.query(query, [titulo, conteudo, midia_url, id], (err) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao atualizar noticia'});
    }
    res.json({ mensagem: 'Notícia atualizada com sucesso'});
  });
});

// Controle do ciclo de vida (Alterar status: 'rascunho', 'publicado', 'arquivado')
app.patch('/noticias/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const query = 'UPDATE noticias SET status = ? WHERE id = ?';

  connection.query(query, [status, id], (err) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao alterar status da noticia'});
    }
    res.json({ mensagem: 'Status da notícia atualizado com sucesso'});
  });
});