/**
 * mergeFaq.js - Script de consolidação automática das bases de dados locais.
 * Une todos os arquivos faq_*.json da pasta knowledge/ em um único faq.json.
 * Realiza deduplicação automática por ID, mantendo a intenção com maior prioridade.
 */

const fs = require('fs');
const path = require('path');

// Resolver caminhos relativos ao diretório do script (chat/)
const knowledgeDir = path.join(__dirname, '..', 'knowledge');
const outputFile = path.join(knowledgeDir, 'faq.json');

try {
  // Ler todos os arquivos da pasta knowledge
  const files = fs.readdirSync(knowledgeDir).sort();
  let allIntents = [];

  // Filtrar e processar os arquivos faq_*.json (excluindo o faq.json de saída)
  for (const file of files) {
    if (file.startsWith('faq_') && file.endsWith('.json')) {
      const filePath = path.join(knowledgeDir, file);
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      
      try {
        const intents = JSON.parse(fileContent);
        if (Array.isArray(intents)) {
          allIntents = allIntents.concat(intents);
        } else if (intents && typeof intents === 'object') {
          allIntents.push(intents);
        }
        console.log(`  ✔ ${file}: ${Array.isArray(intents) ? intents.length : 1} intenção(ões)`);
      } catch (err) {
        console.error(`  ✘ Erro ao fazer parse do arquivo ${file}:`, err.message);
      }
    }
  }

  // Deduplicação por ID: mantém a intenção com maior prioridade.
  // Em caso de empate, mantém a última lida (arquivos mais novos têm precedência).
  const intentMap = new Map();
  for (const intent of allIntents) {
    if (!intent.id) continue;
    const existing = intentMap.get(intent.id);
    const newPriority = intent.priority || 1;
    const existingPriority = existing ? (existing.priority || 1) : -1;
    if (!existing || newPriority >= existingPriority) {
      intentMap.set(intent.id, intent);
    }
  }

  const mergedIntents = Array.from(intentMap.values());

  // Gravar o arquivo final faq.json
  fs.writeFileSync(outputFile, JSON.stringify(mergedIntents, null, 2), 'utf-8');
  console.log(`\nSucesso: FAQ consolidada com ${mergedIntents.length} intenções únicas gravadas em: ${outputFile}`);
  console.log(`(Total lido antes da deduplicação: ${allIntents.length} intenções)`);

} catch (error) {
  console.error('Erro ao consolidar as bases de FAQ:', error);
}
