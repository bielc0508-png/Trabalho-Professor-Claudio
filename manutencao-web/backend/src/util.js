'use strict';

/**
 * Erro com código HTTP. Quando lançado em uma rota, o tratador de erros do app.js
 * responde com esse status e a mensagem em JSON ({ "error": "..." }).
 */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Formata um Date como AAAA-MM-DD (horário local).
 */
const fmt = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Data de hoje no formato AAAA-MM-DD (horário local). */
const hoje = () => fmt(new Date());

/** Soma dias a uma data AAAA-MM-DD. */
function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  return fmt(new Date(a, m - 1, d + dias));
}

/**
 * Confere se o texto é uma data real no formato AAAA-MM-DD (rejeita, por exemplo, 2026-02-30).
 * @param {*} s valor a conferir
 * @returns {boolean}
 */
function dataValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Valida e devolve a data AAAA-MM-DD; se vazia e opcional, devolve null. */
function exigirData(valor, campo, opcional = false) {
  if (valor === undefined || valor === null || valor === '') {
    if (opcional) return null;
    throw new HttpError(400, `Informe ${campo}.`);
  }
  if (!dataValida(valor)) throw new HttpError(400, `${campo} inválida. Use o formato AAAA-MM-DD.`);
  return valor;
}

/**
 * Exige um texto não vazio e devolve o valor sem espaços nas pontas.
 * @param {*} valor valor recebido
 * @param {string} campo nome do campo, usado na mensagem de erro
 * @throws {HttpError} 400 se estiver vazio
 */
function exigirTexto(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) throw new HttpError(400, `Informe ${campo}.`);
  return valor.trim();
}

/**
 * Exige um número inteiro dentro de um intervalo.
 * @param {*} valor valor recebido
 * @param {string} campo nome do campo, usado na mensagem de erro
 * @param {{min?: number, max?: number, opcional?: boolean}} [opcoes] limites; se opcional, vazio devolve null
 * @throws {HttpError} 400 se não for inteiro ou estiver fora do intervalo
 */
function exigirInteiro(valor, campo, { min = 0, max = Number.MAX_SAFE_INTEGER, opcional = false } = {}) {
  if (valor === undefined || valor === null || valor === '') {
    if (opcional) return null;
    throw new HttpError(400, `Informe ${campo}.`);
  }
  const n = Number(valor);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${campo} inválido(a).`);
  }
  return n;
}

/**
 * Exige um número (aceita vírgula decimal) e arredonda para 2 casas.
 * @throws {HttpError} 400 se não for número ou for menor que o mínimo
 */
function exigirNumero(valor, campo, { min = 0 } = {}) {
  const n = typeof valor === 'string' ? Number(valor.replace(',', '.')) : Number(valor);
  if (valor === undefined || valor === null || valor === '' || !Number.isFinite(n) || n < min) {
    throw new HttpError(400, `${campo} inválido(a).`);
  }
  return Math.round(n * 100) / 100;
}

module.exports = { HttpError, hoje, somarDias, dataValida, exigirData, exigirTexto, exigirInteiro, exigirNumero };
