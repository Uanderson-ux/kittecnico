/**
 * Message.js - Renderização e formatação de balões de mensagens do Chat
 */

export class Message {
  /**
   * Escapa caracteres HTML perigosos para proteção contra XSS (Cross-Site Scripting)
   */
  static escapeHtml(text) {
    if (typeof text !== 'string') return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Formata o texto bruto com suporte a Markdown simples e quebra de linhas
   */
  static formatText(text) {
    // 1. Escapar tags HTML do usuário ou geradas para evitar XSS
    let escaped = this.escapeHtml(text);

    // 2. Negrito: **texto** -> <strong>texto</strong>
    escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // 3. Links Markdown: [texto](url) -> <a href="url" ...>texto</a>
    escaped = escaped.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // 4. Listas não ordenadas simples (- item ou * item)
    const lines = escaped.split('\n');
    let inList = false;
    const formattedLines = [];

    for (let line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) {
          formattedLines.push('<ul>');
          inList = true;
        }
        // Remove a marcação e insere a tag de item
        const itemContent = trimmed.substring(2);
        formattedLines.push(`<li>${itemContent}</li>`);
      } else {
        if (inList) {
          formattedLines.push('</ul>');
          inList = false;
        }
        formattedLines.push(line);
      }
    }
    
    if (inList) {
      formattedLines.push('</ul>');
    }

    let html = formattedLines.join('\n');

    // 5. Converter quebras de linha em <br> (exceto dentro e em volta de tags de lista para evitar margens duplas)
    html = html.replace(/\n/g, '<br>');
    html = html.replace(/<br><ul>/g, '<ul>').replace(/<\/ul><br>/g, '</ul>');
    html = html.replace(/<br><li>/g, '<li>').replace(/<\/li><br>/g, '</li>');

    return html;
  }

  /**
   * Renderiza uma mensagem de forma instantânea (carregada do histórico)
   */
  static renderInstant(container, role, text) {
    const row = document.createElement('div');
    row.className = `ana-chat-msg-row ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'ana-chat-bubble';
    bubble.innerHTML = this.formatText(text);

    row.appendChild(bubble);
    container.appendChild(row);
  }

  /**
   * Renders a message with a smooth typewriter (typing) animation
   * @returns {Promise<void>}
   */
  static renderTypewriter(container, text, onTick) {
    return new Promise((resolve) => {
      const row = document.createElement('div');
      row.className = 'ana-chat-msg-row assistant';

      const bubble = document.createElement('div');
      bubble.className = 'ana-chat-bubble ana-typewriter-cursor';
      row.appendChild(bubble);
      container.appendChild(row);

      let currentText = '';
      let index = 0;
      // Velocidade ajustável (15ms por caractere dá uma leitura agradável e premium)
      const speed = 15;

      function type() {
        if (index < text.length) {
          currentText += text.charAt(index);
          bubble.innerHTML = Message.formatText(currentText);
          index++;
          if (onTick) onTick();
          setTimeout(type, speed);
        } else {
          bubble.classList.remove('ana-typewriter-cursor');
          resolve();
        }
      }

      type();
    });
  }
}
