/**
 * ChatWindow.js - Componente da Janela de Conversa do Chat
 */

import { Message } from './Message.js';
import { TypingIndicator } from './TypingIndicator.js';
import { initFaqEngine, getReply } from './faqEngine.js';

export class ChatWindow {
  constructor() {
    this.STORAGE_KEY = 'ana_chat_history';
    this.messages = [];
    this.windowEl = null;
    this.messagesEl = null;
    this.textareaEl = null;
    this.sendBtnEl = null;
    this.typingIndicator = null;
    this.isGeneratingResponse = false;
  }

  // Inicializa o elemento DOM da janela de chat e carrega o histórico
  async init() {
    // Inicializar banco de dados do FAQ inteligente localmente no navegador
    await initFaqEngine();

    if (document.getElementById('ana-chat-window')) {
      return;
    }

    // Criar elemento da Janela
    const win = document.createElement('div');
    win.id = 'ana-chat-window';
    win.className = 'ana-chat-window';
    const avatarUrl = new URL('./ana-avatar.png', import.meta.url).href;
    win.innerHTML = `
      <div class="ana-chat-header">
        <div class="ana-chat-header-profile">
          <div class="ana-chat-avatar-container">
            <img src="${avatarUrl}" alt="Ana Avatar" class="ana-chat-avatar" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22 fill=%22%2300ff88%22><circle cx=%2250%22 cy=%2250%22 r=%2240%22/><text x=%2250%25%22 y=%2255%25%22 font-size=%2222%22 text-anchor=%22middle%22 fill=%22%230b0f19%22 font-family=%22Outfit,sans-serif%22 font-weight=%22bold%22>Ana</text></svg>'"/>
            <div class="ana-chat-header-status-dot"></div>
          </div>
          <div class="ana-chat-header-info">
            <span class="ana-chat-header-name">Ana</span>
            <span class="ana-chat-header-status"><span style="font-size: 8px;">●</span> Online</span>
          </div>
        </div>
        <div class="ana-chat-header-controls">
          <button class="ana-chat-control-btn minimize" id="ana-chat-minimize" title="Minimizar"><i class="fa-solid fa-minus"></i></button>
          <button class="ana-chat-control-btn close" id="ana-chat-close" title="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>
      
      <div class="ana-chat-messages" id="ana-chat-messages"></div>
      
      <div class="ana-chat-input-area">
        <div class="ana-chat-input-wrapper">
          <textarea 
            id="ana-chat-textarea" 
            class="ana-chat-textarea" 
            placeholder="Pergunte sobre o Kit Técnico..." 
            rows="1"
          ></textarea>
        </div>
        <button id="ana-chat-send-btn" class="ana-chat-send-btn" title="Enviar Mensagem">
          <i class="fa-solid fa-paper-plane"></i>
        </button>
      </div>
    `;

    document.body.appendChild(win);

    // Mapear elementos DOM
    this.windowEl = win;
    this.messagesEl = win.querySelector('#ana-chat-messages');
    this.textareaEl = win.querySelector('#ana-chat-textarea');
    this.sendBtnEl = win.querySelector('#ana-chat-send-btn');
    
    // Inicializar indicador de digitação
    this.typingIndicator = new TypingIndicator(this.messagesEl);

    // Registrar Eventos
    this.registerEvents();

    // Carregar histórico local
    this.loadHistory();
  }

  registerEvents() {
    // Botão Minimizar
    this.windowEl.querySelector('#ana-chat-minimize').addEventListener('click', () => {
      this.close();
    });

    // Botão Fechar (limpa a janela, mas não o histórico)
    this.windowEl.querySelector('#ana-chat-close').addEventListener('click', () => {
      this.close();
    });

    // Botão Enviar
    this.sendBtnEl.addEventListener('click', () => {
      this.handleUserSend();
    });

    // Eventos do Textarea
    this.textareaEl.addEventListener('keydown', (e) => {
      // Enter envia (sem Shift)
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleUserSend();
      }
    });

    this.textareaEl.addEventListener('input', () => {
      this.adjustTextareaHeight();
      this.toggleSendButtonState();
    });
  }

  // Ajusta altura do input automaticamente com base no texto
  adjustTextareaHeight() {
    this.textareaEl.style.height = 'auto';
    this.textareaEl.style.height = Math.min(this.textareaEl.scrollHeight, 100) + 'px';
  }

  toggleSendButtonState() {
    if (this.textareaEl.value.trim().length > 0 && !this.isGeneratingResponse) {
      this.sendBtnEl.classList.add('active');
    } else {
      this.sendBtnEl.classList.remove('active');
    }
  }

  isOpen() {
    return this.windowEl && this.windowEl.classList.contains('active');
  }

  open() {
    if (this.windowEl) {
      this.windowEl.classList.add('active');
      this.textareaEl.focus();
      this.scrollToBottom();
    }
  }

  close() {
    if (this.windowEl) {
      this.windowEl.classList.remove('active');
    }
  }

  toggle() {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  scrollToBottom() {
    if (this.messagesEl) {
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    }
  }

  // Carrega histórico de mensagens do LocalStorage
  loadHistory() {
    let raw = null;
    try {
      raw = localStorage.getItem(this.STORAGE_KEY);
    } catch (err) {
      console.warn('Erro ao ler histórico do localStorage:', err);
    }
    if (raw) {
      try {
        this.messages = JSON.parse(raw);
        // Renderizar todas as mensagens salvas
        this.messages.forEach(msg => {
          Message.renderInstant(this.messagesEl, msg.role, msg.content);
        });
        this.scrollToBottom();
      } catch (err) {
        console.error('Erro ao processar JSON do histórico:', err);
        this.messages = [];
      }
    }

    // Se não há histórico, envia a mensagem inicial de boas-vindas após 1 segundo abrindo
    if (this.messages.length === 0) {
      setTimeout(() => {
        this.triggerInitialGreeting();
      }, 1000);
    }
  }

  // Salva histórico de mensagens no LocalStorage
  saveHistory() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.messages));
    } catch (err) {
      console.warn('Erro ao salvar histórico no localStorage:', err);
    }
  }

  // Trigger da mensagem de boas-vindas da Ana
  async triggerInitialGreeting() {
    if (this.messages.length > 0) return;

    this.isGeneratingResponse = true;
    this.typingIndicator.show();
    this.scrollToBottom();

    const greetingText = `Olá 👋\n\nEu sou a Ana, consultora virtual do Kit Técnico.\n\nPosso esclarecer dúvidas sobre o conteúdo, instalação, suporte, atualizações ou ajudar você a descobrir se este material é ideal para o seu caso.`;

    setTimeout(async () => {
      this.typingIndicator.hide();
      
      const responseMsg = { role: 'assistant', content: greetingText };
      this.messages.push(responseMsg);
      this.saveHistory();

      // Renderizar com efeito typewriter
      await Message.renderTypewriter(this.messagesEl, greetingText, () => {
        this.scrollToBottom();
      });
      
      this.isGeneratingResponse = false;
      this.toggleSendButtonState();
    }, 1500);
  }

  // Envio de mensagem pelo usuário
  async handleUserSend() {
    if (this.isGeneratingResponse) return;
    
    const text = this.textareaEl.value.trim();
    if (!text) return;

    // Limpar campo de entrada
    this.textareaEl.value = '';
    this.adjustTextareaHeight();
    this.toggleSendButtonState();

    this.isGeneratingResponse = true;

    // Adicionar mensagem do usuário
    const userMsg = { role: 'user', content: text };
    this.messages.push(userMsg);
    this.saveHistory();

    // Renderizar mensagem instantaneamente no chat
    Message.renderInstant(this.messagesEl, 'user', text);
    this.scrollToBottom();

    // Mostrar indicador de digitação da Ana
    this.typingIndicator.show();
    this.scrollToBottom();

    // Simular atraso humano de digitação (1.0s a 1.8s) para parecer um atendente real no WhatsApp
    const typingDelay = 1000 + Math.random() * 800;

    setTimeout(async () => {
      this.typingIndicator.hide();

      try {
        // Obter resposta do motor inteligente de FAQ local
        const matched = getReply(text);
        const replyContent = `${matched.response}\n\n${matched.followup}`;

        // Adicionar resposta da Ana à lista e salvar
        const assistantMsg = { role: 'assistant', content: replyContent };
        this.messages.push(assistantMsg);
        this.saveHistory();

        // Renderizar com efeito typewriter
        await Message.renderTypewriter(this.messagesEl, replyContent, () => {
          this.scrollToBottom();
        });

      } catch (err) {
        console.error('Erro ao responder localmente com FAQ:', err);
        this.typingIndicator.hide();

        const errorText = 'Desculpe, tive um problema ao buscar a sua resposta na base local. Por favor, tente perguntar novamente.';
        Message.renderInstant(this.messagesEl, 'assistant', errorText);
        this.scrollToBottom();
      } finally {
        this.isGeneratingResponse = false;
        this.toggleSendButtonState();
        this.textareaEl.focus();
      }
    }, typingDelay);
  }
}
