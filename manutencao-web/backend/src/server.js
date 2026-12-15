'use strict';
/**
 * Ponto de entrada do backend: abre o banco SQLite, monta o app Express e começa a escutar na porta configurada.
 * Uso: npm start
 */
const config = require('./config');
const { abrirBanco } = require('./db');
const { criarApp } = require('./app');

const db = abrirBanco(config.arquivoBanco);
criarApp({ db, jwtSecret: config.carregarSegredo(), pastaUploads: config.pastaUploads }).listen(config.porta, () => {
  console.log(`Sistema de Controle de Manutenção de Veículos rodando em http://localhost:${config.porta}`);
  console.log(`Banco de dados: ${config.arquivoBanco}`);
});
