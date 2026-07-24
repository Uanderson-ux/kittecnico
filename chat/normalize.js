/**
 * normalize.js - Utilitário de normalização de texto para o motor de busca local do Chat.
 */

/**
 * Converte o texto para minúsculas, remove acentos, pontuação, emojis e espaços múltiplos.
 * @param {string} text - Texto bruto a ser normalizado.
 * @returns {string} Texto normalizado.
 */
export function normalizeText(text) {
  if (typeof text !== 'string') return '';
  
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove todos os acentos
    .replace(/[^\w\s]/gi, "")         // Remove pontuações, caracteres especiais e emojis, mantendo letras, números e espaços
    .replace(/\s+/g, " ")            // Colapsa espaços múltiplos em apenas um espaço
    .trim();
}
