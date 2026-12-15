'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { HttpError, exigirTexto } = require('./util');

/** Middleware que exige o cabeçalho Authorization: Bearer <token> e define req.userId. */
function exigirLogin(segredo) {
  return (req, res, next) => {
    const cab = req.headers.authorization || '';
    const token = cab.startsWith('Bearer ') ? cab.slice(7) : null;
    if (!token) return next(new HttpError(401, 'Faça login para continuar.'));
    try {
      req.userId = jwt.verify(token, segredo).sub;
      next();
    } catch {
      next(new HttpError(401, 'Sessão inválida ou expirada. Entre novamente.'));
    }
  };
}

/** Rotas de cadastro e login (RF01). */
function rotasAuth(db, segredo) {
  const r = express.Router();

  /**
   * Gera o token JWT (validade de 7 dias) do usuário.
   */
  const gerarToken = (u) => jwt.sign({ sub: u.id }, segredo, { expiresIn: '7d' });
  /**
   * Dados do usuário que podem ir para o navegador (nunca inclui o hash da senha).
   */
  const publico = (u) => ({ id: u.id, name: u.name, email: u.email });

  /**
   * POST /api/auth/register - cria a conta (RF01).
   * Valida nome, e-mail e senha (mínimo de 6 caracteres) e guarda a senha com bcrypt.
   * Responde 201 com o token, ou 400/409 em caso de dados inválidos ou e-mail já cadastrado.
   */
  r.post('/register', (req, res) => {
    const name = exigirTexto(req.body.name, 'o nome');
    const email = exigirTexto(req.body.email, 'o e-mail').toLowerCase();
    const senha = req.body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Informe um e-mail válido.');
    if (typeof senha !== 'string' || senha.length < 6) throw new HttpError(400, 'A senha deve ter pelo menos 6 caracteres.');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new HttpError(409, 'E-mail já cadastrado.');
    const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, bcrypt.hashSync(senha, 10));
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ token: gerarToken(u), user: publico(u) });
  });

  /**
   * POST /api/auth/login - autentica por e-mail e senha (RF01). Responde 401 se estiverem incorretos.
   */
  r.post('/login', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!u || !bcrypt.compareSync(String(req.body.password || ''), u.password_hash)) {
      throw new HttpError(401, 'E-mail ou senha incorretos.');
    }
    res.json({ token: gerarToken(u), user: publico(u) });
  });

  return r;
}

module.exports = { exigirLogin, rotasAuth };
