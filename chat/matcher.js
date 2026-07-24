/**
 * matcher.js - Algoritmo inteligente de correspondência local de intenções.
 */

import { normalizeText } from './normalize.js';

/**
 * Calcula a distância de Levenshtein entre duas palavras (tolerância a erros de digitação).
 */
export function getLevenshteinDistance(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // Substituição
          Math.min(
            matrix[i][j - 1] + 1,   // Inserção
            matrix[i - 1][j] + 1    // Remoção
          )
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Encontra a intenção mais provável com base na similaridade dos padrões e palavras-chave.
 * @param {string} query - Pergunta do usuário.
 * @param {Array} intents - Coleção de intenções do faq.json.
 * @returns {Object|null} A intenção mais provável ou null se nenhuma for encontrada.
 */
export function findBestIntent(query, intents) {
  const normQuery = normalizeText(query);
  if (!normQuery) return null;

  const queryWords = normQuery.split(' ').filter(w => w.length > 0);
  let bestIntent = null;
  let maxScore = 0;

  for (const intent of intents) {
    let intentMaxScore = 0;

    for (const pattern of intent.patterns) {
      const normPattern = normalizeText(pattern);
      
      // 1. Correspondência exata direta
      if (normQuery === normPattern) {
        intentMaxScore = Math.max(intentMaxScore, 1.0);
        break;
      }
      
      // 2. Correspondência de substring
      if (normQuery.includes(normPattern) && normPattern.length > 4) {
        intentMaxScore = Math.max(intentMaxScore, 0.85);
      }
      if (normPattern.includes(normQuery) && normQuery.length > 4) {
        intentMaxScore = Math.max(intentMaxScore, 0.80);
      }

      // 3. Sobreposição de tokens e tolerância simples a erros de digitação (Levenshtein)
      const patternWords = normPattern.split(' ').filter(w => w.length > 0);
      let matchCount = 0;

      for (const qWord of queryWords) {
        for (const pWord of patternWords) {
          if (qWord === pWord) {
            matchCount++;
            break;
          }
          // Limiar de tolerância: diferença de tamanho <= 2, erros de digitação <= 1 ou 2
          if (Math.abs(qWord.length - pWord.length) <= 2) {
            const dist = getLevenshteinDistance(qWord, pWord);
            const maxAllowed = qWord.length >= 6 ? 2 : 1;
            if (qWord.length >= 4 && dist <= maxAllowed) {
              matchCount++;
              break;
            }
          }
        }
      }

      const overlapScore = matchCount / Math.max(queryWords.length, patternWords.length);
      intentMaxScore = Math.max(intentMaxScore, overlapScore);
    }

    // 4. Validação e bônus de Palavras-Chave (Keywords)
    let keywordMatch = false;
    for (const kw of intent.keywords) {
      const normKw = normalizeText(kw);
      if (normQuery.includes(normKw)) {
        keywordMatch = true;
        break;
      }
      for (const qWord of queryWords) {
        if (Math.abs(qWord.length - normKw.length) <= 1 && getLevenshteinDistance(qWord, normKw) <= 1) {
          keywordMatch = true;
          break;
        }
      }
    }

    let finalScore = intentMaxScore;
    if (keywordMatch) {
      finalScore += 0.15; // Bônus por encontrar palavra-chave crítica
    } else {
      finalScore = finalScore * 0.4; // Forte penalidade se não encontrar nenhuma palavra-chave
    }

    // 5. Ajuste leve pela prioridade (resolve empates)
    const priority = intent.priority || 1;
    finalScore += (priority - 1) * 0.001;
    
    finalScore = Math.min(finalScore, 1.0);

    // Limiar mínimo aceitável de confiança
    const threshold = 0.50;
    if (finalScore >= threshold && finalScore > maxScore) {
      maxScore = finalScore;
      bestIntent = intent;
    }
  }

  return bestIntent;
}
