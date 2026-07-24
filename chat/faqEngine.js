/**
 * faqEngine.js - Gerenciador local de carregamento e busca do FAQ.
 */

import { findBestIntent } from './matcher.js';

let faqData = null;

/**
 * Inicializa o motor de FAQ carregando o faq.json localmente
 */
export async function initFaqEngine() {
  if (faqData) return;
  
  try {
    const faqUrl = new URL('../knowledge/faq.json', import.meta.url).href;
    const response = await fetch(faqUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    faqData = await response.json();
  } catch (err) {
    console.error('Falha ao carregar faq.json localmente no cliente:', err);
    faqData = [];
  }
}

/**
 * Retorna a resposta e a pergunta de acompanhamento correspondente à dúvida do usuário.
 * @param {string} query - Pergunta do usuário.
 * @returns {Object} Resposta estruturada { response, followup }.
 */
export function getReply(query) {
  if (!faqData || faqData.length === 0) {
    return {
      response: "Olá! Estou carregando minha base de dados de dúvidas frequentes. Por favor, envie sua pergunta novamente em instantes.",
      followup: "Quer tentar enviar agora?"
    };
  }

  const matchedIntent = findBestIntent(query, faqData);

  if (matchedIntent) {
    return {
      response: matchedIntent.response,
      followup: matchedIntent.followup
    };
  }

  // Fallback humanizado e focado em vendas quando a intenção não é correspondida localmente
  return {
    response: "Não consegui entender perfeitamente a sua dúvida sobre o Kit Técnico, mas posso te direcionar para falar diretamente com o nosso suporte humano no WhatsApp.",
    followup: "Deseja que eu te envie o link para falar no WhatsApp agora?"
  };
}
